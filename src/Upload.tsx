import { useRef, useState } from 'react';
import { readPdf, type Timetable } from './readPdf';
import type { Texts } from './texts';

export function Upload({ t, onRead }: { t: Texts; onRead: (table: Timetable) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [over, setOver] = useState(false);

  async function open(file?: File) {
    if (!file || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      onRead(await readPdf(new Uint8Array(await file.arrayBuffer())));
    } catch (error) {
      console.warn(error);
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <section className="narrow">
      <h1 tabIndex={-1}>{t.uploadTitle}</h1>
      <p className="lead">{t.uploadHelp}</p>
      <div
        className={`drop${over ? ' over' : ''}`}
        onDragOver={event => { event.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={event => { event.preventDefault(); setOver(false); open(event.dataTransfer.files[0]); }}
      >
        <svg className="sheet" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
          <path d="M16 6h22l12 12v40H16z" fill="#fff" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M38 6v12h12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
          <path className="arrow" d="M33 48V30m-7 7l7-7 7 7" fill="none" stroke="#d71920" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <button type="button" className="go" disabled={busy} onClick={() => input.current?.click()}>{busy ? t.reading : t.pick}</button>
        <span className="hint drag">{t.drop}</span>
        <input ref={input} type="file" accept="application/pdf,.pdf" hidden onChange={event => { open(event.target.files?.[0]); event.target.value = ''; }} />
      </div>
      <p className="hint">{t.local}</p>
      <div role="alert">
        {failed && (
          <div className="failed">
            <h2>{t.unreadable}</h2>
            <p>{t.unreadableHelp}</p>
            <Sample t={t} />
          </div>
        )}
      </div>
      {!failed && (
        <details>
          <summary>{t.which}</summary>
          <p>{t.whichHelp}</p>
          <Sample t={t} />
        </details>
      )}
    </section>
  );
}

const SAMPLE = [
  ['09:00–09:50', 'BİL110(01)', 'MAT151(01, 02)', '', 'FİZ103(04)', ''],
  ['10:00–10:50', 'BİL110(01)', 'MAT151(01, 02)', 'FİZ105(01)', 'FİZ103(04)', ''],
  ['11:00–11:50', '', 'MAT151(03, 04)', 'FİZ105(01)', '', 'BİL125(01)'],
];

function Sample({ t }: { t: Texts }) {
  return (
    <figure className="sample">
      <figcaption>{t.sample}</figcaption>
      <b>{t.sampleTitle}</b>
      <table>
        <thead><tr><th>{t.hour}</th>{t.days.slice(0, 5).map(day => <th key={day}>{day}</th>)}</tr></thead>
        <tbody>{SAMPLE.map(([hour, ...cells]) => <tr key={hour}><th>{hour}</th>{cells.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </figure>
  );
}
