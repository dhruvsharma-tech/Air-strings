export function pointDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function isFist(landmarks) {
  if (!landmarks || landmarks.length < 21) return false;
  const wrist = landmarks[0];
  const fingerPairs = [
    [8, 6],
    [12, 10],
    [16, 14],
    [20, 18],
  ];

  return fingerPairs.every(([tipIndex, pipIndex]) => (
    pointDistance(landmarks[tipIndex], wrist) < pointDistance(landmarks[pipIndex], wrist)
  ));
}

export function handSize(landmarks) {
  if (!landmarks || landmarks.length <= 9) return 0;
  return pointDistance(landmarks[0], landmarks[9]);
}

export function palmCenter(landmarks) {
  const indices = [0, 5, 9, 13, 17];
  const sum = indices.reduce((point, index) => ({
    x: point.x + landmarks[index].x,
    y: point.y + landmarks[index].y,
  }), { x: 0, y: 0 });

  return { x: sum.x / indices.length, y: sum.y / indices.length };
}
