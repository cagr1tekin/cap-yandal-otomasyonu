# Bilgisayar Mühendisliği ÇAP ve YDP Öğrenci Takip Sistemi

Selçuk Üniversitesi bitirme projesi. Teknoloji Fakültesi **Bilgisayar Mühendisliği Bölümüne** gelen çift ana dal (ÇAP) ve yan dal (YDP) öğrencilerinin bugün kâğıt ve formla yapılan takibini tek bir web uygulamasına taşır:

- öğrencinin alacağı dersler, her dersin hangi dönemde alındığı, notu ve kaçıncı denemede geçildiği,
- tamamlanan ve kalan dersler (AKTS ile), mezuniyete ya da sertifikaya ne kadar kaldığı,
- belgeler (imzalı formlar, not belgeleri, resmî yazılar) ve sürümleri,
- öğrenciyle kalıcı yazışma,
- yönerge kurallarına göre uyarılar; kararı koordinatör verir.

Sistemin tek esas kaynağı danışman hocanın çerçeve e-postasıdır (kişisel yazışma olduğu için metni depoda yayımlanmaz). Başvuru değerlendirme ve öğrenci seçimi sistemde yapılmaz (dekanlıkta); koordinatör kabul edilen öğrenciyi ekler. OBİS bağlantısı yoktur, veri elle ya da CSV ile girilir; tasarım ileride OBİS'ten veri alınabilecek biçimdedir. Kararların kaynakları: [docs/KARARLAR.md](docs/KARARLAR.md) (güncel kapsam K-18 ve sonrası).

> Bitirme projesidir, resmî sistem değildir. Bütün öğrenci ve personel verisi sentetiktir. Arayüz selcuk.edu.tr'deki renk, yazı tipi ve bileşen ölçüleriyle yeniden yazılmıştır; sitenin kodu ve logosu kullanılmaz.

| Belge | İçerik |
|---|---|
| [docs/tasarim/Tasarim-Dokumani.pdf](docs/tasarim/Tasarim-Dokumani.pdf) | **Tasarım dokümanı:** mimari, veri modeli, teknolojiler, testler ve sonuçları, güvenlik, gereksinim tablosu |
| [docs/KARARLAR.md](docs/KARARLAR.md) | Kaynaklı kararlar ve hocaya bildirilecek çelişkiler |
| [docs/GUVENLIK.md](docs/GUVENLIK.md) | Sızma testleri ve alınan önlemler |
| [docs/PRD.md](docs/PRD.md), [docs/TEKNIK-DOKUMAN.md](docs/TEKNIK-DOKUMAN.md) | Projenin ilk gereksinim ve mimari belgeleri; geçmiş kaydıdır, güncel durum tasarım dokümanındadır |
| [kaynaklar/](kaynaklar/KAYNAKLAR.md) | Yönergeler, bölüm sitesindeki belgeler, hocanın verdiği materyaller |
| [ornek-belgeler/](ornek-belgeler/BENI-OKU.md) | Elle deneme için öğrenci numarasına göre hazır örnek PDF'ler |
| [docs/ekranlar/](docs/ekranlar) | Uçtan uca testin ürettiği ekran görüntüleri |

## Roller

Üç giriş vardır, başka rol yoktur. Hesapları koordinatör açar; kendi kendine kayıt kapalıdır.

| Rol | Yaptığı |
|---|---|
| Koordinatör | Öğrenci ve hesap ekler; öğrencinin girdiği kayıtları ve belgeleri onaylar ya da gerekçeyle reddeder; ek belge ister; öğrencinin göremediği not yazar; ders kataloğu, ders listesi şablonları, dönemler, ayarlar ve kural sürümleri; GANO girişi (kaynağıyla); düzeltme ve iptal (gerekçeyle); geriye dönük giriş ve CSV aktarımı; mezuniyet, sertifika ve kayıt silme kararı |
| Öğrenci | Yalnız kendi kartı: imzalı formları yükler, ders listesine katalogdan ders ekler (katalogda yoksa talep gönderir), her dönem aldığı dersleri ve dönem sonu notlarını girer (ÇAP/YDP not belgesi zorunlu), mesajlaşır, durumunu görür |
| Bölüm başkanı | Yalnız izler: bütün kartlar, kural kontrolleri, işlem kaydı. Hiçbir şeyi değiştiremez |

