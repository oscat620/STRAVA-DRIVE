import { Alert, Linking, Platform } from 'react-native';

import type { Trip, TripPoint } from './trips';

const fmt = (p: TripPoint) => `${p.latitude.toFixed(6)},${p.longitude.toFixed(6)}`;

// Elige hasta 8 puntos intermedios repartidos por la ruta, para que el navegador siga el mismo camino.
function waypoints(points: TripPoint[], max = 8): TripPoint[] {
  if (points.length <= 2) return [];
  const inner = points.slice(1, -1);
  const step = Math.max(1, Math.floor(inner.length / (max + 1)));
  const picked: TripPoint[] = [];
  for (let i = step; i < inner.length && picked.length < max; i += step) picked.push(inner[i]);
  return picked;
}

function googleUrl(trip: Trip) {
  const pts = trip.points;
  const wps = waypoints(pts).map(fmt).join('|');
  return (
    `https://www.google.com/maps/dir/?api=1&travelmode=driving` +
    `&origin=${fmt(pts[0])}&destination=${fmt(pts[pts.length - 1])}` +
    (wps ? `&waypoints=${encodeURIComponent(wps)}` : '')
  );
}

function appleUrl(trip: Trip) {
  const pts = trip.points;
  return `https://maps.apple.com/?saddr=${fmt(pts[0])}&daddr=${fmt(pts[pts.length - 1])}&dirflg=d`;
}

// "Repetir": abre el navegador del móvil con la misma salida y llegada.
export function repeatTrip(trip: Trip) {
  if (trip.points.length < 2) return;
  if (Platform.OS !== 'ios') {
    Linking.openURL(googleUrl(trip));
    return;
  }
  Alert.alert('Repetir trayecto', '¿Con qué app quieres que te guíe?', [
    {
      text: 'Google Maps (sigue la misma ruta)',
      onPress: () => Linking.openURL(googleUrl(trip)),
    },
    { text: 'Apple Maps (misma salida y llegada)', onPress: () => Linking.openURL(appleUrl(trip)) },
    { text: 'Cancelar', style: 'cancel' },
  ]);
}
