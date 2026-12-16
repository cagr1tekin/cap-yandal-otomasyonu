/**
 * Arayüz taraması (hocanın 7. ve 8. maddeleri): her rol, menüdeki bütün sayfaları gezer.
 * Sayfada ham kod (ör. ATTEMPT_ADD), İngilizce hata metni, çözülmemiş değer ya da hata ekranı aranır;
 * yetkisi olmayan sayfada "Erişim yok" ekranı beklenir. Çalıştırma: pnpm --filter @cap/e2e exec playwright test tarama.spec.ts
 */
import { expect, test } from '@playwright/test';
import { login } from './helpers';

const ROLES = [
  { user: 'koord.bilgisayar', name: 'Koordinatör' },
  { user: 'bolum.bilgisayar', name: 'Bölüm başkanı' },
  { user: '253302009', name: 'Öğrenci' },
];

/** Metinde olmaması gerekenler. İşlem kaydındaki küçük kod etiketi (font-mono) dışarıda tutulur. */
const BAD = [
  /\bundefined\b/,
  /\bnull\b/,
  /\bNaN\b/,
  /\[object Object\]/,
  /Bir şeyler ters gitti/,
  /\b(An error occurred|Internal Server Error|Unexpected|Something went wrong|Loading\.\.\.)\b/i,
  /String must contain|Required|Invalid (input|enum|type)|Expected (string|number)/,
];

for (const role of ROLES) {
  test(`${role.name}: bütün menü sayfaları temiz`, async ({ page }) => {
    test.setTimeout(180_000);
    await login(page, role.user, '/panel');
    const links = await page.locator('aside a[href^="/"], nav a[href^="/"]').evaluateAll((as) => [...new Set(as.map((a) => (a as HTMLAnchorElement).getAttribute('href')!))]);
    expect(links.length).toBeGreaterThan(1);
    const problems: string[] = [];
    for (const href of [...links, '/ogrenciler/253302009']) {
      if (href.startsWith('/api/')) continue;
      const res = await page.goto(href);
      if (!res || res.status() >= 500) problems.push(`${href}: HTTP ${res?.status()}`);
      const text = await page.locator('main, body').first().evaluate((el) => {
        const clone = el.cloneNode(true) as HTMLElement;
        clone.querySelectorAll('.font-mono, script, style').forEach((n) => n.remove());
        return clone.innerText;
      });
      for (const re of BAD) if (re.test(text)) problems.push(`${href}: ${re}`);
      const codes = text.match(/\b[A-Z]{3,}_[A-Z_]{3,}\b/g);
      if (codes) problems.push(`${href}: ham kod ${[...new Set(codes)].slice(0, 5).join(', ')}`);
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });
}

test('öğrenci koordinatör sayfasını açarsa "Erişim yok" görür', async ({ page }) => {
  await login(page, '253302009', '/panel');
  for (const href of ['/kurallar', '/denetim', '/kullanicilar', '/iceri-aktar', '/ayarlar', '/sablonlar', '/onaylar', '/kontrol', '/mesajlar', '/ogrenciler', '/ogrenciler/243302013']) {
    await page.goto(href);
    const t = await page.locator('body').innerText();
    expect(t, href).not.toMatch(/Bir şeyler ters gitti/);
    expect(t, href).toMatch(/Erişim yok|Sayfa bulunamadı|yetkiniz/);
  }
});

test('çıkış başka siteden tetiklenemez; kendi sitemizden çalışır', async ({ page, request }) => {
  const r = await request.post('/api/cikis', { headers: { origin: 'https://kotu-site.example' }, maxRedirects: 0 });
  expect(r.status()).toBe(403);
  await login(page, 'koord.bilgisayar', '/panel');
  await page.getByRole('button', { name: 'Çıkış yap' }).click();
  await page.waitForURL((u) => u.pathname === '/');
  await page.goto('/panel');
  await expect(page).toHaveURL(/\/giris/);
});
