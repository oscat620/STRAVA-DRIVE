import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';

import {
  fetchRoute,
  haversine,
  locateOnLine,
  type LatLng,
  type NavRoute,
} from '@/lib/navigation';

const OFF_ROUTE_M = 50; // si te alejas más de 50 m de la ruta, recalculamos
const REROUTE_EVERY_MS = 10000; // como mucho un recálculo cada 10 s
const ARRIVED_M = 30;

export type NavState = {
  status: 'cargando' | 'guiando' | 'recalculando' | 'llegado' | 'error';
  error: string | null;
  route: NavRoute | null;
  banner: { text: string; type?: string; modifier?: string; distanceM: number } | null;
  remainingM: number;
  remainingS: number;
};

function errorText(e: unknown) {
  const msg = e instanceof Error ? e.message : '';
  if (msg === 'sin-token') return 'Falta la llave de Mapbox. Pídesela a Claude.';
  if (msg === 'token-invalido') return 'La llave de Mapbox no es válida.';
  if (msg === 'sin-ruta') return 'No he encontrado una ruta en coche hasta ese destino.';
  return 'No he podido calcular la ruta. Revisa tu conexión a internet.';
}

// Guiado paso a paso: pide la ruta, sigue tu posición, habla y recalcula si te sales.
export function useNavigation(
  position: LatLng | null,
  destination: LatLng,
  via: LatLng[],
  muted: boolean,
) {
  const [state, setState] = useState<NavState>({
    status: 'cargando',
    error: null,
    route: null,
    banner: null,
    remainingM: 0,
    remainingS: 0,
  });
  const route = useRef<NavRoute | null>(null);
  const stepIndex = useRef(0);
  const spoken = useRef(new Set<string>());
  const version = useRef(0);
  const loading = useRef(false);
  const lastFetch = useRef(0);
  const offCount = useRef(0);
  const viaLeft = useRef<LatLng[]>(via);
  const arrived = useRef(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const say = (text: string) => {
    if (mutedRef.current || !text) return;
    Speech.stop();
    Speech.speak(text, { language: 'es-ES' });
  };

  useEffect(() => () => void Speech.stop(), []);

  useEffect(() => {
    if (!position || arrived.current) return;

    // Puntos intermedios (al repetir un trayecto) que ya has pasado: los quitamos.
    viaLeft.current = viaLeft.current.filter((v) => haversine(position, v) > 60);

    const load = async (isReroute: boolean) => {
      if (loading.current) return;
      loading.current = true;
      lastFetch.current = Date.now();
      if (isReroute) setState((s) => ({ ...s, status: 'recalculando' }));
      try {
        const r = await fetchRoute(position, destination, viaLeft.current);
        route.current = r;
        stepIndex.current = 0;
        spoken.current = new Set();
        version.current += 1;
        offCount.current = 0;
        if (isReroute) say('Recalculando la ruta.');
        setState((s) => ({ ...s, status: 'guiando', error: null, route: r }));
      } catch (e) {
        setState((s) => ({ ...s, status: route.current ? 'guiando' : 'error', error: errorText(e) }));
      } finally {
        loading.current = false;
      }
    };

    const r = route.current;
    if (!r) {
      if (!loading.current && Date.now() - lastFetch.current > 5000) load(false);
      return;
    }

    // ¿Has llegado?
    if (haversine(position, destination) < ARRIVED_M && viaLeft.current.length === 0) {
      arrived.current = true;
      say('Has llegado a tu destino.');
      setState((s) => ({ ...s, status: 'llegado', banner: null, remainingM: 0, remainingS: 0 }));
      return;
    }

    // ¿Te has salido de la ruta?
    const onRoute = locateOnLine(position, r.geometry);
    if (onRoute.offM > OFF_ROUTE_M) {
      offCount.current += 1;
      if (offCount.current >= 2 && Date.now() - lastFetch.current > REROUTE_EVERY_MS) {
        load(true);
      }
    } else {
      offCount.current = 0;
    }

    // Avanzamos de paso cuando terminas el tramo actual.
    let i = stepIndex.current;
    let loc = locateOnLine(position, r.steps[i].geometry);
    while (i < r.steps.length - 1) {
      const next = locateOnLine(position, r.steps[i + 1].geometry);
      if (loc.remainingM < 15 || next.offM + 10 < loc.offM) {
        i += 1;
        loc = next;
      } else break;
    }
    stepIndex.current = i;
    const step = r.steps[i];

    // Voz: decimos la indicación que toca según los metros que quedan.
    const due = step.voice
      .map((v, k) => ({ ...v, key: `${version.current}-${i}-${k}` }))
      .filter((v) => v.distanceAlongGeometry >= loc.remainingM && !spoken.current.has(v.key));
    if (due.length > 0) {
      due.forEach((v) => spoken.current.add(v.key));
      const latest = due.reduce((a, b) => (b.distanceAlongGeometry < a.distanceAlongGeometry ? b : a));
      say(latest.announcement);
    }

    // Cartel: la próxima maniobra y cuánto falta para ella.
    const banners = step.banners.filter((b) => b.distanceAlongGeometry >= loc.remainingM);
    const b =
      banners.length > 0
        ? banners.reduce((x, y) => (y.distanceAlongGeometry < x.distanceAlongGeometry ? y : x))
        : step.banners[0];
    const restSteps = r.steps.slice(i + 1).reduce((sum, s) => sum + s.distanceM, 0);
    const remainingM = loc.remainingM + restSteps;
    const remainingS = r.distanceM > 0 ? (r.durationS * remainingM) / r.distanceM : 0;

    setState((s) => ({
      ...s,
      status: s.status === 'recalculando' ? s.status : 'guiando',
      banner: b
        ? { text: b.text, type: b.type, modifier: b.modifier, distanceM: loc.remainingM }
        : { text: step.instruction, distanceM: loc.remainingM },
      remainingM,
      remainingS,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position?.latitude, position?.longitude]);

  return state;
}
