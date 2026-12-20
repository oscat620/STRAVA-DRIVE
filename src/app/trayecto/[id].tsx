import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { DriveMap } from '@/components/drive-map';
import { LineChart } from '@/components/line-chart';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MapColors } from '@/constants/map-style';
import { AccentColor, Spacing } from '@/constants/theme';
import {
  computeElevation,
  deleteTrip,
  distanceBetween,
  formatDate,
  formatDuration,
  formatKm,
  formatKmh,
  getTrip,
  type Trip,
} from '@/lib/trips';

// Pantalla de un trayecto: mapa con la ruta, estadísticas y botón "Repetir".
export default function TrayectoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);

  useEffect(() => {
    getTrip(id).then((t) => setTrip(t ?? null));
  }, [id]);

  if (trip === undefined) return <ThemedView style={styles.flex} />;
  if (trip === null) {
    return (
      <ThemedView style={[styles.flex, styles.center]}>
        <ThemedText>No encuentro este trayecto.</ThemedText>
      </ThemedView>
    );
  }

  const onDelete = () =>
    Alert.alert('Borrar trayecto', 'Se borrará de tu móvil. ¿Seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          await deleteTrip(trip.id);
          router.back();
        },
      },
    ]);

  return (
    <ThemedView style={styles.flex}>
      <View style={styles.map}>
        <DriveMap points={trip.points} mode="fit" />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {formatDate(trip.startedAt)}
          {trip.carName ? `  ·  🚗 ${trip.carName}` : ''}
        </ThemedText>

        <View style={styles.grid}>
          <Stat label="Distancia" value={formatKm(trip.distanceM)} />
          <Stat label="Tiempo" value={formatDuration(trip.durationS)} />
          <Stat label="Vel. media" value={formatKmh(trip.avgKmh)} />
          <Stat label="Vel. máxima" value={formatKmh(trip.maxKmh)} />
        </View>

        <Charts trip={trip} />

        <Pressable
          onPress={() => router.push({ pathname: '/navegar', params: { trip: trip.id } })}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <ThemedText style={styles.buttonText}>🔁 Repetir esta ruta</ThemedText>
        </Pressable>

        <Pressable onPress={onDelete} style={({ pressed }) => pressed && styles.pressed}>
          <ThemedText type="small" style={styles.delete}>
            Borrar trayecto
          </ThemedText>
        </Pressable>
      </ScrollView>
    </ThemedView>
  );
}

// Gráficas de velocidad (según el tiempo) y de altimetría (según la distancia).
function Charts({ trip }: { trip: Trip }) {
  const t0 = trip.points[0]?.timestamp ?? trip.startedAt;
  const speed = trip.points
    .filter((p) => p.speedKmh != null)
    .map((p) => ({ x: (p.timestamp - t0) / 60000, y: p.speedKmh as number }));

  const altitude: { x: number; y: number }[] = [];
  let dist = 0;
  trip.points.forEach((p, i) => {
    if (i > 0) dist += distanceBetween(trip.points[i - 1], p);
    if (p.altitudeM != null) altitude.push({ x: dist / 1000, y: p.altitudeM });
  });
  const elev = computeElevation(trip.points);

  return (
    <>
      <LineChart
        title="Velocidad"
        data={speed}
        color={MapColors.route}
        unit="km/h"
        xLabelStart="0 min"
        xLabelEnd={`${Math.round(trip.durationS / 60)} min`}
        summary={`máx. ${formatKmh(trip.maxKmh)}`}
      />
      <LineChart
        title="Altimetría"
        data={altitude}
        color={MapColors.start}
        unit="m"
        xLabelStart="0 km"
        xLabelEnd={formatKm(trip.distanceM)}
        summary={elev ? `↗ ${Math.round(elev.gainM)} m de subida` : undefined}
      />
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <ThemedView type="backgroundElement" style={styles.stat}>
      <ThemedText style={styles.statValue}>{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  map: { height: 260 },
  content: { padding: Spacing.three, gap: Spacing.three },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  stat: { flexBasis: '48%', flexGrow: 1, padding: Spacing.three, borderRadius: 20 },
  statValue: { fontSize: 22, lineHeight: 28, fontWeight: 800 },
  button: {
    backgroundColor: MapColors.route,
    borderRadius: 999,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontSize: 18, lineHeight: 24, fontWeight: 800 },
  pressed: { opacity: 0.8 },
  delete: { color: AccentColor, textAlign: 'center' },
});
