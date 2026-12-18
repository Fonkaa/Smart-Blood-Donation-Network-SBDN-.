import { useEffect } from 'react';

export function applyGoogleLang(lang) {
  if (!lang || lang === 'en') return false;
  const combo = document.querySelector('.goog-te-combo');
  if (!combo) return false;
  combo.value = lang;                                   // always re-apply, even if equal
  combo.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

export default function useGoogleTranslateSync(deps = []) {
  useEffect(() => {
    const lang = localStorage.getItem('app_lang');
    if (!lang || lang === 'en') return;

    document.cookie = `googtrans=/en/${lang}; path=/`;
    const timers = [200, 900, 2000].map((ms) => setTimeout(() => applyGoogleLang(lang), ms));
    return () => timers.forEach(clearTimeout);
  }, deps);
}
