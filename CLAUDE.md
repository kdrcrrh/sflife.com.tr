# sflife.com.tr deposu

Kodun tek kaynağı bu deponun `main` dalıdır. İşe `git pull --ff-only` ile başlanır; değişiklik `main`e gönderilmeden iş bitmiş sayılmaz. `main`e her push siteyi kendiliğinden yayınlar (Cloudflare Workers Builds).

**Depo herkese açık:** okul, öğretmen, öğrenci, veli verisi, anahtar ya da şifre KONMAZ.

## Adresler
- `src/index.js`: yalnız `/crrhdoc/` (ve onun yazı tipleri, simgesi) sunulur; diğer bütün adresler https://scafl.com.tr/ adresine yönlenir. `public/` içindeki eski sayfalar sunulmaz.

## CRRH-DOC (üyeliksiz okul belgesi uygulaması)
- `public/crrhdoc/`: `belge.js` şablonlar ve Word/PDF, `uygulama.js` ekranlar ve form, `pdf.js` PDF ve indirme, `stil.css` görünüm ve renk paletleri. Derleme yok.
- Yeni şablon: `belge.js` içindeki `BELGELER` listesine eklenir. Alan türleri ve yazıyla kurulan düzen (`y`) dosyanın içinde anlatılır.
- Okul adı, imzacı ve belgeyi oluşturan `KURUM` nesnesinden gelir (açılışta sorulur; yatay olmayan her belgede ikisi de yer alır, bkz. `tamamla`); şablona sabit okul adı, kişi adı ya da logo yazılmaz.
- Dosya değişince `index.html` içindeki `?v=` sayısı artırılır.
- Sayfanın güvenlik kuralı (`public/_headers`) satır içi betik ve stile, dış adresten yazı tipine izin vermez.
- Yerelde deneme: `npm install`, `npm run dev`, `/crrhdoc/`.

## Android (`android/`)
- Uygulama canlı `/crrhdoc/` sayfasını gösterir: web değişikliği için yeni APK gerekmez.
- APK yalnız `android/` değişince: `android/app/build.gradle.kts` içinde `versionCode` ve `versionName` artırılır, commit başlığına `[apk]` yazılır (ya da Actions -> APK -> Run workflow). Bulutta Android araçları kurulmaz, derlemeyi Actions yapar.
- İmza anahtarı depoya girmez: GitHub sırları `CRRHDOC_JKS_BASE64`, `CRRHDOC_SIFRE`. Sırlar yoksa yalnız deneme APK'sı çıkar.
