# Final rehberi: test, sunum ve komisyon soruları

Final: **17 Aralık 2026 Perşembe 10.00, 407 no.lu oda, ÇAP Komisyonu.** Bu belge danışmanın ara sınav geri bildirimindeki 9 maddeyi sistemde nerede gösterebileceğini, nasıl test edeceğini ve kodda nerede durduğunu sırayla verir.

Deneme hesapları README'dedir: `koord.bilgisayar` (koordinatör), `bolum.bilgisayar` (bölüm başkanı), öğrenci numaraları (ör. `253302009`). Şifre: yerelde ve Docker'da `packages/seed-data/src/users.ts` içindeki `DEV_PASSWORD`; canlıda teslim e-postasındaki şifre.

## 0. Sunum sabahı kontrol listesi

- [ ] Canlı site açılıyor mu: https://cap-yandal-otomasyonu.vercel.app (Render uykudaysa ilk giriş ~1 dk sürebilir; sunumdan 10 dk önce bir kez giriş yapın).
- [ ] Üç hesapla canlıda giriş deneyin.
- [ ] Docker yedeği hazır: `docker compose up -d` → http://localhost:3000 (internet gitse de sunum yapılabilir).
- [ ] Sunumdan önceki gece ve sabah depoya push etmeyin: canlıya otomatik dağıtım yapılır ("son anda değişiklikle bozulmamalı").

## 1. Çerçeveye uyum

| Ne göstereceksiniz | Nasıl |
|---|---|
| Başvuru/seçim yok, kabul edilmiş öğrenci takibi | Koordinatör → Öğrenciler → "Kabul edilen öğrenciyi ekle". Başvuru ekranı yoktur |
| Bölüm başkanı hiçbir şeyi değiştiremez | `bolum.bilgisayar` ile giriş: kartlarda düzenleme düğmesi yok; API her yazma isteğini 403 ile reddeder |
| Öğrenci yalnız kendi bilgisini görür | Öğrenci olarak adres çubuğuna `/ogrenciler/243302013` (başka öğrenci) yazın → "Sayfa bulunamadı"; `/denetim` → "Erişim yok" |

Kod: `apps/api/src/auth/auth.ts` (genel koruyucu, bölüm başkanı okuma dışını reddeder), `apps/api/src/auth/access.service.ts` (öğrenci kapsamı, başkasının kaydı 404).

## 2. Yönerge kuralları (sürümleme)

Sunumda gösterilecek akış (danışmanın önerisi):
1. Koordinatör → **Yönerge kuralları**: etkin sürüm, her kuralın **dayanağı (yönerge maddesi)** ve değeri görünür.
2. "Yeni sürüm (etkin setten türetilir)": bir değeri değiştirin (ör. GANO alt sınırı), yürürlük tarihi ve not girin → **Taslak oluştur**.
3. Taslakta **Deneme çalıştır**: hangi öğrencinin sonucunun değişeceği kaydetmeden görünür ("Şimdiki" / "Yeni sürümle").
4. **Etkinleştir** → eski sürüm "emekli" olur, silinmez; eski sürümle yapılmış kontroller eski değerle kalır ("N kontrol bu sürümle yapıldı").
5. **Kural kontrolü ve kararlar** → "Tüm öğrencileri şimdi kontrol et" → yeni değerle uyarılar üretilir, öğrenciye ve koordinatöre bildirim gider.
6. **İşlem kaydı**: "Kural sürümü oluşturuldu", "etkinleştirildi" satırları.

Kod: kural motoru `packages/rules` (saf TypeScript, 135 test); sürümler `RuleSet` / `RuleDefinition` (madde `article` alanında); kontrol sonucu `RuleCheck` (kullanılan sürümle birlikte değiştirilemez saklanır): `apps/api/src/rules/`.

