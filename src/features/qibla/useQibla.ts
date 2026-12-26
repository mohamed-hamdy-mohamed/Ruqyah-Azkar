import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useIsFocused } from 'expo-router';
import * as Location from 'expo-location';
import { Accelerometer, Magnetometer } from 'expo-sensors';
import { useSettingsStore } from '@/features/settings/store';
import { distanceKm, normalize, qiblaBearing, shortestDelta } from './math';

export type QiblaStatus = 'loading' | 'denied' | 'ready' | 'error';

const SMOOTHING = 0.2;
const ALIGNED_DEG = 3;
const SENSOR_INTERVAL_MS = 50;
// Expo reports accelerometer values with opposite signs on Android vs iOS.
const ACCEL_SIGN = Platform.OS === 'android' ? 1 : -1;
// App is locked to portrait, so no screen-rotation compensation is needed.

type Vec3 = { x: number; y: number; z: number };

function headingFrom(reading: Location.LocationHeadingObject): number {
  return reading.trueHeading >= 0 ? reading.trueHeading : reading.magHeading;
}

function smoothHeading(previous: number | null, next: number): number {
  if (previous == null) return next;
  return previous + SMOOTHING * shortestDelta(previous, next);
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function normalizeVec(v: Vec3): Vec3 | null {
  const mag = Math.hypot(v.x, v.y, v.z);
  if (mag < 1e-6) return null;
  return { x: v.x / mag, y: v.y / mag, z: v.z / mag };
}

function tiltCompensatedHeading(accel: Vec3, mag: Vec3): number | null {
  const a = normalizeVec({
    x: ACCEL_SIGN * accel.x,
    y: ACCEL_SIGN * accel.y,
    z: ACCEL_SIGN * accel.z,
  });
  const m = normalizeVec(mag);
  if (!a || !m) return null;
  const east = normalizeVec(cross(m, a));
  if (!east) return null;
  const north = normalizeVec(cross(a, east));
  if (!north) return null;
  return normalize((Math.atan2(east.y, north.y) * 180) / Math.PI);
}

export function useQibla() {
  const isFocused = useIsFocused();
  const headingSource = useSettingsStore((s) => s.qiblaHeadingSource);
  const [status, setStatus] = useState<QiblaStatus>('loading');
  const [bearing, setBearing] = useState(0);
  const [distance, setDistance] = useState(0);
  const [heading, setHeading] = useState(0);
  const [accuracy, setAccuracy] = useState(0);
  const [magHeading, setMagHeading] = useState(0);
  const [trueHeading, setTrueHeading] = useState(-1);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const smoothedRef = useRef<number | null>(null);
  const trueHeadingRef = useRef(-1);
  const magHeadingRef = useRef(0);

  const retry = useCallback(() => {
    setStatus('loading');
    setRetryToken((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!isFocused) return;

    let cancelled = false;
    let headingSub: Location.LocationSubscription | null = null;
    let accelSub: { remove: () => void } | null = null;
    let magSub: { remove: () => void } | null = null;
    let lastAccel: Vec3 | null = null;
    let lastMag: Vec3 | null = null;

    const applyPosition = (coords: Location.LocationObjectCoords) => {
      setBearing(qiblaBearing(coords.latitude, coords.longitude));
      setDistance(distanceKm(coords.latitude, coords.longitude));
      setLatitude(coords.latitude);
      setLongitude(coords.longitude);
    };

    const applySmoothed = (raw: number) => {
      const smoothed = smoothHeading(smoothedRef.current, raw);
      smoothedRef.current = smoothed;
      setHeading(smoothed);
    };

    const applySensorHeading = () => {
      if (!lastAccel || !lastMag) return;
      const magnetic = tiltCompensatedHeading(lastAccel, lastMag);
      if (magnetic == null) return;
      const declination =
        trueHeadingRef.current >= 0 ? trueHeadingRef.current - magHeadingRef.current : 0;
      applySmoothed(normalize(magnetic + declination));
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
          trueHeadingRef.current = reading.trueHeading;
          magHeadingRef.current = reading.magHeading;
          setTrueHeading(reading.trueHeading);
          setMagHeading(reading.magHeading);
          setAccuracy(reading.accuracy);
          if (headingSource === 'location') {
            applySmoothed(headingFrom(reading));
          }
        });
        if (cancelled) {
          headingSub.remove();
          headingSub = null;
          return;
        }

        if (headingSource === 'sensors') {
          if (cancelled) return;
          Accelerometer.setUpdateInterval(SENSOR_INTERVAL_MS);
          Magnetometer.setUpdateInterval(SENSOR_INTERVAL_MS);
          accelSub = Accelerometer.addListener((reading) => {
            if (cancelled) return;
            lastAccel = { x: reading.x, y: reading.y, z: reading.z };
            applySensorHeading();
          });
          magSub = Magnetometer.addListener((reading) => {
            if (cancelled) return;
            lastMag = { x: reading.x, y: reading.y, z: reading.z };
            applySensorHeading();
          });
          if (cancelled) {
            accelSub.remove();
            magSub.remove();
            accelSub = null;
            magSub = null;
            return;
          }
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
      accelSub?.remove();
      accelSub = null;
      magSub?.remove();
      magSub = null;
    };
  }, [headingSource, isFocused, retryToken]);

  const aligned = status === 'ready' && Math.abs(shortestDelta(heading, bearing)) <= ALIGNED_DEG;

  return {
    status,
    bearing,
    distanceKm: distance,
    heading,
    accuracy,
    aligned,
    retry,
    headingSource,
    magHeading,
    trueHeading,
    latitude,
    longitude,
  };
}
