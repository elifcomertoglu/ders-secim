/**
 * Reads the weekly timetable PDF of a department: one table for each class, Turkish or English.
 * Two layouts are in use: "MAT151(01, 02)" beside "09:00–09:50", and the Word table of the departments,
 * "MAT 151 (01-02)", "BİL231-01", "BİL324-01/02" or "END 309/315 (01)" beside "09:00".
 * A cell is found by its borders: a lesson takes every hour whose label stands level with its cell.
 * A course that cannot be placed makes the file unreadable; a half-read timetable would mislead a student.
 */
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';

/** `end` is empty when the timetable gives only the start. */
export interface Row { start: string; end: string }
/** `slots` are `day * 100 + row`: day 0 is Monday, row counts the hours of the timetable. Number 0: no section is written. */
export interface Section { number: number; slots: number[] }
export interface Course { code: string; level: number; sections: Section[] }
export interface Timetable { title: string; period: string; days: number[]; rows: Row[]; courses: Course[] }

/** The hours to draw: the evening after the last of these lessons is left out. */
export const rowsWith = (table: Timetable, slots: number[]) => table.rows
  .map((row, r) => ({ ...row, r }))
  .filter(({ start, r }) => start < '17:00' || slots.some(slot => slot % 100 >= r));

interface Text { str: string; x0: number; x1: number; y: number; size: number }
/** A border: `at` is its height (or its x when it stands upright), from `a` to `b` along it. */
interface Line { at: number; a: number; b: number }
interface Page { texts: Text[]; across: Line[]; upright: Line[] }

export class UnreadablePdf extends Error {}

const DAYS = [
  ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
  ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
];
const HOUR = /^(\d{1,2})[:.](\d\d)(?:\s*[–-]\s*(\d{1,2})[:.](\d\d))?$/;
const CODE = '[A-ZÇĞİÖŞÜ]{2,6}\\s?\\d{3}[A-Z]?(?!\\d)';
const LIST = '\\d{1,2}(?:\\s*[-–/,]\\s*\\d{1,2})*(?!\\d)';
/** A course (or one class under several codes, "END 309/315"), its sections, and a group mark and a room, which are not used. */
const ENTRY = new RegExp(`(${CODE}(?:\\s*/\\s*(?:${CODE}|\\d{3}(?!\\d)))*)(?:\\s*\\(\\s*(${LIST})\\s*\\)|\\s*-\\s*(${LIST}))?(?:\\s*G\\d+(?=\\s|\\(|$))?(?:\\s*\\([^()\\s]*\\))?`, 'g');

const dayOf = (text: string) => Math.max(...DAYS.map(names => names.indexOf(text)));
const middle = (text: Text) => (text.x0 + text.x1) / 2;

export async function readPdf(data: Uint8Array): Promise<Timetable> {
  const pages: Page[] = [];
  try {
    const doc = await getDocument({ data }).promise;
    for (let n = 1; n <= doc.numPages; n += 1) {
      const page = await doc.getPage(n);
      // Not getTextContent(): it loops over the stream with `for await`, which Safari cannot do.
      const reader = page.streamTextContent().getReader();
      const texts: Text[] = [];
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        for (const item of part.value.items) {
          if (item.str?.trim()) texts.push({ str: item.str.trim(), x0: item.transform[4], x1: item.transform[4] + item.width, y: item.transform[5], size: item.height });
        }
      }
      pages.push({ texts: whole(texts), ...bordersOf(await page.getOperatorList()) });
    }
    await doc.loadingTask.destroy();
  } catch (error) {
    throw new UnreadablePdf(`pdf.js: ${error}`);
  }
  return readPages(pages);
}

/** Puts words back together: some writers store "Çarşamba" as "Ç" and "arşamba". */
function whole(texts: Text[]): Text[] {
  const words: Text[] = [];
  for (const text of [...texts].sort((a, b) => b.y - a.y || a.x0 - b.x0)) {
    const last = words.at(-1);
    if (last && Math.abs(last.y - text.y) < 0.1 && text.x0 > last.x0 && text.x0 - last.x1 < 0.12 * text.size) {
      last.str += text.str;
      last.x1 = text.x1;
    } else words.push({ ...text });
  }
  return words;
}

type Matrix = [number, number, number, number, number, number];

