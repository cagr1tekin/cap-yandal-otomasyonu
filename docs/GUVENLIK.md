# Güvenlik: yapılan testler ve alınan önlemler

Çerçeve e-postası: "Sistemde uygun sızma testlerinin yapılmış ve gerekli güvenlik önlemlerinin alınmış olması gereklidir. Bu testleri yalnızca kendi geliştirdiğiniz uygulama üzerinde ve kendi test ortamınızda yapın."

- Bütün testler **yalnızca bu uygulamanın yerel ortamında** (Docker'daki PostgreSQL, Redis ve Mailpit; `docker compose` ile kurulan tam sistem) çalıştırıldı. Başka bir sisteme istek atılmadı.
- Sistemdeki bütün öğrenci ve personel verisi **sentetiktir** (`packages/seed-data`). Okul e-postaları `@ogrenci.selcuk.test` gibi var olmayan bir alan adındadır; e-postalar dışarı çıkmaz, yerel Mailpit'te kalır.
- Güncelleme (2026-12-16): Keycloak ekim ayında kaldırıldı (ücretsiz barındırmaya sığmadı); giriş artık uygulamanın kendisindedir. Bu belge güncel durumu anlatır.

## Testler

Sızma testleri otomatiktir ve her koşuda tekrarlanır:

| Dosya | Ne dener | Test |
|---|---|---|
| `apps/api/test/security.spec.ts` | Yetki, IDOR, enjeksiyon, dosya, silinmezlik, başlıklar (gerçek HTTP istekleriyle, `cap_takip_test` veritabanında) | 18 |
| `apps/api/test/login.spec.ts` | Giriş, belirteç sahteciliği, şifre politikası, hesap kilidi, şifre belirleme bağlantısı | 8 |
| `apps/api/test/flow.spec.ts` | Onay akışı, kilit, iptal, kural sürümleme, işlem kaydının değiştirilemezliği | 17 |
| `e2e/tarama.spec.ts` | Tarayıcıdan: üç rolün bütün sayfaları (ham kod, İngilizce ileti, hata ekranı), yetkisiz sayfada "Erişim yok", çıkışta CSRF | 4 |
| `e2e/flow.spec.ts`, `mobile.spec.ts` | Üç rolün uçtan uca akışı, mobil görünüm | 11 |

| Saldırı / zayıflık | Test | Beklenen ve alınan sonuç |
|---|---|---|
| Kimliksiz erişim, sahte belirteç | Belirteçsiz istek, `Basic` kimlik, başka anahtarla imzalanmış ya da `alg: none` belirteç | 401 |
| Pasif hesap | Koordinatörün pasife aldığı hesapla giriş ve istek | 403 |
| Kaba kuvvet (şifre deneme) | Aynı kullanıcı adıyla art arda 5 hatalı giriş | 5. denemede hesap 15 dakika kilitlenir (429); doğru şifre de kabul edilmez; işlem kaydına "Hesap kilitlendi" düşer. Olmayan kullanıcı adı da aynı biçimde kilitlenir, böylece hesabın varlığı anlaşılmaz |
| Kullanıcı adı taraması | Yanlış şifre ile olmayan kullanıcı; şifre yenileme isteği | Aynı ileti, aynı süre (sahte özetle karşılaştırma) |
| Zayıf ve yaygın şifre | `kucukharf2026`, `Galatasaray1905`, `Qwerty12345`, kullanıcı adını içeren, `Abcdef123456` | 400, Türkçe gerekçeyle; bağlantı harcanmaz |
| IDOR (başkasının kaydı) | Öğrenci başka öğrencinin kartına, belgesine, mesajına, notlarına, geçmişine istek atar | 404: kaydın varlığı bile sızdırılmaz |
| IDOR (kimlik karıştırma) | Kendi numarasıyla başka öğrencinin kayıt kimliğini kullanma | 404 / 422 |
| Toplu veri sızıntısı | Öğrenci bütün öğrencilerin kural kontrol özetini (`/checks`), kural sürümlerini, aktarım listesini ister | 403 (bu sınavda bulunup kapatıldı: önceden `/checks` öğrenciye açıktı) |
| Dikey yetki yükseltme | Öğrenci koordinatör uç noktalarını çağırır (onay, GANO, karar, katalog, kural, hesap, aktarım) | 403 |
| Salt okunur rol | Bölüm başkanı veri değiştiren her uç noktayı dener | 403 |
| Yetkisiz sayfa (arayüz) | Öğrenci adres çubuğuna `/denetim`, `/kullanicilar`, `/kurallar` yazar | Ham hata değil, "Erişim yok" ekranı |
| CSRF | Başka bir kökenden çıkış (`/api/cikis`) isteği | 403; çıkış yalnız POST ve kendi kökeninden |
| Toplu atama (mass assignment) | İsteğe `status`, `source`, `track` gibi fazladan alan eklemek | Alanlar yok sayılır; öğrencinin kaydı "onay bekliyor" ve kaynağı öğrenci olarak başlar |
| SQL ve yol enjeksiyonu | Aramada `' OR '1'='1` ve `DROP TABLE`, yolda `../` ve `..%2F` | Sorgular parametreli, tablo yerinde; biçim denetimi 400 / 404 |
| XSS | Mesaja `<script>` ve `onerror` yüklü metin | Düz metin saklanır, JSON döner; ön yüz kaçışlar |
| Dosya türü sahteciliği | `.png` uzantılı HTML | Tür içerikten (sihirli bayt) belirlenir, reddedilir |
| Zararlı / bozuk dosya | EICAR imzası, Launch eylemi ya da JavaScript içeren PDF, şifreli PDF, kesik dosya | Reddedilir |
| Dosya adı ve yol | `../../../etc/passwd.pdf` adlı dosya | Ad `passwd.pdf` olarak temizlenir; dosya rastgele adla, depo kökünün içinde saklanır |
| Boyut | Ayardaki sınırın ya da izin verilen türlerin dışındaki dosya | 400 |
| Belge sunumu | İndirilen belgenin yanıt başlıkları | Türü sabit, `nosniff`, `Content-Security-Policy: default-src 'none'`, `no-store` |
| Kötüye kullanım | Dakikada 20'den fazla yükleme | 429 |
| Veri silme | `DELETE` istekleri; tablolarda veritabanından doğrudan `DELETE` | Uç nokta yok (404); tetikleyici reddeder |
| İşlem kaydının değiştirilmesi | Veritabanında işlem kaydını değiştirme ve silme | Tetikleyici reddeder |
| Ayrıntılı hata sızıntısı | Beklenmeyen sunucu hatası | API yalnız "Sunucu hatası" döner (yığın günlükte kalır); web Türkçe genel ileti ve hata kodu gösterir |
| Güvenlik başlıkları | Üretim uygulamasının yanıtları | helmet başlıkları açık |

## Önlemler

**Kimlik ve oturum**
- Kendi kendine kayıt yok; hesabı koordinatör açar. Kullanıcı şifresini 72 saatlik, tek kullanımlık bağlantıyla kendisi belirler; veritabanında bağlantının kendisi değil SHA-256 özeti durur.
- Şifreler scrypt ile tuzlanarak saklanır; karşılaştırma sabit sürelidir.
- Şifre politikası (sunucuda, `apps/api/src/auth/password-policy.ts`): en az 10 karakter; büyük harf, küçük harf ve rakam; kullanıcı adını içeremez; yaygın şifre listesi (sızıntı listelerinin en sıkları ve `selcuk`, `galatasaray`, `sifre` gibi Türkçe karşılıklar) ve ardışık diziler reddedilir.
- Hesap kilidi: art arda 5 hatalı girişte 15 dakika (sayaç Redis’te; Redis yoksa veritabanında); şifre yenileyince kilit açılır. Ayrıca giriş ucunda hesap başına dakikada 20 istek sınırı.
- API, kendi anahtarıyla (HS256) imzalanmış, yayıncı ve hedef kitlesi doğru belirteci kabul eder. Rol ve etkinlik her istekte veritabanından okunur; belirteçteki iddiaya güvenilmez.
- Oturum en çok 8 saat; çerez `httpOnly`, `SameSite=Lax`.

**Yetki (hepsi sunucuda)**
- Her istek: kimlik → hesap etkin mi → rol (`@Roles`) → kapsam. Öğrenci için her sorgu kendi öğrenci numarasıyla sınırlanır; başkasının kaydı 404 döner.
- Bölüm başkanı için okuma dışındaki her istek genel koruyucuda reddedilir (tek tek uç noktaya bırakılmaz).
- Web'deki menü gizleme yalnız kolaylıktır; sayfa adresini bilen yetkisiz kullanıcı API'den 403 alır ve "Erişim yok" ekranına yönlendirilir.
- Onaylanmış kayıt kilitlidir; düzeltme yalnız koordinatörde ve gerekçelidir.

**CSRF**
- API kimliği çerezle değil `Authorization: Bearer` başlığıyla alır; tarayıcı bu başlığı kendiliğinden eklemediği için başka bir site API'ye kullanıcı adına istek attıramaz. Ayrıca CORS yalnız web kökenine açıktır.
- Web'de durum değiştiren işlemler Next.js sunucu eylemleriyle yapılır; Next.js her sunucu eyleminde `Origin` ile `Host` başlığını karşılaştırır, başka kökenden geleni reddeder.
- Çıkış (`/api/cikis`) yalnız POST ile ve yalnız kendi kökenimizden kabul edilir; GET çıkış yapmaz. Giriş formunda next-auth'un kendi CSRF belirteci vardır.

**Girdi**
- Bütün istek gövdeleri Zod şemalarıyla doğrulanır; tanımsız alanlar atılır; doğrulama iletileri Türkçedir. Prisma parametreli sorgu kullanır, ham SQL yok.
- Ders yalnız katalogdan seçilir; serbest metin kabul edilmez.

**Dosya**
- İzin verilen türler ayarlardan (varsayılan PDF, JPEG, PNG), boyut ayarlardan (varsayılan 10 MB, sabit üst sınır 20 MB).
- Tür sihirli baytlardan belirlenir; PDF'te etkin içerik ve şifreleme, bütün türlerde kesik dosya ve EICAR denetlenir. SHA-256 özeti saklanır.
- Dosya rastgele adla, web kökünün dışında saklanır; belgeye yalnız sahibi öğrenci ve personel erişir.

**Veri bütünlüğü**
- Bütün tablolarda silmeyi reddeden tetikleyici; işlem kaydı ve mesajlar değiştirilemez.
- Her yazma işlemi işlem kaydına kim, rol, ne zaman, eski ve yeni değerle yazılır; bölüm başkanı görür.

**Hata ve bilgi sızıntısı**
- API beklenmeyen hatada yalnız genel ileti döner; ayrıntı sunucu günlüğündedir. Günlükte `Authorization` ve çerez başlıkları gizlenir.
- Web hata ekranı Türkçe genel ileti ve günlükle eşleştirmek için hata kodu gösterir. Üretimde API belgesi (Swagger) kapalıdır.

**Taşıma ve tarayıcı**
- API: helmet, yalnız web kökenine CORS, kullanıcı başına oran sınırı (dakikada 300; yükleme 20, mesaj 30, giriş 20).
- Web: `Content-Security-Policy` (betik, form ve bağlantı yalnız kendi kökeni), `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`.
- Docker imajlarında süreçler root değil `node` kullanıcısıyla çalışır; veritabanı ve Redis dışarıya port açmaz.

## Kapsam dışı ve üretim için yapılacaklar

- Yerel Docker kurulumu HTTP'dir; canlı ortamda (Vercel) TLS barındırma tarafından sağlanır. Kendi sunucuda TLS, HSTS ve güvenli çerez bayrağı açılmalı.
- `docker-compose.yml`'deki gizli değerler yalnız yerel deneme içindir; gerçek kurulumda `.env` ya da sır yöneticisinden gelmeli.
- Gerçek bir virüs tarayıcısı (ör. ClamAV) yerine yalnızca yapısal denetim ve EICAR imzası vardır.
- Yedekleme ve kişisel veri saklama süresi (KVKK) kurumla belirlenmeli.
