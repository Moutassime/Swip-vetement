import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { STRINGS } from '@/constants/strings';
import { BUTTON, COLORS, FONTS, SCREEN } from '@/constants/theme';
import { social } from '@/lib/social';

function Field(props: React.ComponentProps<typeof TextInput> & { label: string }) {
  const { label, ...input } = props;
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        placeholderTextColor={COLORS.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel={label}
        {...input}
      />
    </View>
  );
}

/** Log in or create an account, Instagram-style. Shown until the phone has an account. */
export function Auth() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [login, setLogin] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signup = mode === 'signup';

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      if (signup) await social.signup({ username: login, email, password, display_name: name });
      else await social.login(login, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error');
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.logo}>{STRINGS.appName}</Text>
          <Text style={styles.tagline}>Find your fits. Send them to your friends.</Text>

          <Field
            label={signup ? 'Username' : 'Username or email'}
            value={login}
            onChangeText={setLogin}
            placeholder={signup ? 'your.username' : 'your.username'}
          />
          {signup && (
            <>
              <Field label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" placeholder="toi@mail.com" />
              <Field label="Display name" value={name} onChangeText={setName} autoCapitalize="words" placeholder="First name" />
            </>
          )}
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="At least 6 characters"
            onSubmitEditing={submit}
          />
          {error && <Text style={styles.error}>{error}</Text>}

          <Pressable
            style={({ pressed }) => [styles.button, (pressed || busy) && styles.pressed]}
            onPress={submit}
            disabled={busy}
            accessibilityRole="button">
            {busy ? (
              <ActivityIndicator color={COLORS.onButton} />
            ) : (
              <Text style={styles.buttonText}>{signup ? 'Create my account' : 'Sign in'}</Text>
            )}
          </Pressable>
          <Pressable
            onPress={() => {
              setMode(signup ? 'login' : 'signup');
              setError(null);
            }}
            style={styles.switch}
            accessibilityRole="button">
            <Text style={styles.switchText}>
              {signup ? 'Already have an account? Sign in' : 'No account? Create one'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: SCREEN,
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: 28, gap: 14 },
  logo: { fontFamily: FONTS.black, fontSize: 40, letterSpacing: -1.5, color: COLORS.text, textAlign: 'center' },
  tagline: { fontFamily: FONTS.regular, fontSize: 15, color: COLORS.textMuted, textAlign: 'center', marginBottom: 18 },
  field: { gap: 6 },
  label: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.textMuted },
  input: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    color: COLORS.text,
    paddingHorizontal: 16,
    fontFamily: FONTS.medium,
    fontSize: 16,
  },
  error: { color: COLORS.danger, fontFamily: FONTS.medium, fontSize: 14, textAlign: 'center' },
  button: { ...BUTTON, height: 54, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  buttonText: { color: COLORS.onButton, fontFamily: FONTS.bold, fontSize: 16 },
  switch: { height: 44, alignItems: 'center', justifyContent: 'center' },
  switchText: { color: COLORS.text, fontFamily: FONTS.semibold, fontSize: 15 },
  pressed: { opacity: 0.8 },
});
