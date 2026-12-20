/**
 * Elle test için örnek belgeler üretir: her öğrenci numarasına bir klasör, içinde sistemin istediği
 * belge türlerinin PDF'leri. Veriler seed'den (packages/seed-data) gelir; belgeler gerçek değildir.
 *
 * Çalıştırma (depo kökünden):
 *   apps/api/node_modules/.bin/tsx ornek-belgeler/uret.ts                      → hazır öğrenciler + _hatali-dosyalar
 *   apps/api/node_modules/.bin/tsx ornek-belgeler/uret.ts 233311060 "Ad Soyad" EEM   → yeni eklediğin öğrenci (EEM | MAK | YANDAL)
 */
import { createRequire } from 'node:module';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { COURSES, PROGRAMS, STUDENTS, TEMPLATES, TERMS, CURRENT_TERM_ID, type SeedStudent } from '@cap/seed-data';

const ROOT = resolve(__dirname);
const require = createRequire(join(ROOT, '..', 'e2e', 'package.json'));
const { chromium } = require('@playwright/test') as typeof import('@playwright/test');

const course = (code: string) => COURSES.find((c) => c.code === code);
const term = (id: string) => TERMS.find((t) => t.id === id)!;
const termName = (id: string) => `${term(id).year} ${term(id).season === 'GUZ' ? 'Güz' : 'Bahar'}`;
const termSlug = (id: string) => id.replace('T-', '').toLowerCase();
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const slug = (s: string) => s.toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const POINTS: Record<string, number> = { AA: 4, BA: 3.5, BB: 3, CB: 2.5, CC: 2, DC: 1.5, DD: 1, FD: 0.5, FF: 0 };
const SAMPLE_GRADES = ['BA', 'BB', 'AA', 'CB', 'BB', 'CC'];
const TODAY = '16.12.2026';

const page = (title: string, body: string, kind: string) => `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><style>
@page{size:A4;margin:18mm 16mm}
body{font:11pt/1.45 Arial,Helvetica,sans-serif;color:#111;margin:0}
.wm{position:fixed;top:42%;left:0;right:0;text-align:center;font-size:54pt;font-weight:700;color:rgba(28,69,139,.08);transform:rotate(-24deg)}
.hd{text-align:center;border-bottom:2px solid #1C458B;padding-bottom:8px;margin-bottom:14px}
.hd b{display:block;font-size:12pt;letter-spacing:.04em}
.hd span{font-size:10pt;color:#333}
h1{font-size:14pt;text-align:center;margin:10px 0 14px}
table{width:100%;border-collapse:collapse;margin:8px 0 12px;font-size:10pt}
th,td{border:1px solid #777;padding:4px 6px;text-align:left}
th{background:#e9eef7}
.kv td:first-child{width:34%;background:#f4f6fa;font-weight:700}
.sig{display:flex;gap:18px;margin-top:26px}
.sig div{flex:1;border-top:1px solid #333;padding-top:4px;text-align:center;font-size:9.5pt;min-height:60px}
.sig i{display:block;font-family:'Brush Script MT','Segoe Script',cursive;font-size:16pt;color:#1C458B;font-style:normal;margin-top:-34px;margin-bottom:12px}
.ft{position:fixed;bottom:0;left:0;right:0;font-size:8pt;color:#666;text-align:center;border-top:1px solid #ccc;padding-top:3px}
.note{font-size:9.5pt;color:#333}
.tot td{font-weight:700;background:#f4f6fa}
</style><title>${esc(title)}</title></head><body>
<div class="wm">ÖRNEK BELGE</div>
<div class="hd"><b>T.C. SELÇUK ÜNİVERSİTESİ</b><span>Teknoloji Fakültesi · Bilgisayar Mühendisliği Bölümü</span></div>
<h1>${esc(title)}</h1>${body}
<div class="ft">Bu belge ÇAP/YDP takip sistemi elle testi için üretilmiş sentetik bir örnektir; resmî değildir. Sistemdeki türü: ${esc(kind)} · ${TODAY}</div>
</body></html>`;

