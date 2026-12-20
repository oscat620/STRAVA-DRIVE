import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { PlaceMap } from '@/components/drive-map';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MapColors } from '@/constants/map-style';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { searchPlaces, type Place } from '@/lib/destination';

// Pantalla "Buscar destino": escribes un sitio, lo ves en el mapa y pulsas Ir.
export default function BuscarScreen() {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[] | null>(null);
  const [selected, setSelected] = useState<Place | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSearch = async () => {
    if (!query.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const found = await searchPlaces(query.trim());
      setResults(found);
      setSelected(found[0] ?? null);
    } catch (e) {
      setResults([]);
      setSelected(null);
      setError(
        e instanceof Error && e.message === 'permiso'
          ? 'Necesito permiso de ubicación para buscar. Actívalo en Ajustes.'
          : 'No he podido buscar. Revisa tu conexión a internet.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ThemedView style={styles.flex}>
      <View style={styles.searchRow}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Dirección o ciudad, ej.: Plaza Mayor, Madrid"
          placeholderTextColor={theme.textSecondary}
          style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          onSubmitEditing={onSearch}
          returnKeyType="search"
          autoFocus
        />
        <Pressable onPress={onSearch} style={({ pressed }) => [styles.btn, pressed && styles.pressed]}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <ThemedText style={styles.btnText}>Buscar</ThemedText>
          )}
        </Pressable>
      </View>

      {selected && (
        <View style={styles.map}>
          <PlaceMap latitude={selected.latitude} longitude={selected.longitude} />
        </View>
      )}

      <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {error && <ThemedText type="small">{error}</ThemedText>}
        {results && results.length === 0 && !error && (
          <ThemedText type="small" themeColor="textSecondary">
            No he encontrado nada. Prueba a escribir la calle y la ciudad.
          </ThemedText>
        )}
        {results?.map((p, i) => {
          const isSel = selected === p;
          return (
            <Pressable key={i} onPress={() => setSelected(p)}>
              <ThemedView
                type="backgroundElement"
                style={[styles.card, isSel && { borderColor: MapColors.route }]}>
                <View style={styles.info}>
                  <ThemedText type="smallBold">📍 {p.label}</ThemedText>
                  {!!p.detail && (
                    <ThemedText type="small" themeColor="textSecondary">
                      {p.detail}
                    </ThemedText>
                  )}
                </View>
                <Pressable
                  onPress={() =>
                    router.replace({
                      pathname: '/navegar',
                      params: { lat: String(p.latitude), lng: String(p.longitude), name: p.label },
                    })
                  }
                  style={({ pressed }) => [styles.go, pressed && styles.pressed]}>
                  <ThemedText style={styles.btnText}>Ir</ThemedText>
                </Pressable>
              </ThemedView>
            </Pressable>
          );
        })}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  searchRow: { flexDirection: 'row', gap: Spacing.two, padding: Spacing.three },
  input: {
    flex: 1,
    minWidth: 0,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    height: 44,
    fontSize: 16,
  },
  btn: {
    backgroundColor: MapColors.route,
    flexShrink: 0,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    justifyContent: 'center',
    minWidth: 84,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: 800 },
  pressed: { opacity: 0.8 },
  map: { height: 220 },
  list: { padding: Spacing.three, gap: Spacing.two },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  info: { flex: 1 },
  go: {
    backgroundColor: MapColors.start,
    borderRadius: 999,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
  },
});
