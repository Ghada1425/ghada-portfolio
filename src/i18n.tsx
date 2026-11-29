import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { COPY, type Copy, type Lang } from './content';
import { world } from './world/store';

type Ctx = { lang: Lang; t: Copy; setLang: (l: Lang) => void };
const LangCtx = createContext<Ctx | null>(null);

function initialLang(): Lang {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'en' || q === 'ar') return q;
    const s = localStorage.getItem('lang');
    if (s === 'en' || s === 'ar') return s;
  } catch {
    /* storage unavailable */
  }
  return 'en'; // English by default; Arabic via the switcher (choice is remembered)
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    world.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = lang === 'ar' ? 'غاده العايدي — Ghada Alaidi' : 'Ghada Alaidi — غاده العايدي';
  }, [lang]);
  // a language is remembered only once the visitor actually chooses one
  const choose = (l: Lang) => {
    try {
      localStorage.setItem('lang', l);
    } catch {
      /* storage unavailable */
    }
    setLang(l);
  };
  return <LangCtx.Provider value={{ lang, t: COPY[lang], setLang: choose }}>{children}</LangCtx.Provider>;
}

export function useLang() {
  const c = useContext(LangCtx);
  if (!c) throw new Error('useLang outside provider');
  return c;
}
