// Llave pública de Mapbox (empieza por "pk."). Mapbox calcula las rutas del guiado.
// Es una llave pensada para ir dentro de la app; no da acceso a tu cuenta.
export const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '';
