import { config } from '../config.js';
import { stringPixels } from './store.js';
import { vibrationOffset } from './vibration.js';

function pointOnString(a, b, normal, ratio, vibration, timeSeconds) {
  const offset = vibration
    ? vibrationOffset(ratio, timeSeconds, vibration.amplitude)
    : 0;
  return {
    x: a.x + (b.x - a.x) * ratio + normal.x * offset,
    y: a.y + (b.y - a.y) * ratio + normal.y * offset,
  };
}

export function drawString(context, string, stageWidth, stageHeight, timeMs, vibration = null, options = {}) {
  const pixels = stringPixels(string, stageWidth, stageHeight);
  const dx = pixels.b.x - pixels.a.x;
  const dy = pixels.b.y - pixels.a.y;
  const length = Math.hypot(dx, dy);
  if (length <= 0) return;

  const normal = { x: -dy / length, y: dx / length };
  const appearance = Math.max(0, Math.min(1, (timeMs - string.createdAt) / config.animation.appearMs));
  const opacity = (options.opacity ?? 1) * appearance;
  const activeVibration = vibration && (timeMs - vibration.startedAt) / 1000 <= config.vibration.lifetimeSeconds
    ? { ...vibration, end: pixels.b }
    : null;
  const points = activeVibration ? config.vibration.points : 2;

  context.save();
  context.globalAlpha = opacity;
  context.lineCap = 'round';
  context.strokeStyle = string.color;
  context.lineWidth = options.highlighted ? 8 : 6;
  context.globalAlpha *= activeVibration ? 0.5 : 0.24;
  context.beginPath();
  for (let index = 0; index <= points; index += 1) {
    const ratio = index / points;
    const timeSeconds = activeVibration ? (timeMs - activeVibration.startedAt) / 1000 : 0;
    const point = pointOnString(pixels.a, pixels.b, normal, ratio, activeVibration, timeSeconds);
    if (index === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  }
  context.stroke();

  context.globalAlpha = opacity;
  context.lineWidth = options.highlighted ? 2.8 : 1.8;
  context.beginPath();
  for (let index = 0; index <= points; index += 1) {
    const ratio = index / points;
    const timeSeconds = activeVibration ? (timeMs - activeVibration.startedAt) / 1000 : 0;
    const point = pointOnString(pixels.a, pixels.b, normal, ratio, activeVibration, timeSeconds);
    if (index === 0) context.moveTo(point.x, point.y);
    else context.lineTo(point.x, point.y);
  }
  context.stroke();

  context.fillStyle = '#0f172a';
  context.globalAlpha = 0.82 * opacity;
  context.beginPath();
  context.arc((pixels.a.x + pixels.b.x) / 2, (pixels.a.y + pixels.b.y) / 2, 21, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = 'white';
  context.font = '600 11px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(`${string.note} ${string.syllable}`, (pixels.a.x + pixels.b.x) / 2, (pixels.a.y + pixels.b.y) / 2);

  for (const endpoint of [pixels.a, pixels.b]) {
    context.fillStyle = string.color;
    context.globalAlpha = opacity;
    context.beginPath();
    context.arc(endpoint.x, endpoint.y, config.strings.endpointRadius, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}
