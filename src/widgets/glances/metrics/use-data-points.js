import { useCallback, useState } from "react";

export default function useDataPoints(pointsLimit, initialPoint, policy = null) {
  const [dataPoints, setDataPoints] = useState(() => (policy ? [] : new Array(pointsLimit).fill(initialPoint)));

  const sample = policy?.sample;
  const seconds = policy?.seconds;
  const addDataPoint = useCallback(
    (dataPoint) => {
      setDataPoints((currentDataPoints) => {
        if (pointsLimit <= 0) return [];
        if (sample && seconds) {
          const at = Date.now();
          const last = currentDataPoints.at(-1)?.at;
          if (Number.isFinite(last) && at - last < sample * 0.9) return currentDataPoints;
          return [...currentDataPoints.filter((point) => point.at >= at - seconds * 1000), { ...dataPoint, at }].slice(
            -pointsLimit,
          );
        }
        return [...currentDataPoints, dataPoint].slice(-pointsLimit);
      });
    },
    [pointsLimit, sample, seconds],
  );

  return [
    policy ? dataPoints.filter((point) => Number.isFinite(point.at)).slice(-pointsLimit) : dataPoints,
    addDataPoint,
  ];
}