Öğrencinin girdiği her kayıt **onay bekliyor** başlar, onaylanınca kilitlenir ve ancak o zaman kural hesabına girer. Hiçbir kayıt silinmez; yanlış kayıt gerekçeyle **iptal** edilir.

## Yapı

```
apps/web            Next.js 15: üç rolün ekranları, yazdırılabilir formlar, next-auth (kullanıcı adı + şifre)
apps/api            NestJS 11: REST API, Prisma/PostgreSQL, belge deposu, BullMQ e-posta kuyruğu, giriş ve şifre belirleme (scrypt, imzalı oturum belirteci)
packages/rules      Kural motoru (saf TypeScript, 135 test, %100 kapsam)
packages/contracts  Ortak şemalar, durumlar, ayarlar, Türkçe etiketler
packages/seed-data  Gerçek müfredat ve ders listesi şablonları; sentetik öğrenciler ve personel
e2e                 Playwright uçtan uca testleri
infra               docker-compose (PostgreSQL, Redis, Mailpit)
docs/tasarim        Tasarım dokümanı (veritabanı bölümü şemadan üretilir: node docs/taslak/build.cjs tasarim)
```

## Docker ile çalıştırma

Yalnızca Docker gerekir (Node ya da pnpm gerekmez). Docker Engine 29.0.1 ve Docker Compose v2.40.3 (Docker Desktop, Windows 11) ile denenmiştir. Depo kökünde:

```bash
docker compose up --build -d     # imajları derler, PostgreSQL + Redis + Mailpit + API + web'i açar
docker compose ps                # api ve web "healthy" olana kadar bekleyin (ilk derleme 5-10 dk, sonraki açılışlar ~1 dk)
```

| Adres | Ne |
|---|---|
| http://localhost:3000 | Uygulama |
| http://localhost:8025 | Mailpit: şifre belirleme ve bildirim e-postaları |

- İlk açılışta API veritabanı göçlerini uygular; veritabanı boşsa sentetik deneme verisini bir kez yükler (`docker/api-entrypoint.sh`). Deneme hesapları aşağıdaki "Deneme hesapları" bölümündekilerdir.
- İmajlar tek `Dockerfile`'dan iki hedefle de derlenebilir: `docker build --target api -t cap-takip-api .` ve `docker build --target web -t cap-takip-web .`
- Durdurmak: `docker compose down` (veriler kalır). Temiz kurulum: `docker compose down -v` ile veriler silinir, sonra yeniden `docker compose up --build -d`.
- Port doluysa: `WEB_PORT=3100 MAILPIT_PORT=8125 docker compose up -d`. Gizli değerler (`AUTH_SECRET`, `NEXTAUTH_SECRET`, `POSTGRES_PASSWORD`) `docker-compose.yml`'de yalnız yerel deneme içindir; gerçek kurulumda `.env` dosyasıyla değiştirilir.

## Kurulum (geliştirme)

Gerekenler: Node 22+, pnpm 10, Docker.

```bash
pnpm install
pnpm infra:up                       # PostgreSQL 5442, Redis 6389, Mailpit 8035
docker exec cap-yandal-postgres-1 psql -U cap -d postgres -c "CREATE DATABASE cap_takip" -c "CREATE DATABASE cap_takip_test"
cp apps/api/.env.example apps/api/.env       # AUTH_SECRET'a uzun rastgele bir değer girin
cp apps/web/.env.example apps/web/.env.local   # NEXTAUTH_SECRET'a uzun rastgele bir değer girin
pnpm build
pnpm --filter @cap/api db:deploy && pnpm db:seed
pnpm dev                            # web :3000, api :4000
```

