import { copyFileSync, mkdirSync, readdirSync, statSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

const sourceDir = join(projectRoot, 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const targetDir = join(projectRoot, 'public', 'wasm');
const modelSource = join(projectRoot, 'hand_landmarker.task');
const modelDir = join(projectRoot, 'public', 'models');
const modelTarget = join(modelDir, 'hand_landmarker.task');

function copyDirectory(source, target) {
  mkdirSync(target, { recursive: true });

  for (const entry of readdirSync(source)) {
    const sourcePath = join(source, entry);
    const targetPath = join(target, entry);

    if (statSync(sourcePath).isDirectory()) {
      copyDirectory(sourcePath, targetPath);
    } else {
      copyFileSync(sourcePath, targetPath);
    }
  }
}

console.log('Copying MediaPipe WASM files and hand model...');
copyDirectory(sourceDir, targetDir);
mkdirSync(modelDir, { recursive: true });
copyFileSync(modelSource, modelTarget);
console.log('MediaPipe runtime files and hand model copied successfully.');
