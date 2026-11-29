import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useLang } from '../i18n';
import { LINKS } from '../content';
import { useReveals, useStageTimeline, prefersReduced, gsap, ScrollTrigger } from '../hooks/scroll';
import TechLine from '../components/TechLine';
import { world } from '../world/store';
import { Words, Kicker, WaveSentence, Wordmark, Signature, CaseStudy } from '../components/ui';
import { PROJECT_SCREENS } from '../components/brand';
import ChapterIntro from '../components/ChapterIntro';
import { AlbiladNetwork, AipNetwork, buildNetwork } from '../components/networks';
import { ProjectStage, ProjectStageStatic } from '../components/ProjectStage';
import ProcessArt from '../components/ProcessArt';
import FlowIntro from '../components/FlowIntro';
import { CaseView, CvCards, CvProcess, CvTech, SadaDiagram, GrowDiagram, WorkDiagram } from '../components/CaseView';
import Trophies from '../components/Trophies';
import MindField, { type MindDrive } from '../components/MindField';
import ParticleField, { type FieldApi, phase } from '../components/ParticleField';

/** Same hold/travel mapping the 3D particles use — captions land exactly on each formation. */
const centers = (n: number) => Array.from({ length: n }, (_, i) => 0.04 + (0.92 * i) / (n - 1));

function Chapter({ id, className = '', label, children, sectionRef }: { id: string; className?: string; label: string; children: ReactNode; sectionRef?: RefObject<HTMLElement | null> }) {
  return (
    <section id={id} ref={sectionRef} className={`chapter ch-${id} ${className}`} aria-label={label} tabIndex={-1}>
      {children}
    </section>
  );
}

/* ================================================================== */
/* 00 — Opening: the name, then a sentence that becomes light           */
/* ================================================================== */
export function Opening() {
  const { t, lang } = useLang();
  const ref = useRef<HTMLElement>(null);
  const wave = useRef<((p: number) => void) | null>(null);
  const mind = useRef<MindDrive>({ p: 0 }).current;
  useStageTimeline(ref, (tl, q) => {
    const proxy = { p: 0 };
    // explicit start values: the intro fade-ins may still be at 0 when this timeline is built
    tl.fromTo(q('.op-cue'), { opacity: 1 }, { opacity: 0, duration: 0.04 }, 0)
      // the network behind the name gathers into one thread, then hands over to the sentence
      .fromTo(mind, { p: 0 }, { p: 1, duration: 0.5, ease: 'none' }, 0)
      .fromTo(q('.mind'), { opacity: 1 }, { opacity: 0, duration: 0.12, immediateRender: false }, 0.5)
      // the sentence beneath the signature travels along its curve — scroll is the only engine
      .to(proxy, { p: 1, duration: 0.56, onUpdate: () => wave.current?.(proxy.p) }, 0.02)
      .fromTo(q('.op-wave'), { opacity: 1 }, { opacity: 0, duration: 0.06, immediateRender: false }, 0.54)
      // morning: a low warmth gathers at the horizon…
      .fromTo(q('.dawn-horizon'), { opacity: 0, yPercent: 30 }, { opacity: 1, yPercent: 0, duration: 0.14, ease: 'sine.out' }, 0.52)
      .fromTo(q('.op-id'), { opacity: 1, y: 0, filter: 'blur(0px)' }, { opacity: 0, y: -18, filter: 'blur(4px)', duration: 0.12, immediateRender: false }, 0.6)
      // …then rises and diffuses through the room
      .fromTo(q('.dawn-haze'), { opacity: 0, yPercent: 60, scaleY: 0.6 }, { opacity: 1, yPercent: 0, scaleY: 1, duration: 0.2, ease: 'sine.inOut' }, 0.6)
      .fromTo(q('.dawn-shadow'), { opacity: 1 }, { opacity: 0, duration: 0.2 }, 0.66)
      .fromTo(q('.dawn-fill'), { opacity: 0 }, { opacity: 1, duration: 0.12, ease: 'sine.in' }, 0.82);
  }, [lang]);
  return (
    <Chapter id="opening" label={t.nav.chapters[0]} sectionRef={ref}>
      <div className="stage op-stage">
        <div className="dawn" aria-hidden="true">
          <MindField drive={mind} />
          <span className="dawn-shadow" />
          <span className="dawn-horizon" />
          <span className="dawn-haze" />
          <span className="dawn-fill" />
        </div>
        <div className="op-center">
          <div className="op-id">
            <p className="op-eyebrow intro-1">{t.opening.eyebrow}</p>
            <div className="intro-2">
              <Wordmark text={t.opening.wordmark} label={lang === 'ar' ? t.opening.name : `${t.opening.name} — غاده العايدي`} />
            </div>
            <Signature className="op-sig" />
          </div>
          <div className="op-wave intro-3">
            <WaveSentence api={wave} />
          </div>
        </div>
        <a className="op-cue intro-4" href="#about">
          <span className="op-cue-line" aria-hidden="true" />
          {t.opening.cue}
        </a>
      </div>
    </Chapter>
  );
}

/* ================================================================== */
/* 01 — About: a timeline that reveals who I am as you scroll           */
/* ================================================================== */
export function About() {
  const { t, lang } = useLang();
  const ref = useRef<HTMLElement>(null);
  useReveals(ref, [lang]);
  const a = t.about;
  return (
    <Chapter id="about" label={a.kicker} sectionRef={ref}>
      <FlowIntro
        rtl={lang === 'ar'}
        stars={[
          { key: 'about', label: t.nav.links[1] },
          { key: 'experience', label: t.nav.links[3] },
          { key: 'education', label: t.nav.chapters[9] },
          { key: 'projects', label: t.nav.links[2] },
          { key: 'skills', label: t.nav.links[5] },
          { key: 'achievements', label: t.nav.links[4] },
          { key: 'contact', label: t.nav.links[6] },
        ]}
      />
      <div className="wrap ab2">
        <header className="ab2-head">
          <Kicker index={a.index}>{a.kicker}</Kicker>
          <Words as="h2" className="ab2-title" text={a.title} />
        </header>
        <ol className="ab2-rows">
          {a.rows.map((r, i) => {
            const text = r.ref === 'body' ? a.body : t.nature.body;
            return (
              <li key={r.label} className="ab2-row" data-reveal>
                <span className="ab2-n">{String(i + 1).padStart(2, '0')}</span>
                <span className="ab2-label">{r.label}</span>
                <div className="ab2-text">
                  {text.map((p, j) => (
                    <p key={j}>{p}</p>
                  ))}
                </div>
              </li>
            );
          })}
        </ol>
        <p className="ab2-statement" data-reveal>
          {a.spotlight}
        </p>
        <p className="ab2-bridge" data-reveal>
          {a.bridge}
        </p>
      </div>
    </Chapter>
  );
}