Komisyon sorarsa: "Sayısal değer koda gömülü değil, veritabanındaki sürümlü kural setinde. Eski kontrol yeni değerle yeniden yazılmaz, çünkü her `RuleCheck` hangi sürümle yapıldığını saklar." Yönergeyle protokol arasında gördüğümüz çelişkiler `docs/KARARLAR.md` sonundaki listededir; danışmana bildirildiğini söyleyin.

## 3. Ders takibi ve protokol

`253302009` kartı → **Dersler** sekmesi: protokol ders listesi, seçmeli yuvalar, dipnot muafiyetleri, her denemenin ayrı satırı (tekrar alınan ders için `243302013`), tamamlanan / kalan ders ve AKTS özeti. Koordinatör: "Şablondaki eksik dersleri ekle", gerekçeli ders ekleme/çıkarma, muaf tutma. **Ders kataloğu** ve **Ders listesi şablonları** ekranları.

Kod: `apps/api/src/curriculum/` (`progress.ts` özet hesabı), modeller `PlanItem`, `CourseAttempt`.

## 4. Onay mantığı ve kayıtlar

- Öğrencinin girdiği kayıt **Onay bekliyor** → koordinatör **Onay bekleyenler** ekranında onaylar (kilitlenir) ya da **gerekçeyle reddeder**. Onaylı kayıt yalnız koordinatörce gerekçeli düzeltilir ya da **iptal** edilir; hiçbir kayıt silinmez (veritabanında silmeyi reddeden tetikleyici).
- **İşlem kaydı**: kim, ne zaman, ne yaptı, eski ve yeni değer, gerekçe. Değiştirilemez (tetikleyici). Bölüm başkanı görür.
- Geriye dönük giriş: öğrenci kartında koordinatör geçmiş dönem dersini girer ("Geriye dönük giriş" kaynağıyla).
- **İçeri aktar (CSV)**: önce "dene" (satır satır sonuç), sonra "yaz".

Test: öğrenci olarak ders girin → koordinatörle reddedin (gerekçe zorunlu) → öğrenci düzeltip yeniden göndersin → onaylayın → işlem kaydında üç satırı görün.

## 5. Belge ve mesajlaşma

