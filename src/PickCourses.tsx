import names from './courseNames.json';
import type { Timetable } from './readPdf';
import { fill, listOf, type Texts } from './texts';

export const nameOf = (code: string) => (names as Record<string, string>)[code] ?? '';

interface Props {
  t: Texts;
  table: Timetable;
  codes: string[];
  onChange: (codes: string[]) => void;
  onFind: () => void;
  onOther: () => void;
}

export function PickCourses({ t, table, codes, onChange, onFind, onOther }: Props) {
  const levels = [...new Set(table.courses.map(course => course.level))];
  return (
    <section>
      <h1 tabIndex={-1}>{t.pickTitle}</h1>
      <p className="lead">{fill(t.pickHelp, { title: table.title, period: table.period, n: table.courses.length })}</p>
      {levels.map(level => (
        <fieldset key={level}>
          <legend>{fill(t.level, { n: level })}</legend>
          <div className="courses">
            {table.courses.filter(course => course.level === level).map(({ code }) => (
              <label key={code} className="course">
                <input
                  type="checkbox" checked={codes.includes(code)}
                  onChange={event => onChange(event.target.checked ? [...codes, code] : codes.filter(item => item !== code))}
                />
                <span><b>{code}</b> {nameOf(code)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <Missing t={t} table={table} />
      <button type="button" className="link" onClick={onOther}>{t.otherFile}</button>
      <div className="bar">
        <span aria-live="polite">{codes.length ? fill(t.picked, { n: codes.length }) : t.pickNone}</span>
        {codes.length > 0 && <button type="button" className="link" onClick={() => onChange([])}>{t.clear}</button>}
        <button type="button" className="go" disabled={!codes.length} onClick={onFind}>{t.find}</button>
      </div>
    </section>
  );
}

/** The university's own courses are not in the faculty's timetable; whichever turns up in the PDF leaves the note. */
export function Missing({ t, table }: { t: Texts; table: Timetable }) {
  const missing = ([[/^TÜRK\d/, 'TÜRK'], [/^ATA\d/, 'ATA'], [/^ENG[LE]?\d/, t.missingEnglish]] as [RegExp, string][])
    .filter(([code]) => !table.courses.some(course => code.test(course.code))).map(([, name]) => name);
  return missing.length ? <p className="note">{fill(t.missing, { list: listOf(missing, t.and) })}</p> : null;
}
