# Ders Seçim

Öğrenci, bölümünün haftalık ders programı PDF'ini yükler, alacağı dersleri işaretler; site hangi şubeleri
birlikte alabileceğini haftalık program olarak gösterir. PDF, bölümün yayınladığı, her sayfasında bir sınıf olan programdır.

Site: https://elifcomertoglu.github.io/ders-secim/

Sunucusu ve veritabanı yoktur: PDF öğrencinin tarayıcısında okunur, hiçbir yere gönderilmez.

## Çalıştırma

```bash
npm install      # bir kez
npm run dev      # http://localhost:5190
npm test         # okuma ve program bulma testleri
npm run build    # yayına hazır site: dist/ klasörü, herhangi bir web sunucusuna kopyalanabilir
npm run deploy   # siteyi test eder, derler ve GitHub Pages'te yayınlar
```

## Dosyalar

| Dosya | Ne yapar |
|---|---|
| `src/readPdf.ts` | PDF'i okur (Türkçe ya da İngilizce, derslikli ya da dersliksiz) |
| `src/findPrograms.ts` | Birlikte alınabilen şubeleri bulur, 10 programı seçer, olmuyorsa nedenini söyler |
| `src/Upload.tsx`, `PickCourses.tsx`, `Programs.tsx` | Üç adımın ekranları |
| `src/savePdf.ts` | Seçilen programı PDF olarak indirir |
| `src/texts.ts` | Bütün yazılar, Türkçe ve İngilizce |
| `src/courseNames.json` | Ders adları. Katalog değişince `scripts/course-names.py` yeni dersleri ekler |

## Kurallar

- Aynı saatteki şubeler tek seçenektir ("MAT151: 01, 02 … veya 06").
- En çok 10 program gösterilir: 4 az gün (ders arası boşluk da az), 3 dengeli (günlere eşit), 3 aralı
  (dersler üst üste değil, günde yaklaşık 2 saat boşluk).
- Sabitlenen şube değişmez; diğer dersler ona göre yeniden bulunur.
- Program çıkmıyorsa hangi derslerin çakıştığı ve hangisi bırakılırsa kaç seçenek olduğu yazılır. Çakışmalı program gösterilmez.
- TÜRK, ATA ve İngilizce bölüm PDF'inde yoksa uyarı yazılır; PDF'e girince uyarıdan kendiliğinden düşer.
- PDF'in bir hücresi bile anlaşılmazsa dosya reddedilir; yarım okunan program öğrenciyi yanıltır.

## Dikkat

- Programın PDF düzeni değişirse `src/readPdf.ts` de değişmelidir. Örnek PDF'ler depoda yoktur; `tests/pdf/` klasörü yoksa okuma testleri atlanır.
- `pdfjs-dist` bilerek 5.5.207 sürümünde sabit: 5.6.83 ile 6.2.107 arasındaki sürümlerde güvenlik açığı var, daha yenileri Node 22 istiyor.