/** The table's lines, whether they are drawn as strokes or, as Word does, as very thin filled boxes. */
function bordersOf({ fnArray, argsArray }: { fnArray: number[]; argsArray: any[] }): Pick<Page, 'across' | 'upright'> {
  const across: Line[] = [];
  const upright: Line[] = [];
  let now: Matrix = [1, 0, 0, 1, 0, 0];
  const saved: Matrix[] = [];
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    const [ax, ay] = [now[0] * x0 + now[2] * y0 + now[4], now[1] * x0 + now[3] * y0 + now[5]];
    const [bx, by] = [now[0] * x1 + now[2] * y1 + now[4], now[1] * x1 + now[3] * y1 + now[5]];
    const [width, height] = [Math.abs(ax - bx), Math.abs(ay - by)];
    if (height < 2 && width > 4) across.push({ at: (ay + by) / 2, a: Math.min(ax, bx), b: Math.max(ax, bx) });
    if (width < 2 && height > 4) upright.push({ at: (ax + bx) / 2, a: Math.min(ay, by), b: Math.max(ay, by) });
  };
  fnArray.forEach((fn, i) => {
    const args = argsArray[i];
    if (fn === OPS.save) saved.push(now);
    else if (fn === OPS.restore) now = saved.pop() ?? now;
    else if (fn === OPS.transform) {
      const [a, b, c, d, e, f] = args;
      now = [now[0] * a + now[2] * b, now[1] * a + now[3] * b, now[0] * c + now[2] * d, now[1] * c + now[3] * d, now[0] * e + now[2] * f + now[4], now[1] * e + now[3] * f + now[5]];
    } else if (fn === OPS.constructPath) {
      const [paint, [path], box] = args;
      if (!path || !box || paint === OPS.endPath) return;
      if (paint === OPS.fill || paint === OPS.eoFill) {
        // A filled box is a border only when it is thin; else it is a colour behind the text.
        line(box[0], box[1], box[2], box[3]);
        return;
      }
      // 0 move, 1 line, 2 and 3 curves, 4 close: each followed by its points.
      let [x, y, sx, sy] = [0, 0, 0, 0];
      for (let k = 0; k < path.length;) {
        const size = [2, 2, 6, 4, 0][path[k]];
        const [px, py] = size ? [path[k + size - 1], path[k + size]] : [sx, sy];
        if (path[k] === 0) [sx, sy] = [px, py];
        if (path[k] === 1 || path[k] === 4) line(x, y, px, py);
        [x, y] = [px, py];
        k += size + 1;
      }
    }
  });
  return { across, upright };
}

/** The nearest borders on both sides of a point, among the lines that pass it. */
function between(lines: Line[], along: number, value: number): [number, number] {
  let [low, high] = [-Infinity, Infinity];
  for (const { at, a, b } of lines) {
    if (along < a - 1 || along > b + 1) continue;
    if (at <= value) low = Math.max(low, at);
    else high = Math.min(high, at);
  }
  return [low, high];
}

/** The texts as they are read: lines from top to bottom, a space where there is one on the page. */
function join(texts: Text[]): string {
  const lines: Text[][] = [];
  for (const text of [...texts].sort((a, b) => b.y - a.y)) {
    const last = lines.at(-1);
    if (last && last[0].y - text.y < 0.5 * text.size) last.push(text);
    else lines.push([text]);
  }
  return lines.map(line => line.sort((a, b) => a.x0 - b.x0)
    .reduce((all, text, i) => all + (i && text.x0 - line[i - 1].x1 > 0.12 * text.size ? ' ' : '') + text.str, '')).join(' ');
}

