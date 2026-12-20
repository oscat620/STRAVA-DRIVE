import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MapColors } from '@/constants/map-style';
import { Spacing } from '@/constants/theme';
import { formatDate, formatDuration, formatKm, formatKmh, loadTrips, type Trip } from '@/lib/trips';

// Pantalla "Historial": lista de tus trayectos guardados en el móvil.
export default function HistorialScreen() {
  const [trips, setTrips] = useState<Trip[] | null>(null);

  // Recarga la lista cada vez que entras en la pestaña.
  useFocusEffect(
    useCallback(() => {
      loadTrips().then(setTrips);
    }, []),
  );

  return (
    <Screen title="Historial">
      {trips && trips.length === 0 ? (
        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText>Todavía no tienes trayectos.</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Ve a la pestaña Grabar, pulsa Empezar y, al llegar, Parar. Tu trayecto aparecerá aquí.
          </ThemedText>
        </ThemedView>
      ) : (
        <FlatList
          data={trips ?? []}
          keyExtractor={(t) => t.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Link href={`/trayecto/${item.id}`} asChild>
              <Pressable style={({ pressed }) => pressed && styles.pressed}>
                <ThemedView type="backgroundElement" style={styles.card}>
                  <View style={styles.row}>
                    <View style={styles.icon}>
                      <ThemedText style={styles.iconText}>🚗</ThemedText>
                    </View>
                    <View style={styles.info}>
                      <ThemedText type="smallBold">{formatDate(item.startedAt)}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {formatKm(item.distanceM)} · {formatDuration(item.durationS)} ·{' '}
                        {formatKmh(item.avgKmh)} de media
                      </ThemedText>
                    </View>
                    <ThemedText themeColor="textSecondary">›</ThemedText>
                  </View>
                </ThemedView>
              </Pressable>
            </Link>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.two },
  card: { padding: Spacing.three, borderRadius: 20, gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: MapColors.car,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 22, lineHeight: 28 },
  info: { flex: 1 },
  pressed: { opacity: 0.7 },
});
