import type { TripPoint } from './trips';

// Elige hasta "max" puntos intermedios repartidos por la ruta, para que el guiado siga el mismo camino.
export function waypoints(points: TripPoint[], max = 8): TripPoint[] {
  if (points.length <= 2) return [];
  const inner = points.slice(1, -1);
  const step = Math.max(1, Math.floor(inner.length / (max + 1)));
  const picked: TripPoint[] = [];
  for (let i = step; i < inner.length && picked.length < max; i += step) picked.push(inner[i]);
  return picked;
}
