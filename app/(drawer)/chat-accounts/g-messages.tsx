/**
 * g-messages.tsx
 *
 * Maintainer notes:
 * - This route file is intentionally lightweight and focused on screen composition.
 * - Keep navigation contracts and route params in sync with sibling screens.
 */
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { StyleSheet } from 'react-native';

/**
 * GMessagesScreen
 * @description Placeholder screen prompting the user to connect G-Messages.
 * Used for demo navigation and UI consistency.
 * @returns {JSX.Element} A themed screen with explanatory text.
 */
/**
 * GMessagesScreen component.
 *
 * Renders this route UI and centralizes local interaction and state wiring.
 * Maintainer guidance:
 * - Keep side effects near the top-level component for visibility.
 * - Treat this component as the route contract for downstream navigation and params.
 */
export default function GMessagesScreen() {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title">G-Messages</ThemedText>
      <ThemedText type="body" style={styles.body}>
        Orbits would like to access your G-Messages account.
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    justifyContent: 'flex-start',
  },
  body: {
    marginTop: 16,
  },
});

