import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { UI_TRANSLATIONS, UiTranslationBundle } from './translations';

export type Language = 'ar' | 'sdh' | 'en';

export const SUPPORTED_LANGUAGES: ReadonlyArray<{
  code: Language;
  nativeLabel: string;
  shortLabel: string;
  dir: 'rtl' | 'ltr';
}> = [
  { code: 'ar', nativeLabel: 'العربية', shortLabel: 'عربي', dir: 'rtl' },
  { code: 'sdh', nativeLabel: 'کوردیی خوارگ (فیلی)', shortLabel: 'کوردی', dir: 'rtl' },
  { code: 'en', nativeLabel: 'English', shortLabel: 'EN', dir: 'ltr' }
];

export const LANGUAGE_STORAGE_KEY = 'wiki_feyli_lang';

interface LanguageContextValue {
  lang: Language;
  dir: 'rtl' | 'ltr';
  isRtl: boolean;
  isAr: boolean;
  isSdh: boolean;
  isEn: boolean;
  ui: UiTranslationBundle;
  setLang: (next: Language) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'ar',
  dir: 'rtl',
  isRtl: true,
  isAr: true,
  isSdh: false,
  isEn: false,
  ui: UI_TRANSLATIONS.ar,
  setLang: () => {},
  toggleLang: () => {}
});

function isValidLanguage(value: string | null): value is Language {
  return value === 'ar' || value === 'sdh' || value === 'en';
}

function readInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'ar';
  try {
    const urlLang = new URLSearchParams(window.location.search).get('lang');
    if (isValidLanguage(urlLang)) {
      return urlLang;
    }
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isValidLanguage(saved)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'ar';
}

function persistLanguageToDomAndStorage(lang: Language) {
  if (typeof document !== 'undefined') {
    const dir = lang === 'en' ? 'ltr' : 'rtl';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLanguage);

  useEffect(() => {
    persistLanguageToDomAndStorage(lang);
  }, [lang]);

  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === LANGUAGE_STORAGE_KEY && isValidLanguage(event.newValue)) {
        setLangState(event.newValue);
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const setLang = useCallback((next: Language) => {
    persistLanguageToDomAndStorage(next);
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: Language = prev === 'ar' ? 'sdh' : prev === 'sdh' ? 'en' : 'ar';
      persistLanguageToDomAndStorage(next);
      return next;
    });
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      dir: lang === 'en' ? 'ltr' : 'rtl',
      isRtl: lang !== 'en',
      isAr: lang === 'ar',
      isSdh: lang === 'sdh',
      isEn: lang === 'en',
      ui: UI_TRANSLATIONS[lang] ?? UI_TRANSLATIONS.ar,
      setLang,
      toggleLang
    }),
    [lang, setLang, toggleLang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
