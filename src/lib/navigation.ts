import { MAPBOX_TOKEN } from '@/constants/mapbox';

export type LatLng = { latitude: number; longitude: number };

export type NavStep = {
  instruction: string; // texto de la maniobra, ej. "Gira a la derecha en Calle Mayor"
  type: string; // tipo de maniobra (turn, roundabout, arrive...)
  modifier?: string; // left, right, straight...
  name: string; // nombre de la calle
  distanceM: number;
  durationS: number;
  geometry: LatLng[];
  voice: { distanceAlongGeometry: number; announcement: string }[];
  banners: { distanceAlongGeometry: number; text: string; type?: string; modifier?: string }[];
};

export type NavRoute = {
  geometry: LatLng[];
  distanceM: number;
  durationS: number;
  steps: NavStep[];
};

const R = 6371000;
const toRad = (d: number) => (d * Math.PI) / 180;

export function haversine(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Rumbo (0 = norte, 90 = este) de a hacia b, para girar el mapa en la dirección de la marcha.
export function bearing(a: LatLng, b: LatLng): number {
  const y = Math.sin(toRad(b.longitude - a.longitude)) * Math.cos(toRad(b.latitude));
  const x =
    Math.cos(toRad(a.latitude)) * Math.sin(toRad(b.latitude)) -
    Math.sin(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.cos(toRad(b.longitude - a.longitude));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// Proyecta un punto sobre un tramo recto y devuelve la distancia y la fracción del tramo (0..1).
function projectOnSegment(p: LatLng, a: LatLng, b: LatLng) {
  // Aproximación plana: suficiente para distancias cortas.
  const kx = Math.cos(toRad(p.latitude)) * 111320;
  const ky = 110540;
  const ax = a.longitude * kx, ay = a.latitude * ky;
  const bx = b.longitude * kx, by = b.latitude * ky;
  const px = p.longitude * kx, py = p.latitude * ky;
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  const cx = ax + t * dx, cy = ay + t * dy;
  return { dist: Math.hypot(px - cx, py - cy), t };
}

// Dónde estás respecto a una línea: distancia a ella y metros que quedan hasta su final.
export function locateOnLine(p: LatLng, line: LatLng[]) {
  if (line.length < 2) {
    const d = line.length ? haversine(p, line[0]) : Infinity;
    return { offM: d, remainingM: 0 };
  }
  let best = { dist: Infinity, seg: 0, t: 0 };
  for (let i = 0; i < line.length - 1; i++) {
    const r = projectOnSegment(p, line[i], line[i + 1]);
    if (r.dist < best.dist) best = { dist: r.dist, seg: i, t: r.t };
  }
  let remaining = haversine(line[best.seg], line[best.seg + 1]) * (1 - best.t);
  for (let i = best.seg + 1; i < line.length - 1; i++) remaining += haversine(line[i], line[i + 1]);
  return { offM: best.dist, remainingM: remaining };
}

const toLatLng = (c: [number, number]): LatLng => ({ latitude: c[1], longitude: c[0] });

// Pide a Mapbox la ruta en coche (con tráfico) desde "from", pasando por "via", hasta "to".
export async function fetchRoute(from: LatLng, to: LatLng, via: LatLng[] = []): Promise<NavRoute> {
  if (!MAPBOX_TOKEN) throw new Error('sin-token');
  const pts = [from, ...via.slice(0, 23), to]
    .map((p) => `${p.longitude.toFixed(6)},${p.latitude.toFixed(6)}`)
    .join(';');
  const params = new URLSearchParams({
    access_token: MAPBOX_TOKEN,
    steps: 'true',
    voice_instructions: 'true',
    banner_instructions: 'true',
    voice_units: 'metric',
    language: 'es',
    geometries: 'geojson',
    overview: 'full',
  });
  const res = await fetch(
    `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${pts}?${params}`,
  );
  if (res.status === 401) throw new Error('token-invalido');
  if (!res.ok) throw new Error(`http-${res.status}`);
  const json = await res.json();
  const r = json.routes?.[0];
  if (!r) throw new Error('sin-ruta');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const steps: NavStep[] = r.legs.flatMap((leg: any) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    leg.steps.map((s: any) => ({
      instruction: s.maneuver?.instruction ?? '',
      type: s.maneuver?.type ?? '',
      modifier: s.maneuver?.modifier,
      name: s.name ?? '',
      distanceM: s.distance ?? 0,
      durationS: s.duration ?? 0,
      geometry: (s.geometry?.coordinates ?? []).map(toLatLng),
      voice: (s.voiceInstructions ?? []).map(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (v: any) => ({ distanceAlongGeometry: v.distanceAlongGeometry, announcement: v.announcement }),
      ),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      banners: (s.bannerInstructions ?? []).map((b: any) => ({
        distanceAlongGeometry: b.distanceAlongGeometry,
        text: b.primary?.text ?? '',
        type: b.primary?.type,
        modifier: b.primary?.modifier,
      })),
    })),
  );
  return {
    geometry: (r.geometry?.coordinates ?? []).map(toLatLng),
    distanceM: r.distance ?? 0,
    durationS: r.duration ?? 0,
    steps,
  };
}

// Flecha para el cartel según el tipo de maniobra.
export function maneuverArrow(type?: string, modifier?: string): string {
  if (type === 'arrive') return '🏁';
  if (type === 'roundabout' || type === 'rotary') return '⟳';
  switch (modifier) {
    case 'left':
    case 'sharp left':
      return '⬅️';
    case 'slight left':
      return '↖️';
    case 'right':
    case 'sharp right':
      return '➡️';
    case 'slight right':
      return '↗️';
    case 'uturn':
      return '↩️';
    default:
      return '⬆️';
  }
}

export function formatDistance(m: number) {
  if (m >= 1000) return `${(m / 1000).toFixed(1).replace('.', ',')} km`;
  if (m >= 100) return `${Math.round(m / 50) * 50} m`;
  return `${Math.max(0, Math.round(m / 10) * 10)} m`;
}
