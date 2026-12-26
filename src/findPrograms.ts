/** Which sections can be taken together, and which ten of those programs to show. */
import type { Course } from './readPdf';

/** Sections of a course at the same hours are one choice: the student takes any of them. */
export interface Choice { code: string; sections: number[]; slots: number[] }
/** Few days on campus, hours spread evenly over the days, or free time between the lessons. */
export type Kind = 'short' | 'even' | 'breaks';
export interface Program { choices: Choice[]; days: number; gaps: number; kind?: Kind }
export type Pins = Record<string, number | undefined>;

const SHOWN = 10;
const MIX: [Kind, number][] = [['short', 4], ['even', 3], ['breaks', 3]];
/** shortcut: the search stops after this many steps so a phone never hangs; past it the best are of those seen. */
const STEPS = 300_000;

function choicesOf(course: Course, pin?: number): Choice[] {
  const byHours = new Map<string, Choice>();
  for (const { number, slots } of course.sections) {
    if (pin !== undefined && pin !== number) continue;
    const key = slots.join();
    const same = byHours.get(key);
    if (same) same.sections.push(number);
    else byHours.set(key, { code: course.code, sections: [number], slots });
  }
  return [...byHours.values()];
}

const maskOf = (slots: number[]) => slots.reduce((mask, slot) => mask | (1n << BigInt(slot)), 0n);

/** Calls `each` for every way to take the courses together. `more`: it stopped before it had seen them all. */
function walk(courses: Course[], pins: Pins, each: (picked: Choice[]) => void = () => {}): { total: number; more: boolean } {
  const lists = courses
    .map(course => choicesOf(course, pins[course.code]).map(choice => ({ choice, mask: maskOf(choice.slots) })))
    .sort((a, b) => a.length - b.length);
  const picked: Choice[] = [];
  let total = 0;
  let steps = 0;
  const go = (i: number, busy: bigint) => {
    if (i === lists.length) { total += 1; each(picked); return; }
    // A course further on that no longer fits anywhere ends this branch at once.
    if (lists.slice(i).some(list => list.every(({ mask }) => busy & mask))) return;
    for (const { choice, mask } of lists[i]) {
      if (busy & mask) continue;
      if (steps >= STEPS) return;
      steps += 1;
      picked.push(choice);
      go(i + 1, busy | mask);
      picked.pop();
    }
  };
  if (lists.length) go(0, 0n);
  return { total, more: steps >= STEPS };
}

function shapeOf(choices: Choice[]) {
  const at = choices.flatMap(choice => choice.slots.map(slot => ({ slot, code: choice.code }))).sort((a, b) => a.slot - b.slot);
  const hours = new Map<number, number>();
  let gaps = 0;
  let touching = 0;
  at.forEach(({ slot, code }, i) => {
    const day = Math.floor(slot / 100);
    hours.set(day, (hours.get(day) ?? 0) + 1);
    const before = at[i - 1];
    if (!before || Math.floor(before.slot / 100) !== day) return;
    gaps += slot - before.slot - 1;
    if (slot - before.slot === 1 && before.code !== code) touching += 1;
  });
  const perDay = [...hours.values()];
  return { days: perDay.length, gaps, touching, squares: perDay.reduce((sum, n) => sum + n * n, 0), longest: Math.max(...perDay) };
}

/** Lower is better, the first number that differs decides. */
const SCORE: Record<Kind, (shape: ReturnType<typeof shapeOf>) => number[]> = {
  short: s => [s.days, s.gaps, s.longest],
  even: s => [s.longest, s.squares, s.gaps],
  // About two free hours a day: a real break, not a day spent waiting.
  breaks: s => [s.touching, s.days, Math.abs(s.gaps - 2 * s.days)],
};
const compare = (a: number[], b: number[]) => a.reduce((result, n, i) => result || n - b[i], 0);

export function findPrograms(courses: Course[], pins: Pins): { total: number; more: boolean; programs: Program[] } {
  // Ten of each kind are enough: at most seven of them are taken by the kinds before.
  const best: Record<Kind, { score: number[]; program: Program; key: string }[]> = { short: [], even: [], breaks: [] };
  const { total, more } = walk(courses, pins, picked => {
    const shape = shapeOf(picked);
    let program: Program | undefined;
    for (const [kind] of MIX) {
      const list = best[kind];
      const score = SCORE[kind](shape);
      if (list.length === SHOWN && compare(score, list[SHOWN - 1].score) >= 0) continue;
      program ??= { choices: courses.map(course => picked.find(choice => choice.code === course.code)!), days: shape.days, gaps: shape.gaps };
      const place = list.findIndex(item => compare(score, item.score) < 0);
      list.splice(place < 0 ? list.length : place, 0, { score, program, key: program.choices.map(choice => choice.slots.join()).join('|') });
      list.length = Math.min(list.length, SHOWN);
    }
  });
  if (total <= SHOWN) return { total, more, programs: best.short.map(item => item.program) };
  const taken = new Set<string>();
  const programs = MIX.flatMap(([kind, count]) => best[kind].filter(item => !taken.has(item.key)).slice(0, count).map(item => {
    taken.add(item.key);
    return { ...item.program, kind };
  }));
  return { total, more, programs };
}

/** The pins count everywhere here: a pinned section is one the student may already be registered in. */
export interface Reason {
  /** Courses that meet at the same time whichever sections are taken. */
  clashes: [string, string][];
  /** Let go of one pin (or of all of them) to have `total` programs. */
  unpin: { codes: string[]; total: number }[];
  /** Leave these courses out to have `total` programs; as few courses as possible, the most programs first. */
  leave: { codes: string[]; total: number }[];
}

function subsets<T>(items: T[], size: number): T[][] {
  if (!size) return [[]];
  return items.flatMap((item, i) => subsets(items.slice(i + 1), size - 1).map(rest => [item, ...rest]));
}

export function whyNone(courses: Course[], pins: Pins): Reason {
  const count = (some: Course[], fixed = pins) => walk(some, fixed).total;
  const pinned = courses.map(course => course.code).filter(code => pins[code] !== undefined);
  const free = pinned.length ? count(courses, {}) : 0;
  let unpin = free ? pinned.map(code => ({ codes: [code], total: count(courses, { ...pins, [code]: undefined }) })).filter(item => item.total) : [];
  if (free && !unpin.length) unpin = [{ codes: pinned, total: free }];
  unpin.sort((a, b) => b.total - a.total);

  const clashes = subsets(courses, 2).filter(pair => !count(pair)).map(([a, b]): [string, string] => [a.code, b.code]);
  // shortcut: at most three courses to leave out; whoever needs more ticked far too many and sees the clashes.
  for (let size = 1; size <= Math.min(3, courses.length - 1); size += 1) {
    const leave = subsets(courses.map(course => course.code), size)
      .filter(out => clashes.every(pair => pair.some(code => out.includes(code))))
      .map(codes => ({ codes, total: count(courses.filter(course => !codes.includes(course.code))) }))
      .filter(item => item.total)
      .sort((a, b) => b.total - a.total);
    if (leave.length) return { clashes, unpin, leave: leave.slice(0, 5) };
  }
  return { clashes, unpin, leave: [] };
}
