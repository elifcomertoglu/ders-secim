/** The chosen program as a one-page PDF: the week, then the sections to take. */
import regularUrl from './assets/DejaVuSans.ttf?url';
import boldUrl from './assets/DejaVuSans-Bold.ttf?url';
import names from './courseNames.json';
import type { Program } from './findPrograms';
import { rowsWith, type Timetable } from './readPdf';
import { sectionsText, two, type Texts } from './texts';

async function base64(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`font ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

export async function savePdf(table: Timetable, program: Program, t: Texts): Promise<void> {
  const [{ jsPDF }, { default: autoTable }, regular, bold] = await Promise.all([
    import('jspdf'), import('jspdf-autotable'), base64(regularUrl), base64(boldUrl),
  ]);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  // jsPDF's own fonts have no İ, ş or ğ.
  doc.addFileToVFS('regular.ttf', regular);
  doc.addFont('regular.ttf', 'DejaVu', 'normal');
  doc.addFileToVFS('bold.ttf', bold);
  doc.addFont('bold.ttf', 'DejaVu', 'bold');
  doc.setFont('DejaVu', 'bold');
  doc.setFontSize(13);
  doc.text(table.title, 14, 18, { maxWidth: 182 });
  doc.setFont('DejaVu', 'normal');
  doc.setFontSize(9);
  doc.text(table.period, 14, 24);
  const look = {
    theme: 'grid' as const,
    margin: { left: 14, right: 14 },
    styles: { font: 'DejaVu', fontSize: 9, textColor: 30, lineColor: 200, lineWidth: 0.2 },
    headStyles: { font: 'DejaVu', fontStyle: 'bold' as const, fillColor: [215, 25, 32] as [number, number, number], textColor: 255 },
  };
  autoTable(doc, {
    ...look,
    startY: 29,
    head: [[t.hour, ...table.days.map(day => t.days[day])]],
    body: rowsWith(table, program.choices.flatMap(choice => choice.slots)).map(({ start, end, r }) => [end ? `${start}–${end}` : start, ...table.days.map(day => {
      const choice = program.choices.find(item => item.slots.includes(day * 100 + r));
      return choice ? (choice.sections.length === 1 && choice.sections[0] ? `${choice.code}\n${t.section} ${two(choice.sections[0])}` : choice.code) : '';
    })]),
    styles: { ...look.styles, halign: 'center', valign: 'middle', minCellHeight: 11, fontSize: 8.5 },
    columnStyles: { 0: { cellWidth: 25 }, ...Object.fromEntries(table.days.map((_, i) => [i + 1, { cellWidth: 157 / table.days.length }])) },
  });
  autoTable(doc, {
    ...look,
    head: [[t.sections, '', t.section]],
    body: program.choices.map(choice => [choice.code, (names as Record<string, string>)[choice.code] ?? '', sectionsText(choice.sections, t).replace(`${t.section} `, '')]),
    columnStyles: { 0: { cellWidth: 25, fontStyle: 'bold' }, 2: { cellWidth: 62 } },
    didParseCell: ({ section, column, cell }) => { if (section === 'head' && column.index === 0) cell.colSpan = 2; },
  });
  // "BİL · Bilgisayar Mühendisliği" in one layout, "BİLGİSAYAR MÜHENDİSLİĞİ (%30 İNGİLİZCE) - BIL" in the other.
  doc.save(`${table.title.match(/ - (\S+)$/)?.[1] ?? table.title.split(' · ')[0]}-program.pdf`);
}
