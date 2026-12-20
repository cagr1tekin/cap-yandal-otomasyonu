# Yayınlama (ücretsiz katmanlar)

| Parça | Nerede | Not |
|---|---|---|
| Web (Next.js) | Vercel, Hobby | Kök dizin `apps/web` |
| API (NestJS) | Vercel, Hobby (ayrı proje) | Kök dizin `apps/api`; `api/index.js` derlenmiş uygulamayı tek sunucusuz fonksiyon olarak çalıştırır (`apps/api/vercel.json`) |
| Redis | Yok | `REDIS_URL` verilmezse hesap kilidi sayacı `Counter` tablosunda tutulur, e-posta kuyruksuz gönderilir |
| PostgreSQL | Neon, free (Frankfurt) | 0,5 GB; 5 dk boşta kalınca uyur, ilk istekte kendisi uyanır |
| Belgeler | PostgreSQL (`DocumentFile`) | Sunucusuz ortamda kalıcı disk yok: `STORAGE_DRIVER=db` |
| E-posta | Kapalı (`MAIL_ENABLED=false`) | Şifre belirleme bağlantısı koordinatörün ekranında çıkar, kişiye o iletir. İstenirse SMTP (ör. Brevo) bağlanır |

Giriş sistemin kendisindedir (Keycloak yok): şifreler scrypt özetiyle `User.passwordHash`'te, oturum API'nin `AUTH_SECRET` ile imzaladığı 8 saatlik belirteçtir. Şifre belirleme bağlantısı tek kullanımlık ve 72 saat geçerlidir; veritabanında yalnızca özeti durur.

## Ortam değişkenleri

**Vercel (apps/api):** `DATABASE_URL` (Neon, pooler'sız adres, `?sslmode=require`), `AUTH_SECRET` (en az 32 karakter rastgele), `WEB_ORIGIN` (web adresi; şifre bağlantıları bu adresle üretilir), `STORAGE_DRIVER=db`, `MAIL_ENABLED=false`, `NODEJS_HELPERS=0` (istek gövdesini Nest okur).

**Vercel (apps/web):** `NEXTAUTH_URL` (Vercel adresi), `NEXTAUTH_SECRET` (uzun rastgele), `API_URL` (`https://<api-projesi>.vercel.app/api/v1`).

## Veritabanı

Göçler API projesinin derlemesinde uygulanır (`prisma migrate deploy`). Deneme verisi bir kez, yerelden yüklenir; tabloları boşaltıp yeniden doldurur:

```bash
cd apps/api
DATABASE_URL='<neon>' STORAGE_DRIVER=db SEED_PASSWORD='<güçlü şifre>' npx tsx prisma/seed.ts
```

Vercel sunucu fonksiyonları 4,5 MB'tan büyük istek almaz; bu yüzden canlıda `uploadMaxMb` ayarı 4'tür (Ayarlar ekranından da değişir).

## Uyku ve kotalar

- API istek gelince çalışır; uyanık tutmak gerekmez. Neon 5 dk boşta kalınca uyur, ilk istekte kendisi uyanır.
- Neon'un ücretsiz kotası veritabanının uyanık kaldığı süreyle dolar. Bu yüzden `/api/v1/health` veritabanına dokunmaz; veritabanı dahil denetim `/api/v1/health/hazir` ucundadır.

## Sürekli çalışan sunucu seçeneği (Render)

`render.yaml` API'yi ve Redis'i Render'da kurar. Ücretsiz katman aylık 750 saatle sınırlıdır ve saat bitince servis ay sonuna kadar durur. `infra/uyanik-tut` yalnız bu seçenek içindir.
