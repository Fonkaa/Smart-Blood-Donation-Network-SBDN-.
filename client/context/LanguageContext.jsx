import React, { createContext, useContext, useState, useEffect } from 'react';
import en from '../locales/en';
import am from '../locales/am';
import om from '../locales/om';

const translations = { en, am, om };
const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
  const [locale, setLocale] = useState(() => {
    return localStorage.getItem('sbdn_lang') || 'en';
  });

  const changeLanguage = (lang) => {
    if (translations[lang]) {
      setLocale(lang);
      localStorage.setItem('sbdn_lang', lang);
      document.documentElement.lang = lang;
    }
  };

  const t = (key) => {
    return translations[locale]?.[key] || translations['en'][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ locale, changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);