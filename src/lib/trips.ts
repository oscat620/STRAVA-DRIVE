import AsyncStorage from '@react-native-async-storage/async-storage';

// Un punto GPS de la ruta: dónde estabas, cuándo y a qué velocidad.
export type TripPoint = {
  latitude: number;
  longitude: number;
  timestamp: number; // milisegundos
  speedKmh: number | null;
  altitudeM?: number | null; // metros sobre el nivel del mar (aprox.)
};

// Un trayecto guardado.
export type Trip = {
  id: string;
  startedAt: number;
  endedAt: number;
  points: TripPoint[];
  distanceM: number;
  durationS: number;
  avgKmh: number;
  maxKmh: number;
  carId?: string | null;
  carName?: string | null; // nombre del coche en el momento de grabar
};

const STORAGE_KEY = 'trips.v1';

// Distancia en metros entre dos puntos del mapa (fórmula del "haversine").
export function distanceBetween(a: TripPoint, b: TripPoint): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function computeStats(points: TripPoint[], startedAt: number, endedAt: number) {
  let distanceM = 0;
  let maxKmh = 0;
  for (let i = 0; i < points.length; i++) {
    if (i > 0) distanceM += distanceBetween(points[i - 1], points[i]);
    const s = points[i].speedKmh;
    if (s != null && s > maxKmh) maxKmh = s;
  }
  const durationS = Math.max(0, Math.round((endedAt - startedAt) / 1000));
  const avgKmh = durationS > 0 ? distanceM / 1000 / (durationS / 3600) : 0;
  return { distanceM, durationS, avgKmh, maxKmh };
}

// Altitud: subida acumulada, altura mínima y máxima.
// Solo contamos cambios de más de 3 m para no sumar el "ruido" del GPS.
export function computeElevation(points: TripPoint[]) {
  const alts = points.map((p) => p.altitudeM).filter((a): a is number => a != null);
  if (alts.length < 2) return null;
  let gainM = 0;
  let ref = alts[0];
  for (const a of alts) {
    if (a - ref > 3) {
      gainM += a - ref;
      ref = a;
    } else if (ref - a > 3) {
      ref = a;
    }
  }
  return { gainM, minM: Math.min(...alts), maxM: Math.max(...alts) };
}

export async function loadTrips(): Promise<Trip[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const trips = JSON.parse(raw) as Trip[];
    return trips.sort((a, b) => b.startedAt - a.startedAt);
  } catch {
    return [];
  }
}

export async function getTrip(id: string): Promise<Trip | undefined> {
  return (await loadTrips()).find((t) => t.id === id);
}

export async function saveTrip(trip: Trip): Promise<void> {
  const trips = await loadTrips();
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([trip, ...trips]));
}

export async function deleteTrip(id: string): Promise<void> {
  const trips = await loadTrips();
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trips.filter((t) => t.id !== id)));
}

// Textos bonitos para mostrar en pantalla.
export function formatKm(m: number) {
  return `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}

export function formatDuration(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatKmh(v: number) {
  return `${Math.round(v)} km/h`;
}

export function formatDate(ms: number) {
  return new Date(ms).toLocaleString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
