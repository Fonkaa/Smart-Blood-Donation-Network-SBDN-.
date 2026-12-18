import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

const LANGUAGE_OPTIONS = [
  { value: 'en', full: 'English', short: 'EN' },
  { value: 'am', full: 'አማርኛ', short: 'አማ' },
  { value: 'om', full: 'Afaan Oromoo', short: 'AF' },
];

export default function LanguageSwitcher() {
  const { locale, changeLanguage } = useLanguage();
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(max-width: 639px)');
    const updateMatch = (e) => setIsMobile(e.matches);
    setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener('change', updateMatch);
    return () => mediaQuery.removeEventListener('change', updateMatch);
  }, []);

  const handleSelect = (e) => {
    const nextLang = e.target.value;
    localStorage.setItem('app_lang', nextLang);

    if (nextLang === 'en') {
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
      if (window.location.hostname) {
        document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=${window.location.hostname}; path=/;`;
      }
    } else {
      document.cookie = `googtrans=/en/${nextLang}; path=/;`;
      if (window.location.hostname) {
        document.cookie = `googtrans=/en/${nextLang}; path=/; domain=${window.location.hostname}; path=/;`;
      }
      const combo = document.querySelector('.goog-te-combo');
      if (combo) {
        combo.value = nextLang;
        combo.dispatchEvent(new Event('change'));
      }
    }

    if (typeof changeLanguage === 'function') {
      changeLanguage(nextLang);
    }
  };

  return (
    <div className="inline-flex items-center w-fit shrink-0">
      <select
        aria-label="Select language"
        value={locale || localStorage.getItem('app_lang') || 'en'}
        onChange={handleSelect}
        className="notranslate w-auto max-w-[4.5rem] sm:max-w-none px-2 py-1.5 sm:px-3 sm:py-2 bg-slate-100 border border-slate-200 rounded-xl text-[11px] sm:text-xs font-bold text-slate-700 cursor-pointer focus:outline-none hover:border-slate-300 transition"
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {isMobile ? opt.short : opt.full}
          </option>
        ))}
      </select>
    </div>
  );
}
