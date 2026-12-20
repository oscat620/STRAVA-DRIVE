# Strava Drive

App para grabar tus trayectos en coche y compartirlos con tus amigos. Hecha con Expo (iPhone y Android).

## Cómo abrirla en tu iPhone

1. Instala **Expo Go** desde la App Store.
2. En tu ordenador, dentro de esta carpeta, ejecuta:

   ```bash
   npm install
   npx expo start
   ```

3. Abre la **Cámara** del iPhone y apunta al código QR que sale en la terminal. Se abrirá la app en Expo Go.

El iPhone y el ordenador tienen que estar en la misma red Wi-Fi.

## Dónde está cada cosa

- `src/app/index.tsx`: pantalla **Grabar**.
- `src/app/historial.tsx`: pantalla **Historial**.
- `src/app/perfil.tsx`: pantalla **Perfil**.
- `src/components/app-tabs.tsx`: barra de pestañas de abajo.
