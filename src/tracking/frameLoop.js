import { config } from '../config.js';

export function startFrameLoop({ video, landmarker, onResults, onFrame, onFps, onError, onResume }) {
  let running = true;
  let requestId = null;
  let lastVideoTime = -1;
  let lastTimestamp = 0;
  let fpsWindowStartedAt = performance.now();
  let frameCount = 0;
  let hidden = document.visibilityState === 'hidden';
  let detectionDurationTotal = 0;
  let detectionCount = 0;
  let renderDurationTotal = 0;

  const resetMetrics = now => {
    lastVideoTime = -1;
    fpsWindowStartedAt = now;
    frameCount = 0;
    detectionDurationTotal = 0;
    detectionCount = 0;
    renderDurationTotal = 0;
  };

  let tick;
  const handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      hidden = true;
      if (requestId !== null) cancelAnimationFrame(requestId);
      requestId = null;
      return;
    }
    if (!hidden || !running) return;

    hidden = false;
    const now = performance.now();
    resetMetrics(now);
    onResume?.();
    requestId = requestAnimationFrame(tick);
  };

  tick = () => {
    if (!running || hidden) return;

    const now = performance.now();
    try {
      if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const timestamp = Math.max(now, lastTimestamp + 0.001);
        lastTimestamp = timestamp;
        const detectionStartedAt = performance.now();
        const result = landmarker.detectForVideo(video, timestamp);
        onResults(result.landmarks, timestamp);
        detectionDurationTotal += performance.now() - detectionStartedAt;
        detectionCount += 1;
      }

      const renderStartedAt = performance.now();
      onFrame(now);
      renderDurationTotal += performance.now() - renderStartedAt;
    } catch (error) {
      running = false;
      onError?.(error);
      return;
    }

    frameCount += 1;
    const elapsed = now - fpsWindowStartedAt;
    if (elapsed >= config.tracking.debugRefreshMs) {
      onFps?.({
        fps: (frameCount * 1000) / elapsed,
        averageDetectionMs: detectionCount ? detectionDurationTotal / detectionCount : 0,
        averageRenderMs: frameCount ? renderDurationTotal / frameCount : 0,
      });
      frameCount = 0;
      detectionDurationTotal = 0;
      detectionCount = 0;
      renderDurationTotal = 0;
      fpsWindowStartedAt = now;
    }

    requestId = requestAnimationFrame(tick);
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  if (!hidden) requestId = requestAnimationFrame(tick);

  return () => {
    running = false;
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    if (requestId !== null) cancelAnimationFrame(requestId);
  };
}
