import { config } from './config.js';
import { updatePinch, createPinchState } from './gestures/pinch.js';
import { handSize, isFist } from './gestures/fist.js';
import { reduceCreation, createCreationState } from './gestures/creationMachine.js';
import { beginPinchSession, restoreEditedString, updateEditedString } from './gestures/editMachine.js';
import { isRockHorns, updateRockHornsDelete } from './gestures/rockHornsDelete.js';
import { addString, removeString, replaceString, stringFromPixels, stringPixels } from './strings/store.js';
import { findStringCrossings, removeStringCooldowns } from './strings/collision.js';
import { pointInsideTrash, trashBounds } from './strings/trash.js';
import { currentVibration, recordVibration } from './strings/vibration.js';
import { drawString } from './strings/render.js';
import { noteForLength } from './audio/pitch.js';
import { drawFingertips } from './tracking/renderer.js';

const FINGERTIP_INDICES = [4, 8, 12, 16, 20];

export function createInteractionRuntime({ onHint = () => {}, onStringCount = () => {}, onPlay = () => {} } = {}) {
  let strings = [];
  let creation = createCreationState();
  let gestureStates = new Map();
  let sessions = new Map();
  let previousTips = new Map();
  let cooldowns = new Map();
  let vibrations = new Map();
  let rockHornsDeleteStates = {};
  let rockHornsProgress = [];
  let deletedVisuals = [];
  let nextStringId = 1;
  let lastTimeMs = 0;
  let currentHands = [];
  let currentHint = '';

  function updateHint(value) {
    if (value === currentHint) return;
    currentHint = value;
    onHint(value);
  }

  function notifyCount() {
    onStringCount(strings.length);
  }

  function deleteString(id) {
    const victim = strings.find(string => string.id === id);
    if (!victim) return false;

    deletedVisuals.push({ string: victim, startedAt: lastTimeMs });
    strings = removeString(strings, id);
    removeStringCooldowns(cooldowns, id);
    vibrations.delete(id);

    for (const [handId, session] of sessions) {
      if (session.stringId === id) sessions.delete(handId);
    }
    rockHornsDeleteStates = Object.fromEntries(
      Object.entries(rockHornsDeleteStates).filter(([, state]) => state.locked || state.targetStringId !== id),
    );
    notifyCount();
    return true;
  }

  function clearAll() {
    for (const id of strings.map(string => string.id)) deleteString(id);
  }

  function handleCreationEvents(events, width, height, timeMs) {
    for (const event of events) {
      if (event.type === 'place') {
        const string = stringFromPixels({
          id: `string-${nextStringId++}`,
          a: event.a,
          b: event.b,
          stageWidth: width,
          stageHeight: height,
          createdAt: timeMs,
        });
        const nextStrings = addString(strings, string, config.strings.maximumCount);
        if (nextStrings === strings) updateHint(`Maximum ${config.strings.maximumCount} strings reached`);
        else {
          strings = nextStrings;
          notifyCount();
          updateHint(`Placed ${string.note} ${string.syllable}`);
        }
      } else if (event.type === 'discarded') {
        updateHint('Stretch the string farther before releasing');
      }
    }
  }

  function processHands(detectedHands, timeMs, width, height) {
    lastTimeMs = timeMs;
    if (width <= 0 || height <= 0) return;
    const creationIdsBefore = new Set(creation.hands?.map(hand => hand.id) || []);

    const handViews = detectedHands.map(hand => {
      const fist = isFist(hand.landmarks);
      const rockHorns = isRockHorns(hand.landmarks);
      const size = handSize(hand.landmarks);
      const thumb = hand.landmarks[4];
      const index = hand.landmarks[8];
      const position = { x: (thumb.x + index.x) / 2, y: (thumb.y + index.y) / 2 };
      const pinch = updatePinch(
        gestureStates.get(hand.id) || createPinchState(),
        { landmarks: hand.landmarks, size, fist, position },
        config.gestures,
      );
      gestureStates.set(hand.id, pinch.state);
      return { ...hand, fist, rockHorns, pinch };
    });
    currentHands = handViews;

    const currentIds = new Set(handViews.map(hand => hand.id));
    for (const id of gestureStates.keys()) {
      if (!currentIds.has(id)) gestureStates.delete(id);
    }
    for (const key of previousTips.keys()) {
      const handId = key.slice(0, key.lastIndexOf(':'));
      if (!currentIds.has(handId)) previousTips.delete(key);
    }

    for (const [handId, session] of sessions) {
      if (currentIds.has(handId)) {
        session.lostSince = null;
        continue;
      }
      session.lostSince ??= timeMs;
      if (timeMs - session.lostSince > config.tracking.missingHandGraceMs) {
        const original = restoreEditedString(session);
        if (original && strings.some(string => string.id === original.id)) {
          strings = replaceString(strings, original.id, original);
        }
        sessions.delete(handId);
      }
    }

    for (const hand of handViews) {
      if (!hand.pinch.started || sessions.has(hand.id)) continue;
      const reservedIds = new Set(
        [...sessions.values()].filter(session => session.mode === 'EDIT').map(session => session.stringId),
      );
      const session = beginPinchSession(hand.id, hand.pinch.position, strings, width, height, reservedIds);
      session.lastPoint = hand.pinch.position;
      session.lostSince = null;
      sessions.set(hand.id, session);
    }

    const createAfterRelease = [];
    const trashDeleteIds = [];
    for (const hand of handViews) {
      const session = sessions.get(hand.id);
      if (!session) continue;
      if (session.mode === 'CREATE') {
        session.lostSince = null;
        if (hand.pinch.ended) createAfterRelease.push(hand.id);
        continue;
      }

      const point = hand.pinch.ended
        ? (hand.pinch.lastValidPosition || hand.pinch.position)
        : hand.pinch.position;
      session.lastPoint = point;
      const edited = updateEditedString(session, point, width, height);
      if (edited) strings = replaceString(strings, edited.id, edited);
      if (hand.pinch.ended) {
        if (session.kind === 'middle' && pointInsideTrash(point, width, height)) trashDeleteIds.push(session.stringId);
        sessions.delete(hand.id);
      }
    }

    for (const id of trashDeleteIds) deleteString(id);

    const editActive = [...sessions.values()].some(session => session.mode === 'EDIT');
    if (editActive) {
      creation = createCreationState();
    } else {
      const creatorHands = handViews
        .filter(hand => sessions.get(hand.id)?.mode === 'CREATE')
        .map(hand => ({ id: hand.id, pinch: hand.pinch }));
      const result = reduceCreation(creation, creatorHands, timeMs, {
        stageWidth: width,
        minimumLengthRatio: config.strings.minimumLengthRatio,
        missingHandGraceMs: config.tracking.missingHandGraceMs,
      });
      creation = result.state;
      handleCreationEvents(result.events, width, height, timeMs);
    }
    for (const handId of createAfterRelease) sessions.delete(handId);

    const rockHornsResult = updateRockHornsDelete(
      rockHornsDeleteStates,
      handViews.map(hand => ({ id: hand.id, rockHorns: hand.rockHorns, landmarks: hand.landmarks })),
      strings,
      timeMs,
      width,
      height,
    );
    rockHornsDeleteStates = rockHornsResult.state;
    rockHornsProgress = rockHornsResult.progress;
    for (const event of rockHornsResult.events) deleteString(event.stringId);

    const endedIds = new Set(handViews.filter(hand => hand.pinch.ended).map(hand => hand.id));
    const creationIds = new Set([
      ...creationIdsBefore,
      ...(creation.hands?.map(hand => hand.id) || []),
    ]);
    const editedStringIds = new Set(
      [...sessions.values()].filter(session => session.mode === 'EDIT').map(session => session.stringId),
    );
    const playableStrings = strings.filter(string => !editedStringIds.has(string.id));
    for (const hand of handViews) {
      const blocked = hand.fist
        || hand.rockHorns
        || hand.pinch.active
        || hand.pinch.started
        || hand.pinch.state.startFrames > 0
        || endedIds.has(hand.id)
        || creationIds.has(hand.id)
        || sessions.has(hand.id);
      for (let fingerIndex = 0; fingerIndex < FINGERTIP_INDICES.length; fingerIndex += 1) {
        const key = `${hand.id}:${fingerIndex}`;
        if (blocked) {
          previousTips.delete(key);
          continue;
        }

        const tip = hand.landmarks[FINGERTIP_INDICES[fingerIndex]];
        const current = { point: { x: tip.x, y: tip.y }, timeMs };
        const previous = previousTips.get(key);
        if (previous) {
          const hits = findStringCrossings(
            previous,
            current,
            hand.id,
            fingerIndex,
            playableStrings,
            width,
            height,
            timeMs,
            config.collision,
            cooldowns,
          );
          for (const hit of hits) {
            onPlay(hit.string.note);
            recordVibration(vibrations, hit.string.id, timeMs, hit.speed);
          }
        }
        previousTips.set(key, current);
      }
    }

    if (handViews.length === 0) updateHint('Show your hands');
    else if (rockHornsProgress.length) updateHint('Hold rock horns over a string to delete it');
    else if ([...sessions.values()].some(session => session.mode === 'EDIT')) updateHint('Move, rotate, or resize the string');
    else if (creation.phase === 'ONE_PINCH') updateHint('Pinch with your other hand');
    else if (creation.phase === 'ONE_RELEASED') updateHint('Release the other hand to place the string');
    else if (creation.phase === 'DRAWING') updateHint('Stretch the string, then release');
    else if (handViews.some(hand => hand.rockHorns)) updateHint('Move rock horns over a string to delete it');
    else if (handViews.some(hand => hand.pinch.active || hand.fist)) updateHint('Open your hand and sweep a fingertip across a string');
    else updateHint('Pinch with both hands to create a string');
  }

  function draw(context, width, height, timeMs) {
    context.clearRect(0, 0, width, height);

    for (const string of strings) {
      drawString(context, string, width, height, timeMs, currentVibration(vibrations, string.id, timeMs));
    }

    deletedVisuals = deletedVisuals.filter(visual => {
      const elapsed = timeMs - visual.startedAt;
      if (elapsed >= config.animation.deleteMs) return false;
      const opacity = 1 - Math.max(0, elapsed / config.animation.deleteMs);
      drawString(context, visual.string, width, height, timeMs, null, { opacity: opacity * 0.45 });
      const pixels = stringPixels(visual.string, width, height);
      context.save();
      context.globalAlpha = opacity;
      context.strokeStyle = visual.string.color;
      context.lineCap = 'round';
      for (let index = 0; index < 8; index += 1) {
        const ratio = (index + 0.5) / 8;
        const angle = index * (Math.PI * 2 / 8) + elapsed * 0.003;
        const origin = {
          x: pixels.a.x + (pixels.b.x - pixels.a.x) * ratio,
          y: pixels.a.y + (pixels.b.y - pixels.a.y) * ratio,
        };
        const distance = elapsed * 0.11;
        const x = origin.x + Math.cos(angle) * distance;
        const y = origin.y + Math.sin(angle) * distance;
        const tail = 4 + opacity * 5;
        context.lineWidth = 1.5 + opacity * 1.5;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + Math.cos(angle) * tail, y + Math.sin(angle) * tail);
        context.stroke();
      }
      context.restore();
      return true;
    });

    if (creation.phase === 'DRAWING' || creation.phase === 'ONE_RELEASED') {
      const [first, second] = creation.hands;
      if (first && second) {
        const length = Math.hypot(second.point.x - first.point.x, second.point.y - first.point.y);
        const pitch = noteForLength(length, width);
        const preview = stringFromPixels({
          id: 'preview',
          a: first.point,
          b: second.point,
          stageWidth: width,
          stageHeight: height,
          createdAt: timeMs - config.animation.appearMs,
        });
        preview.note = pitch.note;
        preview.syllable = pitch.syllable;
        preview.color = pitch.color;
        drawString(context, preview, width, height, timeMs, null, { highlighted: true });
      }
    }

    const editingWhole = [...sessions.values()].find(session => session.mode === 'EDIT' && session.kind === 'middle');
    if (editingWhole) {
      const bounds = trashBounds(width, height);
      const highlighted = editingWhole.lastPoint && pointInsideTrash(editingWhole.lastPoint, width, height);
      context.save();
      context.fillStyle = highlighted ? 'rgba(244, 63, 94, 0.92)' : 'rgba(15, 23, 42, 0.82)';
      context.strokeStyle = highlighted ? '#fecdd3' : '#64748b';
      context.lineWidth = 2;
      context.beginPath();
      context.roundRect(bounds.x, bounds.y, bounds.width, bounds.height, 12);
      context.fill();
      context.stroke();
      context.fillStyle = 'white';
      context.font = '600 13px system-ui, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(highlighted ? 'Release to delete' : 'Trash', width / 2, bounds.y + bounds.height / 2);
      context.restore();
    }

    for (const item of rockHornsProgress) {
      context.save();
      context.shadowColor = '#c084fc';
      context.shadowBlur = 14;
      context.strokeStyle = '#c084fc';
      context.lineWidth = 7;
      context.beginPath();
      context.arc(item.center.x, item.center.y, 26, -Math.PI / 2, -Math.PI / 2 + item.amount * Math.PI * 2);
      context.stroke();
      context.shadowBlur = 0;
      context.strokeStyle = '#f5d0fe';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(item.center.x, item.center.y, 26, -Math.PI / 2, -Math.PI / 2 + item.amount * Math.PI * 2);
      context.stroke();
      context.fillStyle = '#f5d0fe';
      context.font = '600 10px system-ui, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'top';
      context.fillText('ROCK', item.center.x, item.center.y + 32);
      context.restore();
    }

    drawFingertips(context, currentHands, config.tracking.fingertipRadius);
  }

  function resetTracking() {
    for (const session of sessions.values()) {
      const original = restoreEditedString(session);
      if (original && strings.some(string => string.id === original.id)) {
        strings = replaceString(strings, original.id, original);
      }
    }
    gestureStates.clear();
    sessions.clear();
    previousTips.clear();
    rockHornsDeleteStates = {};
    rockHornsProgress = [];
    currentHands = [];
    creation = createCreationState();
    updateHint('Show your hands');
  }

  return {
    processHands,
    draw,
    resetTracking,
    deleteString,
    clearAll,
    getStrings: () => strings,
    getCount: () => strings.length,
    getHint: () => currentHint,
  };
}