/* ================================================================== */
/* 02 — From idea to reality (pinned)                                   */
/* ================================================================== */
export function Process() {
  const { t, lang } = useLang();
  const ref = useRef<HTMLElement>(null);
  const p = t.process;
  useStageTimeline(ref, (tl, q) => {
    const steps = q('.pr-step');
    const ticks = q('.pr-tick');
    const c = centers(5);
    const draw = (g: string, at: number, dur = 0.08) => {
      const paths = q(`${g} .pa-d`);
      tl.fromTo(q(g), { opacity: 0 }, { opacity: 1, duration: 0.02 }, at);
      if (paths.length) tl.fromTo(paths, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: dur, stagger: dur / paths.length }, at);
    };
    tl.fromTo(q('.pr-head'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.05 }, 0);
    tl.fromTo(q('.pr-bar span'), { scaleX: 0 }, { scaleX: 1, duration: 0.96 }, 0.02);
    // the artboard grows with each step
    draw('.pa-s1', 0.0, 0.07);
    tl.fromTo(q('.pa-q'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.03, transformOrigin: '50% 50%' }, 0.05);
    draw('.pa-s2', 0.17);
    tl.to(q('.pa-s1, .pa-s2'), { opacity: 0, duration: 0.04 }, 0.4);
    draw('.pa-s3', 0.41);
    draw('.pa-s4', 0.63);
    tl.fromTo(q('.pa-fill, .pa-leaf, .pa-code'), { opacity: 0 }, { opacity: 1, duration: 0.05, stagger: 0.01 }, 0.65);
    tl.to(q('.pa-wire'), { opacity: 0.35, duration: 0.04 }, 0.66);
    draw('.pa-s5', 0.86);
    tl.fromTo(q('.pa-badge'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.03 }, 0.9);
    steps.forEach((s, i) => {
      tl.fromTo(s, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.06 }, Math.max(0, c[i] - 0.06));
      tl.fromTo(ticks[i], { opacity: 0.3 }, { opacity: 1, duration: 0.04 }, Math.max(0, c[i] - 0.05));
      if (i < 4) {
        tl.to(s, { opacity: 0, y: -20, duration: 0.05 }, c[i] + 0.12);
        tl.to(ticks[i], { opacity: 0.3, duration: 0.04 }, c[i] + 0.13);
      }
    });
    tl.fromTo(q('.pr-closing'), { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.9);
    tl.to({}, { duration: 0.02 }, 1);
  }, [lang]);
  return (
    <Chapter id="process" label={p.kicker} sectionRef={ref}>
      <div className="stage pr-stage">
        <header className="pr-head wrap">
          <p className="kicker">
            <span className="kicker-n">{p.index}</span>
            <span className="kicker-rule" aria-hidden="true" />
            <span>{p.kicker}</span>
          </p>
          <h2 className="title">{p.title}</h2>
        </header>
        <div className="pr-main wrap">
          <ol className="pr-steps">
            {p.steps.map((s) => (
              <li className="pr-step" key={s.n}>
                <span className="pr-n">{s.n}</span>
                <span className="pr-t">{s.t}</span>
                <span className="pr-d">{s.d}</span>
              </li>
            ))}
          </ol>
          <div className="pr-art">
            <ProcessArt />
          </div>
        </div>
        <div className="pr-foot wrap">
          <div className="pr-ticks" aria-hidden="true">
            {p.steps.map((s) => (
              <span className="pr-tick" key={s.n}>
                {s.t}
              </span>
            ))}
          </div>
          <div className="pr-bar" aria-hidden="true">
            <span />
          </div>
          <p className="pr-closing">{p.closing}</p>
        </div>
      </div>
    </Chapter>
  );
}

