// AirStrings Configuration
// All tunable parameters in one place

export const config = {
  // Camera settings
  camera: {
    idealWidth: 1280,
    idealHeight: 720,
  },

  // Canvas settings
  canvas: {
    dimOpacity: 0.7, // Video feed opacity (0.7 = slightly dimmed)
  },

  tracking: {
    maxHands: 2,
    minHandDetectionConfidence: 0.6,
    minHandPresenceConfidence: 0.6,
    minTrackingConfidence: 0.5,
    missingHandGraceMs: 300,
    debugRefreshMs: 250,
    fingertipRadius: 6,
    oneEuro: {
      minCutoff: 1.0,
      beta: 0.01,
      derivativeCutoff: 1.0,
    },
  },

  gestures: {
    pinchStartRatio: 0.25,
    pinchEndRatio: 0.4,
    pinchStableFrames: 3,
  },

  strings: {
    minimumLengthRatio: 0.08,
    maximumLengthRatio: 0.75,
    maximumCount: 24,
    noteBands: 10,
    grabRadiusRatio: 0.04,
    endpointRadius: 4,
    trashWidthRatio: 0.22,
    trashHeightRatio: 0.11,
    rockHornsDeleteHoldMs: 900,
    rockHornsDeleteRadiusRatio: 0.07,
  },

  collision: {
    minimumSpeed: 150,
    cooldownMs: 150,
    hitRadiusPx: 10,
    minimumNormalMotionPx: 4,
  },

  vibration: {
    frequencyHz: 12,
    decaySeconds: 0.4,
    lifetimeSeconds: 1.5,
    minAmplitude: 6,
    maxAmplitude: 24,
    speedForMaxAmplitude: 1200,
    points: 30,
  },

  audio: {
    voiceCount: 16,
    attackNoise: 1,
    dampening: 4000,
    resonance: 0.95,
    release: 1,
    reverbDecay: 1.4,
    reverbPreDelay: 0.02,
    reverbWet: 0.22,
    limiterDb: -1,
  },

  animation: {
    appearMs: 220,
    deleteMs: 200,
  },
};
