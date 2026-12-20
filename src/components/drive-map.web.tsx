import { forwardRef, useImperativeHandle } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import type { TripPoint } from '@/lib/trips';

export type DriveMapHandle = { recenter: () => void };

// En el navegador no hay mapa nativo: mostramos un recuadro en su lugar (solo para pruebas).
export const DriveMap = forwardRef<
  DriveMapHandle,
  {
    points: TripPoint[];
    mode: 'follow' | 'fit';
    style?: ViewStyle;
    bottomPadding?: number;
    plannedRoute?: { latitude: number; longitude: number }[];
    destination?: { latitude: number; longitude: number };
    driving?: boolean;
  }
>(function DriveMap({ points, style }, ref) {
  useImperativeHandle(ref, () => ({ recenter: () => {} }));
  return (
    <View style={[StyleSheet.absoluteFill, styles.box, style]}>
      <Text style={styles.text}>Mapa (solo en el móvil) · {points.length} puntos</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  box: { backgroundColor: '#DDEFFB', alignItems: 'center', justifyContent: 'center' },
  text: { color: '#33A1FD', fontWeight: '600' },
});

export function PlaceMap({ latitude, longitude }: { latitude: number; longitude: number }) {
  return (
    <View style={[StyleSheet.absoluteFill, styles.box]}>
      <Text style={styles.text}>
        📍 {latitude.toFixed(4)}, {longitude.toFixed(4)}
      </Text>
    </View>
  );
}
