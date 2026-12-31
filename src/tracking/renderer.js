export const FINGERTIP_INDICES = [4, 8, 12, 16, 20];

export function resizeCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const context = canvas.getContext('2d');
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { context, width: rect.width, height: rect.height };
}

export function drawFingertips(context, hands, radius) {
  context.fillStyle = '#67e8f9';
  context.strokeStyle = '#082f49';
  context.lineWidth = 2;

  for (const hand of hands) {
    for (const index of FINGERTIP_INDICES) {
      const point = hand.landmarks[index];
      if (!point) continue;

      context.beginPath();
      context.arc(point.x, point.y, radius, 0, Math.PI * 2);
      context.fill();
      context.stroke();
    }
  }
}
