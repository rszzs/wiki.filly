import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { UI_TRANSLATIONS, UiTranslationBundle } from './translations';

export type Language = 'ar' | 'en';

export const LANGUAGE_STORAGE_KEY = 'wiki_feyli_lang';

interface LanguageContextValue {
  lang: Language;
  dir: 'rtl' | 'ltr';
  isRtl: boolean;
  isEn: boolean;
  ui: UiTranslationBundle;
  setLang: (next: Language) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'ar',
  dir: 'rtl',
  isRtl: true,
  isEn: false,
  ui: UI_TRANSLATIONS.ar,
  setLang: () => {},
  toggleLang: () => {}
});

function readInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'ar';
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'en' || saved === 'ar') {
      return saved;
    }
    const urlLang = new URLSearchParams(window.location.search).get('lang');
    if (urlLang === 'en' || urlLang === 'ar') {
      return urlLang;
    }
  } catch {
    // ignore storage errors
  }
  return 'ar';
}

function persistLanguageToDomAndStorage(lang: Language) {
  if (typeof document !== 'undefined') {
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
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
      if (event.key === LANGUAGE_STORAGE_KEY && (event.newValue === 'ar' || event.newValue === 'en')) {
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
      const next: Language = prev === 'ar' ? 'en' : 'ar';
      persistLanguageToDomAndStorage(next);
      return next;
    });
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      isRtl: lang === 'ar',
      isEn: lang === 'en',
      ui: UI_TRANSLATIONS[lang],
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
