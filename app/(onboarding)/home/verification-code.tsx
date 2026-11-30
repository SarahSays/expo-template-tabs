/**
 * verification-code.tsx
 *
 * Maintainer notes:`r`n * - This route file is intentionally lightweight and focused on screen composition.`r`n * - Keep navigation contracts and route params in sync with sibling screens.
 */
import { KeyboardAvoidingContainer } from '@/components/keyboard-avoiding-view';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useColorScheme, View, type TextInputInstance } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useSession } from '@/contexts/SessionContext';
import { getDemoAccount, normalizeEmail } from '@/services/demoAuthStore';

/**
 * screenOptions options object.
 *
 * Configuration object for screen options.
 */
export const screenOptions = {
  title: 'Enter code',
  headerShown: false,
};

/**
 * VerificationCodeScreen component.
 *
 * Renders this route UI and centralizes local interaction and state wiring.`r`n *`r`n * Maintainer guidance:`r`n * - Keep side effects near the top-level component for visibility.`r`n * - Treat this component as the route contract for downstream navigation and params.
 */
export default function VerificationCodeScreen() {
  const router = useRouter();
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();
  const { startSession } = useSession();
  const [code, setCode] = useState('');
  const [codeMessage, setCodeMessage] = useState('Demo mode: enter any six digits; no email is sent.');
  const inputRef = useRef<TextInputInstance>(null);
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const theme = Colors[colorScheme];

  const digits = code.padEnd(6, ' ').split('');
  const email = normalizeEmail(emailParam ?? '');

  const handleVerifyCode = async () => {
    if (!email || code.length !== 6) {
      setCodeMessage(email ? 'Enter all six digits to continue.' : 'Go back and enter your email address first.');
      return;
    }

    const account = await getDemoAccount(email);
    if (account?.onboardingComplete) {
      await startSession('email', email);
      router.replace('/feed' as Href);
      return;
    }

    router.push({ pathname: '/home/notifications', params: { email } });
  };

  return (
    <ThemedView style={[styles.container, { backgroundColor: theme.background }]}> 
      <KeyboardAvoidingContainer style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.headerSection}>
            <ThemedText type="title" style={styles.titleText}>Enter code</ThemedText>
            <ThemedText style={[styles.subtitleText, { color: theme.text }]}>Enter the sign-in code for {email || 'your email'}.</ThemedText>
          </View>

          <Pressable style={styles.codeRow} onPress={() => inputRef.current?.focus()}>
            {digits.map((digit, index) => (
              <View key={index} style={[styles.codeCell, { borderColor: colorScheme === 'dark' ? '#333' : '#d1d5db' }]}>
                <ThemedText style={styles.codeCellText}>{digit.trim() || '\u00a0'}</ThemedText>
              </View>
            ))}
          </Pressable>

          <ThemedText style={[styles.codeMessage, { color: theme.drawerInactiveText }]}>{codeMessage}</ThemedText>

          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={(value) => setCode(value.replace(/[^0-9]/g, '').slice(0, 6))}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            maxLength={6}
            style={styles.hiddenInput}
            autoFocus
          />

          <View style={styles.actionSection}>
            <Pressable
              onPress={handleVerifyCode}
              disabled={code.length !== 6 || !email}
              style={({ pressed }) => [
                styles.primaryButton,
                { backgroundColor: Colors.light.tint },
                (code.length !== 6 || !email) && styles.primaryButtonDisabled,
                pressed && styles.primaryButtonPressed,
              ]}>
              <ThemedText style={styles.primaryButtonText}>Verify email</ThemedText>
            </Pressable>

            <View style={styles.resendRow}>
              <ThemedText style={styles.resendText}>Didn&apos;t get a code?</ThemedText>
              <Pressable onPress={() => { setCode(''); setCodeMessage('Demo mode: enter any six digits; no email is sent.'); }}>
                <ThemedText style={[styles.resendLink, { color: theme.tint }]}>Resend</ThemedText>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingContainer>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingTop: 64,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  titleText: {
    textAlign: 'center',
    marginBottom: 14,
  },
  subtitleText: {
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
    maxWidth: 300,
  },
  codeMessage: {
    textAlign: 'center',
    fontSize: 13,
    marginTop: -18,
    marginBottom: 16,
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
    marginBottom: 32,
  },
  codeCell: {
    width: 52,
    height: 64,
    borderRadius: 18,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeCellText: {
    fontSize: 24,
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  actionSection: {
    alignItems: 'center',
    width: '100%',
  },
  primaryButton: {
    width: '100%',
    maxWidth: 520,
    paddingVertical: 16,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 42,
  },
  primaryButtonPressed: {
    opacity: 0.92,
  },
  primaryButtonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 22,
    gap: 8,
  },
  resendText: {
    color: '#9ca3af',
    fontSize: 15,
  },
  resendLink: {
    fontSize: 15,
    textDecorationLine: 'underline',
  },
});