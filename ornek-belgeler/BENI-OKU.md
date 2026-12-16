# Örnek belgeler (elle test için)

Sentetik belgeler; resmî değildir. Her klasör bir öğrenci numarası. Klasördeki `BENI-OKU.txt`, her dosyanın sistemde hangi **Belge türü** ve **Dönem** ile yükleneceğini yazar.

| Dosya | Belge türü | Dönem |
|---|---|---|
| `01-kabul-ve-ders-protokolu.pdf` | Kabul ve Ders Protokolü (imzalı) | — |
| `02-ders-kayit-formu-<dönem>.pdf` | Ders kayıt formu (imzalı) | dosya adındaki dönem |
| `03-cap-not-belgesi-<dönem>.pdf` | ÇAP / YDP not belgesi (transkript) | dosya adındaki dönem |
| `04-anadal-transkripti-<dönem>.pdf` | Ana dal transkripti | dosya adındaki dönem |
| `05-ozel-sartli-muafiyet-formu.pdf` | Özel şartlı ders muafiyeti formu | — |
| `koordinator-yukler/yk-karari-*.pdf` | Yönetim kurulu yazısı (yalnız koordinatör) | — |

`_hatali-dosyalar/`: dosya denetimini denemek için bilerek bozuk ya da tehlikeli dosyalar (açıklaması içindeki BENI-OKU.txt'de).

Yeni eklediğin öğrenci için (depo kökünden; program EEM, MAK ya da YANDAL):

```
apps/api/node_modules/.bin/tsx ornek-belgeler/uret.ts 263302777 "Ad Soyad" EEM
```

Hepsini yeniden üretmek için argümansız çalıştır.
