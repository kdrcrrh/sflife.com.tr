// sflife.com.tr: kişisel site (public/site) ve CRRH-DOC belge uygulaması (public/crrhdoc),
// bağlantısı verilmeyen oyun indirme sayfası (public/oyun).
// Diğer bütün adresler ana sayfaya döner.
const SAYFA = /^\/(classroom|global|studio|lab|about)(\.html)?$/;
const ACIK = /^\/(site\/|crrhdoc\/|oyun\/|yazi\/|(simge\.svg|robots\.txt|sitemap\.xml)$)/;

export default {
  async fetch(istek, env) {
    const u = new URL(istek.url);
    const sun = (yol) => env.ASSETS.fetch(new Request(new URL(yol, u), istek));
    if (u.pathname === '/' || u.pathname === '/index.html') return sun('/site/');
    const s = u.pathname.match(SAYFA);
    if (s) return sun('/site/' + s[1]);
    if (u.pathname === '/crrhdoc') return Response.redirect(u.origin + '/crrhdoc/', 301);
    if (u.pathname === '/oyun') return Response.redirect(u.origin + '/oyun/', 301);
    if (ACIK.test(u.pathname)) return env.ASSETS.fetch(istek);
    return Response.redirect(u.origin + '/', 302);
  },
};
