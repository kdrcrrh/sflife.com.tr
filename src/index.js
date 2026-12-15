// sflife.com.tr/cht → Cerrah Hoca Takipte
// CHT'nin tek kaynağı kdrcrrh/cht deposudur (GitHub Pages). Buradan aynı dosyalar sunulur:
// o depoya yapılan her güncelleme iki adreste birden görünür.
const KAYNAK = 'https://kdrcrrh.github.io';
const ILETILEN = ['accept', 'if-none-match', 'if-modified-since', 'range'];

export default {
  async fetch(istek, env) {
    const adres = new URL(istek.url);

    if (adres.pathname === '/cht') {
      adres.pathname = '/cht/';
      return Response.redirect(adres.href, 301);
    }
    if (!adres.pathname.startsWith('/cht/')) return env.ASSETS.fetch(istek);
    if (istek.method !== 'GET' && istek.method !== 'HEAD') {
      return new Response('Bu adres yalnız okunabilir.', { status: 405, headers: { allow: 'GET, HEAD' } });
    }

    // Çerez, IP gibi ziyaretçi bilgileri kaynağa gönderilmez.
    const basliklar = new Headers();
    for (const ad of ILETILEN) {
      const deger = istek.headers.get(ad);
      if (deger) basliklar.set(ad, deger);
    }

    let yanit;
    try {
      yanit = await fetch(KAYNAK + adres.pathname + adres.search, {
        method: istek.method,
        headers: basliklar,
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
      });
    } catch (hata) {
      console.error(JSON.stringify({ olay: 'cht-kaynak-hatasi', yol: adres.pathname, hata: String(hata) }));
      return ulasilamadi();
    }
    if (yanit.status >= 500) {
      console.error(JSON.stringify({ olay: 'cht-kaynak-hatasi', yol: adres.pathname, durum: yanit.status }));
      return ulasilamadi();
    }

    const sonuc = new Response(yanit.body, yanit);
    const hedef = sonuc.headers.get('location');
    if (hedef) {
      const yeni = new URL(hedef, KAYNAK + adres.pathname);
      if (yeni.host === new URL(KAYNAK).host) sonuc.headers.set('location', yeni.pathname + yeni.search);
    }
    // CHT arama sonuçlarına girmez.
    sonuc.headers.set('x-robots-tag', 'noindex, nofollow');
    // Ana sitedeki güvenlik başlıkları CHT'de de olsun: başka sitenin çerçevesine konamaz, tür tahmini yapılmaz.
    // (Tam içerik politikası Google girişini bozacağı için yalnız çerçeve kuralı var.)
    sonuc.headers.set('x-frame-options', 'DENY');
    sonuc.headers.set('content-security-policy', "frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
    sonuc.headers.set('x-content-type-options', 'nosniff');
    sonuc.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
    sonuc.headers.set('permissions-policy', 'microphone=(), geolocation=()');
    return sonuc;
  },
};

function ulasilamadi() {
  return new Response(
    `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>CHT şu an açılamadı</title>
<body style="margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;padding:24px;background:#17122B;color:#F4F1FF;font:18px/1.5 system-ui,sans-serif">
<h1 style="font-size:1.6rem;margin:0 0 8px">CHT şu an açılamadı</h1>
<p style="margin:0 0 20px">Birkaç saniye sonra yeniden dene.</p>
<p><a href="" style="color:#C6F432">Yeniden dene</a></p>`,
    { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '30', 'x-robots-tag': 'noindex, nofollow' } },
  );
}
