import { config } from '../config.js';

function distanceSquared(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function bestMatching(detections, tracks) {
  let best = { matches: -1, cost: Infinity, trackIndices: [] };

  function search(detectionIndex, usedTracks, trackIndices, matches, cost) {
    if (detectionIndex === detections.length) {
      if (matches > best.matches || (matches === best.matches && cost < best.cost)) {
        best = { matches, cost, trackIndices: [...trackIndices] };
      }
      return;
    }

    trackIndices.push(-1);
    search(detectionIndex + 1, usedTracks, trackIndices, matches, cost);
    trackIndices.pop();

    for (let trackIndex = 0; trackIndex < tracks.length; trackIndex += 1) {
      if (usedTracks.has(trackIndex)) continue;

      usedTracks.add(trackIndex);
      trackIndices.push(trackIndex);
      search(
        detectionIndex + 1,
        usedTracks,
        trackIndices,
        matches + 1,
        cost + distanceSquared(detections[detectionIndex][0], tracks[trackIndex].wrist),
      );
      trackIndices.pop();
      usedTracks.delete(trackIndex);
    }
  }

  search(0, new Set(), [], 0, 0);
  return best.trackIndices;
}

export function createHandIdState() {
  return { nextId: 1, tracks: [] };
}

export function updateHandIds(state, detectedHands, nowMs, graceMs = config.tracking.missingHandGraceMs) {
  const tracks = state.tracks.filter(track => nowMs - track.lastSeenAt <= graceMs);
  const trackIndices = bestMatching(detectedHands, tracks);
  let nextId = state.nextId;

  const hands = detectedHands.map((landmarks, index) => {
    const trackIndex = trackIndices[index];
    const id = trackIndex >= 0 ? tracks[trackIndex].id : `hand-${nextId++}`;
    const wrist = { x: landmarks[0].x, y: landmarks[0].y };
    const prior = tracks.find(track => track.id === id);

    return { id, landmarks, wrist, prior };
  });

  const updatedTracks = tracks.map(track => ({ ...track }));
  for (const hand of hands) {
    const track = updatedTracks.find(candidate => candidate.id === hand.id);
    if (track) {
      track.wrist = hand.wrist;
      track.lastSeenAt = nowMs;
    } else {
      updatedTracks.push({ id: hand.id, wrist: hand.wrist, lastSeenAt: nowMs });
    }
  }

  return {
    state: { nextId, tracks: updatedTracks },
    hands,
  };
}
