import { lazy, Suspense } from 'react';
import { useLang } from './i18n';
import Header from './components/Header';
import { useScrollSystem } from './hooks/scroll';
import {
  Opening, About, IntroProcess, Process, IntroSada, Projects, Work, Experience as Albilad, Rawad, Numbers, Education, Skills, Principles, Finale,
} from './sections/Chapters';

const World = lazy(() => import('./world/Experience'));

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
const HAS_GL = webglAvailable();

export default function App() {
  const { lang } = useLang();
  useScrollSystem(lang);
  return (
    <>
      {HAS_GL ? (
        <Suspense fallback={<div className="world world-fallback" aria-hidden="true" />}>
          <World />
        </Suspense>
      ) : (
        <div className="world world-fallback" aria-hidden="true" />
      )}
      <div className="grain" aria-hidden="true" />
      <Header />
      <main id="main" key={lang}>
        <Opening />
        <About />
        <IntroProcess />
        <Process />
        <IntroSada />
        <Projects />
        <Work />
        <Albilad />
        <Rawad />
        <Numbers />
        <Education />
        <Skills />
        <Principles />
        <Finale />
      </main>
    </>
  );
}
