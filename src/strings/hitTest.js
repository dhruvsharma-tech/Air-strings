import { stringPixels } from './store.js';

export function pointToSegmentDistance(point, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(point.x - a.x, point.y - a.y);
  const ratio = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared));
  const closest = { x: a.x + ratio * dx, y: a.y + ratio * dy };
  return Math.hypot(point.x - closest.x, point.y - closest.y);
}

export function hitTestStrings(strings, point, stageWidth, stageHeight, grabRadius, reservedIds = new Set()) {
  let endpointHit = null;
  let endpointDistance = Infinity;
  const available = strings.filter(string => !reservedIds.has(string.id));

  for (const string of available) {
    const pixels = stringPixels(string, stageWidth, stageHeight);
    for (const endpoint of ['a', 'b']) {
      const distance = Math.hypot(point.x - pixels[endpoint].x, point.y - pixels[endpoint].y);
      if (distance <= grabRadius && distance < endpointDistance) {
        endpointDistance = distance;
        endpointHit = { string, kind: 'endpoint', endpoint, point: pixels[endpoint] };
      }
    }
  }
  if (endpointHit) return endpointHit;

  let middleHit = null;
  let middleDistance = Infinity;
  for (const string of available) {
    const pixels = stringPixels(string, stageWidth, stageHeight);
    const distance = pointToSegmentDistance(point, pixels.a, pixels.b);
    if (distance <= grabRadius && distance < middleDistance) {
      middleDistance = distance;
      middleHit = { string, kind: 'middle', point: { ...point } };
    }
  }
  return middleHit;
}
