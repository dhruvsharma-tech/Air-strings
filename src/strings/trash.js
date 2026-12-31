import { config } from '../config.js';

export function trashBounds(stageWidth, stageHeight) {
  const width = stageWidth * config.strings.trashWidthRatio;
  const height = stageHeight * config.strings.trashHeightRatio;
  return {
    x: (stageWidth - width) / 2,
    y: stageHeight - height,
    width,
    height,
  };
}

export function pointInsideTrash(point, stageWidth, stageHeight) {
  const bounds = trashBounds(stageWidth, stageHeight);
  return point.x >= bounds.x
    && point.x <= bounds.x + bounds.width
    && point.y >= bounds.y
    && point.y <= bounds.y + bounds.height;
}
