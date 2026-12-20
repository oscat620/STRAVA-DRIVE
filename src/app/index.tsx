import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AccentColor, Spacing } from '@/constants/theme';

// Pantalla "Grabar": aquí irá el botón para empezar y parar un trayecto.
// De momento el botón no graba nada; es solo el esqueleto.
export default function GrabarScreen() {
  return (
    <Screen title="Grabar trayecto">
      <ThemedView type="backgroundElement" style={styles.stats}>
        <Stat label="Distancia" value="0,0 km" />
        <Stat label="Tiempo" value="00:00" />
        <Stat label="Velocidad" value="0 km/h" />
      </ThemedView>

      <View style={styles.center}>
        <Pressable style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
          <ThemedText style={styles.buttonText}>Empezar</ThemedText>
        </Pressable>
        <ThemedText type="small" themeColor="textSecondary" style={styles.hint}>
          Próximamente: al pulsar, la app grabará tu ruta aunque bloquees el móvil.
        </ThemedText>
      </View>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <ThemedText type="smallBold">{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
  },
  stat: { alignItems: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.four },
  button: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: AccentColor,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.8 },
  buttonText: { color: '#ffffff', fontSize: 26, lineHeight: 32, fontWeight: 700 },
  hint: { textAlign: 'center', maxWidth: 280 },
});
