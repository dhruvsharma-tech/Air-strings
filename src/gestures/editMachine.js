import { config } from '../config.js';
import { hitTestStrings } from '../strings/hitTest.js';
import { stringFromPixels, stringPixels } from '../strings/store.js';

function clamp(value, maximum) {
  return Math.max(0, Math.min(maximum, value));
}

function clampPoint(point, width, height) {
  return { x: clamp(point.x, width), y: clamp(point.y, height) };
}

export function beginPinchSession(handId, point, strings, stageWidth, stageHeight, reservedIds = new Set()) {
  const grabRadius = stageWidth * config.strings.grabRadiusRatio;
  const hit = hitTestStrings(strings, point, stageWidth, stageHeight, grabRadius, reservedIds);
  if (!hit) return { handId, mode: 'CREATE' };

  const originalEndpoint = hit.kind === 'endpoint' ? hit.point : null;
  return {
    handId,
    mode: 'EDIT',
    stringId: hit.string.id,
    kind: hit.kind,
    endpoint: hit.endpoint,
    snapshot: { ...hit.string, a: { ...hit.string.a }, b: { ...hit.string.b } },
    grabPoint: { ...point },
    offset: originalEndpoint
      ? { x: originalEndpoint.x - point.x, y: originalEndpoint.y - point.y }
      : { x: 0, y: 0 },
  };
}

function endpointWithMinimumLength(fixed, desired, fallback, minimumLength, width, height) {
  let dx = desired.x - fixed.x;
  let dy = desired.y - fixed.y;
  let length = Math.hypot(dx, dy);
  if (length < minimumLength) {
    if (length === 0) {
      dx = fallback.x - fixed.x;
      dy = fallback.y - fixed.y;
      length = Math.hypot(dx, dy);
    }
    if (length === 0) {
      dx = 1;
      dy = 0;
      length = 1;
    }
    desired = {
      x: fixed.x + (dx / length) * minimumLength,
      y: fixed.y + (dy / length) * minimumLength,
    };
    desired = clampPoint(desired, width, height);
    if (Math.hypot(desired.x - fixed.x, desired.y - fixed.y) < minimumLength) {
      const reversed = clampPoint({
        x: fixed.x - (dx / length) * minimumLength,
        y: fixed.y - (dy / length) * minimumLength,
      }, width, height);
      if (Math.hypot(reversed.x - fixed.x, reversed.y - fixed.y) > Math.hypot(desired.x - fixed.x, desired.y - fixed.y)) {
        desired = reversed;
      }
    }
  }
  return desired;
}

export function updateEditedString(session, point, stageWidth, stageHeight) {
  if (!session || session.mode !== 'EDIT') return null;
  const original = stringPixels(session.snapshot, stageWidth, stageHeight);
  let a = original.a;
  let b = original.b;

  if (session.kind === 'middle') {
    const dx = point.x - session.grabPoint.x;
    const dy = point.y - session.grabPoint.y;
    const minimumDx = -Math.min(original.a.x, original.b.x);
    const maximumDx = stageWidth - Math.max(original.a.x, original.b.x);
    const minimumDy = -Math.min(original.a.y, original.b.y);
    const maximumDy = stageHeight - Math.max(original.a.y, original.b.y);
    const limitedDx = Math.max(minimumDx, Math.min(maximumDx, dx));
    const limitedDy = Math.max(minimumDy, Math.min(maximumDy, dy));
    a = { x: original.a.x + limitedDx, y: original.a.y + limitedDy };
    b = { x: original.b.x + limitedDx, y: original.b.y + limitedDy };
  } else {
    const target = clampPoint({ x: point.x + session.offset.x, y: point.y + session.offset.y }, stageWidth, stageHeight);
    const fixed = session.endpoint === 'a' ? original.b : original.a;
    const fallback = session.endpoint === 'a' ? original.a : original.b;
    const adjusted = endpointWithMinimumLength(
      fixed,
      target,
      fallback,
      stageWidth * config.strings.minimumLengthRatio,
      stageWidth,
      stageHeight,
    );
    if (session.endpoint === 'a') a = adjusted;
    else b = adjusted;
  }

  return stringFromPixels({
    ...session.snapshot,
    a,
    b,
    stageWidth,
    stageHeight,
    createdAt: session.snapshot.createdAt,
  });
}

export function restoreEditedString(session) {
  return session?.mode === 'EDIT' ? session.snapshot : null;
}
