'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { DICTIONARY } from '../lib/i18n';

const STORAGE_KEY = 'sb_lang';

const LanguageContext = createContext({
  lang: 'en',
  t: DICTIONARY.en,
  toggleLanguage: () => {},
  setLanguage: () => {},
});

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState('en');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'te' || saved === 'en') {
      setLang(saved);
      document.documentElement.lang = saved;
    }
  }, []);

  function setLanguage(next) {
    const valid = next === 'te' ? 'te' : 'en';
    setLang(valid);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, valid);
      document.documentElement.lang = valid;
    }
  }

  function toggleLanguage() {
    setLanguage(lang === 'en' ? 'te' : 'en');
  }

  const t = DICTIONARY[lang] || DICTIONARY.en;

  return (
    <LanguageContext.Provider value={{ lang, t, toggleLanguage, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
