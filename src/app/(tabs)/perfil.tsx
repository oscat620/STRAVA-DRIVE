import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MapColors } from '@/constants/map-style';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { addCar, deleteCar, getSelectedCarId, loadCars, setSelectedCarId, type Car } from '@/lib/cars';

// Pantalla "Perfil": tu garaje de coches y, más adelante, el inicio de sesión.
export default function PerfilScreen() {
  const theme = useTheme();
  const [cars, setCars] = useState<Car[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState('');

  const reload = useCallback(async () => {
    const [c, s] = await Promise.all([loadCars(), getSelectedCarId()]);
    setCars(c);
    setSelectedId(s);
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const onAdd = async () => {
    if (!name.trim()) return;
    await addCar(name);
    setName('');
    reload();
  };

  const onSelect = async (id: string) => {
    await setSelectedCarId(id);
    setSelectedId(id);
  };

  const onDelete = (car: Car) =>
    Alert.alert('Borrar coche', `¿Quitar "${car.name}" de tu garaje?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          await deleteCar(car.id);
          reload();
        },
      },
    ]);

  return (
    <Screen title="Perfil">
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ThemedText type="smallBold">Mis coches</ThemedText>
        {cars.length === 0 && (
          <ThemedText type="small" themeColor="textSecondary">
            Añade el coche con el que conduces. Antes de grabar podrás elegir cuál llevas.
          </ThemedText>
        )}
        {cars.map((car) => {
          const selected = car.id === selectedId;
          return (
            <Pressable key={car.id} onPress={() => onSelect(car.id)}>
              <ThemedView
                type="backgroundElement"
                style={[styles.car, selected && { borderColor: MapColors.route }]}>
                <ThemedText style={styles.carEmoji}>🚗</ThemedText>
                <View style={styles.carInfo}>
                  <ThemedText type="smallBold">{car.name}</ThemedText>
                  {selected && (
                    <ThemedText type="small" style={{ color: MapColors.route }}>
                      Coche elegido para grabar
                    </ThemedText>
                  )}
                </View>
                <Pressable onPress={() => onDelete(car)} hitSlop={12}>
                  <ThemedText themeColor="textSecondary">✕</ThemedText>
                </Pressable>
              </ThemedView>
            </Pressable>
          );
        })}

        <View style={styles.addRow}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Ej.: Seat León rojo"
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
            onSubmitEditing={onAdd}
            returnKeyType="done"
          />
          <Pressable onPress={onAdd} style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}>
            <ThemedText style={styles.addText}>Añadir</ThemedText>
          </Pressable>
        </View>

        <ThemedText type="smallBold" style={styles.section}>
          Cuenta
        </ThemedText>
        <ThemedView type="backgroundElement" style={styles.card}>
          <ThemedText>No has iniciado sesión.</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Próximamente podrás entrar con Apple o Google para guardar tus trayectos en la nube y
            compartirlos con tus amigos.
          </ThemedText>
        </ThemedView>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.two, paddingBottom: Spacing.four },
  car: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  carEmoji: { fontSize: 24, lineHeight: 30 },
  carInfo: { flex: 1 },
  addRow: { flexDirection: 'row', gap: Spacing.two },
  input: {
    flex: 1,
    minWidth: 0,
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    height: 44,
    fontSize: 16,
  },
  addBtn: {
    backgroundColor: MapColors.route,
    flexShrink: 0,
    borderRadius: 999,
    paddingHorizontal: Spacing.four,
    justifyContent: 'center',
  },
  addText: { color: '#fff', fontWeight: 800 },
  pressed: { opacity: 0.8 },
  section: { marginTop: Spacing.four },
  card: { padding: Spacing.three, borderRadius: 20, gap: Spacing.two },
});
