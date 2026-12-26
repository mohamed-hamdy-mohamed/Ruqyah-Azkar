import { useCallback, useEffect, useRef, useState } from 'react';
import { useIsFocused } from 'expo-router';
import * as Location from 'expo-location';
import { distanceKm, qiblaBearing, shortestDelta } from './math';

export type QiblaStatus = 'loading' | 'denied' | 'ready' | 'error';

const SMOOTHING = 0.2;
const ALIGNED_DEG = 3;

function headingFrom(reading: Location.LocationHeadingObject): number {
  return reading.trueHeading >= 0 ? reading.trueHeading : reading.magHeading;
}

function smoothHeading(previous: number | null, next: number): number {
  if (previous == null) return next;
  return previous + SMOOTHING * shortestDelta(previous, next);
}

export function useQibla() {
  const isFocused = useIsFocused();
  const [status, setStatus] = useState<QiblaStatus>('loading');
  const [bearing, setBearing] = useState(0);
  const [distance, setDistance] = useState(0);
  const [heading, setHeading] = useState(0);
  const [accuracy, setAccuracy] = useState(0);
  const [retryToken, setRetryToken] = useState(0);
  const smoothedRef = useRef<number | null>(null);

  const retry = useCallback(() => {
    setStatus('loading');
    setRetryToken((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!isFocused) return;

    let cancelled = false;
    let headingSub: Location.LocationSubscription | null = null;

    const applyPosition = (coords: Location.LocationObjectCoords) => {
      setBearing(qiblaBearing(coords.latitude, coords.longitude));
      setDistance(distanceKm(coords.latitude, coords.longitude));
    };

    const start = async () => {
      setStatus('loading');
      smoothedRef.current = null;
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        if (cancelled) return;
        if (permission.status !== 'granted') {
          setStatus('denied');
          return;
        }

        let hasPosition = false;
        const lastKnown = await Location.getLastKnownPositionAsync();
        if (cancelled) return;
        if (lastKnown) {
          applyPosition(lastKnown.coords);
          hasPosition = true;
        }

        try {
          const current = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          if (cancelled) return;
          applyPosition(current.coords);
          hasPosition = true;
        } catch (error) {
          if (!hasPosition) throw error;
        }

        headingSub = await Location.watchHeadingAsync((reading) => {
          if (cancelled) return;
          const raw = headingFrom(reading);
          const smoothed = smoothHeading(smoothedRef.current, raw);
          smoothedRef.current = smoothed;
          setHeading(smoothed);
          setAccuracy(reading.accuracy);
        });
        if (cancelled) {
          headingSub.remove();
          headingSub = null;
          return;
        }

        setStatus('ready');
      } catch {
        if (!cancelled) setStatus('error');
      }
    };

    void start();

    return () => {
      cancelled = true;
      headingSub?.remove();
      headingSub = null;
    };
  }, [isFocused, retryToken]);

  const aligned = status === 'ready' && Math.abs(shortestDelta(heading, bearing)) <= ALIGNED_DEG;

  return {
    status,
    bearing,
    distanceKm: distance,
    heading,
    accuracy,
    aligned,
    retry,
  };
}
