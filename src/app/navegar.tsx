import { useKeepAwake } from 'expo-keep-awake';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DriveMap } from '@/components/drive-map';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MapColors } from '@/constants/map-style';
import { AccentColor, Spacing } from '@/constants/theme';
import { useNavigation } from '@/hooks/use-navigation';
import { useRecorder } from '@/hooks/use-recorder';
import { getSelectedCar, type Car } from '@/lib/cars';
import { formatDistance, maneuverArrow, type LatLng } from '@/lib/navigation';
import { waypoints } from '@/lib/repeat';
import { getTrip } from '@/lib/trips';

type Params = { lat?: string; lng?: string; name?: string; trip?: string };

// Pantalla de guiado: entra desde "Buscar destino" (Ir) o desde un trayecto (Repetir).
export default function NavegarScreen() {
  const params = useLocalSearchParams<Params>();
  const [target, setTarget] = useState<{ dest: LatLng; via: LatLng[]; name: string } | null>(
    null,
  );

  useEffect(() => {
    if (params.trip) {
      getTrip(params.trip).then((t) => {
        if (!t || t.points.length < 2) return;
        const end = t.points[t.points.length - 1];
        setTarget({
          dest: { latitude: end.latitude, longitude: end.longitude },
          // Puntos de paso del trayecto original, para seguir el mismo camino.
          via: [t.points[0], ...waypoints(t.points, 20)].map((p) => ({
            latitude: p.latitude,
            longitude: p.longitude,
          })),
          name: 'Repetir trayecto',
        });
      });
    } else if (params.lat && params.lng) {
      setTarget({
        dest: { latitude: Number(params.lat), longitude: Number(params.lng) },
        via: [],
        name: params.name ?? 'Destino',
      });
    }
  }, [params.trip, params.lat, params.lng, params.name]);

  if (!target) {
    return (
      <ThemedView style={[styles.flex, styles.center]}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator />
      </ThemedView>
    );
  }
  return <Guiado dest={target.dest} via={target.via} />;
}

function Guiado({ dest, via }: { dest: LatLng; via: LatLng[] }) {
  useKeepAwake(); // la pantalla no se apaga mientras te guía
  const { points, start, stop, error: gpsError, recording } = useRecorder();
  const [muted, setMuted] = useState(false);
  const [car, setCar] = useState<Car | null>(null);
  const [ending, setEnding] = useState(false);

  useEffect(() => {
    getSelectedCar().then(setCar);
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const last = points.at(-1);
  const position = useMemo(
    () => (last ? { latitude: last.latitude, longitude: last.longitude } : null),
    [last],
  );
  const nav = useNavigation(position, dest, via, muted);

  const finish = async () => {
    if (ending) return;
    setEnding(true);
    const trip = recording ? await stop(car) : null;
    if (trip) router.replace(`/trayecto/${trip.id}`);
    else router.back();
  };

  const confirmFinish = () =>
    nav.status === 'llegado'
      ? finish()
      : Alert.alert('Terminar el guiado', 'Se guardará el trayecto recorrido hasta ahora.', [
          { text: 'Seguir', style: 'cancel' },
          { text: 'Terminar', style: 'destructive', onPress: finish },
        ]);

  const eta = new Date(Date.now() + nav.remainingS * 1000).toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View style={styles.flex}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <DriveMap
        points={points}
        mode="follow"
        driving
        plannedRoute={nav.route?.geometry}
        destination={dest}
      />

      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        {/* Cartel grande de la próxima maniobra */}
        <View style={styles.banner}>
          {nav.status === 'llegado' ? (
            <ThemedText style={styles.bannerText}>🏁 Has llegado a tu destino</ThemedText>
          ) : nav.banner ? (
            <View style={styles.bannerRow}>
              <ThemedText style={styles.arrow}>
                {maneuverArrow(nav.banner.type, nav.banner.modifier)}
              </ThemedText>
              <View style={styles.flex}>
                <ThemedText style={styles.bannerDist}>
                  {formatDistance(nav.banner.distanceM)}
                </ThemedText>
                <ThemedText style={styles.bannerText} numberOfLines={2}>
                  {nav.banner.text}
                </ThemedText>
              </View>
            </View>
          ) : (
            <ThemedText style={styles.bannerText}>
              {nav.error ?? gpsError ?? 'Buscando tu posición y calculando la ruta…'}
            </ThemedText>
          )}
        </View>
        {nav.status === 'recalculando' && (
          <ThemedView type="background" style={styles.pill}>
            <ThemedText type="smallBold">🔄 Recalculando…</ThemedText>
          </ThemedView>
        )}

        <View style={styles.flex} pointerEvents="none" />

        {/* Abajo: hora de llegada, lo que falta y botones */}
        <ThemedView type="background" style={styles.bottom}>
          <Pressable onPress={() => setMuted((m) => !m)} style={styles.round} hitSlop={8}>
            <ThemedText style={styles.roundText}>{muted ? '🔇' : '🔊'}</ThemedText>
          </Pressable>
          <View style={[styles.flex, styles.center]}>
            <ThemedText style={styles.eta}>{nav.route ? eta : '--:--'}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {nav.status === 'llegado'
                ? 'Has llegado'
                : nav.route
                ? `${formatDistance(nav.remainingM)} · ${Math.max(1, Math.round(nav.remainingS / 60))} min`
                : 'llegada'}
            </ThemedText>
          </View>
          <Pressable
            onPress={confirmFinish}
            style={[styles.round, styles.stop]}
            hitSlop={8}
            disabled={ending}>
            <ThemedText style={styles.stopText}>{nav.status === 'llegado' ? 'OK' : '✕'}</ThemedText>
          </Pressable>
        </ThemedView>
      </SafeAreaView>
    </View>
  );
}

const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.2,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 6,
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1, padding: Spacing.three, gap: Spacing.two },
  banner: {
    backgroundColor: '#1B6FD1',
    borderRadius: 24,
    padding: Spacing.three,
    ...shadow,
  },
  bannerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  arrow: { fontSize: 44, lineHeight: 52 },
  bannerDist: { color: '#fff', fontSize: 30, lineHeight: 36, fontWeight: 800 },
  bannerText: { color: '#fff', fontSize: 18, lineHeight: 24, fontWeight: 700 },
  pill: {
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 999,
    ...shadow,
  },
  bottom: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: 28,
    gap: Spacing.three,
    ...shadow,
  },
  eta: { fontSize: 28, lineHeight: 34, fontWeight: 800, color: MapColors.start },
  round: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#EEF2F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundText: { fontSize: 24, lineHeight: 30 },
  stop: { backgroundColor: AccentColor },
  stopText: { color: '#fff', fontSize: 20, lineHeight: 26, fontWeight: 800 },
});
