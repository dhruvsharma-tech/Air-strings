function smoothingAlpha(cutoff, deltaSeconds) {
  const tau = 1 / (2 * Math.PI * cutoff);
  return 1 / (1 + tau / deltaSeconds);
}

function lowPass(value, previous, alpha) {
  return alpha * value + (1 - alpha) * previous;
}

export function createOneEuroFilter({ minCutoff = 1, beta = 0.01, derivativeCutoff = 1 } = {}) {
  let lastValue = null;
  let lastTime = null;
  let filteredDerivative = 0;

  return {
    filter(value, timeSeconds) {
      if (lastValue === null || lastTime === null || timeSeconds <= lastTime) {
        lastValue = value;
        lastTime = timeSeconds;
        filteredDerivative = 0;
        return value;
      }

      const deltaSeconds = timeSeconds - lastTime;
      const derivative = (value - lastValue) / deltaSeconds;
      filteredDerivative = lowPass(
        derivative,
        filteredDerivative,
        smoothingAlpha(derivativeCutoff, deltaSeconds),
      );

      const cutoff = minCutoff + beta * Math.abs(filteredDerivative);
      const filteredValue = lowPass(value, lastValue, smoothingAlpha(cutoff, deltaSeconds));
      lastValue = filteredValue;
      lastTime = timeSeconds;
      return filteredValue;
    },

    reset() {
      lastValue = null;
      lastTime = null;
      filteredDerivative = 0;
    },
  };
}

export function createLandmarkSmoother(parameters) {
  const filtersByHand = new Map();

  return {
    update(handId, landmarks, timeSeconds) {
      let filters = filtersByHand.get(handId);
      if (!filters || filters.length !== landmarks.length) {
        filters = landmarks.map(() => [
          createOneEuroFilter(parameters),
          createOneEuroFilter(parameters),
          createOneEuroFilter(parameters),
        ]);
        filtersByHand.set(handId, filters);
      }

      return landmarks.map((landmark, index) => ({
        x: filters[index][0].filter(landmark.x, timeSeconds),
        y: filters[index][1].filter(landmark.y, timeSeconds),
        z: filters[index][2].filter(landmark.z ?? 0, timeSeconds),
      }));
    },

    resetHand(handId) {
      filtersByHand.delete(handId);
    },

    reset() {
      filtersByHand.clear();
    },
  };
}
