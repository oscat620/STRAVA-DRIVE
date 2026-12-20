import { StyleSheet } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

// Pantalla "Perfil": aquí irá el inicio de sesión con tu email.
export default function PerfilScreen() {
  return (
    <Screen title="Perfil">
      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText>No has iniciado sesión.</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Próximamente podrás entrar con tu email y un código, para guardar tus trayectos y
          compartirlos con tus amigos.
        </ThemedText>
      </ThemedView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.four, borderRadius: Spacing.three, gap: Spacing.two },
});