| Adres | Ne |
|---|---|
| http://localhost:3000 | Uygulama |
| http://localhost:4000/api/docs | API belgeleri (OpenAPI) |
| http://localhost:8035 | Mailpit: şifre belirleme ve bildirim e-postaları |

### Deneme hesapları

Seed hesapları aynı yerel şifreyi kullanır: `packages/seed-data/src/users.ts` içindeki `DEV_PASSWORD`, yani **`Deneme.2026`**. Canlı ortamda seed `SEED_PASSWORD` ile çalıştırılır, bu şifre orada geçmez. Koordinatörün yeni eklediği öğrenci şifresini Mailpit'e düşen bağlantıyla kendisi belirler.

| Kullanıcı | Rol |
|---|---|
| `koord.bilgisayar` | Koordinatör |
| `bolum.bilgisayar` | Bölüm başkanı |
| öğrenci numarası (ör. `253302009`) | Öğrenci |

Öğrenci senaryoları (`packages/seed-data/src/students.ts`):

| No | Ad soyad | Tür | Durum |
|---|---|---|---|
| `253302001` | Ayşe Demirtaş | ÇAP | Bu dönem kabul edildi; imzalı protokolünü yükledi (onay bekliyor), ders listesi henüz yok. |
| `253302009` | Büşra Yalçın | ÇAP | Protokol ve ders listesi onaylı; bu dönem alacağı iki dersi girdi, onay bekliyor. |
| `253303008` | Kerem Polat | YDP | Yan dal öğrencisi; alacağı dersleri katalogdan seçti, onay bekliyor. |
| `243302013` | Gizem Kurt | ÇAP | İki dönemdir ders alıyor; bu dönemin iki dersi onaylı, dönem sonu notu bekleniyor. Bir dersi tekrar ediyor. |
| `243303014` | Onur Tekin | ÇAP | Makine Müh.; ana dal GNO 2,60: ilk düşüş, uyarı (ÇAP Yön. m.9/1-e). |
| `243302015` | Hakan Doğan | ÇAP | Ana dal GNO iki dönem üst üste 2,72 altında: kayıt silme uyarısı. |
| `243302016` | İrem Koç | ÇAP | Mevcut öğrenci, geriye dönük girildi; iki dönem üst üste ders almadı. Hesap daveti henüz gönderilmedi. |
| `243303017` | Tolga Arı | YDP | Yan dal öğrencisi; iki dönemde dört ders geçti. |
| `233302020` | Selin Aydın | YDP | Yan dal listesinin tamamını geçti, ana daldan mezun oldu: sertifika kararı bekliyor. |
| `253302031` | Ece Aksoy | ÇAP | Yeni kabul; henüz hiçbir şey girmedi. Koordinatör imzalı protokolü istedi ve mesaj yazdı (belge isteği bekliyor). |
| `253302032` | Mert Şahin | ÇAP | Protokolü gerekçeyle reddedildi; yeni sürümünü yüklemesi gerekiyor. |
| `253303033` | Derya Öztürk | YDP | Katalogda olmayan bir ders için talep gönderdi (karar bekliyor); ders listesindeki bir satır gerekçeyle reddedildi. |
| `243302034` | Zeynep Kaplan | ÇAP | Dönem sonu notlarını not belgesiyle gönderdi, onay bekliyor. Bir notu DC: geçip geçmediğini koordinatör işaretler. |
| `243303035` | Emre Güneş | ÇAP | Gönderdiği not belgedekiyle uyuşmadığı için reddedildi; düzeltip yeniden göndermesi gerekiyor (belge hazır). |
| `243302036` | Burak Çelik | ÇAP | Protokolün 1. özel şartıyla bir dersten muaf; 4. özel şart için verdiği muafiyet formu onay bekliyor. |
| `243302037` | Elif Arslan | ÇAP | İki dönemdir ders almadı; bir dönemi Erasmus izniyle sayılmadığı için kayıt silme uyarısı çıkmaz. |
| `243303038` | Can Yavuz | ÇAP | Ana dalda kaydı dondurulduğu için ÇAP kaydı da dondurulmuş (ÇAP Yön. m.9/1-ç); koordinatör yeniden etkinleştirebilir. |
| `233302039` | Merve Aslan | ÇAP | ÇAP listesinin tamamını geçti, ana daldan 3,24 ile mezun oldu: mezuniyet (ÇAP diploması) kararı bekliyor. |
| `243303040` | Kaan Özkan | YDP | Yan dal ortalaması iki dönem üst üste 2,00 altında: kayıt silme uyarısı (Yan Dal Yön. m.7/6). |
| `243302041` | Seda Korkmaz | YDP | Ana dal GNO 2,35: yan dal alt sınırına (2,30) yakın, uyarı (Yan Dal Yön. m.7/5). |
| `243302042` | Gül Eren | ÇAP | Ana dal GNO 2,50 tabanının altına düştü; koordinatör dayanağıyla kayıt silme kararı verdi. Kart salt okunur, karar iptal edilebilir. |
| `233303043` | Ali Tunç | YDP | Yan dalı tamamladı ve sertifika kararı verildi: tamamlanmış kart örneği. |

