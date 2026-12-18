import React, { createContext, useContext, useState, useEffect } from 'react';
import en from '../locales/en';
import am from '../locales/am';
import om from '../locales/om';

const translations = { en, am, om };
export const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(() => {
    const saved =
      localStorage.getItem('sbdn_lang') ||
      localStorage.getItem('app_lang') ||
      'en';
    return translations[saved] ? saved : 'en';
  });

  useEffect(() => {
    localStorage.setItem('sbdn_lang', lang);
    localStorage.setItem('app_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const changeLanguage = (nextLang) => {
    setLang(translations[nextLang] ? nextLang : 'en');
  };

  const t = (key) => {
    return translations[lang]?.[key] ?? translations.en?.[key] ?? key;
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        locale: lang,
        setLang: changeLanguage,
        changeLanguage,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
};
