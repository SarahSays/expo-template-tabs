import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, useColorScheme, View, type ScrollViewInstance } from 'react-native';

import { KeyboardAvoidingContainer } from '@/components/keyboard-avoiding-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { getContacts } from '../orbits/contacts/_contactsStore';

type MessageEntry = { id: string; text: string; createdAt: string; isSent: boolean };

// Demo-mode storage boundary: replace these helpers with backend reads and writes once a service is chosen.
async function readStoredMessages(storageKey: string): Promise<MessageEntry[] | null> {
  try {
    const rawValue = Platform.OS === 'web'
      ? globalThis.localStorage?.getItem(storageKey)
      : await AsyncStorage.getItem(storageKey);
    if (!rawValue) return null;
    const parsed = JSON.parse(rawValue) as MessageEntry[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

async function writeStoredMessages(storageKey: string, messages: MessageEntry[]) {
  try {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(storageKey, JSON.stringify(messages));
    else await AsyncStorage.setItem(storageKey, JSON.stringify(messages));
  } catch {
    // Demo mode remains usable if local storage is unavailable.
  }
}

async function readStoredDraft(storageKey: string): Promise<string> {
  try {
    const storedDraft = Platform.OS === 'web'
      ? globalThis.localStorage?.getItem(storageKey)
      : await AsyncStorage.getItem(storageKey);
    return storedDraft ?? '';
  } catch {
    return '';
  }
}

async function writeStoredDraft(storageKey: string, draft: string) {
  try {
    if (Platform.OS === 'web') {
      if (draft) globalThis.localStorage?.setItem(storageKey, draft);
      else globalThis.localStorage?.removeItem(storageKey);
    } else if (draft) {
      await AsyncStorage.setItem(storageKey, draft);
    } else {
      await AsyncStorage.removeItem(storageKey);
    }
  } catch {
    // Demo mode remains usable if local storage is unavailable.
  }
}

async function readStorageValue(storageKey: string): Promise<string | null> {
  if (Platform.OS !== 'web') return AsyncStorage.getItem(storageKey);
  if (!globalThis.localStorage) throw new Error('Local storage is unavailable.');
  return globalThis.localStorage.getItem(storageKey);
}

async function writeStorageValue(storageKey: string, value: string) {
  if (Platform.OS !== 'web') {
    await AsyncStorage.setItem(storageKey, value);
    return;
  }
  if (!globalThis.localStorage) throw new Error('Local storage is unavailable.');
  globalThis.localStorage.setItem(storageKey, value);
}

async function removeStorageValue(storageKey: string) {
  if (Platform.OS !== 'web') {
    await AsyncStorage.removeItem(storageKey);
    return;
  }
  if (!globalThis.localStorage) throw new Error('Local storage is unavailable.');
  globalThis.localStorage.removeItem(storageKey);
}

function createConversationId() {
  return `conversation-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

async function migrateLegacyConversationValue(legacyKey: string, conversationKey: string) {
  const [legacyValue, conversationValue] = await Promise.all([
    readStorageValue(legacyKey),
    readStorageValue(conversationKey),
  ]);
  if (legacyValue === null || conversationValue !== null) return;
  await writeStorageValue(conversationKey, legacyValue);
  await removeStorageValue(legacyKey);
}

async function getOrCreateConversationId(contactId: string): Promise<string> {
  const contactKey = encodeURIComponent(contactId);
  // Keep profile IDs separate so multiple platform profiles can later map to one conversation.
  const idStorageKey = `demo-conversation-id-${contactKey}`;
  let conversationId = await readStorageValue(idStorageKey);

  if (!conversationId) {
    conversationId = createConversationId();
    await writeStorageValue(idStorageKey, conversationId);
  }

  const conversationKey = `conversation-${encodeURIComponent(conversationId)}`;
  const legacyKey = `contact-${contactKey}`;
  await Promise.all([
    migrateLegacyConversationValue(`demo-compose-draft-${legacyKey}`, `demo-compose-draft-${conversationKey}`),
    migrateLegacyConversationValue(`demo-conversation-${legacyKey}`, `demo-conversation-${conversationKey}`),
  ]);

  return conversationId;
}

export default function WriteMessageScreen() {
  const { name, contactId, draft: draftParam } = useLocalSearchParams<{ name?: string; contactId?: string; draft?: string }>();
  const router = useRouter();
  const initialDraft = typeof draftParam === 'string' && draftParam.trim() ? draftParam : '';
  const contactName = useMemo(() => (typeof name === 'string' && name.trim() ? name : 'Contact'), [name]);
  const stableContactId = typeof contactId === 'string' ? contactId.trim() : '';
  const [conversationIdentity, setConversationIdentity] = useState<{
    contactId: string;
    conversationId?: string;
    error?: boolean;
  }>({ contactId: '' });
  const conversationId = conversationIdentity.contactId === stableContactId ? conversationIdentity.conversationId : undefined;
  // Without a stable contact ID, keep drafts in memory instead of merging same-name contacts.
  const conversationKey = conversationId ? `conversation-${encodeURIComponent(conversationId)}` : null;
  const draftStorageKey = conversationKey ? `demo-compose-draft-${conversationKey}` : null;
  const storageKey = conversationKey ? `demo-conversation-${conversationKey}` : null;
  const [draftState, setDraftState] = useState(() => ({ sourceParam: draftParam, value: initialDraft }));
  const draft = draftState.sourceParam === draftParam
    ? draftState.value
    : typeof draftParam === 'string' && draftParam.trim()
      ? draftParam
      : draftState.value;
  const [hydratedDraftKey, setHydratedDraftKey] = useState<string | null>(() => initialDraft ? draftStorageKey : null);
  const isDraftHydrated = (!stableContactId || Boolean(conversationId)) && (!draftStorageKey || Boolean(initialDraft) || hydratedDraftKey === draftStorageKey);
  const setDraft = (value: string) => {
    setDraftState({ sourceParam: draftParam, value });
    if (draftStorageKey) void writeStoredDraft(draftStorageKey, value);
  };
  const [messages, setMessages] = useState<MessageEntry[]>([]);
  const [hydratedMessageKey, setHydratedMessageKey] = useState<string | null>(null);
  const isHydrated = !storageKey || hydratedMessageKey === storageKey;
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const theme = Colors[colorScheme];
  const matchedContact = useMemo(
    () => stableContactId ? getContacts().find((contact) => contact.id === stableContactId) : undefined,
    [stableContactId],
  );
  const placeholderColor = colorScheme === 'dark' ? '#9CA3AF' : '#6B7280';
  const inputBackground = colorScheme === 'dark' ? '#111827' : '#F8FAFC';
  const borderColor = colorScheme === 'dark' ? '#374151' : '#CBD5E1';
  const composerBottomPadding = 8;

  useEffect(() => {
    if (!stableContactId) return;
    let mounted = true;
    getOrCreateConversationId(stableContactId).then((id) => {
      if (mounted) setConversationIdentity({ contactId: stableContactId, conversationId: id });
    }).catch((error: unknown) => {
      console.error('Unable to load this conversation identity.', error);
      if (mounted) setConversationIdentity({ contactId: stableContactId, error: true });
    });
    return () => { mounted = false; };
  }, [stableContactId]);

  useEffect(() => {
    let mounted = true;
    if (initialDraft && draftStorageKey) {
      void writeStoredDraft(draftStorageKey, initialDraft);
    } else if (draftStorageKey) {
      readStoredDraft(draftStorageKey).then((storedDraft) => {
        if (!mounted) return;
        if (storedDraft) setDraftState({ sourceParam: draftParam, value: storedDraft });
        setHydratedDraftKey(draftStorageKey);
      });
    }
    return () => { mounted = false; };
  }, [draftParam, draftStorageKey, initialDraft]);

  useEffect(() => {
    if (!storageKey) return;
    let mounted = true;
    readStoredMessages(storageKey).then((storedMessages) => {
      if (!mounted) return;
      setMessages(storedMessages ?? []);
      setHydratedMessageKey(storageKey);
    });
    return () => { mounted = false; };
  }, [storageKey]);

  useEffect(() => {
    if (isHydrated && storageKey) void writeStoredMessages(storageKey, messages);
  }, [isHydrated, messages, storageKey]);

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages.length]);

  const handleSendMessage = () => {
    const text = draft.trim();
    if (!text || (stableContactId && !conversationId)) return;
    const createdAt = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date());
    // Demo-only send; replace this local update with the selected conversation API.
    setMessages((current) => [...current, { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, text, createdAt, isSent: true }]);
    setDraft('');
  };

  const handleContactTitlePress = () => {
    if (matchedContact) router.push(`/orbits/contacts/${matchedContact.id}`);
  };
  const canSend = Boolean(draft.trim()) && (!stableContactId || Boolean(conversationId));

  return (
    <KeyboardAvoidingContainer style={[styles.keyboardContainer, { backgroundColor: theme.background }]}>
      <ThemedView style={[styles.container, { backgroundColor: theme.background }]}>
        {matchedContact ? (
          <Pressable onPress={handleContactTitlePress} style={styles.contactTitleButton}>
            <ThemedText type="title" style={[styles.contactTitleText, { color: theme.tint }]}>{contactName}</ThemedText>
          </Pressable>
        ) : <ThemedText type="title">{contactName}</ThemedText>}
        <ThemedText style={[styles.introText, { color: theme.drawerInactiveText }]}>Private conversation with {contactName}.</ThemedText>
        {conversationIdentity.contactId === stableContactId && conversationIdentity.error ? (
          <ThemedText style={[styles.introText, { color: theme.tint }]}>Unable to save this conversation on this device.</ThemedText>
        ) : null}
        <ScrollView ref={scrollViewRef} style={styles.messageList} contentContainerStyle={styles.messageListContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {messages.map((message) => (
            <View key={message.id} style={[styles.messageRow, message.isSent ? styles.messageRowSent : styles.messageRowReceived]}>
              <View style={[styles.messageBubble, message.isSent ? [styles.sentBubble, { backgroundColor: colorScheme === 'dark' ? '#24304A' : theme.tint }] : [styles.receivedBubble, { backgroundColor: theme.bubbleBackground }]]}>
                <ThemedText style={[styles.messageText, { color: message.isSent ? '#fff' : theme.text }]}>{message.text}</ThemedText>
                <ThemedText style={[styles.timestampText, { color: message.isSent ? 'rgba(255,255,255,0.85)' : theme.drawerInactiveText }]}>{message.createdAt}</ThemedText>
              </View>
            </View>
          ))}
        </ScrollView>
        <View style={[styles.composerShell, { paddingBottom: composerBottomPadding }]}>
          <View style={[styles.composerRow, { backgroundColor: theme.bubbleBackground, borderColor }]}>
            <TextInput editable={isDraftHydrated} value={draft} onChangeText={setDraft} placeholder="Write a message..." placeholderTextColor={placeholderColor} multiline style={[styles.input, { color: theme.text, backgroundColor: inputBackground }]} />
            <Pressable disabled={!canSend} onPress={handleSendMessage} style={({ pressed }) => [styles.sendButton, { backgroundColor: canSend ? theme.tint : '#94A3B8' }, pressed && styles.sendButtonPressed]}>
              <MaterialCommunityIcons name="send" size={18} color="#fff" />
            </Pressable>
          </View>
        </View>
      </ThemedView>
    </KeyboardAvoidingContainer>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 16 },
  contactTitleButton: { alignSelf: 'flex-start' },
  contactTitleText: { textDecorationLine: 'underline' },
  introText: { marginTop: 8, marginBottom: 12, fontSize: 14, lineHeight: 20 },
  messageList: { flex: 1 },
  messageListContent: { paddingBottom: 12 },
  messageRow: { marginBottom: 10, flexDirection: 'row', alignItems: 'flex-end' },
  messageRowSent: { justifyContent: 'flex-end' },
  messageRowReceived: { justifyContent: 'flex-start' },
  messageBubble: { maxWidth: '78%', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10 },
  sentBubble: { borderBottomRightRadius: 4 },
  receivedBubble: { borderBottomLeftRadius: 4 },
  messageText: { fontSize: 14, lineHeight: 20 },
  timestampText: { marginTop: 4, fontSize: 11 },
  composerShell: { width: '100%' },
  composerRow: { flexDirection: 'row', alignItems: 'flex-end', borderRadius: 20, borderWidth: 1, padding: 10 },
  input: { flex: 1, minHeight: 40, maxHeight: 120, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  sendButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
  sendButtonPressed: { opacity: 0.85 },
});
