import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/AuthProvider';
import { colors, radius, spacing } from '@/theme';

export default function LoginScreen() {
  const { signInWithGoogle, configured } = useAuth();
  const [busy, setBusy] = useState(false);

  async function handleSignIn() {
    setBusy(true);
    const { error } = await signInWithGoogle();
    setBusy(false);
    if (error) Alert.alert('Sign-in failed', error);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.hero}>
        <View style={styles.logo}>
          <Ionicons name="people" size={40} color={colors.onAccent} />
        </View>
        <Text style={styles.title}>Personal CRM</Text>
        <Text style={styles.subtitle}>
          Keep your network close. Sync contacts and follow-ups with Google.
        </Text>
      </View>

      <View style={styles.footer}>
        <Pressable
          onPress={handleSignIn}
          disabled={busy || !configured}
          accessibilityRole="button"
          accessibilityLabel="Continue with Google"
          style={({ pressed }) => [
            styles.button,
            (pressed || busy) && { opacity: 0.85 },
            !configured && { opacity: 0.5 },
          ]}
        >
          {busy ? (
            <ActivityIndicator color={colors.onAccent} />
          ) : (
            <>
              <Ionicons name="logo-google" size={18} color={colors.onAccent} />
              <Text style={styles.buttonText}>Continue with Google</Text>
            </>
          )}
        </Pressable>
        {!configured ? (
          <Text style={styles.warning}>Supabase is not configured — check your .env file.</Text>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'space-between',
    padding: spacing.xl,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: radius.xl,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: colors.text,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
    lineHeight: 22,
  },
  footer: {
    gap: spacing.md,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
  },
  buttonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: colors.onAccent,
  },
  warning: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: colors.warning,
    textAlign: 'center',
  },
});
