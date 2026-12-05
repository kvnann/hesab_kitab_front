import Constants, { ExecutionEnvironment } from 'expo-constants';
import { getLocales } from 'expo-localization';
import { AppState, Platform, Settings } from 'react-native';
import { readPreference, writePreference } from '../utils/preference';
import { chooseLanguage } from './chooseLanguage';
import { DEFAULT_LANGUAGE, isLanguage, useLanguageStore, type Language } from './index';

const LANGUAGE_KEY = 'hesab_kitab.language';
const SYSTEM_LANGUAGE_KEY = 'hesab_kitab.system_language';

let started = false;

function systemLanguage(): Language | null {
  try {
    for (const locale of getLocales()) {
      if (isLanguage(locale.languageCode)) return locale.languageCode;
    }
  } catch {
    return null;
  }
  return null;
}

const ownsSystemLanguage =
  Platform.OS === 'ios' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

async function syncSystemLanguage(language: Language): Promise<void> {
  if (!ownsSystemLanguage) return;
  try {
    Settings.set({ AppleLanguages: [language] });
  } catch {
    return;
  }
  await writePreference(SYSTEM_LANGUAGE_KEY, language);
}

async function applySystemLanguage(): Promise<void> {
  const [stored, lastSeen] = await Promise.all([
    readPreference(LANGUAGE_KEY),
    readPreference(SYSTEM_LANGUAGE_KEY),
  ]);
  const system = systemLanguage();
  const language = chooseLanguage<Language>({
    stored: isLanguage(stored) ? stored : null,
    system,
    lastSeenSystem: isLanguage(lastSeen) ? lastSeen : null,
    fallback: DEFAULT_LANGUAGE,
  });
  if (useLanguageStore.getState().language !== language) {
    useLanguageStore.setState({ language });
  }
  if (stored !== language) await writePreference(LANGUAGE_KEY, language);
  if (system !== null && system !== lastSeen) await writePreference(SYSTEM_LANGUAGE_KEY, system);
  if (system !== language) await syncSystemLanguage(language);
}

export async function hydrateLanguage(): Promise<void> {
  await applySystemLanguage();
  if (started) return;
  started = true;
  useLanguageStore.subscribe((state, previous) => {
    if (state.language !== previous.language) {
      void writePreference(LANGUAGE_KEY, state.language);
      void syncSystemLanguage(state.language);
    }
  });
  if (Platform.OS !== 'android') return;
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void applySystemLanguage();
  });
}
