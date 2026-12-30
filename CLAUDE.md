# sflife.com.tr deposu

Kodun tek kaynağı bu deponun `main` dalıdır. İşe `git pull --ff-only` ile başlanır; değişiklik `main`e gönderilmeden iş bitmiş sayılmaz. `main`e her push siteyi kendiliğinden yayınlar (Cloudflare Workers Builds).

**Depo herkese açık:** okul, öğretmen, öğrenci, veli verisi, anahtar ya da şifre KONMAZ.

## Adresler
- `src/index.js`: kök adreste kişisel site (`public/site/`, İngilizce; kişi, proje, etkinlik ya da okul adı konmaz) ve `/crrhdoc/` sunulur; diğer adresler ana sayfaya döner. `public/site/*.html` ve `site.css` yereldeki `SFLIFE/MARKA/uret.py` + `yayin.py` ile üretilir.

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

## Oyun indirme sayfası (`public/oyun/`)
- `/oyun/` adresine siteden bağlantı verilmez, arama motorlarına kapalıdır. Kaynak kod: `oyun/` (Android, Java, kütüphanesiz, minSdk 18). Aile fotoğrafı KONMAZ; yalnız çizimler.
- Figürler `oyun/app/src/main/assets/` içinde; menü `liste.json`'dan gelir. Kayıtlı sahneler dosya adını kullanır: var olan dosyanın adı değiştirilmez, silinmez. Kişi duruşları `oyun/kukla/kukla.py`, kedi ve köpekler `oyun/hayvan/hayvan.py` (tanımlar `liste.py`; `pip install bpy scikit-image pillow`) ile üretilir, `oyun/hayvan/yerlestir.py` ile oyuna konur.
- Yeni sürüm: `oyun/app/build.gradle.kts` içinde `versionCode` ve `versionName` artar; `IMZA_KLASORU=<anahtar klasörü> ANDROID_HOME=... ./gradlew :app:testReleaseUnitTest :app:assembleRelease`; çıkan APK `public/oyun/oyun.apk` olur; `surum.json` içinde `kod` (= `versionCode`), `ad`, `sha256`, `yeni` güncellenir. Oyun açılışta `surum.json`'a bakıp güncelleme önerir.
- İmza anahtarı (`oyun.jks`, `imza.properties`) depoya girmez, kullanıcıdadır. Başka anahtarla imzalanan sürüm güncelleme olarak kurulmaz.