const who = (s: Pick<SeedStudent, 'studentNo' | 'fullName' | 'track' | 'mainProgramId' | 'admissionTermId'>) => `<table class="kv">
<tr><td>Öğrenci numarası</td><td>${s.studentNo}</td></tr>
<tr><td>Adı soyadı</td><td>${esc(s.fullName)}</td></tr>
<tr><td>Ana dal programı</td><td>${esc(PROGRAMS.find((p) => p.id === s.mainProgramId)?.name ?? '-')}</td></tr>
<tr><td>Program türü</td><td>${s.track === 'CAP' ? 'Çift Ana Dal (ÇAP) · Bilgisayar Mühendisliği' : 'Yan Dal (YDP) · Bilgisayar Mühendisliği'}</td></tr>
<tr><td>Kabul dönemi</td><td>${termName(s.admissionTermId)}</td></tr></table>`;

type Doc = { file: string; title: string; kind: string; body: string };

function documentsFor(s: SeedStudent): { student: Doc[]; staff: Doc[] } {
  const tpl = TEMPLATES.find((t) => t.id === s.templateId) ?? TEMPLATES.find((t) => t.type === (s.track === 'CAP' ? 'CAP' : 'YANDAL') && (t.sourceProgramId === s.mainProgramId || t.type === 'YANDAL'))!;
  const items = s.pendingPlan ? s.pendingPlan.map((code) => ({ code, name: course(code)?.name ?? code, ects: course(code)?.ects ?? 0, semester: course(code)?.semester ?? 0 })) : tpl.items;
  const total = items.reduce((a, i) => a + i.ects, 0);
  const student: Doc[] = [];
  const staff: Doc[] = [];

  student.push({
    file: '01-kabul-ve-ders-protokolu.pdf',
    kind: 'Kabul ve Ders Protokolü (imzalı)',
    title: s.track === 'CAP' ? 'ÇİFT ANA DAL KABUL VE DERS PROTOKOLÜ' : 'YAN DAL KABUL VE DERS PROTOKOLÜ',
    body: `${who(s)}<p class="note">${esc(tpl.title)}. Öğrenci aşağıdaki dersleri ${s.track === 'CAP' ? 'Bilgisayar Mühendisliği çift ana dal programı' : 'yan dal programı'} kapsamında almayı kabul eder.</p>
<table><tr><th>Yy</th><th>Kod</th><th>Ders</th><th>AKTS</th></tr>${items.map((i) => `<tr><td>${i.semester}</td><td>${i.code ?? '—'}</td><td>${esc(i.name)}</td><td>${i.ects}</td></tr>`).join('')}
<tr class="tot"><td colspan="3">Protokol toplamı${tpl.commonEcts ? ` (+ ana daldan ortak sayılan ${tpl.commonEcts} AKTS = ${total + tpl.commonEcts})` : ''}</td><td>${total}</td></tr></table>
${tpl.conditions.length ? `<b>Özel şartlar</b><ol class="note">${tpl.conditions.map((c) => `<li>Ana dalda ${esc(c.sourceCourseName)} (${c.sourceCourseCode}) dersini başaran öğrenci ${c.targetCourseCode} ${esc(course(c.targetCourseCode)?.name ?? '')} dersinden muaf sayılır.</li>`).join('')}</ol>` : ''}
<div class="sig"><div><i>${esc(s.fullName.split(' ')[0])}</i>Öğrenci</div><div><i>Koord.</i>ÇAP/YDP Koordinatörü</div><div><i>B.Bşk.</i>Bölüm Başkanı</div></div>`,
  });

  const terms = [...new Set(s.attempts.map((a) => a.termId))];
  for (const t of terms) {
    const rows = s.attempts.filter((a) => a.termId === t);
    student.push({
      file: `02-ders-kayit-formu-${termSlug(t)}.pdf`,
      kind: `Ders kayıt formu (imzalı) · Dönem: ${termName(t)}`,
      title: `${termName(t).toLocaleUpperCase('tr')} DÖNEMİ ÇAP/YDP DERS KAYIT FORMU`,
      body: `${who(s)}<table><tr><th>Kod</th><th>Ders</th><th>AKTS</th></tr>${rows.map((a) => `<tr><td>${a.code}</td><td>${esc(course(a.code)?.name ?? a.code)}</td><td>${course(a.code)?.ects ?? ''}</td></tr>`).join('')}</table>
<div class="sig"><div><i>${esc(s.fullName.split(' ')[0])}</i>Öğrenci</div><div><i>Danışman</i>Danışman onayı</div></div>`,
    });
    const graded = rows.map((a, i) => ({ ...a, grade: a.grade ?? (s.gradeSubmission?.termId === t ? (s.gradeSubmission.transcriptGrades ?? s.gradeSubmission.grades)[a.code] : undefined) ?? (t === CURRENT_TERM_ID ? SAMPLE_GRADES[i % SAMPLE_GRADES.length] : undefined) })).filter((a) => a.grade);
    if (!graded.length) continue;
    const ects = graded.reduce((a, r) => a + (course(r.code)?.ects ?? 0), 0);
    const avg = graded.reduce((a, r) => a + POINTS[r.grade!] * (course(r.code)?.ects ?? 0), 0) / (ects || 1);
    const sample = t === CURRENT_TERM_ID && !s.gradeSubmission && rows.some((a) => !a.grade);
    student.push({
      file: `03-cap-not-belgesi-${termSlug(t)}.pdf`,
      kind: `ÇAP / YDP not belgesi (transkript) · Dönem: ${termName(t)}`,
      title: `${termName(t).toLocaleUpperCase('tr')} DÖNEMİ ${s.track === 'CAP' ? 'ÇİFT ANA DAL' : 'YAN DAL'} NOT BELGESİ`,
      body: `${who(s)}<table><tr><th>Kod</th><th>Ders</th><th>AKTS</th><th>Harf notu</th><th>Katsayı</th></tr>${graded.map((r) => `<tr><td>${r.code}</td><td>${esc(course(r.code)?.name ?? r.code)}</td><td>${course(r.code)?.ects ?? ''}</td><td><b>${r.grade}</b></td><td>${POINTS[r.grade!].toFixed(2)}</td></tr>`).join('')}
<tr class="tot"><td colspan="2">Dönem</td><td>${ects}</td><td colspan="2">Ortalama ${avg.toFixed(2).replace('.', ',')}</td></tr></table>
${sample ? '<p class="note"><b>Test notu:</b> bu dönemin notları henüz sistemde yok; "Dönem sonu notları" sekmesinde yukarıdaki notları seçip gönder, koordinatör bu belgeyle karşılaştırsın.</p>' : ''}
<div class="sig"><div><i>Ö.İşl.</i>Fakülte Öğrenci İşleri</div></div>`,
    });
  }

  for (const g of s.gano) {
    student.push({
      file: `04-anadal-transkripti-${termSlug(g.termId)}.pdf`,
      kind: `Ana dal transkripti · Dönem: ${termName(g.termId)}`,
      title: 'ANA DAL TRANSKRİPTİ (ÖZET)',
      body: `${who(s)}<table class="kv"><tr><td>Dönem</td><td>${termName(g.termId)}</td></tr><tr><td>Ana dal genel not ortalaması (GANO)</td><td><b>${g.gano.toFixed(2).replace('.', ',')}</b> / 4,00</td></tr>
<tr><td>Durum</td><td>${g.mainGraduated ? 'Ana daldan mezun' : g.mainFrozen ? 'Ana dalda kayıt donduruldu' : 'Ana dalda öğrenimine devam ediyor'}</td></tr></table>
<p class="note">GANO'yu sisteme koordinatör girer: öğrenci kartı → Durum → GANO (4'lük), Kaynak: Transkript.</p><div class="sig"><div><i>Ö.İşl.</i>Fakülte Öğrenci İşleri</div></div>`,
    });
  }

  const cond = tpl.conditions[0];
  if (cond) {
    student.push({
      file: '05-ozel-sartli-muafiyet-formu.pdf',
      kind: 'Özel şartlı ders muafiyeti formu',
      title: 'ÖZEL ŞARTLI DERS MUAFİYETİ FORMU',
      body: `${who(s)}<p class="note">Protokolün ${cond.no}. özel şartı uyarınca aşağıdaki dersten muafiyet talep ederim.</p>
<table><tr><th>Ana dalda alınan ders</th><th>Muaf sayılacak ders</th></tr><tr><td>${cond.sourceCourseCode} ${esc(cond.sourceCourseName)}</td><td>${cond.targetCourseCode} ${esc(course(cond.targetCourseCode)?.name ?? '')}</td></tr></table>
<div class="sig"><div><i>${esc(s.fullName.split(' ')[0])}</i>Öğrenci</div><div><i>Koord.</i>ÇAP/YDP Koordinatörü</div></div>`,
    });
  }

  staff.push({
    file: 'yk-karari-kabul.pdf',
    kind: 'Yönetim kurulu yazısı (yalnız koordinatör yükler)',
    title: 'FAKÜLTE YÖNETİM KURULU KARARI',
    body: `<table class="kv"><tr><td>Toplantı / karar</td><td>${slug(termName(s.admissionTermId)).slice(0, 4)}/12 · Karar 7</td></tr></table>
<p>${termName(s.admissionTermId)} döneminde ${s.track === 'CAP' ? 'Bilgisayar Mühendisliği çift ana dal' : 'Bilgisayar Mühendisliği yan dal'} programına başvuran ${s.studentNo} numaralı ${esc(s.fullName)}'ın kabulüne oy birliğiyle karar verilmiştir.</p>
<div class="sig"><div><i>Dekan</i>Dekan</div><div><i>Üye</i>Üye</div><div><i>Üye</i>Üye</div></div>`,
  });
  if (s.scenario === 'sertifikaya-hazir') {
    staff.push({
      file: 'yk-karari-sertifika.pdf',
      kind: 'Yönetim kurulu yazısı (yalnız koordinatör yükler)',
      title: 'FAKÜLTE YÖNETİM KURULU KARARI',
      body: `<table class="kv"><tr><td>Karar sayısı</td><td>FYK 2026/50-4</td></tr></table><p>${s.studentNo} numaralı ${esc(s.fullName)}'ın yan dal ders listesini 2,00 üzeri ortalamayla tamamladığı anlaşıldığından yan dal sertifikası almaya hak kazandığına karar verilmiştir.</p>
<div class="sig"><div><i>Dekan</i>Dekan</div></div>`,
    });
  }
  return { student, staff };
}

