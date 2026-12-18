import { useEffect, useState } from 'react';

// Returns the currently selected app language ('en' | 'am' | 'om').
export default function useAppLang() {
  const [lang, setLang] = useState(() => localStorage.getItem('app_lang') || 'en');

  useEffect(() => {
    const onChange = (e) => {
      setLang(e?.detail?.lang || localStorage.getItem('app_lang') || 'en');
    };
    const onStorage = (e) => {
      if (e.key === 'app_lang') setLang(e.newValue || 'en');
    };
    window.addEventListener('sbdn-language-change', onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('sbdn-language-change', onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return lang;
}