/* ================================================================== */
/* 03/04 — SADA → GROW: one device carries the story               */
/* ================================================================== */
export function Projects() {
  const { t, lang } = useLang();
  const wrapRef = useRef<HTMLDivElement>(null);
  const sadaRef = useRef<HTMLElement>(null);
  const growRef = useRef<HTMLElement>(null);
  const awardRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<null | 'sada' | 'grow'>(null);
  const s = t.sada;
  const g = t.grow;
  const cs = t.cases;
  useReveals(wrapRef, [lang]);
  useStageTimeline(
    awardRef,
    (tl, q) => {
      tl.fromTo(q('.sd-award-glow'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 1 })
        .fromTo(q('.sd-award-no'), { opacity: 0.1 }, { opacity: 1, duration: 1 }, 0)
        .fromTo(q('.sd-award-rule'), { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0);
    },
    [lang],
    { start: 'top 80%', end: 'center 50%' },
  );
  const sadaL = { ...s.ui, team: s.team };
  const growL = { products: g.products.map((p) => ({ name: p.name, local: p.local })), status: g.status };
  return (
    <div className="duo" ref={wrapRef}>
      <div className="wrap duo-grid">
        <div className="duo-text">
          <p className="kicker duo-kicker" data-reveal>
            <span className="kicker-n">03—04</span>
            <span className="kicker-rule" aria-hidden="true" />
            <span>{t.work.featured}</span>
          </p>
          <Chapter id="sada" label={s.name} sectionRef={sadaRef} className="pj-sec">
            <header className="proj-head">
              <Kicker index={s.index}>{s.category}</Kicker>
              <p className="status team" data-reveal>
                <span className="status-dot" aria-hidden="true" />
                {s.team}
              </p>
              <h2 className="proj-name" data-reveal>
                <span>{s.name}</span>
                <span className="proj-latin" lang={lang === 'ar' ? 'en' : 'ar'}>
                  {s.latin}
                </span>
              </h2>
              <Words as="p" className="title" text={s.title} />
            </header>
            <ProjectStageStatic kind="sada" sada={sadaL} grow={growL} note={s.stageNote} />
            <div className="pj-block" data-reveal>
              <span className="label">{s.questionLabel}</span>
              <p className="question">{s.question}</p>
              <p>{s.body}</p>
            </div>
            <div className="pj-block">
              <h3 className="label" data-reveal>
                {s.featuresTitle}
              </h3>
              <ul className="feat">
                {s.features.map((f, i) => (
                  <li key={i} data-reveal>
                    <span className="feat-n">{String(i + 1).padStart(2, '0')}</span>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="pj-block" data-reveal>
              <h3 className="label">{s.roleTitle}</h3>
              <p className="lead">{s.role}</p>
              <TechLine items={s.tech} label={s.techTitle} />
            </div>
            <div className="sd-award" ref={awardRef}>
              <span className="sd-award-glow" aria-hidden="true" />
              <p className="sd-award-no" aria-hidden="true">
                {s.awardNo}
              </p>
              <span className="sd-award-rule" aria-hidden="true" />
              <p className="sd-award-t">{s.award}</p>
              <p className="sd-award-d">{s.awardDetail}</p>
            </div>
            <p className="spotlight" data-reveal>
              {s.reflection}
            </p>
            <div data-reveal>
              <button className="cta" onClick={() => setOpen('sada')} aria-haspopup="dialog">
                {s.cta}
              </button>
            </div>
          </Chapter>

          <Chapter id="grow" label={g.name} sectionRef={growRef} className="pj-sec">
            <ChapterIntro kind="grow" index={g.index} title={t.nav.chapters[4]} sub={g.category} />
            <header className="proj-head">
              <Kicker index={g.index}>{g.category}</Kicker>
              <h2 className="proj-name" data-reveal>
                <span lang="en">GROW</span>
                {lang === 'ar' && <span className="proj-latin">نمو</span>}
              </h2>
              <p className="status" data-reveal>
                <span className="status-dot" aria-hidden="true" />
                {g.statusTitle}: {g.status}
              </p>
              <Words as="p" className="title" text={g.title} />
            </header>
            <ProjectStageStatic kind="grow" sada={sadaL} grow={growL} />
            <div className="pj-block" data-reveal>
              <p className="lead">{g.intro}</p>
              <span className="label">{g.questionLabel}</span>
              <p className="question">{g.question}</p>
              <p>{g.body}</p>
            </div>
            <div className="pj-block">
              <h3 className="label" data-reveal>
                {g.productsTitle}
              </h3>
              <ol className="gr-products">
                {g.products.map((p) => (
                  <li key={p.n} className="gr-product" data-reveal>
                    <span className="feat-n">{p.n}</span>
                    <div>
                      <h4>
                        <span dir="ltr">{p.name}</span>
                        {p.local && <span className="gr-local"> | {p.local}</span>}
                      </h4>
                      <p>{p.d}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="pj-block" data-reveal>
              <h3 className="label">{g.roleTitle}</h3>
              <p className="lead">{g.role}</p>
              <TechLine items={g.tech} label={g.techTitle} />
            </div>
            <p className="spotlight" data-reveal>
              {g.reflection}
            </p>
            <div data-reveal>
              <button className="cta" onClick={() => setOpen('grow')} aria-haspopup="dialog">
                {g.cta}
              </button>
            </div>
          </Chapter>
        </div>
        <div className="duo-visual" aria-hidden="true">
          <div className="duo-sticky">
            <ProjectStage trigger={wrapRef} sada={sadaL} grow={growL} note={s.stageNote} deps={[lang]} />
          </div>
        </div>
      </div>

      <CaseStudy open={open === 'sada'} onClose={() => setOpen(null)} title={s.name} closeLabel={t.drawer.close}>
        <CaseView
          open={open === 'sada'}
          navLabel={cs.sections}
          data={{
            index: s.index,
            category: s.category,
            name: s.name,
            latin: lang === 'ar' ? s.latin : undefined,
            title: s.title,
            badge: { kind: 'award', text: `${s.award} — ${s.awardDetail}` },
            art: <SadaDiagram labels={s.ui} />,
            sections: [
              { key: 'overview', label: cs.overview, body: <><p>{s.body}</p><p className="cv-meta">{s.team}</p></> },
              { key: 'challenge', label: cs.challenge, body: <p className="cv-quote">{s.question}</p> },
              { key: 'solution', label: cs.solution, body: <><p className="cv-lead">{s.featuresTitle}</p><CvCards items={s.features} /></> },
              { key: 'role', label: cs.role, body: <p>{s.role}</p> },
              { key: 'process', label: cs.process, body: <CvProcess steps={cs.sadaProcess} note={cs.processNote} /> },
              { key: 'tech', label: cs.tech, body: <CvTech items={s.tech} /> },
              {
                key: 'outcome',
                label: cs.outcome,
                body: (
                  <div className="cv-outcome">
                    <p className="cv-out-big">{s.award}</p>
                    <p>{s.awardDetail}</p>
                    <p className="cv-quote">{s.reflection}</p>
                  </div>
                ),
              },
              { key: 'links', label: cs.links, body: <p className="cv-note">{cs.noLinks}</p> },
            ],
          }}
        />
      </CaseStudy>
      <CaseStudy open={open === 'grow'} onClose={() => setOpen(null)} title={g.name} closeLabel={t.drawer.close}>
        <CaseView
          open={open === 'grow'}
          navLabel={cs.sections}
          data={{
            index: g.index,
            category: g.category,
            name: 'GROW',
            latin: lang === 'ar' ? 'نمو' : undefined,
            title: g.title,
            badge: { kind: 'status', text: `${g.statusTitle}: ${g.status}` },
            art: <GrowDiagram products={g.products} />,
            sections: [
              {
                key: 'overview',
                label: cs.overview,
                body: (
                  <>
                    <p>{g.intro}</p>
                    <p>{g.body}</p>
                    <figure className="cv-shot">
                      <img src={PROJECT_SCREENS.grow} alt={lang === 'ar' ? 'لقطة من واجهة منصة نمو' : 'Screenshot of the GROW interface'} loading="lazy" />
                    </figure>
                  </>
                ),
              },
              { key: 'challenge', label: cs.challenge, body: <p className="cv-quote">{g.question}</p> },
              {
                key: 'solution',
                label: cs.solution,
                body: (
                  <>
                    <p className="cv-lead">{g.productsTitle}</p>
                    <CvCards
                      items={g.products.map((p) => (
                        <>
                          <strong dir="ltr">{p.name}</strong>
                          {p.local && <span className="cv-local"> · {p.local}</span>}
                          <span className="cv-card-d">{p.d}</span>
                        </>
                      ))}
                    />
                  </>
                ),
              },
              { key: 'role', label: cs.role, body: <p>{g.role}</p> },
              { key: 'process', label: cs.process, body: <CvProcess steps={cs.growProcess} note={cs.processNote} /> },
              { key: 'tech', label: cs.tech, body: <CvTech items={g.tech} /> },
              {
                key: 'outcome',
                label: cs.outcome,
                body: (
                  <div className="cv-outcome">
                    <p className="cv-out-big">{g.status}</p>
                    <p className="cv-quote">{g.reflection}</p>
                  </div>
                ),
              },
              { key: 'links', label: cs.links, body: <p className="cv-note">{cs.noLinks}</p> },
            ],
          }}
        />
      </CaseStudy>
    </div>
  );
}


/* ================================================================== */
/* 05 — More work: an editorial project index                           */
/* ================================================================== */
type TimelineProject = {
  n: string;
  name: string;
  latin?: string;
  category: string;
  concept: string;
  contribution?: string;
  features?: string[];
  tech: string[];
  visual?: { src: string; kind: 'logo' | 'shot' };
  link?: string;
};

/** Every documented project, built only from the content file (no invented fields). */
function useProjects(): TimelineProject[] {
  const { t } = useLang();
  const w = t.work;
  // technologies named inside a project's own tag (e.g. "Python · Automation")
  const techFromTag = (tag: string) => tag.split('·').map((x) => x.trim()).filter((x) => /^(Python|React|JavaScript|SQL|Power BI|Excel|Figma|Flutter|Firebase|Supabase|Java)$/.test(x));
  return w.items.map((it, i) => ({ n: String(i + 1).padStart(2, '0'), name: it.name, category: it.tag, concept: it.d, tech: techFromTag(it.tag) }));
}

export function Work() {
  const { t, lang } = useLang();
  const ref = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const runRef = useRef<HTMLSpanElement>(null);
  const w = t.work;
  const L = w.labels;
  const projects = useProjects();
  const [sel, setSel] = useState(0);
  const [runLen, setRunLen] = useState(14);
  const [caseI, setCaseI] = useState<number | null>(null);
  useReveals(ref, [lang]);
  // the kashida of «مشـــاريع» grows with the screen; a small point of light travels along it with scroll
  useLayoutEffect(() => {
    const fit = () => {
      const word = ref.current?.querySelector('.ix-word') as HTMLElement | null;
      const run = runRef.current;
      const stage = word?.parentElement;
      if (!word || !run || !stage) return;
      const fs = parseFloat(getComputedStyle(word).fontSize) || 100;
      // measure the letters without the kashida, then give the kashida what remains (max ~40% of the line)
      const range = document.createRange();
      range.selectNodeContents(word);
      const total = range.getBoundingClientRect().width;
      const base = total - run.getBoundingClientRect().width;
      const avail = Math.min(stage.clientWidth - base - 8, stage.clientWidth * 0.32, 420);
      setRunLen(Math.max(4, Math.min(24, Math.floor(avail / (0.118 * fs)))));
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [lang]);
  useStageTimeline(ref, (tl, q) => {
    tl.fromTo(q('.ix-spark'), { left: '100%' }, { left: '0%', duration: 1, ease: 'none' }, 0);
  }, [lang, runLen], { start: 'top 80%', end: 'top 10%' });
  // the line follows the reader; the project crossing the middle of the screen becomes active
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      gsap.fromTo('.pt-fill', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 55%', end: 'bottom 55%', scrub: 0.4 } });
      gsap.utils.toArray<HTMLElement>('.pt-item', el).forEach((it, i) => {
        ScrollTrigger.create({ trigger: it, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => self.isActive && setSel(i) });
      });
    }, el);
    return () => ctx.revert();
  }, [lang]);
  const pick = (i: number) => {
    setSel(i);
    const it = listRef.current?.querySelectorAll('.pt-item')[i] as HTMLElement | undefined;
    if (it) window.scrollTo({ top: it.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.45, behavior: prefersReduced() ? 'auto' : 'smooth' });
  };
  const p = projects[sel];
  const kas = w.kashida;
  return (
    <Chapter id="work" label={w.kicker} sectionRef={ref}>
      <ChapterIntro kind="work" index={w.index} title={w.timelineTitle} />
      <div className="wrap pt">
        <Kicker index={w.index}>{w.timelineTitle}</Kicker>
        <div className="ix-stage">
          {kas ? (
            <p className="ix-word ix-kas" aria-label={w.timelineTitle}>
              <span aria-hidden="true">{kas[0]}</span>
              <span aria-hidden="true" className="ix-run" ref={runRef}>
                {'ـ'.repeat(runLen)}
                <span className="ix-spark" />
              </span>
              <span aria-hidden="true">{kas[1]}</span>
              <span aria-hidden="true" className="ix-other"> {w.other}</span>
            </p>
          ) : (
            <p className="ix-word" aria-label={w.timelineTitle}>
              <span className="ix-run ix-run-latin" aria-hidden="true">
                {w.timelineTitle}
                <span className="ix-spark" />
              </span>
            </p>
          )}
          <IndexDots runRef={runRef} n={projects.length} sel={sel} onPick={pick} names={projects.map((x) => x.name)} deps={[runLen, lang]} />
        </div>
        <p className="ix-hint" data-reveal>
          {w.dotsHint}
        </p>
        <p className="ix-sub" data-reveal>
          {w.title}
        </p>

        <div className="pt-grid">
          <ol className="pt-list" ref={listRef} aria-label={w.timelineTitle}>
            <span className="pt-line" aria-hidden="true">
              <span className="pt-fill" />
            </span>
            {projects.map((pr, i) => (
              <li key={pr.n} className={`pt-item ${sel === i ? 'on' : ''}`}>
                <button className="pt-row" onClick={() => pick(i)} aria-expanded={sel === i} aria-controls="pt-panel">
                  <span className="pt-marker" aria-hidden="true">{pr.n}</span>
                  <span className="pt-head">
                    <span className="pt-name" dir="auto">
                      {pr.name}
                    </span>
                    <span className="pt-cat">{pr.category}</span>
                  </span>
                </button>
                {/* phones: the details live inside the timeline */}
                <div className="pt-inline">{sel === i && <ProjectDetail p={pr} total={projects.length} labels={L} onExplore={() => setCaseI(i)} exploreLabel={t.cases.explore} />}</div>
              </li>
            ))}
          </ol>
          <div className="pt-aside">
            <div className="pt-panel" id="pt-panel" role="region" aria-live="polite" key={p.n}>
              <ProjectDetail p={p} total={projects.length} labels={L} onExplore={() => setCaseI(sel)} exploreLabel={t.cases.explore} />
            </div>
          </div>
        </div>
        <p className="spotlight pt-reflect" data-reveal>
          {w.reflection}
        </p>
      </div>
      {projects.map((pr, i) => (
        <CaseStudy key={pr.n} open={caseI === i} onClose={() => setCaseI(null)} title={pr.name} closeLabel={t.drawer.close}>
          <CaseView
            open={caseI === i}
            navLabel={t.cases.sections}
            data={{
              index: pr.n,
              category: w.timelineTitle,
              name: pr.name,
              badge: { kind: 'private', text: t.cases.private },
              art: <WorkDiagram i={i} />,
              sections: [
                { key: 'overview', label: t.cases.overview, body: <p className="cv-quote">{pr.concept}</p> },
                { key: 'domain', label: t.cases.domain, body: <CvTech items={pr.category.split('·').map((x) => x.trim())} /> },
                { key: 'links', label: t.cases.links, body: <p className="cv-note">{t.cases.noLinks}</p> },
              ],
            }}
          />
        </CaseStudy>
      ))}
    </Chapter>
  );
}

/** Numbered points laid along the kashida of «مشـــاريع»: each one is a project. */
function IndexDots({ runRef, n, sel, onPick, names, deps }: { runRef: RefObject<HTMLSpanElement | null>; n: number; sel: number; onPick: (i: number) => void; names: string[]; deps: unknown[] }) {
  const [box, setBox] = useState<{ x: number; w: number; y: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const fit = () => {
      const run = runRef.current;
      const host = ref.current?.parentElement;
      if (!host) return;
      const hb = host.getBoundingClientRect();
      const target = run ?? (host.querySelector('.ix-run') as HTMLElement | null);
      if (!target) return;
      const rb = target.getBoundingClientRect();
      const spark = target.querySelector('.ix-spark') as HTMLElement | null;
      const sy = spark ? spark.getBoundingClientRect().top + 5 - hb.top : rb.bottom - hb.top;
      setBox({ x: rb.left - hb.left, w: rb.width, y: sy });
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  const rtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
  return (
    <div className="ix-dots" ref={ref} style={box ? { left: box.x, width: box.w, top: box.y } : { display: 'none' }}>
      {Array.from({ length: n }, (_, i) => {
        const f = n === 1 ? 0.5 : 0.08 + (0.84 * i) / (n - 1);
        return (
          <button
            key={i}
            className={`ix-dot ${i === sel ? 'on' : ''}`}
            style={{ left: `${(rtl ? 1 - f : f) * 100}%` }}
            onClick={() => onPick(i)}
            aria-label={names[i]}
          >
            <span className="ix-dot-n">{String(i + 1).padStart(2, '0')}</span>
          </button>
        );
      })}
    </div>
  );
}

function ProjectDetail({ p, total, labels, onExplore, exploreLabel }: { p: TimelineProject; total: number; labels: Record<string, string>; onExplore?: () => void; exploreLabel?: string }) {
  return (
    <div className="pd">
      <p className="pd-count">
        {p.n} <span>{labels.of}</span> {String(total).padStart(2, '0')}
      </p>
      <h3 className="pd-name" dir="auto">
        {p.name} {p.latin && <span className="proj-latin">{p.latin}</span>}
      </h3>
      <p className="pd-cat">{p.category}</p>
      {p.visual && (
        <figure className={`pd-visual pd-${p.visual.kind}`}>
          <img src={p.visual.src} alt="" loading="lazy" />
        </figure>
      )}
      <dl className="pd-rows">
        <div>
          <dt>{labels.concept}</dt>
          <dd>{p.concept}</dd>
        </div>
        <div>
          <dt>{labels.domain}</dt>
          <dd>{p.category}</dd>
        </div>
        {p.contribution && (
          <div>
            <dt>{labels.contribution}</dt>
            <dd>{p.contribution}</dd>
          </div>
        )}
        {p.features && (
          <div>
            <dt>{labels.features}</dt>
            <dd>
              <ul>
                {p.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </dd>
          </div>
        )}
      </dl>
      <TechLine items={p.tech} label={labels.tech} />
      {onExplore && (
        <button type="button" className="cta pd-cta" onClick={onExplore} aria-haspopup="dialog">
          {exploreLabel}
        </button>
      )}
    </div>
  );
}

/* ================================================================== */
/* 06 — Albilad Capital: one idea per scroll, over a quiet ledger                          */
/* ================================================================== */
export function Experience() {
  const { t, lang } = useLang();
  const ref = useRef<HTMLElement>(null);
  const gateRef = useRef<HTMLDivElement>(null);
  const darkRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<HTMLOListElement>(null);
  const e = t.experience;
  useReveals(ref, [lang]);
  // gateway: the logo assembles on beige, the camera moves closer, and its own shape opens the room
  useStageTimeline(
    gateRef,
    (tl, q) => {
      // scattered nodes converge, connect into a monochrome wireframe of the organization's geometry, warm light arrives
      buildNetwork(tl, q, 0.02, 0.42);
      tl.fromTo(q('.lg-caption'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.07 }, 0.4)
        .to(q('.lg-caption'), { opacity: 0, y: 10, duration: 0.05 }, 0.56)
        // the camera moves toward the structure… and through its open band into the chapter
        .to(q('.xg-net'), { scale: 1.35, duration: 0.12, ease: 'sine.inOut' }, 0.58)
        .to(q('.xg-net'), { scale: 14, opacity: 0, duration: 0.2, ease: 'power2.in' }, 0.7)
        .fromTo(q('.xg-fill'), { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.82);
    },
    [lang],
    { start: 'top top', end: 'bottom bottom', scrub: 0.6 },
  );
  // the atmosphere (header ink, canvas) follows the dark room while it fills the screen
  useLayoutEffect(() => {
    const gate = gateRef.current, dark = darkRef.current;
    if (!gate || !dark) return;
    const update = () => {
      const vh = window.innerHeight;
      const g = gate.getBoundingClientRect(), d = dark.getBoundingClientRect();
      const gp = Math.min(1, Math.max(0, -g.top / Math.max(1, g.height - vh)));
      const into = Math.min(1, Math.max(0, (gp - 0.8) / 0.15));
      const out = Math.min(1, Math.max(0, (d.bottom - vh * 0.35) / (vh * 0.3)));
      // entering: follow the gateway; inside the room: stay dark until its end lifts back to beige
      world.bank = d.top < vh * 0.5 ? out : into;
    };
    const st = ScrollTrigger.create({ trigger: gate, start: 'top bottom', endTrigger: dark, end: 'bottom top', onUpdate: update, onLeave: () => (world.bank = 0), onLeaveBack: () => (world.bank = 0) });
    return () => {
      st.kill();
      world.bank = 0;
    };
  }, [lang]);
  // the vertical timeline: the line fills as you read; each stage lights when it reaches the reading line
  useStageTimeline(
    tlRef,
    (tl, q) => {
      tl.fromTo(q('.xt-fill'), { scaleY: 0 }, { scaleY: 1, duration: 1, ease: 'none' }, 0);
      q('.xt-stage').forEach((st, i, all) => {
        tl.fromTo(st, { '--lit': 0 }, { '--lit': 1, duration: 0.12 }, (i / all.length) * 0.85);
        // when the next stage takes the light, this one settles back (still clearly marked)
        if (i < all.length - 1) tl.to(st, { '--lit': 0.3, duration: 0.1 }, ((i + 1) / all.length) * 0.85);
      });
    },
    [lang],
    { start: 'top 60%', end: 'bottom 60%' },
  );
  // closing: the camera pulls back over the whole journey
  useStageTimeline(
    darkRef,
    (tl, q) => {
      tl.fromTo(q('.xt-overview'), { scale: 1.12, opacity: 0.2 }, { scale: 1, opacity: 1, duration: 1, ease: 'sine.out' });
    },
    [lang],
    { start: 'bottom 140%', end: 'bottom 85%' },
  );
  return (
    <Chapter id="experience" label={e.chapterTitle} sectionRef={ref}>
      <ChapterIntro kind="gateway" index={e.index} title={e.chapterTitle} />
      <header className="wrap xh">
        <Kicker index={e.index}>{e.kicker}</Kicker>
        <Words as="h2" className="display xh-title" text={e.chapterTitle} />
        <ol className="xh-orgs" data-reveal>
          <li>
            <span className="xh-n">01</span> {e.org} <span className="proj-latin">{e.orgLatin}</span>
          </li>
          <li>
            <span className="xh-n">02</span> {t.rawad.org} <span className="proj-latin">{t.rawad.orgLatin}</span>
          </li>
        </ol>
      </header>

      <div className="xg" ref={gateRef}>
        <div className="xg-stage">
          <div className="xg-net" role="img" aria-label={`${e.org} — ${e.orgLatin}`}>
            <AlbiladNetwork />
          </div>
          <div className="lg-caption xg-caption">
            <p className="lg-org">
              {e.org} <span className="proj-latin">{e.orgLatin}</span>
            </p>
            <p className="lg-meta">
              {e.type} · {e.period}
            </p>
          </div>
          <div className="xg-fill" aria-hidden="true" />
        </div>
      </div>

      <div className="xt" ref={darkRef}>
        <div className="wrap xt-inner">
          <header className="xt-head">
            <p className="xt-org">
              <span>
                {e.org} <span className="proj-latin">{e.orgLatin}</span>
                <span className="xt-meta">
                  {e.type} · {e.period}
                </span>
              </span>
            </p>
            <h3 className="xt-title">{e.title}</h3>
            <p className="xt-lead">{e.intro}</p>
          </header>

          <ol className="xt-list" ref={tlRef}>
            <span className="xt-line" aria-hidden="true">
              <span className="xt-fill" />
            </span>
            {e.parts.map((p, i) => (
              <li className={`xt-stage xt-${i === 0 ? 'y' : 'r'}`} key={p.n}>
                <span className="xt-marker" aria-hidden="true">{p.n}</span>
                <div className="xt-body">
                  <p className="xt-n">
                    {e.stageLabel} {p.n} · {e.period}
                  </p>
                  <h4 className="xt-name">
                    {p.name} <span className="proj-latin">{p.latin}</span>
                  </h4>
                  <p className="xt-spot">{p.spotlight}</p>
                  <ul className="xt-pts">
                    {p.points.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                  <p className="xt-tools-label">{e.tools}</p>
                  <ul className="xt-tags" dir="ltr">
                    {p.tags.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>

          <div className="xt-overview">
            <p className="xt-ov-title">{e.overview}</p>
            <div className="xt-ov-track">
              <span className="xt-ov-line" aria-hidden="true" />
              {e.parts.map((p, i) => (
                <div key={p.n} className={`xt-ov-stage xt-${i === 0 ? 'y' : 'r'}`}>
                  <span className="xt-ov-mark" aria-hidden="true">{p.n}</span>
                  <p className="xt-ov-name">{p.name}</p>
                </div>
              ))}
            </div>
            <p className="xt-reflect">{e.reflection}</p>
            <p className="xt-final">{e.final}</p>
          </div>
        </div>
      </div>
    </Chapter>
  );
}

/* ================================================================== */
/* 07 — AI Pioneers                                                     */
/* ================================================================== */
export function Rawad() {
  const { t, lang } = useLang();
  const ref = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const msRef = useRef<HTMLOListElement>(null);
  const r = t.rawad;
  useReveals(ref, [lang]);
  // assemble → the camera moves toward the mark → through it into the chapter
  useStageTimeline(
    pinRef,
    (tl, q) => {
      // the camera eases toward the finished mark, then it settles above the chapter title
      // nodes converge, connections organise into the structure, the camera approaches and enters
      buildNetwork(tl, q, 0.02, 0.44);
      tl.to(q('.rj-logo'), { scale: 1.25, duration: 0.12, ease: 'sine.inOut' }, 0.5)
        .to(q('.rj-logo'), { scale: 5, opacity: 0, duration: 0.18, ease: 'power2.in' }, 0.62)
        .fromTo(q('.rj-title'), { opacity: 0, scale: 0.92, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: 0.14 }, 0.74);
    },
    [lang],
    { start: 'top top', end: 'bottom bottom', scrub: 0.6 },
  );
  // the leadership milestones light up in order, then the camera eases back out
  useStageTimeline(
    msRef,
    (tl, q) => {
      tl.fromTo(q('.ms2-fill'), { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0);
      q('.ms2-item').forEach((it, i, all) => tl.fromTo(it, { '--lit': 0 }, { '--lit': 1, duration: 0.1 }, (i / all.length) * 0.9));
    },
    [lang],
    { start: 'top 65%', end: 'bottom 60%' },
  );
  useStageTimeline(
    ref,
    (tl, q) => {
      tl.fromTo(q('.rw-body'), { scale: 1.04 }, { scale: 1, duration: 1, ease: 'none' });
    },
    [lang],
    { start: 'top top', end: 'bottom bottom' },
  );
  return (
    <Chapter id="rawad" label={r.org} sectionRef={ref}>
      <div className="rj" ref={pinRef}>
        <div className="rj-stage">
          <div className="rj-logo" role="img" aria-label={`${r.orgLatin} — روّاد الذكاء الاصطناعي`}>
            <AipNetwork />
          </div>
          <div className="rj-title">
            <Kicker index={r.index}>{r.kicker}</Kicker>
            <h2 className="display">{r.title}</h2>
          </div>
        </div>
      </div>
      <div className="wrap rw rw-body">
        <div className="rw-grid">
          <div className="rw-meta" data-reveal>
            <p className="ex-org-name">
              {r.org} <span className="proj-latin">{r.orgLatin}</span>
            </p>
            <dl>
              <dt>{r.labels.role}</dt>
              <dd>{r.role}</dd>
              <dt>{r.labels.status}</dt>
              <dd>
                <span className="status-dot ai-dot" aria-hidden="true" /> {r.status}
              </dd>
            </dl>
          </div>
          <div>
            {r.body.map((b, i) => (
              <p key={i} data-reveal className="rw-p">
                {b}
              </p>
            ))}
          </div>
        </div>
        <h3 className="label" data-reveal>
          {r.milestonesTitle}
        </h3>
        <ol className="ms2" ref={msRef}>
          <span className="ms2-line" aria-hidden="true">
            <span className="ms2-fill" />
          </span>
          {r.areas.map((a, i) => (
            <li key={a} className="ms2-item">
              <span className="ms2-mark" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <p className="ms2-text">{a}</p>
            </li>
          ))}
        </ol>
        <p className="spotlight center wide" data-reveal>
          {r.spotlight}
        </p>
      </div>
    </Chapter>
  );
}

/* ================================================================== */
/* 08 — By the numbers                                                 */
/* ================================================================== */
/** Stretch the first Arabic word with kashida at its most central joining letter (visual only). */
const DUAL = 'بتثجحخسشصضطظعغفقكلمنهيئ';
function kashida(label: string, n = 4) {
  const [first, ...rest] = label.split(' ');
  const mid = (first.length - 1) / 2;
  let best = -1;
  for (let i = 0; i < first.length - 1; i++) {
    if (DUAL.includes(first[i]) && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  }
  if (best < 0) return label;
  return [first.slice(0, best + 1) + 'ـ'.repeat(n) + first.slice(best + 1), ...rest].join(' ');
}

export function Numbers() {
  const { t, lang } = useLang();
  const ref = useRef<HTMLElement>(null);
  const statsRef = useRef<HTMLOListElement>(null);
  const nmb = t.numbers;
  useReveals(ref, [lang]);
  const fmt = (s: (typeof nmb.stats)[number], v: number) =>
    s.prefix + (s.decimals ? v.toFixed(s.decimals) : String(Math.round(v)).padStart(s.pad, '0')) + s.suffix;
  useStageTimeline(
    statsRef,
    (tl, q) => {
      const vals = q('.st-v');
      nmb.stats.forEach((s, i) => {
        const el = vals[i] as HTMLElement;
        if (prefersReduced()) {
          el.textContent = fmt(s, s.value);
          return;
        }
        const o = { v: 0 };
        el.textContent = fmt(s, 0);
        // counts from zero and lands exactly on the verified value
        tl.to(o, { v: s.value, duration: 0.5, ease: 'power2.out', onUpdate: () => (el.textContent = fmt(s, o.v)) }, i * 0.14);
      });
      tl.fromTo(q('.st-line'), { scaleX: 0 }, { scaleX: 1, duration: 0.6, stagger: 0.14 }, 0);
    },
    [lang],
    { start: 'top 80%', end: 'center 55%' },
  );
  return (
    <Chapter id="numbers" label={nmb.kicker} sectionRef={ref}>
      <ChapterIntro kind="numbers" index={nmb.index} title={nmb.kicker} />
      <div className="wrap nb">
        <Kicker index={nmb.index}>{nmb.kicker}</Kicker>
        <Words as="h2" className="display" text={nmb.title} />
        <ol className="stats" ref={statsRef}>
          {nmb.stats.map((s, i) => (
            <li className="stat sk" key={i}>
              <div className="sk-line">
                <p className="st-v" dir="ltr" aria-label={fmt(s, s.value)}>
                  {fmt(s, s.value)}
                </p>
                {lang === 'en' && <span className="sk-fill" aria-hidden="true" />}
                <p className="sk-l" aria-label={s.label}>
                  <span aria-hidden="true">{lang === 'ar' ? kashida(s.label) : s.label}</span>
                </p>
              </div>
              <span className="st-line" aria-hidden="true" />
              {'note' in s && s.note && <p className="st-note">{s.note}</p>}
            </li>
          ))}
        </ol>
        <h3 className="label" data-reveal>
          {nmb.milestonesTitle}
        </h3>
<Trophies items={nmb.milestones} label={nmb.milestonesTitle} />
      </div>
    </Chapter>
  );
}

/* ================================================================== */
/* 09 — Education                                                      */
/* ================================================================== */
export function Education() {
  const { t, lang } = useLang();
  const ref = useRef<HTMLElement>(null);
  const ed = t.education;
  useReveals(ref, [lang]);
  return (
    <Chapter id="education" label={ed.kicker} sectionRef={ref}>
      <div className="wrap edu">
        <div>
          <Kicker index={ed.index}>{ed.kicker}</Kicker>
          <Words as="h2" className="display" text={ed.title} />
        </div>
        <div>
          <dl className="edu-rows">
            {ed.rows.map(([k, v]) => (
              <div key={k} data-reveal>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <p data-reveal>{ed.body}</p>
          <p className="spotlight" data-reveal>
            {ed.spotlight}
          </p>
        </div>
        <div className="cert" data-reveal>
          <h3 className="cert-title">{ed.certTitle}</h3>
          <p className="cert-count">
            <span dir="ltr">{ed.certCount}</span> {ed.certLabel}
          </p>
          <p className="cert-label">{ed.providersLabel}</p>
          <ul className="cert-list">
            {ed.providers.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      </div>
    </Chapter>
  );
}

/* ================================================================== */
/* 10 — Skills (looping typographic strips, nudged by scroll)          */
/* ================================================================== */
export function Skills() {
  const { t, lang } = useLang();
  const ref = useRef<HTMLElement>(null);
  const sk = t.skills;
  useReveals(ref, [lang]);
  useStageTimeline(
    ref,
    (tl, q) => {
      q('.strip-move').forEach((s, i) => tl.fromTo(s, { xPercent: i % 2 ? -5 : 5 }, { xPercent: i % 2 ? 5 : -5, duration: 1 }, 0));
    },
    [lang],
    { start: 'top bottom', end: 'bottom top', scrub: 0.4 },
  );
  return (
    <Chapter id="skills" label={sk.kicker} sectionRef={ref}>
      <div className="wrap">
        <Kicker index={sk.index}>{sk.kicker}</Kicker>
        <Words as="h2" className="display" text={sk.title} />
      </div>
      <div className="strips">
        {sk.groups.map((g, i) => (
          <div className={`strip ${i % 2 ? 'rev' : ''}`} key={g.n} data-reveal>
            <h3 className="strip-label wrap">
              <span className="feat-n">{g.n}</span> {g.t}
            </h3>
            <ul className="sr-only">
              {g.items.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <div className="strip-move" aria-hidden="true" dir="ltr">
              <div className="strip-track">
                {[0, 1, 2, 3].map((k) => (
                  <span className="strip-set" key={k}>
                    {g.items.map((x) => (
                      <span className="strip-item" key={x}>
                        {x}
                        <span className="strip-star">·</span>
                      </span>
                    ))}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="wrap">
        <p className="spotlight center" data-reveal>
          {sk.closing}
        </p>
      </div>
    </Chapter>
  );
}

/* ================================================================== */
/* 11 — Principles (pinned; particles change formation)                 */
/* ================================================================== */
export function Principles() {
  const { t, lang } = useLang();
  const ref = useRef<HTMLElement>(null);
  const pr = t.principles;
  const field = useRef<FieldApi>(null);
  useStageTimeline(ref, (tl, q) => {
    const items = q('.pp-item') as HTMLElement[];
    const dots = q('.pp-dot') as HTMLElement[];
    // one deterministic clock drives the figure, the text and the progress dashes together
    const render = (p: number) => {
      field.current?.set(p);
      const { seg, local } = phase(p);
      items.forEach((it, i) => {
        let o = 0;
        if (i === seg) o = Math.min(1, Math.max(0, (local - 0.62) / 0.06)) * (i < items.length - 1 ? Math.min(1, Math.max(0, (0.95 - local) / 0.05)) : 1);
        it.style.opacity = o.toFixed(3);
        it.style.transform = `translateY(${((1 - o) * 18).toFixed(1)}px)`;
        it.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      });
      dots.forEach((d, i) => {
        const on = i === seg;
        d.style.opacity = on ? '1' : i < seg ? '0.55' : '0.25';
        d.style.transform = `scaleX(${on ? 2.4 : 1})`;
      });
    };
    const proxy = { p: 0 };
    render(0);
    tl.fromTo(q('.pp-head'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.04 }, 0);
    tl.to(proxy, { p: 1, duration: 1, ease: 'none', onUpdate: () => render(proxy.p) }, 0);
  }, [lang], { scrub: 1.1 });
  return (
    <Chapter id="principles" label={pr.kicker} sectionRef={ref}>
      <div className="stage pp-stage">
        <header className="pp-head wrap">
          <p className="kicker">
            <span className="kicker-n">{pr.index}</span>
            <span className="kicker-rule" aria-hidden="true" />
            <span>{pr.kicker}</span>
          </p>
          <h2 className="title">{pr.title}</h2>
        </header>
        <ParticleField api={field} centers={centers(5)} />
        <ol className="pp-items">
          {pr.items.map((p) => (
            <li className="pp-item" key={p.n}>
              <span className="pp-n">{p.n}</span>
              <span className="pp-t">{p.t}</span>
              <span className="pp-d">{p.d}</span>
            </li>
          ))}
        </ol>
        <div className="pp-dots" aria-hidden="true">
          {pr.items.map((p) => (
            <span className="pp-dot" key={p.n} />
          ))}
        </div>
      </div>
    </Chapter>
  );
}

/* ================================================================== */
/* 12 — Contact & the final light (scroll dims the lamp)                */
/* ================================================================== */
export function Finale() {
  const { t, lang } = useLang();
  const ref = useRef<HTMLElement>(null);
  const contactRef = useRef<HTMLDivElement>(null);
  const lampRef = useRef<HTMLDivElement>(null);
  const arriveRef = useRef<HTMLDivElement>(null);
  // Phase 1–4: the orb travels its curve to the heading, a spotlight warms it, then the details arrive
  useStageTimeline(
    arriveRef,
    (tl, q) => {
      const stage = q('.fn-sticky')[0] as HTMLElement | undefined;
      const svg = q('.fn-path')[0] as SVGSVGElement | undefined;
      const trail = q('.fn-trail')[0] as SVGPathElement | undefined;
      const orb = q('.fn-orb')[0] as SVGGElement | undefined;
      const title = q('.fn-title')[0] as HTMLElement | undefined;
      if (!stage || !svg || !trail || !orb || !title) return;
      const layout = () => {
        const sb = stage.getBoundingClientRect();
        const tb = title.getBoundingClientRect();
        const rtl = document.documentElement.dir === 'rtl';
        svg.setAttribute('viewBox', `0 0 ${sb.width} ${sb.height}`);
        const lineH = parseFloat(getComputedStyle(title).lineHeight) || 60;
        let ex = rtl ? tb.right - sb.left + 26 : tb.left - sb.left - 26;
        let ey = tb.top - sb.top + lineH * 0.55;
        // no room beside the title (phones): rest just above its first line, inside the screen
        if (ex > sb.width - 16 || ex < 16) {
          ex = rtl ? tb.right - sb.left - 14 : tb.left - sb.left + 14;
          ey = tb.top - sb.top - 14;
        }
        // a long arc through the open middle of the screen: in from the far side, low, then up to the title
        const far = (v: number) => (rtl ? sb.width * (1 - v) : sb.width * v);
        const sx = far(0.94), sy = sb.height * 0.3;
        const c1x = far(0.62), c1y = sb.height * 1.02;
        // the last stretch rises through the margin beside the title, never across its words
        const c2x = ex + (rtl ? 18 : -18), c2y = ey + sb.height * 0.45;
        trail.setAttribute('d', `M ${sx.toFixed(1)} ${sy.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${ex.toFixed(1)} ${ey.toFixed(1)}`);
      };
      layout();
      const orbit = orb.querySelector<SVGGElement>('.fn-orbit');
      const place = (f: number) => {
        const len = trail.getTotalLength();
        const pt = trail.getPointAtLength(len * f);
        // the orb turns with the scroll as it travels, and settles still on arrival
        orb.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) scale(${(0.85 + f * 0.3).toFixed(3)})`);
        orbit?.setAttribute('transform', `rotate(${(-18 + f * 900).toFixed(1)}) scale(1 ${(0.75 + 0.25 * Math.sin(f * Math.PI * 3)).toFixed(3)})`);
        trail.style.strokeDashoffset = String(1 - f);
      };
      const reduced = prefersReduced();
      const s = { f: reduced ? 1 : 0 };
      place(s.f);
      if (reduced) return;
      // travel (long, scroll-paced) → slow arrival → spotlight → details
      tl.fromTo(orb, { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0)
        .to(s, { f: 0.86, duration: 0.4, ease: 'sine.inOut', onUpdate: () => place(s.f) }, 0.02)
        .to(s, { f: 1, duration: 0.16, ease: 'power3.out', onUpdate: () => place(s.f) }, 0.42)
        .fromTo(q('.fn-spot'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.1, ease: 'sine.out' }, 0.6)
        .fromTo(q('.fn .kicker, .fn-title'), { opacity: 0.18 }, { opacity: 1, duration: 0.08, stagger: 0.02 }, 0.61)
        .to(q('.fn-trail'), { opacity: 0.22, duration: 0.08 }, 0.66)
        .fromTo(q('.fn-body'), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.07 }, 0.7)
        .fromTo(q('.fn-rows li'), { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.07, stagger: 0.05 }, 0.75)
        .to({}, { duration: 0.08 }, 0.92);
      window.addEventListener('resize', layout);
      return () => window.removeEventListener('resize', layout);
    },
    [lang],
    { start: 'top top', end: 'bottom bottom' },
  );
  const f = t.finale;
  useReveals(ref, [lang]);
  // Moment 03 — the lamp scene drives the 3D lamp through world.lampP (scroll position only)
  useLayoutEffect(() => {
    const el = lampRef.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'bottom bottom',
      onUpdate: (self) => (world.lampP = self.progress),
      onLeaveBack: () => (world.lampP = 0),
    });
    return () => st.kill();
  }, [lang]);
  useStageTimeline(
    lampRef,
    (tl, q) => {
      tl.fromTo(q('.fn-question'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.12 }, 0.14)
        .fromTo(q('.fn-more'), { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0.26)
        .fromTo(q('.fn-links'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.12 }, 0.34)
        .fromTo(q('.fn-foot'), { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0.72)
        .to({}, { duration: 0.1 }, 0.9);
    },
    [lang],
    { start: 'top top', end: 'bottom bottom' },
  );
  const rows: { label: string; href: string; ext?: boolean; hint?: string; download?: boolean }[] = [
    { label: f.buttons.linkedin, href: LINKS.linkedin, ext: true, hint: 'linkedin.com/in/ghada-alaidi' },
    { label: f.buttons.email, href: `mailto:${LINKS.email}`, hint: LINKS.email },
  ];
  if (LINKS.github) rows.push({ label: f.buttons.github, href: LINKS.github, ext: true, hint: LINKS.github.replace('https://', '') });
  if (LINKS.cv) rows.push({ label: f.buttons.cv, href: LINKS.cv, download: true });
  return (
    <Chapter id="finale" label={f.kicker} sectionRef={ref}>
      <ChapterIntro kind="finale" index={f.index} title={f.kicker} />
      {/* Moment 01 — Reflection */}
      <div className="wrap fn-reflect">
        <p className="kicker center" data-reveal>
          <span>{f.reflectKicker}</span>
        </p>
        <Words as="p" className="fn-reflect-line" text={f.reflection} />
      </div>

      {/* Moment 02 — Connection: the light arrives first, then the contact details */}
      <div className="fn-arrive" ref={arriveRef}>
      <div className="fn-sticky">
      <svg className="fn-path" aria-hidden="true">
        <defs>
          <radialGradient id="fn-orb">
            <stop offset="0" stopColor="#fff4e2" stopOpacity="1" />
            <stop offset="0.25" stopColor="#e9cfa8" stopOpacity="0.55" />
            <stop offset="1" stopColor="#e9cfa8" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path className="fn-trail" pathLength={1} />
        <g className="fn-orb">
          <circle className="fn-orb-glow" r="34" fill="url(#fn-orb)" />
          <g className="fn-orbit">
            <ellipse rx="22" ry="8" />
            <circle className="fn-sat" cx="22" cy="0" r="2.2" />
            <circle className="fn-sat fn-sat-2" cx="-22" cy="0" r="1.5" />
          </g>
          <circle r="4.5" fill="#fff6e8" />
        </g>
      </svg>
      <div className="wrap fn" ref={contactRef}>
        <span className="fn-spot" aria-hidden="true" />
        <Kicker index={f.index}>{f.kicker}</Kicker>
        <h2 className="fn-title">
          {f.title}
        </h2>
        <p className="fn-body">
          {f.body}
        </p>
        <ol className="fn-rows">
          {rows.map((r, i) => (
            <li key={r.label}>
              <a href={r.href} {...(r.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...(r.download ? { download: '' } : {})}>
                <span className="fn-n">{String(i + 1).padStart(2, '0')}</span>
                <span className="fn-l">{r.label}</span>
                {r.hint && (
                  <span className="fn-hint" dir="ltr">
                    {r.hint}
                  </span>
                )}
                <span className="fn-arrow" aria-hidden="true">
                  {r.download ? '↓' : lang === 'ar' ? '↖' : '↗'}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
      </div>
      </div>

      {/* Moment 03 — The final light */}
      <div className="fn-lamp" ref={lampRef}>
        <div className="fn-lamp-stage">
          <div className="fn-lamp-space" aria-hidden="true" />
          <p className="fn-question lit">{f.question}</p>
          <p className="fn-more lit">{f.more}</p>
          <ul className="fn-links">
            {rows.map((r) => (
              <li key={r.label}>
                <a href={r.href} {...(r.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                  {r.label}
                </a>
              </li>
            ))}
          </ul>
          <footer className="fn-foot">
            {lang === 'ar' ? <p className="fn-sign-ar lit">{f.signature}</p> : <Signature className="fn-sig" />}
            <p className="fn-copy">
              © 2026 {f.rights}
              <span aria-hidden="true"> · </span>
              <a
                href="#opening"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: prefersReduced() ? 'auto' : 'smooth' });
                }}
              >
                {f.top}
              </a>
            </p>
          </footer>
        </div>
      </div>
    </Chapter>
  );
}

/** Intros that sit between two chapters (kept outside pinned sections so their timelines stay untouched). */
export function IntroProcess() {
  const { t } = useLang();
  return <ChapterIntro kind="process" index={t.process.index} title={t.process.kicker} />;
}

export function IntroSada() {
  const { t } = useLang();
  return <ChapterIntro kind="sada" index={t.sada.index} title={t.nav.chapters[3]} sub={t.sada.category} />;
}