- Belge sürümü: aynı türden yeni belge önceki sürümü "yerine geçer"; eskisi arşivde kalır.
- Ek belge isteği: koordinatör kartta belge ister; öğrencinin görevlerine düşer.
- Dönem sonu: **ÇAP/YDP not belgesi yüklenmeden not gönderilemez** (deneyin: önce belgesiz gönderin).
- Dosya denetimi: `.png` uzantılı metin dosyası ya da 10 MB üstü dosya yükleyin → Türkçe ret iletisi.
- Mesajlar kalıcıdır (silinmez), dosya eki alır, karşı tarafa bildirim gider (üstteki BİLDİRİMLER; e-postalar Docker.da http://localhost:8025 Mailpit.te görünür).

Kod: `apps/api/src/documents/file-guard.ts` (sihirli bayt, EICAR, PDF'te JavaScript/Launch), `apps/api/src/messages/`.

## 6. Kararlar ve uyarılar

- `233302020` kartı: sertifika koşulları sağlanıyor uyarısı → koordinatör kararı dayanağıyla kaydeder. Sistem uyarır, **karar koordinatördedir**.
- `243303014` GANO uyarısı, `243302015` kural dışı (ikinci düşüş).
- Form çıktıları: koordinatör kartta "Protokol formunu yazdır"; öğrenci Dersler sekmesinde "Formu doldurulmuş olarak yazdır" (FORM01 ders kayıt formu, `/yazdir/ders-kayit/<no>`).

## 7. Güvenlik (sunumda anlatılacak)

Ayrıntı ve test listesi: `docs/GUVENLIK.md`. Canlı gösterilebilecekler:
1. **Hesap kilidi**: giriş ekranında `bolum.bilgisayar` için 5 kez yanlış şifre → "Hesap geçici olarak kilitlendi" (15 dk). İşlem kaydında "Hesap kilitlendi". (Sunumda bunu kullanacağınız hesapta yapmayın ya da Docker'da gösterin.)
2. **Güçlü şifre**: yeni öğrenci ekleyip şifre belirleme bağlantısında `Galatasaray1905` deneyin → reddedilir.
3. **Erişim yok**: öğrenciyle `/kullanicilar`.
4. **IDOR**: öğrenciyle başka öğrencinin numarası → bulunamadı (varlığı bile sızmaz).
5. Otomatik sızma testleri: `pnpm --filter @cap/api test` (43 test yeşil).

Final hazırlığında bulunup kapatılan açık (anlatmaya değer): öğrenci, `GET /api/v1/checks` ile bütün öğrencilerin kural kontrol özetini görebiliyordu; uç nokta personele kısıtlandı ve sızma testi eklendi.

CSRF sorusu gelirse: API çerez değil Bearer başlık kullanır (tarayıcı kendiliğinden eklemez); web'deki işlemler Next.js sunucu eylemleri (Origin denetimi); çıkış yalnız POST ve köken denetimli.

## 8. Tasarım ve arayüz

Lacivert `#1C458B` + sarı `#FFC90D`, Montserrat (selcuk.edu.tr'den ölçüldü). Otomatik tarama (`e2e/tarama.spec.ts`) üç rolün bütün sayfalarında ham kod, İngilizce ileti, `undefined` ve hata ekranı arar; temiz. Doğrulama iletileri Türkçe (`packages/contracts/src/zod-tr.ts`). Mobil görünüm: tarayıcıyı daraltın ya da telefondan açın.

## 9. Dokümantasyon ve teslim

- README: kurulum, **Docker ile çalıştırma**, hesaplar, gösterim akışı, testler.
- Tasarım açıklaması: `docs/TEKNIK-DOKUMAN.md` §20 (güncel mimari, Docker), §19 (modüller, veri modeli), `docs/GUVENLIK.md` (testler ve önlemler).
- Docker temiz ortam testi yapıldı: `docker compose down -v && docker compose up --build -d` → göçler + deneme verisi + uçtan uca testlerin hepsi geçti.
- Teslim e-postasında doldurulmamış şablon alanı bırakmayın; test hesaplarını canlıda bir kez deneyin.

## Komisyonun sorabileceği sorular

| Soru | Kısa yanıt |
|---|---|
| Neden Next.js + NestJS? | Ayrı API, yetkiyi sunucuda tek yerde toplar; web yalnız gösterim. Tip güvenliği için ikisi de TypeScript; ortak şemalar `packages/contracts`'ta |
| Kayıt neden silinmiyor? | Denetlenebilirlik: yanlış kayıt gerekçeyle iptal edilir; veritabanı tetikleyicisi silmeyi reddeder |
| Kural değeri değişince eski kontroller ne olur? | Değişmez; her kontrol kendi sürümüyle saklanır. Yeni değer yeni kontrollere uygulanır |
| Yetki nerede denetleniyor? | API'de: kimlik → hesap etkin mi → rol → öğrenci kapsamı. Arayüzdeki gizleme yalnız kolaylık |
| Şifreler nasıl saklanıyor? | scrypt + rastgele tuz; sabit süreli karşılaştırma; şifre belirleme bağlantısının da yalnız özeti saklanır |
| Dosya güvenliği? | Tür içerikten (sihirli bayt), boyut ayardan, PDF'te etkin içerik ve şifreleme denetimi, EICAR, rastgele dosya adı |
| Docker'da ne var? | Tek Dockerfile, iki imaj (api, web); compose ile PostgreSQL, Redis, Mailpit; ilk açılışta göç + sentetik veri; root olmayan kullanıcı, sağlık denetimi |
| Yapay zekâ kullandınız mı? | Danışman serbest bıraktı; kararlar `docs/KARARLAR.md`'de kaynağıyla; kodu ve kararları açıklayabilirsiniz |
