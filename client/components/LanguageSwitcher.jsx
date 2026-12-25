import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

const LANGUAGE_OPTIONS = [
  { value: 'en', full: 'English', short: 'EN' },
  { value: 'am', full: 'አማርኛ', short: 'አማ' },
  { value: 'om', full: 'Afaan Oromoo', short: 'AF' },
];

const SWITCHER_STYLES = `
  .sbls { position: relative; display: inline-flex; align-items: center; width: fit-content; flex-shrink: 0; color: #A3122A; }
  .sbls > svg { position: absolute; left: 12px; pointer-events: none; }
  .sbls select { min-height: 38px; padding: 0 12px 0 34px; border-radius: 999px; border: 1px solid #E6DCCB; background: #FFFDF9; color: #1F1A19; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; font-size: 12px; font-weight: 600; cursor: pointer; transition: border-color .2s, box-shadow .2s; }
  .sbls select:hover { border-color: #B8924F; box-shadow: 0 8px 16px -12px rgba(42,7,13,.4); }
  .sbls select:focus-visible { outline: 2px solid #B8924F; outline-offset: 2px; }
`;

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
    <div className="sbls">
      <style>{SWITCHER_STYLES}</style>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.7 3.6 5.7 3.6 9S14.5 18.3 12 21c-2.5-2.7-3.6-5.7-3.6-9S9.5 5.7 12 3Z" />
      </svg>
      <select
        aria-label="Select language"
        value={locale || localStorage.getItem('app_lang') || 'en'}
        onChange={handleSelect}
        className="notranslate w-auto max-w-[6rem] sm:max-w-none"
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