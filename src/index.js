// 25.12.2026: SFLife ve CHT kapandı; bütün adresler okulun yeni ana sayfasına gider.
// (Eski sayfalar public/ içinde durur, sunulmaz. Eski kod: SORU-TAKIP/yedek, 25.12.2026.)
// Tarayıcı yönlendirmeyi yalnız bir saat aklında tutar; gerekirse geri alınabilir.
const YENI = 'https://scafl.com.tr/';

export default {
  fetch() {
    return new Response(null, {
      status: 301,
      headers: { location: YENI, 'cache-control': 'public, max-age=3600', 'strict-transport-security': 'max-age=31536000' },
    });
  },
};