### Gösterim akışı

1. `koord.bilgisayar` → **Öğrenciler** → "Kabul edilen öğrenciyi ekle". Mailpit'teki bağlantıyla öğrenci şifresini belirler.
2. Öğrenci → **Belgeler**: imzalı protokolü yükler. **Dersler**: katalogdan ders ekler.
3. Koordinatör → **Onay bekleyenler**: onaylar ya da gerekçeyle reddeder. Öğrenci kartında "Şablondaki eksik dersleri ekle".
4. Öğrenci → **Dersler**: bu dönem aldığı dersi girer; koordinatör onaylar.
5. Öğrenci → **Dönem sonu notları**: ÇAP/YDP not belgesini yükler, notları gönderir; koordinatör belgeyle karşılaştırıp onaylar.
6. Mesajlar ve koordinatör notları; belge isteği.
7. Koordinatör → `243302013` kartında GANO girer → uyarı; `233302039` kartında mezuniyet, `233302020` kartında sertifika kararını dayanağıyla kaydeder.
8. Koordinatör → **Yönerge kuralları**: yeni sürüm, taslakta dene, yürürlüğe koy. **İçeri aktar (CSV)**: dene, sonra yaz.
9. `bolum.bilgisayar` → her şeyi görür, hiçbir şeyi değiştiremez; **İşlem kaydı**.

## Testler

```bash
pnpm --filter @cap/rules test    # 135 birim testi, %100 kapsam
pnpm --filter @cap/api test      # 43 entegrasyon testi: 17 akış + 18 sızma + 8 giriş/şifre/kilit (cap_takip_test veritabanı)
pnpm e2e                         # Playwright: akış, ekranlar, mobil, arayüz taraması; altyapı + api + web çalışıyor olmalı

# Aynı uçtan uca testler Docker kurulumuna karşı da koşar (veriyi sıfırlayıp):
docker compose down -v && docker compose up -d
cd e2e && MAILPIT_URL=http://localhost:8025 npx playwright test --project=flow --project=mobile --project=tarama
node docs/taslak/build.cjs tasarim   # tasarım dokümanını (HTML + PDF) şemadan yeniden üretir
```

Uçtan uca test her koşudan önce veritabanını seed durumuna döndürür ve Mailpit'teki gerçek davet e-postasıyla şifre belirler. Playwright tarayıcısı ilk seferde `pnpm --filter @cap/e2e exec playwright install chromium` ile kurulur.

## Gerçek ve sentetik veri

Müfredat (118 ders) Bologna ders paketinden, ÇAP ders listesi şablonları (EEM 135 AKTS, Makine 171 AKTS) bölüm sitesindeki protokollerden alınmıştır. Yan dal ders listesi şablonu temsilîdir. Öğrenciler, personel, notlar ve belgeler sentetiktir. Ayrıntı: KARARLAR K-16.
