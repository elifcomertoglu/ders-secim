import { useEffect, useMemo, useState } from 'react';
import { Missing, nameOf } from './PickCourses';
import { findPrograms, whyNone, type Kind, type Pins, type Program, type Wish } from './findPrograms';
import { rowsWith, type Course, type Timetable } from './readPdf';
import { savePdf } from './savePdf';
import { fill, listOf, sectionsText, two, type Lang, type Texts } from './texts';

interface Props {
  t: Texts;
  lang: Lang;
  table: Timetable;
  courses: Course[];
  pins: Pins;
  onPins: (pins: Pins) => void;
  wish: Wish;
  onWish: (wish: Wish) => void;
  onLeave: (codes: string[]) => void;
  onChange: () => void;
}

const KINDS: Kind[] = ['short', 'even', 'breaks'];

export function Programs({ t, lang, table, courses, pins, onPins, wish, onWish, onLeave, onChange }: Props) {
  const { total, more, free, programs } = useMemo(() => {
    const noon = table.rows.findIndex(row => row.start >= '12:00');
    return findPrograms(courses, pins, wish, noon < 0 ? table.rows.length : noon);
  }, [table, courses, pins, wish]);
  const [at, setAt] = useState(0);
  const [turn, setTurn] = useState('');
  const [saving, setSaving] = useState<'' | 'busy' | 'failed'>('');
  useEffect(() => { setAt(0); setTurn(''); }, [programs]);
  const show = (to: number) => {
    setTurn(to > at || (at === programs.length - 1 && to === 0) ? 'next' : 'previous');
    setAt((to + programs.length) % programs.length);
    setSaving('');
  };
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (programs.length < 2 || event.target instanceof HTMLSelectElement) return;
      if (event.key === 'ArrowRight') show(at + 1);
      if (event.key === 'ArrowLeft') show(at - 1);
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  });

  const number = (n: number) => n.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-GB');
  const pin = (code: string, section: string) => {
    const { [code]: _, ...others } = pins;
    onPins(section ? { ...others, [code]: Number(section) } : others);
  };
  const change = <button type="button" className="quiet" onClick={onChange}>{t.change}</button>;

  if (!total) return <None {...{ t, courses, pins, onPins, onLeave, number, change }} />;

  const wished = wish.time !== '' || wish.free.length > 0;
  const program = programs[Math.min(at, programs.length - 1)];
  const colour = (code: string) => `c${courses.findIndex(course => course.code === code) % 10}`;
  const title = more ? fill(t.foundMore, { n: number(Math.max(1000, Math.floor(total / 1000) * 1000)) })
    : total === 1 ? t.foundOne : fill(t.foundMany, { n: number(total) });
  return (
    <section>
      <h1 tabIndex={-1} aria-live="polite">{title}</h1>
      <p className="lead">{total > 1 && wished ? t.foundWish : total > programs.length ? t.foundTen : total > 1 ? t.foundFew : t.foundSingle}</p>
      {total > 1 && <Wishes {...{ t, table, wish, onWish, free, number }} />}
      {program.kind && (
        <>
          <div className="kinds">
            {KINDS.map(kind => (
              <button key={kind} type="button" aria-pressed={program.kind === kind} onClick={() => show(programs.findIndex(item => item.kind === kind))}>{t.kinds[kind]}</button>
            ))}
          </div>
          <p className="hint kindhelp">{t.kindHelp[program.kind]}</p>
        </>
      )}
      <div className="browse">
        {programs.length > 1 && <Arrow side="previous" label={t.previous} onClick={() => show(at - 1)} />}
        <p className="which" aria-live="polite">
          {programs.length > 1 && <b>{at + 1} / {programs.length}</b>}
          <span>{fill(program.gaps ? t.shape : t.shapeNoGap, { days: program.days, gaps: program.gaps })}</span>
        </p>
        {programs.length > 1 && <Arrow side="next" label={t.next} onClick={() => show(at + 1)} />}
        <div className={`week ${turn}`} key={`${at}${JSON.stringify([pins, wish])}`}><Week {...{ t, table, courses, program, colour }} /></div>
      </div>

      <div className="sections">
        <h2>{t.sections}</h2>
        <p className="hint">{t.sectionsHelp}{courses.some(course => pins[course.code]) && <b> {fill(t.pinnedLeft, { n: number(total) })}</b>}</p>
        <ul>
          {program.choices.map(({ code, sections }) => {
            const all = courses.find(course => course.code === code)!.sections;
            return (
              <li key={code}>
                <div className="what"><i className={colour(code)} /><span><b>{code}</b> {nameOf(code)}</span></div>
                <div className="take">
                  <b>{sectionsText(sections, t)}</b>
                  {sections.length > 1 && <span className="hint">{t.sameHours}</span>}
                </div>
                {all.length > 1 ? (
                  <select className={pins[code] ? 'pinned' : ''} aria-label={fill(t.pinFor, { code })} value={pins[code] ?? ''} onChange={event => pin(code, event.target.value)}>
                    <option value="">{pins[code] ? t.any : t.pin}</option>
                    {all.map(section => <option key={section.number} value={section.number}>{t.section} {two(section.number)}</option>)}
                  </select>
                ) : <span className="hint single">{sections[0] > 0 && t.only}</span>}
              </li>
            );
          })}
        </ul>
        <Missing t={t} table={table} />
      </div>
      <div className="actions">
        {change}
        <button
          type="button" className="go" disabled={saving === 'busy'}
          onClick={() => { setSaving('busy'); savePdf(table, program, t).then(() => setSaving(''), error => { console.error(error); setSaving('failed'); }); }}
        >{saving === 'busy' ? t.saving : t.save}</button>
      </div>
      <p role="alert" className="wrong">{saving === 'failed' && t.saveFailed}</p>
    </section>
  );
}

