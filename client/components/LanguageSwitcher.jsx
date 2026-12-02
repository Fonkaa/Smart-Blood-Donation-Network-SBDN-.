import React from 'react';
import { useLanguage } from '../context/LanguageContext';
export default function LanguageSwitcher() {
  const { locale, changeLanguage } = useLanguage();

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
    <div className="flex items-center">
      <select
        value={locale || localStorage.getItem('app_lang') || 'en'}
        onChange={handleSelect}
        className="notranslate px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer focus:outline-none hover:border-slate-300 transition"
      >
        <option value="en">English</option>
        <option value="am">አማርኛ</option>
        <option value="om">Afaan Oromoo</option>
      </select>
    </div>
  );
}