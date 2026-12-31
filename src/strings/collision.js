import { stringPixels } from './store.js';

const EPSILON = 1e-8;

function cross(a, b) {
  return a.x * b.y - a.y * b.x;
}

function pointToSegmentDistance(point, a, b) {
  const segment = { x: b.x - a.x, y: b.y - a.y };
  const lengthSquared = segment.x * segment.x + segment.y * segment.y;
  const ratio = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((point.x - a.x) * segment.x + (point.y - a.y) * segment.y) / lengthSquared));
  return Math.hypot(point.x - (a.x + segment.x * ratio), point.y - (a.y + segment.y * ratio));
}

function nearCrossing(a, b, c, d, options) {
  const direction = { x: d.x - c.x, y: d.y - c.y };
  const stringLength = Math.hypot(direction.x, direction.y);
  if (stringLength <= EPSILON) return null;
  const signedDistance = point => cross(direction, { x: point.x - c.x, y: point.y - c.y }) / stringLength;
  const normalMotion = Math.abs(signedDistance(b) - signedDistance(a));
  if (normalMotion < options.minimumNormalMotionPx) return null;

  const distance = Math.min(
    pointToSegmentDistance(a, c, d),
    pointToSegmentDistance(b, c, d),
    pointToSegmentDistance(c, a, b),
    pointToSegmentDistance(d, a, b),
  );
  if (distance > options.hitRadiusPx) return null;

  return { x: (a.x + b.x + c.x + d.x) / 4, y: (a.y + b.y + c.y + d.y) / 4 };
}

export function segmentIntersection(a, b, c, d) {
  const r = { x: b.x - a.x, y: b.y - a.y };
  const s = { x: d.x - c.x, y: d.y - c.y };
  const movementLength = Math.hypot(r.x, r.y);
  const stringLength = Math.hypot(s.x, s.y);
  if (movementLength <= EPSILON || stringLength <= EPSILON) return null;

  const denominator = cross(r, s);
  if (Math.abs(denominator) <= EPSILON) return null;

  const delta = { x: c.x - a.x, y: c.y - a.y };
  const t = cross(delta, s) / denominator;
  const u = cross(delta, r) / denominator;
  if (t < -EPSILON || t > 1 + EPSILON || u < -EPSILON || u > 1 + EPSILON) return null;

  return {
    x: a.x + t * r.x,
    y: a.y + t * r.y,
    movementRatio: Math.max(0, Math.min(1, t)),
    stringRatio: Math.max(0, Math.min(1, u)),
  };
}

export function movementSpeed(previous, current, elapsedMs) {
  if (elapsedMs <= 0) return 0;
  return Math.hypot(current.x - previous.x, current.y - previous.y) / (elapsedMs / 1000);
}

export function cooldownKey(handId, fingerIndex, stringId) {
  return `${handId}:${fingerIndex}:${stringId}`;
}

export function cooldownAllows(cooldowns, key, timeMs, cooldownMs) {
  const lastHit = cooldowns.get(key);
  if (lastHit !== undefined && timeMs - lastHit < cooldownMs) return false;
  cooldowns.set(key, timeMs);
  return true;
}

export function removeStringCooldowns(cooldowns, stringId) {
  const suffix = `:${stringId}`;
  for (const key of cooldowns.keys()) {
    if (key.endsWith(suffix)) cooldowns.delete(key);
  }
}

export function findStringCrossings(previous, current, handId, fingerIndex, strings, stageWidth, stageHeight, timeMs, options, cooldowns) {
  if (movementSpeed(previous.point, current.point, current.timeMs - previous.timeMs) < options.minimumSpeed) return [];

  const hits = [];
  for (const string of strings) {
    const pixels = stringPixels(string, stageWidth, stageHeight);
    const intersection = segmentIntersection(previous.point, current.point, pixels.a, pixels.b)
      || nearCrossing(previous.point, current.point, pixels.a, pixels.b, options);
    if (!intersection) continue;
    const key = cooldownKey(handId, fingerIndex, string.id);
    if (!cooldownAllows(cooldowns, key, timeMs, options.cooldownMs)) continue;
    hits.push({ string, intersection, speed: movementSpeed(previous.point, current.point, current.timeMs - previous.timeMs) });
  }
  return hits;
}
