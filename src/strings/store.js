import { noteForLength } from '../audio/pitch.js';

function clamp(value, minimum = 0, maximum = 1) {
  return Math.max(minimum, Math.min(maximum, value));
}

export function normalizedPoint(point, stageWidth, stageHeight) {
  return {
    x: clamp(point.x / stageWidth),
    y: clamp(point.y / stageHeight),
  };
}

export function pixelPoint(point, stageWidth, stageHeight) {
  return { x: point.x * stageWidth, y: point.y * stageHeight };
}

export function stringFromPixels({ id, a, b, stageWidth, stageHeight, createdAt }) {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const pitch = noteForLength(length, stageWidth);
  return {
    id,
    a: normalizedPoint(a, stageWidth, stageHeight),
    b: normalizedPoint(b, stageWidth, stageHeight),
    note: pitch.note,
    syllable: pitch.syllable,
    color: pitch.color,
    createdAt,
  };
}

export function stringPixels(string, stageWidth, stageHeight) {
  return {
    a: pixelPoint(string.a, stageWidth, stageHeight),
    b: pixelPoint(string.b, stageWidth, stageHeight),
  };
}

export function addString(strings, string, maximumCount) {
  if (strings.length >= maximumCount) return strings;
  return [...strings, string];
}

export function replaceString(strings, id, nextString) {
  return strings.map(string => string.id === id ? nextString : string);
}

export function removeString(strings, id) {
  return strings.filter(string => string.id !== id);
}

export function updateStringEndpoint(string, endpoint, point, stageWidth, stageHeight) {
  const pixels = stringPixels(string, stageWidth, stageHeight);
  const a = endpoint === 'a' ? point : pixels.a;
  const b = endpoint === 'b' ? point : pixels.b;
  return stringFromPixels({
    ...string,
    a,
    b,
    stageWidth,
    stageHeight,
    createdAt: string.createdAt,
  });
}
