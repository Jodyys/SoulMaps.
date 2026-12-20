import { createContext, useContext, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'id';

const LANG_KEY = 'soulmaps-lang';

type LanguageContextValue = {
  lang: Lang;
  setLang: (next: Lang) => void;
  t: (en: string, id: string) => string;
};

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'id',
  setLang: () => {},
  t: (_en, id) => id,
});

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'id'));

  function setLang(next: Lang) {
    localStorage.setItem(LANG_KEY, next);
    setLangState(next);
  }

  function t(en: string, id: string) {
    return lang === 'id' ? id : en;
  }

  return <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>;
}
