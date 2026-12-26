/**
 * Reads the weekly timetable PDF of a department (one class on each page, Turkish or English).
 * There are no cell borders in the text layer, so a cell is found by its middle: the timetable centres every
 * cell both ways, and the middle of its lines stands level with the hour and under the day.
 * Whatever does not fit this makes the file unreadable; a half-read timetable would mislead a student.
 */
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export interface Row { start: string; end: string }
/** `slots` are `day * 100 + row`: day 0 is Monday, row counts the lesson hours of the timetable. */
export interface Section { number: number; slots: number[] }
export interface Course { code: string; level: number; sections: Section[] }
export interface Timetable { title: string; period: string; days: number[]; rows: Row[]; courses: Course[] }

interface Text { str: string; x: number; y: number; size: number }

export class UnreadablePdf extends Error {}

const DAYS = [
  ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
  ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
];
const HOURS = /^(\d\d:\d\d)\s*[–-]\s*(\d\d:\d\d)$/;
const LUNCH = /^(ÖĞLE ARASI|LUNCH BREAK)$/;
const FOOT = /^(Ders kodu ve şubeler|Course codes and sections)/;
/** "MAT151(01, 02)", "CSE105(01) (E506)", "BİL101(02) G1 (F301)": the room and the group mark are not used. */
const ENTRY = /([^\s()]+)\(\s*(\d+(?:\s*,\s*\d+)*)\s*\)(?:\s*G\d+(?=\s|\(|$))?(?:\s*\([^()\s]*\))?/g;

const dayOf = (text: string) => Math.max(...DAYS.map(names => names.indexOf(text)));

function nearest(values: number[], value: number): number {
  return values.reduce((best, v, i) => (Math.abs(v - value) < Math.abs(values[best] - value) ? i : best), 0);
}

export async function readPdf(data: Uint8Array): Promise<Timetable> {
  const pages: Text[][] = [];
  try {
    const doc = await getDocument({ data }).promise;
    for (let n = 1; n <= doc.numPages; n += 1) {
      // Not getTextContent(): it loops over the stream with `for await`, which Safari cannot do.
      const reader = (await doc.getPage(n)).streamTextContent().getReader();
      const page: Text[] = [];
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        for (const item of part.value.items) {
          if (item.str?.trim()) page.push({ str: item.str.trim(), x: item.transform[4] + item.width / 2, y: item.transform[5], size: item.height });
        }
      }
      pages.push(page);
    }
    await doc.loadingTask.destroy();
  } catch (error) {
    throw new UnreadablePdf(`pdf.js: ${error}`);
  }
  return readPages(pages);
}

function readPages(pages: Text[][]): Timetable {
  const found = new Map<string, { level: number; sections: Map<number, Set<string>> }>();
  const rows = new Map<string, Row>();
  const days = new Set<number>();
  let title = '';
  let period = '';

  for (const page of pages) {
    const head = page.filter(text => dayOf(text.str) >= 0);
    const hour = page.find(text => /^(Saat|Hour)$/.test(text.str));
    if (!head.length || !hour) throw new UnreadablePdf('no table head');
    const above = page.filter(text => text.y > hour.y + 1).sort((a, b) => b.y - a.y || a.x - b.x).map(text => text.str).join(' ');
    const name = above.match(/(\d{4}\s*[–-]\s*\d{4}.*?)\s+(?:Dönemi|Term)\s+(.+?)\s+·\s+(?:(\d)\. Sınıf Haftalık Ders Programı|Year (\d) Weekly Timetable)/);
    if (!name || /Laboratuvar programı|Laboratory schedule/.test(name[2])) throw new UnreadablePdf('not a class timetable');
    period ||= name[1];
    title ||= name[2];
    const level = Number(name[3] ?? name[4]);
    head.forEach(text => days.add(dayOf(text.str)));

    // Column 0 holds the hours, the others the days in the order of the head.
    const centres = [hour.x, ...head.map(text => text.x)];
    const columns: Text[][] = centres.map(() => []);
    for (const text of page) {
      if (text.y >= hour.y - 1 || FOOT.test(text.str)) continue;
      columns[nearest(centres, text.x)].push(text);
    }
    const labels = columns[0].map(text => {
      const [, start, end] = text.str.match(HOURS) ?? [];
      if (!start) throw new UnreadablePdf(`not an hour: ${text.str}`);
      return { y: text.y, start, end };
    });
    if (!labels.length) throw new UnreadablePdf('no hours');
    const lunches = new Set<string>();

    columns.slice(1).forEach((column, c) => {
      const cells: Text[][] = [];
      for (const text of column.sort((a, b) => b.y - a.y || a.x - b.x)) {
        const last = cells.at(-1)?.at(-1);
        // Lines of one cell are 1.15 sizes apart, the nearest lines of two cells at least 2.
        if (last && last.y - text.y < 1.5 * text.size) cells.at(-1)!.push(text);
        else cells.push([text]);
      }
      for (const cell of cells) {
        const middle = (cell[0].y + cell.at(-1)!.y) / 2;
        const label = labels[nearest(labels.map(item => item.y), middle)];
        const text = cell.map(line => line.str).join(' ');
        if (LUNCH.test(text)) { lunches.add(label.start); continue; }
        if (Math.abs(label.y - middle) > 0.5 * cell[0].size || text.replace(ENTRY, '').trim()) throw new UnreadablePdf(`cell not understood: ${text}`);
        for (const [, code, numbers] of text.matchAll(ENTRY)) {
          const course = found.get(code) ?? { level, sections: new Map<number, Set<string>>() };
          course.level = Math.min(course.level, level);
          for (const number of numbers.split(',').map(Number)) {
            const at = course.sections.get(number) ?? new Set<string>();
            at.add(`${dayOf(head[c].str)}|${label.start}`);
            course.sections.set(number, at);
          }
          found.set(code, course);
        }
      }
    });
    labels.filter(label => !lunches.has(label.start)).forEach(({ start, end }) => rows.set(start, { start, end }));
  }
  if (!found.size) throw new UnreadablePdf('no courses');

  const hours = [...rows.values()].sort((a, b) => a.start.localeCompare(b.start));
  const slot = (key: string) => {
    const [day, start] = key.split('|');
    return Number(day) * 100 + hours.findIndex(row => row.start === start);
  };
  return {
    title,
    period,
    days: [...days].sort((a, b) => a - b),
    rows: hours,
    courses: [...found].map(([code, { level, sections }]) => ({
      code,
      level,
      sections: [...sections].map(([number, at]) => ({ number, slots: [...at].map(slot).sort((a, b) => a - b) })).sort((a, b) => a.number - b.number),
    })).sort((a, b) => a.level - b.level || a.code.localeCompare(b.code, 'tr')),
  };
}
