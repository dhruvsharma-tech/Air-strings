import { config } from '../config.js';
import { handSize, palmCenter, pointDistance } from './fist.js';
import { pointToSegmentDistance } from '../strings/hitTest.js';
import { stringPixels } from '../strings/store.js';

function fingerIsExtended(landmarks, tipIndex, pipIndex, margin) {
  const wrist = landmarks[0];
  return pointDistance(landmarks[tipIndex], wrist) - pointDistance(landmarks[pipIndex], wrist) > margin;
}

function fingerIsCurled(landmarks, tipIndex, pipIndex, margin) {
  const wrist = landmarks[0];
  return pointDistance(landmarks[tipIndex], wrist) - pointDistance(landmarks[pipIndex], wrist) < -margin;
}

export function isRockHorns(landmarks) {
  if (!landmarks || landmarks.length < 21) return false;
  const margin = handSize(landmarks) * 0.04;
  if (margin <= 0) return false;

  return fingerIsExtended(landmarks, 8, 6, margin)
    && fingerIsCurled(landmarks, 12, 10, margin)
    && fingerIsCurled(landmarks, 16, 14, margin)
    && fingerIsExtended(landmarks, 20, 18, margin);
}

function nearestString(point, strings, stageWidth, stageHeight, radius) {
  let nearest = null;
  let nearestDistance = radius;
  for (const string of strings) {
    const pixels = stringPixels(string, stageWidth, stageHeight);
    const distance = pointToSegmentDistance(point, pixels.a, pixels.b);
    if (distance <= nearestDistance) {
      nearest = string;
      nearestDistance = distance;
    }
  }
  return nearest;
}

export function updateRockHornsDelete(stateByHand, hands, strings, timeMs, stageWidth, stageHeight) {
  const nextState = {};
  const events = [];
  const progress = [];
  const radius = stageWidth * config.strings.rockHornsDeleteRadiusRatio;

  for (const hand of hands) {
    if (!hand.rockHorns) continue;
    const previous = stateByHand[hand.id];
    if (previous?.locked) {
      nextState[hand.id] = previous;
      continue;
    }

    const center = palmCenter(hand.landmarks);
    const target = nearestString(center, strings, stageWidth, stageHeight, radius);
    if (!target) continue;

    const startedAt = previous?.targetStringId === target.id ? previous.startedAt : timeMs;
    const elapsed = timeMs - startedAt;
    const amount = Math.max(0, Math.min(1, elapsed / config.strings.rockHornsDeleteHoldMs));
    progress.push({ handId: hand.id, targetStringId: target.id, center, amount });
    if (elapsed >= config.strings.rockHornsDeleteHoldMs) {
      nextState[hand.id] = { targetStringId: target.id, startedAt, locked: true };
      events.push({ type: 'delete', handId: hand.id, stringId: target.id });
    } else {
      nextState[hand.id] = { targetStringId: target.id, startedAt, locked: false };
    }
  }

  return { state: nextState, events, progress };
}