type WishesProps = Pick<Props, 't' | 'table' | 'wish' | 'onWish'> & { free: number; number: (n: number) => string };

function Wishes({ t, table, wish, onWish, free, number }: WishesProps) {
  const says = [
    wish.free.length > 0 && fill(free ? t.freeFound : t.freeNone, { days: listOf(wish.free.map(day => t.days[day]), t.and), n: number(free) }),
    wish.time === 'early' && t.earlyHelp,
    wish.time === 'late' && t.lateHelp,
  ].filter(Boolean);
  return (
    <div className="wishes">
      <b>{t.wish}</b>
      <div className="kinds">
        {(['early', 'late'] as const).map(time => (
          <button key={time} type="button" aria-pressed={wish.time === time} onClick={() => onWish({ ...wish, time: wish.time === time ? '' : time })}>{t[time]}</button>
        ))}
      </div>
      <div className="kinds" role="group" aria-label={t.freeDay}>
        <span>{t.freeDay}</span>
        {table.days.map(day => (
          <button
            key={day} type="button" aria-pressed={wish.free.includes(day)} aria-label={t.days[day]}
            onClick={() => onWish({ ...wish, free: wish.free.includes(day) ? wish.free.filter(item => item !== day) : [...wish.free, day].sort() })}
          >{t.daysShort[day]}</button>
        ))}
      </div>
      <p className="hint" aria-live="polite">{says.join(' ')}</p>
    </div>
  );
}

function Arrow({ side, label, onClick }: { side: 'previous' | 'next'; label: string; onClick: () => void }) {
  return (
    <button type="button" className={`arrow ${side}`} aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d={side === 'next' ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );
}

function Week({ t, table, courses, program, colour }: { t: Texts; table: Timetable; courses: Course[]; program: Program; colour: (code: string) => string }) {
  const at = (day: number, row: number) => program.choices.find(choice => choice.slots.includes(day * 100 + row));
  return (
    <table>
      <thead><tr><th><span className="sr">{t.hour}</span></th>{table.days.map(day => <th key={day}><span className="long">{t.days[day]}</span><span className="brief">{t.daysShort[day]}</span></th>)}</tr></thead>
      <tbody>
        {rowsWith(table, courses.flatMap(course => course.sections.flatMap(section => section.slots))).map(({ start, r }) => (
          <tr key={start}>
            <th>{start}</th>
            {table.days.map(day => {
              const choice = at(day, r);
              if (!choice) return <td key={day} />;
              if (r && at(day, r - 1) === choice) return null;
              let span = 1;
              while (at(day, r + span) === choice) span += 1;
              return (
                <td key={day} rowSpan={span} className={`lesson ${colour(choice.code)}`}>
                  <b>{choice.code}</b>
                  {choice.sections[0] === 0 ? null : choice.sections.length === 1
                    ? <span><span className="long">{t.section} </span>{two(choice.sections[0])}</span>
                    : <span><span className="long">{fill(t.sectionCountLong, { n: choice.sections.length })}</span><span className="brief">{fill(t.sectionCount, { n: choice.sections.length })}</span></span>}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

type NoneProps = Pick<Props, 't' | 'courses' | 'pins' | 'onPins' | 'onLeave'> & { number: (n: number) => string; change: JSX.Element };

function None({ t, courses, pins, onPins, onLeave, number, change }: NoneProps) {
  const { clashes, leave, unpin } = useMemo(() => whyNone(courses, pins), [courses, pins]);
  const named = (code: string) => (pins[code] ? `${code} ${t.section} ${two(pins[code])}` : code);
  const way = (text: string, codes: string[], total: number, onClick: () => void) => (
    <button key={text} type="button" onClick={onClick}>
      <span><b>{text}</b>{codes.length === 1 && <small>{nameOf(codes[0])}</small>}</span>
      <span className="count">{fill(t.options, { n: number(total) })}</span>
    </button>
  );
  return (
    <section className="narrow">
      <h1 tabIndex={-1}>{unpin.length ? t.unpinTitle : t.none}</h1>
      {clashes.length > 0
        ? <ul className="clashes">{clashes.slice(0, 5).map(([a, b]) => <li key={a + b}>{fill(pins[a] || pins[b] ? t.clashPinned : t.clash, { a: named(a), b: named(b) })}</li>)}</ul>
        : leave.length > 0 && <p className="lead">{t.clashAll}</p>}
      {unpin.length > 0 && (
        <div className="ways">
          <p className="lead">{t.unpinHelp}</p>
          {unpin.map(({ codes, total }) => way(fill(t.unpin, { list: listOf(codes, t.and) }), codes, total,
            () => onPins(Object.fromEntries(Object.entries(pins).filter(([code]) => !codes.includes(code))))))}
        </div>
      )}
      {leave.length > 0 && (
        <div className="ways">
          <p className="lead">{unpin.length ? t.leaveOr : t.leaveHelp}</p>
          {leave.map(({ codes, total }) => way(fill(t.leave, { list: listOf(codes, t.and) }), codes, total, () => onLeave(codes)))}
        </div>
      )}
      {!unpin.length && !leave.length && <p className="lead">{t.tooMany}</p>}
      <div className="actions">{change}</div>
    </section>
  );
}
