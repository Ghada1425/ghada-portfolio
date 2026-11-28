import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useLang } from '../i18n';
import { SECTIONS, world } from '../world/store';

/** top navigation: each link owns a run of story chapters */
const NAV: { id: string; owns: string[] }[] = [
  { id: 'opening', owns: ['opening'] },
  { id: 'about', owns: ['about', 'process'] },
  { id: 'sada', owns: ['sada', 'grow', 'work'] },
  { id: 'experience', owns: ['experience', 'rawad'] },
  { id: 'numbers', owns: ['numbers', 'education'] },
  { id: 'skills', owns: ['skills', 'principles'] },
  { id: 'finale', owns: ['finale'] },
];

export default function Header() {
  const { lang, t, setLang } = useLang();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState(0);
  const railRef = useRef<HTMLDivElement>(null);
  // the story indicator follows the same chapter clock as the 3D world
  useEffect(() => {
    let raf = 0;
    let last = -1;
    const tick = () => {
      const t = world.t;
      const i = Math.min(SECTIONS.length - 1, Math.floor(t + 0.35));
      if (i !== last) {
        last = i;
        setActive(i);
      }
      railRef.current?.style.setProperty('--cp', String(Math.min(1, t / (SECTIONS.length - 1))));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!open) return;
    const first = menuRef.current?.querySelector<HTMLElement>('a');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    const el = document.getElementById(id);
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + 2, behavior: reduced ? 'auto' : 'smooth' });
    el.focus({ preventScroll: true });
    history.replaceState(null, '', '#' + id);
  };

  return (
    <>
      <a className="skip" href="#about" onClick={go('about')}>
        {t.nav.skip}
      </a>
      <header className="hdr">
        <a className="hdr-brand" href="#opening" onClick={go('opening')} aria-label={t.opening.name}>
          <span className="hdr-mono" aria-hidden="true">
            <svg viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="18.5" />
              <text x="20" y="25.5" textAnchor="middle">GA</text>
            </svg>
          </span>
          <span className="hdr-name">{lang === 'ar' ? 'غاده العايدي' : 'Ghada Alaidi'}</span>
        </a>
        <nav className="hdr-nav" aria-label={t.nav.main}>
          <ul>
            {NAV.map((n, i) => {
              const on = n.owns.includes(SECTIONS[active]);
              return (
                <li key={n.id}>
                  <a href={`#${n.id}`} onClick={go(n.id)} className={on ? 'on' : ''} aria-current={on ? 'location' : undefined}>
                    {t.nav.links[i]}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="hdr-actions">
          <button
            ref={btnRef}
            className="hdr-btn"
            aria-expanded={open}
            aria-controls="chapters"
            onClick={() => setOpen((o) => !o)}
          >
            <span className="hdr-lines" aria-hidden="true" data-open={open} />
            {open ? t.nav.close : t.nav.menu}
          </button>
          <button
            className="hdr-btn hdr-lang"
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            aria-label={t.nav.switchLabel}
            lang={lang === 'ar' ? 'en' : 'ar'}
          >
            <span className={lang === 'ar' ? 'on' : ''}>ع</span>
            <span className="hdr-sep" aria-hidden="true">/</span>
            <span className={lang === 'en' ? 'on' : ''}>EN</span>
          </button>
        </div>
        <div className="hdr-progress" aria-hidden="true">
          <span />
        </div>
      </header>
      <nav className="cp" aria-label={t.nav.progress} ref={railRef} data-dark={active === 0 || active === SECTIONS.length - 1 || SECTIONS[active] === 'skills'}>
        <span className="cp-line" aria-hidden="true">
          <span className="cp-fill" />
        </span>
        <ol>
          {SECTIONS.map((id, i) => (
            <li key={id} className={i === active ? 'on' : i < active ? 'past' : ''}>
              <a href={`#${id}`} onClick={go(id)} aria-current={i === active ? 'step' : undefined}>
                <span className="cp-dot" aria-hidden="true" />
                <span className="cp-label">{t.nav.chapters[i]}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div id="chapters" ref={menuRef} className={`chapters ${open ? 'open' : ''}`} hidden={!open}>
        <nav aria-label={t.nav.menu}>
          <ol>
            {SECTIONS.map((id, i) => (
              <li key={id} style={{ ['--i' as string]: i }}>
                <a href={`#${id}`} onClick={go(id)}>
                  <span className="ch-n">{String(i).padStart(2, '0')}</span>
                  <span className="ch-t">{t.nav.chapters[i]}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </>
  );
}
