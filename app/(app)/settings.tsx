import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { signOutEverywhere } from '../../src/auth/session';
import { useAuthStore } from '../../src/auth/store';
import {
  BackButton,
  Card,
  Hairline,
  PrimaryButton,
  SecondaryButton,
  Segmented,
} from '../../src/components/ui';
import { createAndShareBackup, pickBackupFile, restoreBackup } from '../../src/features/backup';
import { userFolderName } from '../../src/features/backupPaths';
import {
  chooseAndroidBackupFolder,
  useAutoBackupStore,
  type BackupLocation,
} from '../../src/features/autoBackup';
import { font, layout } from '../../src/theme/tokens';
import { ScreenBackground } from '../../src/components/screen';
import { formatFullDate, toIsoDate, todayIso } from '../../src/utils/date';
import { useTheme, useThemeStore, type Scheme } from '../../src/theme/theme';
import { useI18n } from '../../src/i18n';
import { requireOnline } from '../../src/offline/network';
import { confirmAction } from '../../src/utils/confirm';
import { LanguageSelector } from '../../src/components/LanguageSelector';

export default function SettingsScreen() {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((state) => state.user);
  const scheme = useThemeStore((state) => state.pendingScheme ?? state.scheme);
  const requestScheme = useThemeStore((state) => state.requestScheme);

  const [working, setWorking] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function backup() {
    setError(null);
    setDone(null);
    setWorking(true);
    try {
      const result = await createAndShareBackup();
      const { contacts, wagons, transactions } = result.backup.counts;
      setDone(
        t.settings.backupCounts(contacts, wagons, transactions) +
          (result.shared ? '' : `\n${t.settings.backupFile(result.fileName)}`),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : t.settings.backupFailed);
    } finally {
      setWorking(false);
    }
  }

  return (
    <ScreenBackground>
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: layout.screenPadding,
          paddingTop: 8,
          paddingBottom: insets.bottom + 40,
          gap: 14,
          maxWidth: 560,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <BackButton />
        <View>
          <Text style={type.screenTitle}>{t.settings.title}</Text>
          <Text style={[type.body, { color: colors.text.secondary, marginTop: 4 }]}>
            {t.settings.subtitle}
          </Text>
        </View>

        <Text style={type.label}>{t.settings.accountSection}</Text>
        <Card style={{ paddingHorizontal: 16 }}>
          <View style={styles.row}>
            <Text style={[type.body, { color: colors.text.secondary }]}>{t.settings.user}</Text>
            <Text style={[type.body, { fontSize: 16 }]}>{user?.fullName ?? ''}</Text>
          </View>
          <Hairline />
          <View style={styles.row}>
            <Text style={[type.body, { color: colors.text.secondary }]}>{t.auth.username}</Text>
            <Text style={[type.body, { fontSize: 16 }]}>{user?.username ?? ''}</Text>
          </View>
          <Hairline />
          <Pressable onPress={() => void signOutEverywhere()}>
            {({ pressed }) => (
              <View style={[styles.row, pressed && { opacity: 0.6 }]}>
                <Text style={[type.body, { color: colors.semantic.negative, fontFamily: font.bold }]}>
                  {t.settings.signOut}
                </Text>
              </View>
            )}
          </Pressable>
        </Card>

        <Text style={type.label}>{t.settings.languageSection}</Text>
        <Card style={{ padding: 16 }}>
          <LanguageSelector />
        </Card>

        <Text style={type.label}>{t.settings.appearanceSection}</Text>
        <Card style={{ padding: 16, gap: 12 }}>
          <Segmented
            options={[
              { value: 'dark' as Scheme, label: t.settings.dark },
              { value: 'light' as Scheme, label: t.settings.light },
            ]}
            value={scheme}
            onChange={requestScheme}
          />
          <Text style={[type.secondary, { color: colors.text.tertiary, lineHeight: 18 }]}>
            {t.settings.rememberedHint}
          </Text>
        </Card>

        <Text style={type.label}>{t.settings.backupSection}</Text>
        <AutoBackupCard />
        <Card style={{ padding: 16, gap: 12 }}>
          <Text style={[type.body, { color: colors.text.secondary, lineHeight: 20 }]}>
            {t.settings.backupDescription}
          </Text>

          <PrimaryButton
            title={t.settings.backupAction}
            onPress={() => void backup()}
            loading={working}
          />

          {done ? (
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
              <Ionicons name="checkmark-circle" size={18} color={colors.semantic.positive} />
              <Text style={[type.secondary, { color: colors.semantic.positive, flex: 1, lineHeight: 18 }]}>
                {t.settings.backupReady(formatFullDate(todayIso(), t.dates))}
                {'\n'}
                {done}
              </Text>
            </View>
          ) : null}

          {error ? (
            <Text style={[type.secondary, { color: colors.semantic.negative }]}>{error}</Text>
          ) : null}

          <Text style={[type.secondary, { color: colors.text.tertiary, lineHeight: 18 }]}>
            {t.settings.backupWarning}
          </Text>
        </Card>

        <Text style={type.label}>{t.settings.restoreSection}</Text>
        <RestoreCard />

        <Text style={[type.secondary, { color: colors.text.tertiary, lineHeight: 18 }]}>
          {t.settings.currencyNote}
        </Text>
      </ScrollView>
    </View>
    </ScreenBackground>
  );
}

