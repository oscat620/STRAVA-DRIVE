import * as Location from 'expo-location';
import { Alert, Linking, Platform } from 'react-native';

export type Place = { latitude: number; longitude: number; label: string; detail: string };

// Busca una dirección o un sitio con el buscador del propio móvil (gratis, sin claves).
export async function searchPlaces(query: string): Promise<Place[]> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new Error('permiso');
  const results = (await Location.geocodeAsync(query)).slice(0, 5);
  return Promise.all(
    results.map(async (r) => {
      let label = query;
      let detail = '';
      try {
        const [a] = await Location.reverseGeocodeAsync(r);
        if (a) {
          label = a.name || [a.street, a.streetNumber].filter(Boolean).join(' ') || query;
          detail = [a.postalCode, a.city, a.region, a.country].filter(Boolean).join(', ');
        }
      } catch {
        // Si no sabemos el nombre, mostramos lo que escribiste.
      }
      return { latitude: r.latitude, longitude: r.longitude, label, detail };
    }),
  );
}

// "Ir": abre Apple Maps o Google Maps para que te guíe hasta el destino.
export function navigateTo(place: Place) {
  const ll = `${place.latitude},${place.longitude}`;
  const google = `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${ll}`;
  const apple = `https://maps.apple.com/?daddr=${ll}&dirflg=d`;
  if (Platform.OS !== 'ios') {
    Linking.openURL(google);
    return;
  }
  Alert.alert('Ir a ' + place.label, '¿Con qué app quieres que te guíe?', [
    { text: 'Apple Maps', onPress: () => Linking.openURL(apple) },
    { text: 'Google Maps', onPress: () => Linking.openURL(google) },
    { text: 'Cancelar', style: 'cancel' },
  ]);
}