async function main() {
  const [no, name, kind] = process.argv.slice(2);
  const targets: SeedStudent[] = [];
  if (no) {
    if (!/^\d{9}$/.test(no)) throw new Error('Öğrenci numarası 9 hane olmalı.');
    const k = (kind ?? 'EEM').toUpperCase();
    targets.push({
      studentNo: no, fullName: name ?? 'Örnek Öğrenci', track: k === 'YANDAL' ? 'YANDAL' : 'CAP', admissionTermId: CURRENT_TERM_ID,
      mainProgramId: k === 'MAK' ? 'P-MAK' : 'P-EEM', scenario: 'yeni', description: '', templateId: k === 'YANDAL' ? 'PT-YANDAL' : k === 'MAK' ? 'PT-CAP-MAK' : 'PT-CAP-EEM',
      attempts: [{ code: '3301156', termId: CURRENT_TERM_ID }, { code: '3301351', termId: CURRENT_TERM_ID }], gano: [{ termId: CURRENT_TERM_ID, gano: 3.05 }], documents: [], invited: false,
    });
  } else targets.push(...STUDENTS);

  const browser = await chromium.launch();
  const pg = await browser.newPage();
  const render = async (html: string, out: string) => {
    await pg.setContent(html, { waitUntil: 'load' });
    writeFileSync(out, await pg.pdf({ format: 'A4', printBackground: true }));
  };
  for (const s of targets) {
    const dir = join(ROOT, `${s.studentNo}-${slug(s.fullName)}`);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(join(dir, 'koordinator-yukler'), { recursive: true });
    const { student, staff } = documentsFor(s);
    for (const d of student) await render(page(d.title, d.body, d.kind), join(dir, d.file));
    for (const d of staff) await render(page(d.title, d.body, d.kind), join(dir, 'koordinator-yukler', d.file));
    writeFileSync(join(dir, 'BENI-OKU.txt'), [`${s.studentNo} ${s.fullName} (${s.track === 'CAP' ? 'ÇAP' : 'Yan dal'})`, s.description, '', 'Dosya → sistemde seçilecek "Belge türü" (ve Dönem):', ...student.map((d) => `  ${d.file}  →  ${d.kind}`), '', 'koordinator-yukler/ (öğrenci bunları yükleyemez):', ...staff.map((d) => `  ${d.file}  →  ${d.kind}`), ''].join('\r\n'));
    console.log('✓', dir);
  }

  if (!no) {
    const bad = join(ROOT, '_hatali-dosyalar');
    rmSync(bad, { recursive: true, force: true });
    mkdirSync(bad);
    await render(page('ALIŞVERİŞ LİSTESİ', '<ul><li>2 ekmek</li><li>1 kg domates</li><li>Çay</li></ul><p class="note">Protokolle hiçbir ilgisi yok ama gerçek, sağlam bir PDF.</p>', 'yok'), join(bad, '1-anlamsiz-ama-gecerli.pdf'));
    writeFileSync(join(bad, '2-sahte-pdf.pdf'), 'Bu aslında bir metin dosyası; uzantısı .pdf yapıldı.\r\n');
    await render(page('YARIM KALMIŞ BELGE', '<p>Bu dosyanın sonu kesildi.</p>', 'yok'), join(bad, 'tmp.pdf'));
    const { readFileSync } = await import('node:fs');
    const full = readFileSync(join(bad, 'tmp.pdf'));
    writeFileSync(join(bad, '3-yarim-kalmis.pdf'), full.subarray(0, Math.floor(full.length * 0.6)));
    rmSync(join(bad, 'tmp.pdf'));
    const mini = (extra: string) => `%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R ${extra} >> endobj\n2 0 obj << /Type /Pages /Kids [] /Count 0 >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n`;
    writeFileSync(join(bad, '4-betik-iceren.pdf'), mini('/OpenAction << /S /JavaScript /JS (app.alert\\(1\\)) >>'));
    writeFileSync(join(bad, '5-sifreli.pdf'), mini('').replace('trailer << /Root 1 0 R >>', 'trailer << /Root 1 0 R /Encrypt 3 0 R >>'));
    await pg.setContent(page('TARANMIŞ PROTOKOL (FOTOĞRAF)', '<p>Fotoğraf olarak yüklenen belge. PNG ve JPG kabul edilir.</p>', 'Kabul ve Ders Protokolü (imzalı)'));
    await pg.setViewportSize({ width: 794, height: 600 });
    writeFileSync(join(bad, '6-taranmis-belge.png'), await pg.screenshot());
    writeFileSync(join(bad, 'BENI-OKU.txt'), [
      'Sistemin dosya denetimini denemek için. Her birini herhangi bir öğrencinin Belgeler sekmesinden yükle.',
      '',
      '1-anlamsiz-ama-gecerli.pdf → YÜKLENİR. Sistem içeriği okumaz; koordinatör açıp "Reddet" demeli.',
      '2-sahte-pdf.pdf            → "Bu dosya türü kabul edilmiyor" (uzantı .pdf ama içi PDF değil).',
      '3-yarim-kalmis.pdf         → "PDF dosyası bozuk ya da eksik."',
      '4-betik-iceren.pdf         → "PDF\'te çalıştırılabilir ya da gömülü içerik (/JavaScript) var".',
      '5-sifreli.pdf              → "Şifreli PDF kabul edilmez".',
      '6-taranmis-belge.png       → YÜKLENİR (fotoğraf/tarama PNG ve JPG kabul edilir).',
      '',
    ].join('\r\n'));
    console.log('✓', bad);
  }
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
