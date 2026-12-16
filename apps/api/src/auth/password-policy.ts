/**
 * Şifre politikası (docs/GUVENLIK.md): en az 10 karakter; büyük harf, küçük harf ve rakam içerir;
 * kullanıcı adını içermez; yaygın (sızıntı listelerinde en sık geçen) şifrelerden biri değildir.
 * Web formu aynı kuralları kullanıcıya önceden gösterir; asıl denetim burada, sunucudadır.
 */

/**
 * Sızıntı listelerinde en sık görülen şifreler ve Türkçe karşılıkları (küçük harfe ve sadeleştirilmiş).
 * Kontrol, şifre sadeleştirilerek yapılır: "Selcuk2026!" → "selcuk2026" → içinde "selcuk" geçer → reddedilir.
 */
const COMMON = [
  'password', 'parola', 'sifre', 'şifre', 'qwerty', 'asdf', 'zxcv', 'abc123', 'letmein', 'welcome', 'admin',
  'iloveyou', 'monkey', 'dragon', 'football', 'baseball', 'master', 'sunshine', 'princess', 'shadow',
  'superman', 'trustno1', 'passw0rd', 'p@ssw0rd', 'galatasaray', 'fenerbahce', 'besiktas', 'trabzonspor',
  'selcuk', 'konya', 'ankara', 'istanbul', 'turkiye', 'türkiye', 'ogrenci', 'öğrenci', 'universite', 'üniversite',
  'koordinator', 'koordinatör', 'bilgisayar', 'muhendis', 'mühendis', 'merhaba', 'deneme', 'test',
];

/** Ardışık ya da tekrarlı rakam/harf dizileri (ör. 123456, 111111, abcdef). */
function isSequential(s: string) {
  if (/^(.)\1+$/.test(s)) return true;
  const codes = [...s].map((c) => c.charCodeAt(0));
  return codes.every((c, i) => i === 0 || c - codes[i - 1] === 1) || codes.every((c, i) => i === 0 || codes[i - 1] - c === 1);
}

/** Şifre politikasına uymayan her madde için Türkçe ileti döner; boş dizi şifrenin uygun olduğunu gösterir. */
export function passwordProblems(password: string, username?: string | null): string[] {
  const problems: string[] = [];
  if (password.length < 10) problems.push('Şifre en az 10 karakter olmalı.');
  if (!/[a-zçğıöşü]/.test(password)) problems.push('Şifrede en az bir küçük harf olmalı.');
  if (!/[A-ZÇĞİÖŞÜ]/.test(password)) problems.push('Şifrede en az bir büyük harf olmalı.');
  if (!/\d/.test(password)) problems.push('Şifrede en az bir rakam olmalı.');

  const lower = password.toLocaleLowerCase('tr');
  const core = lower.replace(/[^a-zçğıöşü0-9]/g, '');
  const letters = core.replace(/\d/g, '');
  const digits = core.replace(/\D/g, '');
  if (username && username.length >= 3 && core.includes(username.toLocaleLowerCase('tr').replace(/[^a-zçğıöşü0-9]/g, ''))) {
    problems.push('Şifre kullanıcı adınızı içermemeli.');
  }
  if (COMMON.some((w) => core.includes(w.replace(/[^a-zçğıöşü0-9]/g, ''))) || isSequential(core) || (letters.length > 0 && isSequential(letters) && digits.length > 0 && isSequential(digits))) {
    problems.push('Bu şifre çok yaygın ya da tahmin edilmesi kolay; başka bir şifre seçin.');
  }
  return problems;
}