const styles = {
  row: {
    height: 56,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
};

function AutoBackupCard() {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const { lastSavedAt, location, failed } = useAutoBackupStore();
  const username = useAuthStore((state) => state.user?.username ?? '');
  const folder = userFolderName(username);

  const locationText: Record<BackupLocation, string> = {
    'files-app': t.backup.locationFilesApp(folder),
    'picked-folder': t.backup.locationPicked(folder),
    'app-storage': t.backup.locationApp(folder),
  };
  const saved = lastSavedAt ? new Date(lastSavedAt) : null;
  const status = saved
    ? t.backup.lastSaved(
        formatFullDate(toIsoDate(saved), t.dates),
        `${String(saved.getHours()).padStart(2, '0')}:${String(saved.getMinutes()).padStart(2, '0')}`,
      )
    : t.backup.notYet;

  return (
    <Card style={{ padding: 16, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons
          name={failed ? 'alert-circle' : 'shield-checkmark'}
          size={18}
          color={failed ? colors.semantic.negative : colors.semantic.positive}
        />
        <Text style={[type.body, { fontFamily: font.semibold }]}>{t.backup.autoTitle}</Text>
      </View>
      <Text style={[type.secondary, { color: colors.text.secondary, lineHeight: 18 }]}>
        {t.backup.autoDescription}
      </Text>
      <Text style={[type.secondary, { color: colors.text.secondary, lineHeight: 18 }]}>
        {t.backup.contents}
      </Text>
      <Text style={[type.secondary, { lineHeight: 18 }]}>{status}</Text>
      {location ? (
        <Text style={[type.secondary, { color: colors.text.tertiary, lineHeight: 18 }]}>
          {locationText[location]}
        </Text>
      ) : null}
      {failed ? (
        <Text style={[type.secondary, { color: colors.semantic.negative, lineHeight: 18 }]}>
          {t.backup.failed}
        </Text>
      ) : null}
      {Platform.OS === 'android' ? (
        <Pressable onPress={() => void chooseAndroidBackupFolder()}>
          {({ pressed }) => (
            <Text
              style={[
                type.body,
                { color: colors.text.primary, fontFamily: font.bold, opacity: pressed ? 0.6 : 1 },
              ]}
            >
              {t.backup.chooseFolder}
            </Text>
          )}
        </Pressable>
      ) : null}
    </Card>
  );
}

function RestoreCard() {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const [working, setWorking] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function restore(file: unknown) {
    setWorking(true);
    try {
      const result = await restoreBackup(file);
      setDone(
        t.settings.restoreDone(
          t.settings.backupCounts(result.contacts, result.wagons, result.transactions),
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : t.settings.restoreFailed);
    } finally {
      setWorking(false);
    }
  }

  async function pick() {
    setError(null);
    setDone(null);
    if (!requireOnline()) return;
    try {
      const picked = await pickBackupFile();
      if (picked.canceled) return;
      const { summary } = picked;
      const date = summary.exportedAt
        ? formatFullDate(toIsoDate(new Date(summary.exportedAt)), t.dates)
        : null;
      confirmAction({
        title: t.settings.restoreTitle,
        message: t.settings.restoreConfirm(
          t.settings.backupCounts(summary.contacts, summary.wagons, summary.transactions),
          date,
        ),
        confirmLabel: t.settings.restoreConfirmLabel,
        cancelLabel: t.common.cancel,
        destructive: false,
        onConfirm: () => void restore(picked.file),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : t.settings.restoreFailed);
    }
  }

  return (
    <Card style={{ padding: 16, gap: 12 }}>
      <Text style={[type.body, { color: colors.text.secondary, lineHeight: 20 }]}>
        {t.settings.restoreDescription}
      </Text>
      <SecondaryButton
        title={t.settings.restoreAction}
        onPress={() => void pick()}
        disabled={working}
      />
      {done ? (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
          <Ionicons name="checkmark-circle" size={18} color={colors.semantic.positive} />
          <Text style={[type.secondary, { color: colors.semantic.positive, flex: 1, lineHeight: 18 }]}>
            {done}
          </Text>
        </View>
      ) : null}
      {error ? (
        <Text style={[type.secondary, { color: colors.semantic.negative, lineHeight: 18 }]}>
          {error}
        </Text>
      ) : null}
    </Card>
  );
}
