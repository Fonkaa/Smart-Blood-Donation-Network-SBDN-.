import React, { createContext, useState, useEffect, useRef } from 'react';
import en from '../locales/en';
import am from '../locales/am';
import om from '../locales/om';

const translations = { en, am, om };
export const LanguageContext = createContext(null);

function setGoogleTranslateCookie(lang) {
  if (!lang || lang === 'en') {
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    if (window.location.hostname) {
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
    }
    return;
  }

  document.cookie = `googtrans=/en/${lang}; path=/;`;
  if (window.location.hostname) {
    document.cookie = `googtrans=/en/${lang}; path=/; domain=${window.location.hostname};`;
  }
}

function syncGoogleComboOnce(lang) {
  if (!lang || lang === 'en') return;
  const combo = document.querySelector('.goog-te-combo');
  if (combo && combo.value !== lang) {
    combo.value = lang;
    combo.dispatchEvent(new Event('change'));
  }
}

export const LanguageProvider = ({ children }) => {
  const [locale, setLocale] = useState(() => {
    return (
      localStorage.getItem('sbdn_lang') ||
      localStorage.getItem('app_lang') ||
      'en'
    );
  });

  const isSyncingRef = useRef(false);

  const runSafeSync = (targetLang) => {
    if (isSyncingRef.current || !targetLang || targetLang === 'en') return;
    isSyncingRef.current = true;
    try {
      syncGoogleComboOnce(targetLang);
    } finally {
      setTimeout(() => {
        isSyncingRef.current = false;
      }, 400);
    }
  };

  const changeLanguage = (lang) => {
    const nextLang = translations[lang] ? lang : 'en';
    setLocale(nextLang);
    localStorage.setItem('sbdn_lang', nextLang);
    localStorage.setItem('app_lang', nextLang);
    document.documentElement.lang = nextLang;
    setGoogleTranslateCookie(nextLang);

    if (nextLang === 'en') {
      const combo = document.querySelector('.goog-te-combo');
      if (combo && combo.value) {
        combo.value = '';
        combo.dispatchEvent(new Event('change'));
      }
      return;
    }

    runSafeSync(nextLang);
    setTimeout(() => runSafeSync(nextLang), 350);
  };

  useEffect(() => {
    document.documentElement.lang = locale;
    setGoogleTranslateCookie(locale);

    if (!locale || locale === 'en') return;

    runSafeSync(locale);
    const t1 = setTimeout(() => runSafeSync(locale), 450);

    return () => {
      clearTimeout(t1);
    };
  }, [locale]);

  const t = (key) => {
    return translations[locale]?.[key] || translations['en']?.[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ locale, changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};