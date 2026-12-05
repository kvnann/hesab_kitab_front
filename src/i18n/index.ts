import { create } from 'zustand';
import { az } from './locales/az';
import { en } from './locales/en';
import { ru } from './locales/ru';
import type { Translations } from './types';

export type { DateNames, Translations } from './types';

export const LANGUAGES = {
  az: { label: 'Azərbaycanca', flag: '🇦🇿', locale: 'az-AZ', translations: az },
  en: { label: 'English', flag: '🇺🇸', locale: 'en-US', translations: en },
  ru: { label: 'Русский', flag: '🇷🇺', locale: 'ru-RU', translations: ru },
} satisfies Record<
  string,
  { label: string; flag: string; locale: string; translations: Translations }
>;

export type Language = keyof typeof LANGUAGES;

export const DEFAULT_LANGUAGE: Language = 'az';

export const LANGUAGE_CODES = Object.keys(LANGUAGES) as Language[];

export function isLanguage(value: string | null): value is Language {
  return value !== null && value in LANGUAGES;
}

interface LanguageState {
  language: Language;
  setLanguage: (language: Language) => void;
}

export const useLanguageStore = create<LanguageState>((set) => ({
  language: DEFAULT_LANGUAGE,
  setLanguage: (language) => set({ language }),
}));

export function useI18n() {
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  const definition = LANGUAGES[language];
  return {
    t: definition.translations,
    language,
    locale: definition.locale,
    setLanguage,
  };
}

export function getTranslations(): Translations {
  return LANGUAGES[useLanguageStore.getState().language].translations;
}
