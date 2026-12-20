/**
 * Sentetik öğrenciler (e-postadaki "yalnızca sentetik veri" şartı). Adlar ve numaralar uydurmadır;
 * her öğrenci bir senaryoya karşılık gelir. Öğrenci numarası Keycloak kullanıcı adıdır.
 *
 * Geçmiş dönem kayıtları, koordinatörün sistem açılışındaki geriye dönük girişinin karşılığıdır
 * (kaynak BACKFILL, onay kilidine takılmaz).
 */

export type SeedReview = 'APPROVED' | 'PENDING' | 'REJECTED';

export interface SeedAttempt {
  code: string;
  termId: string;
  grade?: string;
  status?: SeedReview;
}

export interface SeedStudent {
  studentNo: string;
  fullName: string;
  track: 'CAP' | 'YANDAL';
  admissionTermId: string;
  mainProgramId: string;
  scenario: string;
  description: string;
  /** Ders listesi: şablondan (onaylı) ya da öğrencinin girdiği ders kodları (onay bekliyor). */
  templateId?: string;
  pendingPlan?: string[];
  attempts: SeedAttempt[];
  gano: { termId: string; gano: number; mainGraduated?: boolean; mainFrozen?: boolean }[];
  documents: { kind: string; termId?: string; status: SeedReview; note?: string }[];
  /** Protokolün özel şartıyla muaf tutulan dersler. */
  exemptions?: { code: string; condNo: number; reason: string }[];
  /** Koordinatörün gerekçeyle reddettiği ders listesi satırları. */
  rejectedPlan?: { code: string; note: string }[];
  leaves?: { termId: string; reason: 'ERASMUS' | 'FARABI' | 'DERS_ACILMADI' | 'DERS_CAKISMASI' | 'DIGER'; note: string }[];
  /** Dönem sonu not gönderimi; notlar dönemin not belgesindekiyle aynıdır (ret senaryosu dışında). */
  gradeSubmission?: { termId: string; grades: Record<string, string>; transcriptGrades?: Record<string, string>; status: 'PENDING' | 'REJECTED'; note?: string };
  courseRequests?: { code: string; name: string; note: string }[];
  documentRequests?: { kind: string; termId?: string; message: string; dueDate: string }[];
  messages?: { from: 'KOORDINATOR' | 'OGRENCI'; body: string }[];
  /** Verilmiş karar (kapanmış ya da dondurulmuş kart). */
  decision?: { type: 'SERTIFIKA' | 'KAYIT_SILME' | 'DONDURMA'; reference: string; reason: string };
  /** Hesap daveti gönderildi mi (mevcut öğrencilerde koordinatör sonradan gönderir). */
  invited: boolean;
}

const G24 = 'T-2024-GUZ';
const B24 = 'T-2024-BAHAR';
const G25 = 'T-2025-GUZ';
const B25 = 'T-2025-BAHAR';
const G26 = 'T-2026-GUZ';

const transcripts = (...terms: string[]) => terms.map((termId) => ({ kind: 'CAP_TRANSKRIPT', termId, status: 'APPROVED' as const }));

const passed = (termId: string, grades: Record<string, string>): SeedAttempt[] => Object.entries(grades).map(([code, grade]) => ({ code, termId, grade }));

