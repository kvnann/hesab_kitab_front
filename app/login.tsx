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

export default function LoginScreen() {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const setSession = useAuthStore((state) => state.setSession);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);

  const valid = username.trim().length > 0 && password.length > 0;

  async function submit() {
    if (!valid || busy) return;
    setError(null);
    setBusy(true);
    try {
      const result = await authApi.login({ username: username.trim(), password });
      await setSession(result.user, result.tokens);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.auth.loginFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={t.auth.loginTitle} subtitle={t.auth.loginSubtitle}>
      <FormField
        placeholder={t.auth.username}
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        testID="login-username"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
        style={{ flex: 0 }}
      />
      <FormField
        ref={passwordRef}
        placeholder={t.auth.password}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        testID="login-password"
        returnKeyType="done"
        onSubmitEditing={() => void submit()}
        style={{ flex: 0 }}
      />

      {error ? (
        <Text style={[type.secondary, { color: colors.semantic.negative }]}>{error}</Text>
      ) : null}

      <PrimaryButton
        title={t.auth.signIn}
        onPress={() => void submit()}
        loading={busy}
        disabled={!valid}
      />

      <Pressable onPress={() => router.push('/register')} style={{ marginTop: 6 }}>
        <Text style={[type.body, { textAlign: 'center', color: colors.text.secondary }]}>
          {t.auth.noAccount}{' '}
          <Text style={{ fontFamily: font.bold, color: colors.text.primary }}>
            {t.auth.register}
          </Text>
        </Text>
      </Pressable>
    </AuthLayout>
  );
}
