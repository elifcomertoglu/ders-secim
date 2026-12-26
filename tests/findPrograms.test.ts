import { expect, test } from 'vitest';
import { findPrograms, whyNone } from '../src/findPrograms';
import type { Course } from '../src/readPdf';

const course = (code: string, ...sections: number[][]): Course => ({ code, level: 1, sections: sections.map((slots, i) => ({ number: i + 1, slots })) });

test('sections at the same hours are one program', () => {
  const { total, programs } = findPrograms([course('A', [0, 1], [0, 1], [100, 101]), course('B', [1, 2])], {});
  expect(total).toBe(1);
  expect(programs[0].choices.map(choice => [choice.code, choice.sections])).toEqual([['A', [3]], ['B', [1]]]);
  expect(findPrograms([course('A', [0, 1], [0, 1], [100, 101])], {}).programs.map(p => p.choices[0].sections)).toEqual([[1, 2], [3]]);
});

test('a pinned section is the only one offered', () => {
  const a = course('A', [0], [0], [100]);
  expect(findPrograms([a], { A: 2 }).programs.map(p => p.choices[0].sections)).toEqual([[2]]);
});

test('few options come fewest days first, many come as a mix without repeats', () => {
  const free = (code: string, row: number) => course(code, [row], [100 + row], [200 + row], [300 + row]);
  const few = findPrograms([course('A', [0], [100]), course('B', [1], [101])], {});
  expect(few.programs.map(p => [p.days, p.kind])).toEqual([[1, undefined], [1, undefined], [2, undefined], [2, undefined]]);
  const many = findPrograms([free('A', 0), free('B', 1), free('C', 3), free('D', 4)], {});
  expect(many.total).toBe(256);
  expect(many.programs.map(p => p.kind)).toEqual(['short', 'short', 'short', 'short', 'even', 'even', 'even', 'breaks', 'breaks', 'breaks']);
  expect(new Set(many.programs.map(p => p.choices.map(choice => choice.slots).join('|'))).size).toBe(10);
  expect([many.programs[0].days, many.programs[4].days]).toEqual([1, 4]);
});

test('the count is the same as trying every combination', () => {
  let seed = 7;
  const random = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let round = 0; round < 60; round += 1) {
    const courses = Array.from({ length: 2 + random(4) }, (_, i) => course(`C${i}`, ...Array.from({ length: 1 + random(4) }, () => {
      const start = random(3) * 100 + random(5);
      return [start, start + 1];
    })));
    let combos: number[][] = [[]];
    for (const { sections } of courses) {
      const hours = [...new Map(sections.map(section => [section.slots.join(), section.slots])).values()];
      combos = combos.flatMap(busy => hours.filter(slots => !slots.some(slot => busy.includes(slot))).map(slots => [...busy, ...slots]));
    }
    const { total, programs } = findPrograms(courses, {});
    expect(total).toBe(combos.length);
    expect(programs.length).toBe(Math.min(10, total));
    for (const { choices } of programs) {
      const slots = choices.flatMap(choice => choice.slots);
      expect(new Set(slots).size).toBe(slots.length);
      expect(choices.length).toBe(courses.length);
    }
  }
});

test('no program: which courses clash and what to leave out', () => {
  const [a, b, c] = [course('A', [0, 1]), course('B', [1, 2]), course('C', [5], [6])];
  expect(whyNone([a, b, c], {})).toEqual({ clashes: [['A', 'B']], unpin: [], leave: [{ codes: ['A'], total: 2 }, { codes: ['B'], total: 2 }] });
  // Three courses that fit two by two, never all three.
  const three = [course('X', [0], [1]), course('Y', [0], [1]), course('Z', [0], [1])];
  expect(whyNone(three, {})).toMatchObject({ clashes: [], leave: [{ codes: ['X'], total: 2 }, { codes: ['Y'], total: 2 }, { codes: ['Z'], total: 2 }] });
});

test('no program because of the pinned sections: which pin to let go, or what to leave out and keep them', () => {
  const courses = [course('A', [0], [1]), course('B', [0], [1])];
  expect(whyNone(courses, { A: 1, B: 1 })).toEqual({
    clashes: [['A', 'B']],
    unpin: [{ codes: ['A'], total: 1 }, { codes: ['B'], total: 1 }],
    leave: [{ codes: ['A'], total: 1 }, { codes: ['B'], total: 1 }],
  });
  // B has one section only, so the pinned section of A is what rules it out.
  expect(whyNone([course('A', [0], [1], [2]), course('B', [0]), course('C', [5], [6])], { A: 1 })).toEqual({
    clashes: [['A', 'B']],
    unpin: [{ codes: ['A'], total: 4 }],
    leave: [{ codes: ['A'], total: 2 }, { codes: ['B'], total: 2 }],
  });
});