export const STUDENTS: SeedStudent[] = [
  {
    studentNo: '253302001',
    fullName: 'Ayşe Demirtaş',
    track: 'CAP',
    admissionTermId: G26,
    mainProgramId: 'P-EEM',
    scenario: 'yeni-kabul',
    description: 'Bu dönem kabul edildi; imzalı protokolünü yükledi (onay bekliyor), ders listesi henüz yok.',
    attempts: [],
    gano: [],
    documents: [{ kind: 'PROTOKOL', status: 'PENDING' }],
    invited: true,
  },
  {
    studentNo: '253302009',
    fullName: 'Büşra Yalçın',
    track: 'CAP',
    admissionTermId: G26,
    mainProgramId: 'P-EEM',
    scenario: 'donem-dersleri-onayda',
    description: 'Protokol ve ders listesi onaylı; bu dönem alacağı iki dersi girdi, onay bekliyor.',
    templateId: 'PT-CAP-EEM',
    attempts: [
      { code: '3301156', termId: G26, status: 'PENDING' },
      { code: '3301351', termId: G26, status: 'PENDING' },
    ],
    gano: [],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, { kind: 'DERS_KAYIT_FORMU', termId: G26, status: 'PENDING' }],
    invited: true,
  },
  {
    studentNo: '253303008',
    fullName: 'Kerem Polat',
    track: 'YANDAL',
    admissionTermId: G26,
    mainProgramId: 'P-MAK',
    scenario: 'ders-listesi-onayda',
    description: 'Yan dal öğrencisi; alacağı dersleri katalogdan seçti, onay bekliyor.',
    pendingPlan: ['3301156', '3301256', '3301351', '3301352', '3301354', '3301454'],
    attempts: [],
    gano: [],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }],
    invited: true,
  },
  {
    studentNo: '243302013',
    fullName: 'Gizem Kurt',
    track: 'CAP',
    admissionTermId: G25,
    mainProgramId: 'P-EEM',
    scenario: 'normal-ilerleyen',
    description: 'İki dönemdir ders alıyor; bu dönemin iki dersi onaylı, dönem sonu notu bekleniyor. Bir dersi tekrar ediyor.',
    templateId: 'PT-CAP-EEM',
    attempts: [
      { code: '3301156', termId: G25, grade: 'BA' },
      { code: '3301351', termId: G25, grade: 'FF' },
      { code: '3301352', termId: B25, grade: 'CB' },
      { code: '3301452', termId: B25, grade: 'BB' },
      { code: '3301351', termId: G26 },
      { code: '3301454', termId: G26 },
    ],
    gano: [
      { termId: G25, gano: 3.2 },
      { termId: B25, gano: 3.15 },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G25, B25)],
    invited: true,
  },
  {
    studentNo: '243303014',
    fullName: 'Onur Tekin',
    track: 'CAP',
    admissionTermId: G25,
    mainProgramId: 'P-MAK',
    scenario: 'gno-ilk-dusus',
    description: 'Makine Müh.; ana dal GNO 2,60: ilk düşüş, uyarı (ÇAP Yön. m.9/1-e).',
    templateId: 'PT-CAP-MAK',
    attempts: [
      { code: '3301156', termId: G25, grade: 'CC' },
      { code: '3301256', termId: B25, grade: 'CC' },
    ],
    gano: [
      { termId: G25, gano: 2.8 },
      { termId: B25, gano: 2.6 },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G25, B25)],
    invited: true,
  },
  {
    studentNo: '243302015',
    fullName: 'Hakan Doğan',
    track: 'CAP',
    admissionTermId: G25,
    mainProgramId: 'P-EEM',
    scenario: 'gno-ikinci-dusus',
    description: 'Ana dal GNO iki dönem üst üste 2,72 altında: kayıt silme uyarısı.',
    templateId: 'PT-CAP-EEM',
    attempts: [
      { code: '3301156', termId: G25, grade: 'CC' },
      { code: '3301351', termId: B25, grade: 'DC' },
    ],
    gano: [
      { termId: G25, gano: 2.6 },
      { termId: B25, gano: 2.65 },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G25, B25)],
    invited: true,
  },
  {
    studentNo: '243302016',
    fullName: 'İrem Koç',
    track: 'CAP',
    admissionTermId: G25,
    mainProgramId: 'P-EEM',
    scenario: 'iki-donem-ders-yok',
    description: 'Mevcut öğrenci, geriye dönük girildi; iki dönem üst üste ders almadı. Hesap daveti henüz gönderilmedi.',
    templateId: 'PT-CAP-EEM',
    attempts: [],
    gano: [
      { termId: G25, gano: 3.05 },
      { termId: B25, gano: 3.0 },
    ],
    documents: [],
    invited: false,
  },
  {
    studentNo: '243303017',
    fullName: 'Tolga Arı',
    track: 'YANDAL',
    admissionTermId: G25,
    mainProgramId: 'P-MAK',
    scenario: 'yandal-ilerleyen',
    description: 'Yan dal öğrencisi; iki dönemde dört ders geçti.',
    templateId: 'PT-YANDAL',
    attempts: [
      { code: '3301156', termId: G25, grade: 'BB' },
      { code: '3301256', termId: G25, grade: 'CB' },
      { code: '3301351', termId: B25, grade: 'BA' },
      { code: '3301352', termId: B25, grade: 'CC' },
    ],
    gano: [
      { termId: G25, gano: 2.95 },
      { termId: B25, gano: 2.9 },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G25, B25)],
    invited: true,
  },
  {
    studentNo: '233302020',
    fullName: 'Selin Aydın',
    track: 'YANDAL',
    admissionTermId: G24,
    mainProgramId: 'P-EEM',
    scenario: 'sertifikaya-hazir',
    description: 'Yan dal listesinin tamamını geçti, ana daldan mezun oldu: sertifika kararı bekliyor.',
    templateId: 'PT-YANDAL',
    attempts: [
      { code: '3301156', termId: G24, grade: 'BA' },
      { code: '3301256', termId: G24, grade: 'BB' },
      { code: '3301351', termId: B24, grade: 'BB' },
      { code: '3301352', termId: B24, grade: 'CB' },
      { code: '3301354', termId: G25, grade: 'BB' },
      { code: '3301452', termId: B25, grade: 'AA' },
      { code: '3301454', termId: B25, grade: 'CC' },
      { code: '3301455', termId: B25, grade: 'BA' },
    ],
    gano: [
      { termId: G25, gano: 3.05 },
      { termId: B25, gano: 3.1, mainGraduated: true },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G24, B24, G25, B25)],
    invited: true,
  },
  // ---------------- Onay, ret ve istek senaryoları ----------------
  {
    studentNo: '253302031',
    fullName: 'Ece Aksoy',
    track: 'CAP',
    admissionTermId: G26,
    mainProgramId: 'P-EEM',
    scenario: 'belge-istegi-acik',
    description: 'Yeni kabul; henüz hiçbir şey girmedi. Koordinatör imzalı protokolü istedi ve mesaj yazdı (belge isteği bekliyor).',
    attempts: [],
    gano: [],
    documents: [],
    documentRequests: [{ kind: 'PROTOKOL', message: 'İmzaları tamamlanmış Kabul ve Ders Protokolünü yükler misiniz?', dueDate: '2026-12-31' }],
    messages: [
      { from: 'KOORDINATOR', body: 'Merhaba Ece, programa hoş geldiniz. İmzalı protokolünüzü Belgeler sekmesinden yükleyebilirsiniz.' },
      { from: 'OGRENCI', body: 'Teşekkür ederim hocam. Ana dal bölüm başkanının imzasını bekliyorum, tamamlanınca yükleyeceğim.' },
    ],
    invited: true,
  },
  {
    studentNo: '253302032',
    fullName: 'Mert Şahin',
    track: 'CAP',
    admissionTermId: G26,
    mainProgramId: 'P-EEM',
    scenario: 'belge-reddedildi',
    description: 'Protokolü gerekçeyle reddedildi; yeni sürümünü yüklemesi gerekiyor.',
    attempts: [],
    gano: [],
    documents: [{ kind: 'PROTOKOL', status: 'REJECTED', note: 'Ana dal bölüm başkanının imzası eksik; imzalatıp yeniden yükleyin.' }],
    invited: true,
  },
  {
    studentNo: '253303033',
    fullName: 'Derya Öztürk',
    track: 'YANDAL',
    admissionTermId: G26,
    mainProgramId: 'P-MAK',
    scenario: 'ders-talebi-onayda',
    description: 'Katalogda olmayan bir ders için talep gönderdi (karar bekliyor); ders listesindeki bir satır gerekçeyle reddedildi.',
    pendingPlan: ['3301156', '3301256'],
    rejectedPlan: [{ code: '3301851', note: 'İşletmede Mesleki Eğitim yan dal listesine alınamaz.' }],
    attempts: [],
    gano: [],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }],
    courseRequests: [{ code: '3301580', name: 'Kuantum Programlamaya Giriş', note: 'Bu dönem yeni açılan seçmeli ders; katalogda göremedim.' }],
    invited: true,
  },
  {
    studentNo: '243302034',
    fullName: 'Zeynep Kaplan',
    track: 'CAP',
    admissionTermId: G25,
    mainProgramId: 'P-EEM',
    scenario: 'donem-notlari-onayda',
    description: 'Dönem sonu notlarını not belgesiyle gönderdi, onay bekliyor. Bir notu DC: geçip geçmediğini koordinatör işaretler.',
    templateId: 'PT-CAP-EEM',
    attempts: [
      { code: '3301156', termId: G25, grade: 'BB' },
      { code: '3301352', termId: G25, grade: 'CB' },
      { code: '3301452', termId: B25, grade: 'BA' },
      { code: '3301351', termId: G26 },
      { code: '3301354', termId: G26 },
      { code: '3301553', termId: G26 },
    ],
    gano: [
      { termId: G25, gano: 3.0 },
      { termId: B25, gano: 3.08 },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G25, B25), { kind: 'CAP_TRANSKRIPT', termId: G26, status: 'PENDING' }],
    gradeSubmission: { termId: G26, grades: { '3301351': 'BA', '3301354': 'CC', '3301553': 'DC' }, status: 'PENDING' },
    invited: true,
  },
  {
    studentNo: '243303035',
    fullName: 'Emre Güneş',
    track: 'CAP',
    admissionTermId: G25,
    mainProgramId: 'P-MAK',
    scenario: 'donem-notlari-reddedildi',
    description: 'Gönderdiği not belgedekiyle uyuşmadığı için reddedildi; düzeltip yeniden göndermesi gerekiyor (belge hazır).',
    templateId: 'PT-CAP-MAK',
    attempts: [
      { code: '3301156', termId: G25, grade: 'BB' },
      { code: '3301256', termId: B25, grade: 'CB' },
      { code: '3301351', termId: G26 },
      { code: '3301353', termId: G26 },
    ],
    gano: [
      { termId: G25, gano: 2.95 },
      { termId: B25, gano: 3.02 },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G25, B25), { kind: 'CAP_TRANSKRIPT', termId: G26, status: 'APPROVED' }],
    gradeSubmission: {
      termId: G26,
      grades: { '3301351': 'AA', '3301353': 'BB' },
      transcriptGrades: { '3301351': 'CB', '3301353': 'BB' },
      status: 'REJECTED',
      note: '3301351 için belgede CB, gönderimde AA yazıyor. Belgedeki notla yeniden gönderin.',
    },
    invited: true,
  },
  {
    studentNo: '243302036',
    fullName: 'Burak Çelik',
    track: 'CAP',
    admissionTermId: G25,
    mainProgramId: 'P-EEM',
    scenario: 'ozel-sartli-muafiyet',
    description: 'Protokolün 1. özel şartıyla bir dersten muaf; 4. özel şart için verdiği muafiyet formu onay bekliyor.',
    templateId: 'PT-CAP-EEM',
    exemptions: [{ code: '3301354', condNo: 1, reason: 'Özel şart 1: ana dalda 3302458 Veri Yapıları dersini geçti.' }],
    attempts: [
      { code: '3301156', termId: G25, grade: 'AA' },
      { code: '3301351', termId: B25, grade: 'BA' },
      { code: '3301454', termId: G26 },
    ],
    gano: [
      { termId: G25, gano: 3.4 },
      { termId: B25, gano: 3.45 },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G25, B25), { kind: 'MUAFIYET_FORMU', status: 'PENDING' }],
    invited: true,
  },
  // ---------------- Kural ve karar senaryoları ----------------
  {
    studentNo: '243302037',
    fullName: 'Elif Arslan',
    track: 'CAP',
    admissionTermId: G25,
    mainProgramId: 'P-EEM',
    scenario: 'donem-izinli',
    description: 'İki dönemdir ders almadı; bir dönemi Erasmus izniyle sayılmadığı için kayıt silme uyarısı çıkmaz.',
    templateId: 'PT-CAP-EEM',
    attempts: [],
    gano: [
      { termId: G25, gano: 3.1 },
      { termId: B25, gano: 3.1 },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }],
    leaves: [{ termId: B25, reason: 'ERASMUS', note: 'FYK 2026/08-3, Erasmus+ öğrenim hareketliliği' }],
    invited: true,
  },
  {
    studentNo: '243303038',
    fullName: 'Can Yavuz',
    track: 'CAP',
    admissionTermId: G25,
    mainProgramId: 'P-MAK',
    scenario: 'kayit-dondurulmus',
    description: 'Ana dalda kaydı dondurulduğu için ÇAP kaydı da dondurulmuş (ÇAP Yön. m.9/1-ç); koordinatör yeniden etkinleştirebilir.',
    templateId: 'PT-CAP-MAK',
    attempts: [{ code: '3301156', termId: G25, grade: 'BB' }],
    gano: [
      { termId: G25, gano: 2.98 },
      { termId: B25, gano: 2.98, mainFrozen: true },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G25)],
    decision: { type: 'DONDURMA', reference: 'FYK 2026/06-11', reason: 'Sağlık mazereti; ana dal kaydı donduruldu.' },
    invited: true,
  },
  {
    studentNo: '233302039',
    fullName: 'Merve Aslan',
    track: 'CAP',
    admissionTermId: G24,
    mainProgramId: 'P-EEM',
    scenario: 'diplomaya-hazir',
    description: 'ÇAP listesinin tamamını geçti, ana daldan 3,24 ile mezun oldu: mezuniyet (ÇAP diploması) kararı bekliyor.',
    templateId: 'PT-CAP-EEM',
    attempts: [
      ...passed(G24, { '3301156': 'BA', '3301351': 'BB', '3301352': 'BB', '3301354': 'BA', '3301552': 'CB', '3301553': 'BB', '3301567': 'AA' }),
      ...passed(B24, { '3301452': 'BA', '3301454': 'BB', '3301455': 'AA', '3301456': 'BA', '3301651': 'BB', '3301652': 'CB', '3301674': 'AA' }),
      ...passed(G25, { '3301571': 'BB', '3301577': 'BA', '3301751': 'AA', '3301752': 'CB', '3301753': 'BA', '3301767': 'BB', '3301778': 'BA' }),
      ...passed(B25, { '3301653': 'BB', '3301654': 'BA', '3301662': 'BB', '3301667': 'BA', '3301851': 'AA', '3301852': 'BA', '3301853': 'BA' }),
    ],
    gano: [
      { termId: G25, gano: 3.2 },
      { termId: B25, gano: 3.24, mainGraduated: true },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G24, B24, G25, B25)],
    invited: true,
  },
  {
    studentNo: '243303040',
    fullName: 'Kaan Özkan',
    track: 'YANDAL',
    admissionTermId: G25,
    mainProgramId: 'P-MAK',
    scenario: 'yandal-ortalama-dusuk',
    description: 'Yan dal ortalaması iki dönem üst üste 2,00 altında: kayıt silme uyarısı (Yan Dal Yön. m.7/6).',
    templateId: 'PT-YANDAL',
    attempts: [
      { code: '3301156', termId: G25, grade: 'CC' },
      { code: '3301256', termId: G25, grade: 'FF' },
      { code: '3301351', termId: B25, grade: 'CC' },
      { code: '3301352', termId: B25, grade: 'FF' },
    ],
    gano: [
      { termId: G25, gano: 2.7 },
      { termId: B25, gano: 2.65 },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G25, B25)],
    invited: true,
  },
  {
    studentNo: '243302041',
    fullName: 'Seda Korkmaz',
    track: 'YANDAL',
    admissionTermId: G25,
    mainProgramId: 'P-EEM',
    scenario: 'yandal-gno-sinirda',
    description: 'Ana dal GNO 2,35: yan dal alt sınırına (2,30) yakın, uyarı (Yan Dal Yön. m.7/5).',
    templateId: 'PT-YANDAL',
    attempts: [
      { code: '3301156', termId: G25, grade: 'CB' },
      { code: '3301351', termId: B25, grade: 'CC' },
    ],
    gano: [
      { termId: G25, gano: 2.55 },
      { termId: B25, gano: 2.35 },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G25, B25)],
    invited: true,
  },
  {
    studentNo: '243302042',
    fullName: 'Gül Eren',
    track: 'CAP',
    admissionTermId: G25,
    mainProgramId: 'P-EEM',
    scenario: 'kaydi-silinmis',
    description: 'Ana dal GNO 2,50 tabanının altına düştü; koordinatör dayanağıyla kayıt silme kararı verdi. Kart salt okunur, karar iptal edilebilir.',
    templateId: 'PT-CAP-EEM',
    attempts: [{ code: '3301156', termId: G25, grade: 'CC' }],
    gano: [
      { termId: G25, gano: 2.75 },
      { termId: B25, gano: 2.41 },
    ],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G25)],
    decision: { type: 'KAYIT_SILME', reference: 'FYK 2026/31-5', reason: 'Ana dal GNO 2,41 (ÇAP Yön. m.9/1-e).' },
    invited: true,
  },
  {
    studentNo: '233303043',
    fullName: 'Ali Tunç',
    track: 'YANDAL',
    admissionTermId: G24,
    mainProgramId: 'P-MAK',
    scenario: 'sertifika-almis',
    description: 'Yan dalı tamamladı ve sertifika kararı verildi: tamamlanmış kart örneği.',
    templateId: 'PT-YANDAL',
    attempts: [
      ...passed(G24, { '3301156': 'BB', '3301351': 'BB' }),
      ...passed(B24, { '3301256': 'CB', '3301452': 'BB' }),
      ...passed(G25, { '3301352': 'CC', '3301354': 'BA' }),
      ...passed(B25, { '3301454': 'BB', '3301455': 'AA' }),
    ],
    gano: [{ termId: B25, gano: 2.96, mainGraduated: true }],
    documents: [{ kind: 'PROTOKOL', status: 'APPROVED' }, ...transcripts(G24, B24, G25, B25)],
    decision: { type: 'SERTIFIKA', reference: 'FYK 2026/29-2', reason: 'Yan dal ders listesini 2,00 üzeri ortalamayla tamamladı.' },
    invited: true,
  },
];

export const studentEmail = (studentNo: string) => `${studentNo}@ogrenci.selcuk.test`;
