import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Car } from '@/lib/cars';
import { computeStats, saveTrip, type Trip, type TripPoint } from '@/lib/trips';

// Ignoramos lecturas GPS poco precisas (más de 30 m de error) para que la ruta no "salte".
const MAX_ACCURACY_M = 30;

// Graba la ruta mientras la app está abierta.
// (Grabar con la pantalla apagada llegará con la versión propia de la app.)
export function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [points, setPoints] = useState<TripPoint[]>([]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState<string | null>(null);
  const subscription = useRef<Location.LocationSubscription | null>(null);
  const pointsRef = useRef<TripPoint[]>([]);

  // Reloj para que el tiempo avance en pantalla cada segundo.
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  useEffect(() => () => subscription.current?.remove(), []);

  const start = useCallback(async () => {
    setError(null);
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setError('Necesito permiso de ubicación para grabar tu ruta. Actívalo en Ajustes.');
      return;
    }
    pointsRef.current = [];
    setPoints([]);
    const t0 = Date.now();
    setStartedAt(t0);
    setNow(t0);
    setRecording(true);
    subscription.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        distanceInterval: 5,
        timeInterval: 1000,
      },
      (loc) => {
        const acc = loc.coords.accuracy;
        if (acc != null && acc > MAX_ACCURACY_M) return;
        const speed = loc.coords.speed;
        const point: TripPoint = {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          timestamp: loc.timestamp,
          speedKmh: speed != null && speed >= 0 ? speed * 3.6 : null,
          altitudeM: loc.coords.altitude,
        };
        pointsRef.current = [...pointsRef.current, point];
        setPoints(pointsRef.current);
      },
    );
  }, []);

  // Para la grabación y guarda el trayecto. Devuelve el trayecto (o nada si no hubo ruta).
  const stop = useCallback(async (car: Car | null): Promise<Trip | null> => {
    subscription.current?.remove();
    subscription.current = null;
    setRecording(false);
    const pts = pointsRef.current;
    if (!startedAt || pts.length < 2) return null;
    const endedAt = Date.now();
    const trip: Trip = {
      id: String(startedAt),
      startedAt,
      endedAt,
      points: pts,
      ...computeStats(pts, startedAt, endedAt),
      carId: car?.id ?? null,
      carName: car?.name ?? null,
    };
    await saveTrip(trip);
    return trip;
  }, [startedAt]);

  const live = computeStats(points, startedAt ?? now, recording ? now : (startedAt ?? now));
  const currentKmh = points.at(-1)?.speedKmh ?? 0;

  return { recording, points, live, currentKmh, error, start, stop };
}
