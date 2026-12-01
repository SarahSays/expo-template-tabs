/**
 * index.tsx
 *
 * Maintainer notes:
 * - This route file is intentionally lightweight and focused on screen composition.
 * - Keep navigation contracts and route params in sync with sibling screens.
 */
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const menuItems = [
  { title: 'Discord', href: '/chat-accounts/discord', icon: 'controller', color: '#5865F2' },
  { title: 'G-Messages', href: '/chat-accounts/g-messages', icon: 'google', color: '#4285F4' },
  { title: 'Instagram', href: '/chat-accounts/instagram', icon: 'instagram', color: '#E1306C' },
  { title: 'LinkedIn', href: '/chat-accounts/linkedin', icon: 'linkedin', color: '#0A66C2' },
  { title: 'Messenger', href: '/chat-accounts/messenger', icon: 'facebook-messenger', color: '#0084FF' },
  { title: 'RCS', href: '/chat-accounts/rcs', icon: 'message-text', color: '#5F6368' },
  { title: 'Signal', href: '/chat-accounts/signal', icon: 'chat', color: '#3A76F0' },
  { title: 'Slack', href: '/chat-accounts/slack', icon: 'slack', color: '#611F69' },
  { title: 'SMS', href: '/chat-accounts/sms', icon: 'message-text-outline', color: '#0F766E' },
  { title: 'Telegram', href: '/chat-accounts/telegram', icon: 'send', color: '#229ED9' },
  { title: 'WhatsApp', href: '/chat-accounts/whatsapp', icon: 'whatsapp', color: '#25D366' },
] as const;

/* export const screenOptions = {
  title: 'Chat Accounts',
}; */

/**
 * ChatAccountsScreen
 * @description Lists available chat account integrations and navigates
 * to the respective account connection screens. Entries are alphabetized
 * for discoverability.
 * @returns {JSX.Element} The Chat Accounts menu screen.
 */
/**
 * ChatAccountsScreen component.
 *
 * Renders this route UI and centralizes local interaction and state wiring.
 * Maintainer guidance:
 * - Keep side effects near the top-level component for visibility.
 * - Treat this component as the route contract for downstream navigation and params.
 */
export default function ChatAccountsScreen() {
  const router = useRouter();

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ThemedText type="title">Chat Accounts</ThemedText>
        <View style={styles.menu}>
          {menuItems.map((item) => (
            <Pressable
              key={item.title}
              style={({ pressed }) => [
                styles.menuItem,
                pressed ? styles.menuItemPressed : null,
              ]}
              onPress={() => router.push(item.href)}>
              <View style={styles.menuItemContent}>
                <View style={[styles.iconContainer, { backgroundColor: `${item.color}18` }]}>
                  <MaterialCommunityIcons name={item.icon} size={24} color={item.color} />
                </View>
                <View style={styles.menuText}>
                  <ThemedText type="subtitle">{item.title}</ThemedText>
                </View>
              </View>
              <ThemedText type="link">›</ThemedText>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 16,
    justifyContent: 'flex-start',
  },
  menu: {
    marginTop: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.04)',
    marginBottom: 12,
  },
  menuItemPressed: {
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  menuItemContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuText: {
    flex: 1,
    marginRight: 12,
  },
});
