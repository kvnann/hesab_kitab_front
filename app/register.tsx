import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, Text, type TextInputInstance } from 'react-native';
import { authApi } from '../src/api/endpoints';
import { useAuthStore } from '../src/auth/store';
import { AuthLayout } from '../src/components/AuthLayout';
import { FormField, PrimaryButton } from '../src/components/ui';
import { font } from '../src/theme/tokens';
import { useTheme } from '../src/theme/theme';
import { useI18n } from '../src/i18n';

export default function RegisterScreen() {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const setSession = useAuthStore((state) => state.setSession);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const usernameRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const valid = fullName.trim().length > 0 && username.trim().length >= 3 && password.length >= 8;

  async function submit() {
    if (!valid || busy) return;
    setError(null);
    setBusy(true);
    try {
      const result = await authApi.signup({
        username: username.trim(),
        password,
        fullName: fullName.trim(),
      });
      await setSession(result.user, result.tokens);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.auth.registerFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={t.auth.register} subtitle={t.auth.registerSubtitle} back>
      <FormField
        placeholder={t.auth.fullName}
        value={fullName}
        onChangeText={setFullName}
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => usernameRef.current?.focus()}
        style={{ flex: 0 }}
      />
      <FormField
        ref={usernameRef}
        placeholder={t.auth.usernameHint}
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="username"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
        style={{ flex: 0 }}
      />
      <FormField
        ref={passwordRef}
        placeholder={t.auth.passwordHint}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        onSubmitEditing={() => void submit()}
        style={{ flex: 0 }}
      />

      {error ? (
        <Text style={[type.secondary, { color: colors.semantic.negative }]}>{error}</Text>
      ) : null}

      <PrimaryButton
        title={t.auth.registerAction}
        onPress={() => void submit()}
        loading={busy}
        disabled={!valid}
      />

      <Pressable onPress={() => router.back()} style={{ marginTop: 6 }}>
        <Text style={[type.body, { textAlign: 'center', color: colors.text.secondary }]}>
          {t.auth.haveAccount}{' '}
          <Text style={{ fontFamily: font.bold, color: colors.text.primary }}>
            {t.auth.signIn}
          </Text>
        </Text>
      </Pressable>
    </AuthLayout>
  );
}
