import { readPreference, writePreference } from '../utils/preference';
import { isLanguage, useLanguageStore } from './index';

const LANGUAGE_KEY = 'hesab_kitab.language';

let saving = false;

export async function hydrateLanguage(): Promise<void> {
  const stored = await readPreference(LANGUAGE_KEY);
  if (isLanguage(stored)) useLanguageStore.setState({ language: stored });
  if (saving) return;
  saving = true;
  useLanguageStore.subscribe((state, previous) => {
    if (state.language !== previous.language) {
      void writePreference(LANGUAGE_KEY, state.language);
    }
  });
}
