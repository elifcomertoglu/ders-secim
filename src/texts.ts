/** Every text of the site. `en` is typed from `tr`, so a text missing in one of them does not compile. */
import type { Kind } from './findPrograms';

const tr = {
  site: 'Ders Seçim',
  steps: ['Programı yükle', 'Derslerini işaretle', 'Programını seç'],
  days: ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
  daysShort: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'],
  hour: 'Saat',

  uploadTitle: 'Bölümünün ders programını yükle',
  uploadHelp: 'Okulun sitesinden bölümünün haftalık ders programı PDF’ini indir, sonra buradan seç. Alabileceğin şubeleri birlikte bulalım.',
  pick: 'PDF seç',
  drop: 'ya da dosyayı buraya sürükle',
  reading: 'Program okunuyor…',
  local: 'Dosyan cihazından çıkmaz, hiçbir yere gönderilmez.',
  unreadable: 'Dosya okunamadı',
  unreadableHelp: 'Bölümünün yayınladığı haftalık ders programı PDF’ini yükle. Ekran görüntüsü ya da taranmış kâğıt okunamaz. Dosya şuna benzemeli:',
  which: 'Hangi dosyayı yükleyeceğim?',
  whichHelp: 'Her sayfasında bir sınıfın haftalık programı olan PDF. Şuna benzer:',
  sample: 'Örnek',
  sampleTitle: 'BİL · Bilgisayar Mühendisliği · 1. Sınıf Haftalık Ders Programı',

  pickTitle: 'Bu dönem alacağın dersleri işaretle',
  pickHelp: '{title}, {period}. {n} ders bulundu. Alttan aldıklarını da işaretle.',
  level: '{n}. sınıf',
  missing: '{list} dersleri bölüm programında yok. Saatlerini ayrıca kontrol et.',
  missingEnglish: 'İngilizce',
  and: ' ve ',
  or: ' veya ',
  pickNone: 'Başlamak için ders işaretle',
  picked: '{n} ders işaretledin',
  clear: 'Temizle',
  find: 'Programlarımı bul',
  otherFile: 'Başka PDF yükle',

  foundMany: 'Bu dersleri {n} farklı şekilde alabilirsin!',
  foundMore: 'Bu dersleri {n}’den fazla şekilde alabilirsin!',
  foundOne: 'Bu dersleri tek bir şekilde alabilirsin',
  foundTen: 'Senin için 10 tanesini seçtik. Oklarla gez, beğendiğini indir.',
  foundFew: 'Oklarla gez, beğendiğini indir.',
  foundSingle: 'Programın aşağıda. Beğendiysen indir.',
  kinds: { short: 'Az gün', even: 'Dengeli', breaks: 'Aralı' } as Record<Kind, string>,
  kindHelp: {
    short: 'Okula olabildiğince az gün gelirsin, ders arası boşluk azdır.',
    even: 'Dersler günlere olabildiğince eşit dağılır.',
    breaks: 'Dersler olabildiğince üst üste gelmez, araya mola girer.',
  } as Record<Kind, string>,
  previous: 'Önceki program',
  next: 'Sonraki program',
  shape: '{days} gün · {gaps} saat boşluk',
  shapeNoGap: '{days} gün · boşluk yok',
  sections: 'Bu program için alacağın şubeler',
  sectionsHelp: 'Kayıtta aldığın şubeyi sabitle; kalan dersler ona göre yeniden bulunur.',
  pinnedLeft: 'Sabitlediklerinle {n} seçenek var.',
  section: 'Şube',
  sectionCount: '{n} şube',
  sectionCountLong: '{n} şubeden biri',
  sameHours: 'Hepsi aynı saatte, birini seç.',
  pin: 'Şube sabitle',
  pinFor: '{code} şubesini sabitle',
  any: 'Fark etmez',
  only: 'Tek şube',
  noSection: 'Şubesi programda yazmıyor',
  save: 'PDF indir',
  saving: 'Hazırlanıyor…',
  saveFailed: 'PDF hazırlanamadı. Tekrar dene.',
  change: 'Dersleri değiştir',

  none: 'Bu dersler birlikte alınamıyor',
  clash: '{a} ile {b} hiçbir şubede yan yana gelmiyor.',
  clashPinned: '{a} ile {b} aynı saatte.',
  clashAll: 'İkişer ikişer uyuyorlar, ama hepsi aynı haftaya sığmıyor.',
  leaveHelp: 'Ders bırakman gerekiyor. Birini seç:',
  leaveOr: 'Aldıysan başka bir ders bırakman gerekiyor. Birini seç:',
  leave: '{list} olmadan',
  unpinTitle: 'Sabitlediğin şubelerle program çıkmıyor',
  unpinHelp: 'Bu şubeyi henüz almadıysan sabitlemeyi kaldır:',
  unpin: '{list} sabitlemesini kaldır',
  options: '{n} seçenek',
  tooMany: 'Çok fazla ders çakışıyor. Birkaç dersi çıkarıp yeniden dene.',
};

