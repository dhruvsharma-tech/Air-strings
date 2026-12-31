import { config } from '../config.js';

function optionsFor(delegate) {
  return {
    baseOptions: {
      modelAssetPath: '/models/hand_landmarker.task',
      delegate,
    },
    runningMode: 'VIDEO',
    numHands: config.tracking.maxHands,
    minHandDetectionConfidence: config.tracking.minHandDetectionConfidence,
    minHandPresenceConfidence: config.tracking.minHandPresenceConfidence,
    minTrackingConfidence: config.tracking.minTrackingConfidence,
  };
}

export async function createHandLandmarker() {
  const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision');
  const fileset = await FilesetResolver.forVisionTasks('/wasm');

  try {
    return await HandLandmarker.createFromOptions(fileset, optionsFor('GPU'));
  } catch (gpuError) {
    try {
      return await HandLandmarker.createFromOptions(fileset, optionsFor('CPU'));
    } catch (cpuError) {
      const error = new Error('Hand tracking could not start with the GPU or CPU delegate.');
      error.cause = { gpuError, cpuError };
      throw error;
    }
  }
}
