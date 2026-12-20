import * as Location from 'expo-location';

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
