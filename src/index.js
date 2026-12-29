// 25.12.2026: SFLife ve CHT kapandı; adresler okulun yeni ana sayfasına gider.
// Tek istisna /crrhdoc/: CRRH-DOC belge uygulaması (public/crrhdoc) ve kullandığı yazı tipleri, simge.
// (Eski sayfalar public/ içinde durur, sunulmaz.)
// Tarayıcı yönlendirmeyi yalnız bir saat aklında tutar; gerekirse geri alınabilir.
const YENI = 'https://scafl.com.tr/';
const ACIK = /^\/(crrhdoc\/|yazi\/|simge\.svg$)/;

export default {
  async fetch(istek, env) {
    const u = new URL(istek.url);
    if (u.pathname === '/crrhdoc') return Response.redirect(u.origin + '/crrhdoc/', 301);
    if (ACIK.test(u.pathname)) return env.ASSETS.fetch(istek);
    return new Response(null, {
      status: 301,
      headers: { location: YENI, 'cache-control': 'public, max-age=3600', 'strict-transport-security': 'max-age=31536000' },
    });
  },
};
