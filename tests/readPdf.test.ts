import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { readPdf, UnreadablePdf, type Timetable } from '../src/readPdf';

// The sample timetables are not in the repository; without them only the last test runs.
const withSamples = test.skipIf(!existsSync('tests/pdf'));
const open = (name: string) => readPdf(new Uint8Array(readFileSync(`tests/pdf/${name}`)));
/** "0 09:00" (Monday), as printed. */
const hours = (table: Timetable, code: string, number: number) => table.courses.find(course => course.code === code)!
  .sections.find(section => section.number === number)!.slots.map(slot => `${Math.floor(slot / 100)} ${table.rows[slot % 100].start}`);

withSamples('a department program: every course under its class, without a section lost', async () => {
  const table = await open('bil.pdf');
  expect([table.title, table.period, table.days, table.rows.length]).toEqual(['BİL · Bilgisayar Mühendisliği', '2026–2027 Güz', [0, 1, 2, 3, 4], 8]);
  expect(table.courses.length).toBe(34);
  expect(table.courses.reduce((sum, course) => sum + course.sections.length, 0)).toBe(108);
  expect(table.courses.filter(course => course.level === 2).map(course => course.code)).toEqual(['BİL203', 'BİL231', 'BİL265', 'BİL275', 'SOS203']);
  // A section list broken over two lines, and theory shared by two sections with the practice apart.
  expect(hours(table, 'FİZ105', 9)).toEqual(['0 15:00', '0 16:00', '1 15:00', '1 16:00']);
  expect(hours(table, 'BİL324', 1)).toEqual(['0 15:00', '0 16:00', '3 14:00', '3 15:00', '3 16:00']);
  expect(hours(table, 'BİL324', 2)).toEqual(['1 15:00', '1 16:00', '3 14:00', '3 15:00', '3 16:00']);
});

withSamples('an English export with classrooms', async () => {
  const table = await open('cse-ingilizce-derslikli.pdf');
  expect([table.title, table.courses.length]).toEqual(['CSE · Computer Science and Engineering', 16]);
  expect(hours(table, 'CSE125', 1)).toEqual(['0 13:00', '0 14:00', '2 09:00', '2 10:00']);
});

withSamples('half-hour rows, lunch, Saturday and a group mark', async () => {
  const table = await open('yarim-saat-cumartesi.pdf');
  expect(table.days).toEqual([0, 1, 2, 3, 4, 5]);
  expect(table.rows.map(row => row.start)).toEqual(['08:30', '09:30', '10:30', '11:30', '13:00', '14:00', '15:00', '16:00', '17:00']);
  expect(hours(table, 'BİL101', 1)).toEqual(['0 08:30', '0 09:30', '5 13:00', '5 14:00']);
  expect(hours(table, 'ENG101', 3)).toEqual(['0 11:30', '4 16:00', '4 17:00']);
  expect(table.courses.find(course => course.code === 'FİZ105')!.sections.length).toBe(16);
  expect(hours(table, 'CSE211', 1)).toEqual(['2 10:30', '2 11:30', '4 10:30', '4 11:30']);
});

withSamples.each(['ogretim-elemani.pdf', 'laboratuvar.pdf', 'sinav-takvimi.pdf'])('%s is not a department program', async name => {
  await expect(open(name)).rejects.toThrow(UnreadablePdf);
});

withSamples('Safari, where a stream cannot be looped over', async () => {
  const stream = ReadableStream.prototype as unknown as Record<symbol, unknown>;
  const loop = stream[Symbol.asyncIterator];
  delete stream[Symbol.asyncIterator];
  try {
    expect((await open('bil.pdf')).courses.length).toBe(34);
  } finally {
    stream[Symbol.asyncIterator] = loop;
  }
});

test('something that is no PDF', async () => {
  await expect(readPdf(new TextEncoder().encode('merhaba'))).rejects.toThrow(UnreadablePdf);
});
