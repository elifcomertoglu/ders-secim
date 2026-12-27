import { useEffect, useMemo, useRef, useState } from 'react';
import { PickCourses } from './PickCourses';
import { Programs } from './Programs';
import { Upload } from './Upload';
import { NO_WISH, type Pins, type Wish } from './findPrograms';
import type { Timetable } from './readPdf';
import { texts, type Lang } from './texts';

export function App() {
  const [lang, setLang] = useState<Lang>('tr');
  const [step, setStep] = useState(0);
  const [table, setTable] = useState<Timetable | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [pins, setPins] = useState<Pins>({});
  const [wish, setWish] = useState<Wish>(NO_WISH);
  const t = texts[lang];
  const courses = useMemo(() => table?.courses.filter(course => codes.includes(course.code)) ?? [], [table, codes]);
  const reach = !table ? 0 : courses.length ? 2 : 1;

  // The phone's back button goes one step back instead of leaving the site.
  useEffect(() => {
    history.replaceState({ step: 0 }, '');
    const back = (event: PopStateEvent) => setStep(event.state?.step ?? 0);
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);
  const go = (to: number) => {
    history.pushState({ step: to }, '');
    setStep(to);
  };

  const at = Math.min(step, reach);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    window.scrollTo(0, 0);
    main.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, [at]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.site;
  }, [lang, t]);

  return (
    <>
      <header className="top">
        <span className="logo"><Tick /> {t.site}</span>
        <div className="langs" role="group" aria-label="Dil / Language">
          {(['tr', 'en'] as const).map(value => (
            <button key={value} type="button" aria-pressed={lang === value} onClick={() => setLang(value)}>{value.toUpperCase()}</button>
          ))}
        </div>
      </header>
      <nav className="steps">
        <ol>
          {t.steps.map((name, i) => (
            <li key={name} className={i < at ? 'done' : i === at ? 'now' : ''}>
              <button type="button" disabled={i > reach || i === at} aria-current={i === at ? 'step' : undefined} onClick={() => go(i)}>
                <span className="dot">{i < at ? <Tick /> : i + 1}</span><span className="name">{name}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <main ref={main} key={at}>
        {at === 0 && <Upload t={t} onRead={read => { setTable(read); setCodes([]); setPins({}); setWish(NO_WISH); go(1); }} />}
        {at === 1 && <PickCourses t={t} table={table!} codes={codes} onChange={setCodes} onFind={() => go(2)} onOther={() => go(0)} />}
        {at === 2 && <Programs t={t} lang={lang} table={table!} courses={courses} pins={pins} onPins={setPins} wish={wish} onWish={setWish} onLeave={out => setCodes(codes.filter(code => !out.includes(code)))} onChange={() => go(1)} />}
      </main>
    </>
  );
}

export const Tick = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
