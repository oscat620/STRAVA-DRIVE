import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';

SplashScreen.preventAutoHideAsync();

// Estructura general: las pestañas y, encima, la pantalla de detalle de un trayecto.
export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="buscar"
          options={{ title: 'Buscar destino', presentation: 'modal' }}
        />
        <Stack.Screen name="navegar" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
        <Stack.Screen
          name="trayecto/[id]"
          options={{ title: 'Trayecto', headerBackTitle: 'Atrás' }}
        />
      </Stack>
    </ThemeProvider>
  );
}
