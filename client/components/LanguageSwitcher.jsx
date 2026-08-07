import React, { useContext } from 'react';
import { TranslationContext } from 'react-auto-google-translate';

export default function LanguageSwitcher() {
  const { changeLanguage } = useContext(TranslationContext);

  return (
    <div className="flex items-center">
      <select
        onChange={(e) => changeLanguage(e.target.value)}
        className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer focus:outline-none"
      >
        <option value="en">English</option>
        <option value="am">አማርኛ</option>
        <option value="om">Afaan Oromoo</option>
      </select>
    </div>
  );
}