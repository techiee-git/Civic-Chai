import { useState, useEffect } from 'react';
import { translations } from '../i18n/translations';

type LanguageType = 'en' | 'hi' | 'mr';

export function useLanguage() {
  const [currentLanguage, setCurrentLanguage] = useState<LanguageType>('en');
  const [t, setT] = useState(translations.en);

  useEffect(() => {
    // Load from localStorage if available
    const saved = localStorage.getItem('civic-chai-language') as LanguageType | null;
    if (saved && translations[saved]) {
      setCurrentLanguage(saved);
      setT(translations[saved]);
    }
  }, []);

  const changeLanguage = (lang: LanguageType) => {
    if (translations[lang]) {
      setCurrentLanguage(lang);
      setT(translations[lang]);
      localStorage.setItem('civic-chai-language', lang);

      // Set HTML lang attribute
      document.documentElement.lang = lang;
    }
  };

  return {
    currentLanguage,
    t,
    changeLanguage
  };
}
