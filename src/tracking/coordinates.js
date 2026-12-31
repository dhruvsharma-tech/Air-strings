/**
 * Convert normalized video coordinates to mirrored stage coordinates.
 *
 * Video uses "cover" scaling (fills the container, may crop).
 * Normalized video coords are [0,1] x [0,1] where (0,0) is top-left.
 * Stage coordinates are also [0,1] x [0,1], mirrored horizontally.
 *
 * @param {number} videoNormX - Normalized X from video (0 to 1)
 * @param {number} videoNormY - Normalized Y from video (0 to 1)
 * @param {number} videoWidth - Actual video width in pixels
 * @param {number} videoHeight - Actual video height in pixels
 * @param {number} stageWidth - Stage (canvas/container) width in pixels
 * @param {number} stageHeight - Stage (canvas/container) height in pixels
 * @returns {{ x: number, y: number }} Stage coordinates (0 to 1), mirrored X
 */
export function videoToStage(
  videoNormX,
  videoNormY,
  videoWidth,
  videoHeight,
  stageWidth,
  stageHeight
) {
  const videoAspect = videoWidth / videoHeight;
  const stageAspect = stageWidth / stageHeight;

  let scale, offsetX, offsetY;

  if (stageAspect > videoAspect) {
    // Stage is wider: scale by width, crop top/bottom
    scale = stageWidth / videoWidth;
    offsetX = 0;
    offsetY = (stageHeight - videoHeight * scale) / 2;
  } else {
    // Stage is taller: scale by height, crop left/right
    scale = stageHeight / videoHeight;
    offsetX = (stageWidth - videoWidth * scale) / 2;
    offsetY = 0;
  }

  // Convert normalized video coords to scaled pixel coords
  const videoPixelX = videoNormX * videoWidth;
  const videoPixelY = videoNormY * videoHeight;

  // Apply scale and offset
  const stagePixelX = videoPixelX * scale + offsetX;
  const stagePixelY = videoPixelY * scale + offsetY;

  // Normalize to [0, 1] and mirror X
  const stageX = 1 - stagePixelX / stageWidth; // Mirror
  const stageY = stagePixelY / stageHeight;

  return { x: stageX, y: stageY };
}