const en: typeof tr = {
  site: 'Course Picker',
  steps: ['Upload the timetable', 'Tick your courses', 'Choose your program'],
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  daysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  hour: 'Hour',

  uploadTitle: 'Upload your department’s timetable',
  uploadHelp: 'Download the weekly timetable PDF of your department from the university website, then pick it here. We will find the sections you can take.',
  pick: 'Pick a PDF',
  drop: 'or drag the file here',
  reading: 'Reading the timetable…',
  local: 'Your file stays on your device. It is not sent anywhere.',
  unreadable: 'The file could not be read',
  unreadableHelp: 'Upload the weekly timetable PDF your department publishes. Screenshots and scanned paper cannot be read. The file should look like this:',
  which: 'Which file do I upload?',
  whichHelp: 'The PDF with the weekly timetable of one class on each page. It looks like this:',
  sample: 'Sample',
  sampleTitle: 'CSE · Computer Science and Engineering · Year 1 Weekly Timetable',

  pickTitle: 'Tick the courses you take this term',
  pickHelp: '{title}, {period}. {n} courses found. Tick the ones you repeat as well.',
  level: 'Year {n}',
  missing: '{list} courses are not in the department’s timetable. Check their hours yourself.',
  missingEnglish: 'English',
  and: ' and ',
  or: ' or ',
  pickNone: 'Tick a course to start',
  picked: 'Courses ticked: {n}',
  clear: 'Clear',
  find: 'Find my programs',
  otherFile: 'Upload another PDF',

  foundMany: 'You can take these courses in {n} different ways!',
  foundMore: 'You can take these courses in more than {n} ways!',
  foundOne: 'You can take these courses in one way only',
  foundTen: 'We picked 10 of them for you. Browse with the arrows and download the one you like.',
  foundFew: 'Browse with the arrows and download the one you like.',
  foundSingle: 'Your program is below. Download it if you like it.',
  kinds: { short: 'Fewer days', even: 'Balanced', breaks: 'With breaks' },
  kindHelp: {
    short: 'You come to campus on as few days as possible, with little waiting.',
    even: 'Lessons are spread over the days as evenly as possible.',
    breaks: 'As few lessons back to back as possible, with breaks between them.',
  },
  previous: 'Previous program',
  next: 'Next program',
  shape: 'Days: {days} · free hours between lessons: {gaps}',
  shapeNoGap: 'Days: {days} · no free hours between lessons',
  sections: 'Sections to take for this program',
  sectionsHelp: 'Pin a section once you are registered in it; the other courses are found again around it.',
  pinnedLeft: 'Options left with your pins: {n}.',
  section: 'Section',
  sectionCount: 'any of {n}',
  sectionCountLong: 'any of {n} sections',
  sameHours: 'All at the same hours, choose any.',
  pin: 'Pin a section',
  pinFor: 'Pin a section of {code}',
  any: 'Any',
  only: 'One section',
  noSection: 'The timetable gives no section',
  save: 'Download PDF',
  saving: 'Preparing…',
  saveFailed: 'The PDF could not be made. Try again.',
  change: 'Change courses',

  none: 'These courses cannot be taken together',
  clash: '{a} and {b} meet at the same time in every section.',
  clashPinned: '{a} and {b} are at the same time.',
  clashAll: 'They fit two by two, but not all in one week.',
  leaveHelp: 'You have to leave something out. Pick one:',
  leaveOr: 'If you are, you have to leave something out. Pick one:',
  leave: 'Without {list}',
  unpinTitle: 'No program fits the sections you pinned',
  unpinHelp: 'Unpin it if you are not registered in that section yet:',
  unpin: 'Unpin {list}',
  options: 'Options: {n}',
  tooMany: 'Too many courses clash. Take a few out and try again.',
};

export type Lang = 'tr' | 'en';
export type Texts = typeof tr;
export const texts: Record<Lang, Texts> = { tr, en };

export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key]));

/** "A, B ve C". */
export const listOf = (items: string[], last: string) =>
  (items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + last + items.at(-1));

export const two = (n: number) => String(n).padStart(2, '0');

/** "Şube 01, 02 veya 03". */
export const sectionsText = (numbers: number[], t: Texts) =>
  (numbers[0] === 0 ? t.noSection : `${t.section} ${listOf(numbers.map(two), t.or)}`);
