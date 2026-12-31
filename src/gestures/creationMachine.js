import { pointDistance } from './fist.js';

export function createCreationState() {
  return { phase: 'IDLE' };
}

function pointFrom(hand, useLastValid = false) {
  if (useLastValid && hand.pinch.lastValidPosition) return hand.pinch.lastValidPosition;
  return hand.pinch.position;
}

function drawingState(hands) {
  return {
    phase: 'DRAWING',
    hands: hands.map(hand => ({
      id: hand.id,
      point: pointFrom(hand),
      released: false,
      lostAt: null,
    })),
  };
}

function placeOrDiscard(state, stageWidth, minimumLengthRatio) {
  const [first, second] = state.hands;
  const length = pointDistance(first.point, second.point);
  if (length < stageWidth * minimumLengthRatio) {
    return { state: createCreationState(), events: [{ type: 'discarded', reason: 'too-short' }] };
  }

  return {
    state: createCreationState(),
    events: [{ type: 'place', a: first.point, b: second.point }],
  };
}

export function reduceCreation(state, handsThisFrame, timeMs, {
  stageWidth,
  minimumLengthRatio,
  missingHandGraceMs,
}) {
  const hands = handsThisFrame || [];

  if (state.phase === 'IDLE') {
    const started = hands.filter(hand => hand.pinch.started && hand.pinch.active);
    if (started.length >= 2) return { state: drawingState(started.slice(0, 2)), events: [] };
    if (started.length === 1) {
      return {
        state: { phase: 'ONE_PINCH', id: started[0].id, point: pointFrom(started[0]), lastSeenAt: timeMs },
        events: [],
      };
    }
    return { state, events: [] };
  }

  if (state.phase === 'ONE_PINCH') {
    const first = hands.find(hand => hand.id === state.id);
    if (!first) {
      if (timeMs - state.lastSeenAt > missingHandGraceMs) {
        return { state: createCreationState(), events: [{ type: 'cancel', reason: 'hand-lost' }] };
      }
      return { state, events: [] };
    }
    if (first.pinch.ended || !first.pinch.active) {
      return { state: createCreationState(), events: [{ type: 'cancel', reason: 'released-alone' }] };
    }

    const second = hands.find(hand => hand.id !== state.id && hand.pinch.started && hand.pinch.active);
    if (second) return { state: drawingState([first, second]), events: [] };

    return { state: { ...state, point: pointFrom(first), lastSeenAt: timeMs }, events: [] };
  }

  const nextHands = state.hands.map(participant => {
    const current = hands.find(hand => hand.id === participant.id);
    if (!current) {
      return {
        ...participant,
        lostAt: participant.lostAt ?? timeMs,
      };
    }
    if (participant.released) return { ...participant, lostAt: null };
    if (current.pinch.ended) {
      return { ...participant, point: pointFrom(current, true), released: true, lostAt: null };
    }
    return {
      ...participant,
      point: current.pinch.active ? pointFrom(current) : participant.point,
      lostAt: null,
    };
  });

  if (nextHands.some(hand => hand.lostAt !== null && timeMs - hand.lostAt > missingHandGraceMs)) {
    return { state: createCreationState(), events: [{ type: 'cancel', reason: 'hand-lost' }] };
  }

  if (nextHands.every(hand => hand.released)) {
    return placeOrDiscard({ hands: nextHands }, stageWidth, minimumLengthRatio);
  }

  const phase = nextHands.some(hand => hand.released) ? 'ONE_RELEASED' : 'DRAWING';
  return { state: { phase, hands: nextHands }, events: [] };
}