function readPages(pages: Page[]): Timetable {
  const found = new Map<string, { level: number; sections: Map<number, Set<string>> }>();
  const rows = new Map<string, Row>();
  const days = new Set<number>();
  let title = '';
  let period = '';

  for (const { texts, across, upright } of pages) {
    // A page may hold the tables of several classes, one under the other.
    const heads: Text[][] = [];
    for (const text of texts.filter(item => dayOf(item.str) >= 0).sort((a, b) => b.y - a.y)) {
      const last = heads.at(-1);
      if (last && last[0].y - text.y < text.size) last.push(text);
      else heads.push([text]);
    }
    if (!heads.length) {
      if (new RegExp(CODE).test(join(texts))) throw new UnreadablePdf('courses without a table head');
      continue;
    }
    let top = Infinity;
    heads.forEach((head, h) => {
      const headY = head[0].y;
      const bottom = heads[h + 1]?.[0].y ?? -Infinity;
      const above = join(texts.filter(text => text.y < top && text.y > headY + head[0].size));
      const name = above.match(/^(.*?)\s*(\d{4}\s*[–-]\s*\d{4}\s+\S+)\s+(?:Dönemi|Term)\s*(.*?)(?:(\d)\s*\.\s*Sınıf|Year\s+(\d))/);
      if (!name || /Laboratuvar programı|Laboratory schedule/.test(above)) throw new UnreadablePdf('not a class timetable');
      // The name of the department stands before the term in one layout, after it in the other.
      title ||= name[3].replace(/[\s·]+$/, '') || name[1];
      period ||= name[2];
      const level = Number(name[4] ?? name[5]);

      const left = Math.min(...head.map(text => between(upright, headY, middle(text))[0]));
      const labels = texts.flatMap(text => {
        const hour = text.y < headY && text.y > bottom && middle(text) < left ? text.str.match(HOUR) : null;
        return hour ? [{ x: middle(text), y: text.y + text.size / 3, start: `${hour[1].padStart(2, '0')}:${hour[2]}`, end: hour[3] ? `${hour[3].padStart(2, '0')}:${hour[4]}` : '' }] : [];
      });
      if (!labels.length || left === -Infinity) throw new UnreadablePdf('no hours');
      const lowest = labels.reduce((a, b) => (b.y < a.y ? b : a));
      top = lowest.y;
      // What stands under the table is a note, or the title of the next one.
      const [end] = between(across, lowest.x, lowest.y);
      if (end === -Infinity) throw new UnreadablePdf('no borders');
      const taught = new Set<string>();
      const lunches = new Set<string>();
      const placed = new Set<Text>();

      for (const dayText of head) {
        const day = dayOf(dayText.str);
        days.add(day);
        const x = middle(dayText);
        const [from, to] = between(upright, headY, x);
        const cells = new Map<string, { low: number; high: number; texts: Text[] }>();
        for (const text of texts) {
          if (text.y >= headY - 1 || text.y < end || middle(text) < from || middle(text) > to) continue;
          const [low, high] = between(across, x, text.y + text.size / 3);
          placed.add(text);
          const cell = cells.get(`${low}`) ?? { low, high, texts: [] };
          cell.texts.push(text);
          cells.set(`${low}`, cell);
        }
        for (const { low, high, texts: inside } of cells.values()) {
          const text = join(inside);
          const hours = labels.filter(label => label.y > low && label.y < high);
          if (/ÖĞLE ARASI|LUNCH BREAK/.test(text)) { hours.forEach(label => lunches.add(label.start)); continue; }
          // Names of instructors and rooms (F201) may stand in a cell; a course number or a section that is left over may not.
          if (!hours.length || low === -Infinity || high === Infinity || /\d{3}|\(\s*\d/.test(text.replace(ENTRY, ' ').replace(/(^|\s)[A-ZÇĞİÖŞÜ]-?\d{3}(?=\s|$)/g, ' '))) throw new UnreadablePdf(`cell not understood: ${text}`);
          for (const [, written, inBrackets, afterDash] of text.matchAll(ENTRY)) {
            const prefix = written.match(/^\D+/)![0].trim();
            for (const part of written.split('/').map(item => item.replace(/\s/g, ''))) {
              const code = /^\d/.test(part) ? prefix + part : part;
              const course = found.get(code) ?? { level, sections: new Map<number, Set<string>>() };
              course.level = Math.min(course.level, level);
              for (const number of (inBrackets ?? afterDash ?? '0').split(/[^\d]+/).map(Number)) {
                const at = course.sections.get(number) ?? new Set<string>();
                hours.forEach(label => { at.add(`${day}|${label.start}`); taught.add(label.start); });
                course.sections.set(number, at);
              }
              found.set(code, course);
            }
          }
        }
      }
      // A column whose day is not known must not be passed over in silence.
      const lost = texts.find(text => text.y < headY && text.y > top - text.size && middle(text) > left && !placed.has(text) && new RegExp(CODE).test(text.str));
      if (lost) throw new UnreadablePdf(`no day for ${lost.str}`);
      labels.filter(label => !lunches.has(label.start) || taught.has(label.start)).forEach(({ start, end }) => rows.set(start, { start, end }));
    });
  }
  if (!found.size) throw new UnreadablePdf('no courses');
  // An hour without a section is for all sections of a course that has them elsewhere.
  for (const { sections } of found.values()) {
    const all = sections.get(0);
    if (!all || sections.size === 1) continue;
    sections.delete(0);
    sections.forEach(at => all.forEach(hour => at.add(hour)));
  }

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
