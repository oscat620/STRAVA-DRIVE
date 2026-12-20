import { StyleSheet } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

// Pantalla "Historial": aquí saldrá la lista de tus trayectos guardados.
export default function HistorialScreen() {
  return (
    <Screen title="Historial">
      <ThemedView type="backgroundElement" style={styles.empty}>
        <ThemedText>Todavía no tienes trayectos.</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Cuando grabes tu primer trayecto aparecerá aquí, con su mapa y sus estadísticas.
        </ThemedText>
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { padding: Spacing.four, borderRadius: Spacing.three, gap: Spacing.two },
});
