import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DriveMap, type DriveMapHandle } from '@/components/drive-map';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AccentColor, BottomTabInset, Spacing } from '@/constants/theme';
import { MapColors } from '@/constants/map-style';
import { useRecorder } from '@/hooks/use-recorder';
import { loadCars, getSelectedCarId, setSelectedCarId, type Car } from '@/lib/cars';
import { formatDuration, formatKm, formatKmh } from '@/lib/trips';

// Pantalla "Grabar": mapa a pantalla completa, estadísticas arriba y botón grande abajo.
export default function GrabarScreen() {
  const { recording, points, live, currentKmh, error, start, stop } = useRecorder();
  const [busy, setBusy] = useState(false);
  const mapRef = useRef<DriveMapHandle>(null);
  const [cars, setCars] = useState<Car[]>([]);
  const [car, setCar] = useState<Car | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  // Cada vez que vuelves a esta pestaña, leemos tus coches y el elegido.
  useFocusEffect(
    useCallback(() => {
      Promise.all([loadCars(), getSelectedCarId()]).then(([c, id]) => {
        setCars(c);
        setCar(c.find((x) => x.id === id) ?? null);
      });
    }, []),
  );

  const pickCar = async (c: Car | null) => {
    await setSelectedCarId(c?.id ?? null);
    setCar(c);
    setPickerOpen(false);
  };

  const onPress = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (!recording) {
        await start();
        return;
      }
      const trip = await stop(car);
      if (trip) router.push(`/trayecto/${trip.id}`);
      else Alert.alert('Trayecto muy corto', 'No se ha movido lo suficiente para guardarlo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <DriveMap ref={mapRef} points={points} mode="follow" />

      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <ThemedView type="background" style={styles.stats}>
          <Stat label="Distancia" value={formatKm(live.distanceM)} />
          <Stat label="Tiempo" value={formatDuration(live.durationS)} />
          <Stat label="Velocidad" value={formatKmh(recording ? currentKmh : 0)} />
        </ThemedView>

        {!recording && (
          <Pressable onPress={() => router.push('/buscar')}>
            <ThemedView type="background" style={styles.search}>
              <ThemedText>🔍</ThemedText>
              <ThemedText themeColor="textSecondary">¿A dónde vas?</ThemedText>
            </ThemedView>
          </Pressable>
        )}

        {error && (
          <ThemedView type="background" style={styles.error}>
            <ThemedText type="small">{error}</ThemedText>
          </ThemedView>
        )}

        <View style={styles.bottom} pointerEvents="box-none">
          {!recording && (
            <Pressable onPress={() => setPickerOpen(true)}>
              <ThemedView type="background" style={styles.pill}>
                <ThemedText>🚗</ThemedText>
                <ThemedText type="smallBold">{car ? car.name : 'Elige tu coche'}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  ▾
                </ThemedText>
              </ThemedView>
            </Pressable>
          )}
          <Pressable
            onPress={onPress}
            disabled={busy}
            style={({ pressed }) => [
              styles.button,
              recording && styles.buttonStop,
              pressed && styles.pressed,
            ]}>
            <ThemedText style={styles.buttonText}>{recording ? 'Parar' : 'Empezar'}</ThemedText>
          </Pressable>
          {recording && (
            <ThemedView type="background" style={styles.pill}>
              <View style={styles.recDot} />
              <ThemedText type="smallBold">
                Grabando{car ? ` con ${car.name}` : ''} · mantén la app abierta
              </ThemedText>
            </ThemedView>
          )}
        </View>
      </SafeAreaView>

      <Modal visible={pickerOpen} transparent animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPickerOpen(false)} />
        <ThemedView type="background" style={styles.sheet}>
          <ThemedText type="smallBold">¿Con qué coche vas?</ThemedText>
          {cars.map((c) => (
            <Pressable key={c.id} onPress={() => pickCar(c)}>
              <ThemedView
                type="backgroundElement"
                style={[styles.option, car?.id === c.id && { borderColor: MapColors.route }]}>
                <ThemedText>🚗 {c.name}</ThemedText>
              </ThemedView>
            </Pressable>
          ))}
          <Pressable onPress={() => pickCar(null)}>
            <ThemedView
              type="backgroundElement"
              style={[styles.option, !car && { borderColor: MapColors.route }]}>
              <ThemedText>Sin coche</ThemedText>
            </ThemedView>
          </Pressable>
          <Pressable
            onPress={() => {
              setPickerOpen(false);
              router.push('/perfil');
            }}>
            <ThemedText style={styles.addLink}>＋ Añadir un coche</ThemedText>
          </Pressable>
        </ThemedView>
      </Modal>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <ThemedText style={styles.statValue}>{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.15,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 6,
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  overlay: { flex: 1, paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: Spacing.three,
    borderRadius: 24,
    ...shadow,
  },
  stat: { alignItems: 'center' },
  statValue: { fontSize: 22, lineHeight: 28, fontWeight: 800 },
  error: { marginTop: Spacing.two, padding: Spacing.three, borderRadius: 16, ...shadow },
  bottom: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.three,
  },
  button: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#2ECC71',
    borderWidth: 5,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  buttonStop: { backgroundColor: AccentColor },
  pressed: { transform: [{ scale: 0.96 }] },
  buttonText: { color: '#fff', fontSize: 22, lineHeight: 28, fontWeight: 800 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 999,
    ...shadow,
  },
  search: {
    marginTop: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: 999,
    ...shadow,
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' },
  sheet: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    gap: Spacing.two,
  },
  option: {
    padding: Spacing.three,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  addLink: { color: MapColors.route, fontWeight: 700, textAlign: 'center', marginTop: Spacing.two },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: AccentColor },
});
