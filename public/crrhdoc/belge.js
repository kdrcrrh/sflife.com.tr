// CRRH-DOC belge motoru: şablonlar parçalara (paragraf, tablo) çevrilir; Word'ü ve PDF'i aynı parçalar çizer. Her şey cihazda hazırlanır.
var CRRH = (function () {
  var TARIH = '…… / …… / 20……', SAAT = '…… : …… – …… : ……', GEN = 17;
  var KURUM = { okul: '', yetkili: '', unvan: 'Okul Müdürü', olusturan: '', gorev: 'Öğretmen' };   // açılışta kullanıcı yazar
  function mudurluk() { var o = KURUM.okul.trim().toLocaleUpperCase('tr'); return /MÜDÜRLÜĞÜ$/.test(o) ? o : o + ' MÜDÜRLÜĞÜ'; }
  function unvanli(m) { return String(m).replace('Okul Müdürü', KURUM.unvan); }
  function tarihYaz(g) { return g ? g.split('-').reverse().join('.') : TARIH; }
  function secenek(liste, secili, diger) {   // ☒ seçilen, ☐ seçilmeyen
    secili = secili || [];
    return liste.map(function (x) { return (secili.indexOf(x) !== -1 ? '☒ ' : '☐ ') + x; }).join('   ') + '   ' + (diger ? '☒ Diğer: ' + diger : '☐ Diğer: ……………');
  }
  function saat(v) { return v.saat1 || v.saat2 ? (v.saat1 || '…… : ……') + ' – ' + (v.saat2 || '…… : ……') : SAAT; }
  function sinifNo(v) { var o = v.ogrenci || {}; return [o.sinif, o.no].filter(Boolean).join(' / '); }

  // ─────────── PARÇALAR ───────────
  function Belge() {
    var l = [], B = {
      parcalar: l,
      p: function (m, o) { l.push(Object.assign({ m: m || '' }, o)); },
      bosluk: function (pt) { l.push({ m: '', bosluk: pt || 6 }); },
      tablo: function (en, satirlar, cizgi) { l.push({ en: en, satirlar: satirlar, cizgi: cizgi !== false }); },
      antet: function (ad) {
        B.tablo([GEN], [{ h: 1.3, c: [{ m: 'T.C.\n' + mudurluk(), b: 1, hiza: 'c', sz: 12 }] }], false);
        if (ad) B.p(ad, { hiza: 'c', b: 1, sz: 13, once: 6, ara: 8 });
      },
      bilgi: function (satirlar, yuk) {
        B.tablo([4.2, 4.6, 3.9, 4.3], satirlar.map(function (x) {
          return { h: yuk || 0.8, c: x.length === 4 ? [{ m: x[0], b: 1, gri: 1 }, { m: x[1] }, { m: x[2], b: 1, gri: 1 }, { m: x[3] }] : [{ m: x[0], b: 1, gri: 1 }, { m: x[1], bir: 3 }] };
        }));
        B.bosluk();
      },
      alanlar: function (xs) {
        var s = [];
        xs.forEach(function (x) { s.push({ h: 0.6, kalsin: 1, c: [{ m: x[0], b: 1, gri: 1 }] }, { h: x[2], c: [{ m: x[1] || '', ust: 1 }] }); });
        B.tablo([GEN], s); B.bosluk();
      },
      liste: function (kafa, en, satirlar, yuk) {
        B.tablo(en, [{ h: 0.7, baslik: 1, c: kafa.map(function (k) { return { m: k, b: 1, gri: 1, hiza: 'c' }; }) }].concat(satirlar.map(function (r) {
          return { h: yuk, c: r.map(function (m, i) { return { m: String(m == null ? '' : m), hiza: i ? 'l' : 'c' }; }) };
        })));
        B.bosluk();
      },
      imzalar: function (xs) {
        var en = xs.map(function () { return GEN / xs.length; });
        B.tablo(en, [
          { h: 1.5, kalsin: 1, c: xs.map(function () { return { m: 'İmza', hiza: 'c', sz: 9, ust: 1 }; }) },
          { h: 0.55, kalsin: 1, c: xs.map(function (x) { return { m: x[0] || '……………………………', b: x[0] ? 1 : 0, hiza: 'c' }; }) },
          { h: 0.5, c: xs.map(function (x) { return { m: unvanli(x[1]), hiza: 'c', sz: 10 }; }) }], false);
      },
      mudurSag: function (mudur, tarih, unvan, imza) {
        var s = tarih === undefined ? [] : [[tarihYaz(tarih), 0, 0.6, 11]];
        s.push([imza || 'İmza / Mühür', 0, 1.4, 9], [mudur || '……………………………', 1, 0.55, 11], [unvanli(unvan || 'Okul Müdürü'), 0, 0.5, 11]);
        B.tablo([10, 7], s.map(function (x, i) { return { h: x[2], kalsin: i < s.length - 1, c: [{ m: '' }, { m: x[0], b: x[1], sz: x[3], hiza: 'c', ust: 1 }] }; }), false);
      },
      uyeler: function (l) { B.liste(['Adı Soyadı', 'Görevi', 'İmza'], [6.6, 6.2, 4.2], l.map(function (x) { return [x[0], unvanli(x[1]), '']; }), 0.85); }
    };
    return B;
  }
  function doldur(l, n, sutun) { if (l.length) return l; var b = []; for (var i = 0; i < n; i++) b.push([i + 1].concat(new Array(sutun - 1).fill(''))); return b; }

  // ─────────── ALANLAR ───────────
  var SINIFLAR = [5, 6, 7, 8, 9, 10, 11, 12].reduce(function (l, n) { return l.concat(['A', 'B', 'C', 'D', 'E'].map(function (h) { return n + '/' + h; })); }, []);
  // Ortaokul ve liselerde yürütülen çalışmalar (EBAP ölçütlerindeki başlıklar). Menüde kümeli görünür, listede yoksa elle yazılır.
  var FAALIYET = [
    ['Proje ve Bilim', ['Proje Çalışması', 'Performans Çalışması', 'TÜBİTAK 2204-A Lise Araştırma Projeleri', 'TÜBİTAK 2204-B Ortaokul Araştırma Projeleri', 'TÜBİTAK 4006 Bilim Fuarı', 'TÜBİTAK Bilim Olimpiyatları', 'TÜBİTAK Bilim Söyleşisi', 'TEKNOFEST Yarışmaları', 'eTwinning Projesi', 'Erasmus+ Projesi', 'STEM ve Scientix Etkinliği', 'Okul Tarafından Geliştirilen Proje', 'Çevre, İnovasyon ve Sıfır Atık Projesi']],
    ['Akademik Gelişim ve Okuma', ['Okuma Etkinliği', 'Kütüphane Etkinliği', 'Alan Uzmanıyla Öğrenci Buluşması', 'Mentorluk Çalışması', 'Destekleme ve Yetiştirme Kursu', 'Deneme Sınavı Uygulaması', 'Seminer', 'Atölye Çalışması']],
    ['Kültür, Sanat ve Gezi', ['Okul Dışı Öğrenme Gezisi', 'Kültürel Miras ve Değer Bilinci Etkinliği', 'Müze ve Ören Yeri Ziyareti', 'Sanat ve Estetik Etkinliği', 'Tiyatro, Sinema ya da Konser Etkinliği', 'Sergi', 'Belirli Gün ve Hafta Etkinliği', 'Yerel Yarışma', 'Ulusal ya da Uluslararası Yarışma']],
    ['Sosyal Sorumluluk ve Rehberlik', ['Sosyal Sorumluluk Faaliyeti', 'Sosyal Kulüp Çalışması', 'Bağımlılıkla Mücadele Semineri', 'Meslek ve Üniversite Tanıtımı', 'Veli Bilgilendirme Etkinliği', 'İş Sağlığı ve Güvenliği Çalışması']],
    ['Spor', ['Okul Sporları Müsabakası', 'Sınıflar Arası Turnuva', 'Spor Etkinliği']],
    ['Yayın ve İş Birliği', ['Okul Bülteni, E-Dergi ya da E-Gazete', 'Web Sitesi ve Sosyal Medya Çalışması', 'Kurum ve Yerel Yönetim İş Birliği']]
  ];
  // t: metin, tarih, saat (iki alan), sec (menü), cok (birden çok), uzun (hazır metinli), ogrenci, ogretmen, ogrenciler, ogretmenler, mudur
  var YAKINLIK = ['Anne', 'Baba', 'Vasi', 'Büyükanne', 'Büyükbaba', 'Abla', 'Ağabey'];
  var YER = ['Okul', 'Konferans Salonu', 'Rehberlik Servisi', 'Öğretmenler Odası', 'Sınıf', 'Kütüphane', 'Laboratuvar', 'Spor Salonu', 'Okul Bahçesi', 'Çevrim İçi'];
  var MUDUR = { k: 'mudur', ad: 'Okul Müdürü', t: 'mudur' };
  var SONUC = ['Çalışma planlandığı gibi tamamlanmıştır.', 'Katılım ve ilgi yüksek olmuştur.', 'Amaçlanan kazanımlara ulaşılmıştır.', 'Çalışmanın gelecek dönemde de sürdürülmesi uygun görülmüştür.'];
  function alan(k, ad, t, ek) { return Object.assign({ k: k, ad: ad, t: t || 'metin' }, ek); }
  var ETKINLIK = [alan('tarih', 'Tarih', 'tarih'), alan('saat', 'Saat', 'saat'), alan('yer', 'Yer', 'metin', { l: YER }), alan('sayi', 'Katılımcı Sayısı', 'sayi')];
  function etkinlikSatirlari(v) { return [['Tarih', tarihYaz(v.tarih), 'Saat', saat(v)], ['Yer', v.yer, 'Katılımcı Sayısı', v.sayi]]; }
  var LISTE_UST = [alan('ad', 'Etkinliğin Adı', 'metin', { l: FAALIYET }), alan('tarih', 'Tarih', 'tarih'), alan('yer', 'Yer', 'metin', { l: YER })];
  function listeUst(B, v, ad) { B.bilgi([[ad || 'Etkinliğin Adı', v.ad], ['Tarih', tarihYaz(v.tarih), 'Yer', v.yer]], 0.7); }

  var BELGELER = [
    { ad: 'Veli Görüşme Tutanağı', a: [alan('tarih', 'Görüşme Tarihi', 'tarih'), alan('saat', 'Görüşme Saati', 'saat'), alan('ogrenci', 'Öğrenci', 'ogrenci'), alan('veli', 'Velinin Adı Soyadı'), alan('yakin', 'Yakınlığı', 'metin', { l: YAKINLIK }), alan('tel', 'Telefon', 'tel'), alan('yer', 'Görüşme Yeri', 'metin', { l: YER }),
      alan('konu', 'Görüşmenin Konusu', 'cok', { l: ['Ders Başarısı', 'Devamsızlık', 'Uyum', 'Kariyer'], diger: 1 }),
      alan('ozet', 'Görüşmenin Özeti', 'uzun', { l: ['Öğrencinin ders başarısı ve deneme sonuçları birlikte değerlendirilmiştir.', 'Öğrencinin devam durumu veliyle paylaşılmıştır.', 'Evdeki çalışma düzeni ve zaman planı konuşulmuştur.', 'Öğrencinin okula ve arkadaşlarına uyumu ele alınmıştır.', 'Üniversite ve meslek hedefleri görüşülmüştür.'] }),
      alan('karar', 'Alınan Kararlar ve Yapılacak Çalışmalar', 'uzun', { l: ['Öğrenci için haftalık çalışma planı hazırlanacaktır.', 'Devamsızlık durumu haftalık izlenecektir.', 'Öğrenci rehberlik servisine yönlendirilecektir.', 'Veliyle bir ay sonra yeniden görüşülecektir.'] }),
      alan('sonuc', 'Sonuç ve Öneriler', 'uzun', { l: ['Veli iş birliğine açık olduğunu belirtmiştir.', 'Okul ve aile iletişiminin düzenli sürdürülmesi önerilmiştir.', 'Öğrencinin gelişiminin izlenmesi kararlaştırılmıştır.'] }),
      alan('ogretmen', 'Sınıf Rehber Öğretmeni', 'ogretmen'), MUDUR],
      yap: function (B, v, o) {
        B.antet('VELİ GÖRÜŞME TUTANAĞI');
        B.bilgi([['Görüşme Tarihi', tarihYaz(v.tarih), 'Görüşme Saati', saat(v)], ['Öğrencinin Adı Soyadı', o.ad, 'Sınıfı / Okul No', sinifNo(v)], ['Velinin Adı Soyadı', v.veli, 'Yakınlığı', v.yakin], ['Telefon', v.tel, 'Görüşme Yeri', v.yer], ['Görüşmenin Konusu', secenek(this.a[7].l, v.konu, v.konuDiger)]]);
        B.alanlar([['Görüşmenin Özeti', v.ozet, 5.2], ['Alınan Kararlar ve Yapılacak Çalışmalar', v.karar, 3.6], ['Sonuç ve Öneriler', v.sonuc, 2.6]]);
        B.p('Yukarıda bilgileri yazılı veli ile yüz yüze görüşülmüş, bu tutanak birlikte imzalanmıştır.', { ara: 8 });
        B.imzalar([[v.veli, 'Veli'], [v.ogretmen, 'Sınıf Rehber Öğretmeni'], [v.mudur, 'Okul Müdürü']]);
      } },
    { ad: 'Veli (Ev) Ziyareti Tutanağı', a: [alan('tarih', 'Ziyaret Tarihi', 'tarih'), alan('saat', 'Ziyaret Saati', 'saat'), alan('ogrenci', 'Öğrenci', 'ogrenci'), alan('veli', 'Görüşülen Kişi'), alan('yakin', 'Yakınlığı', 'metin', { l: YAKINLIK }),
      alan('neden', 'Ziyaret Nedeni', 'metin', { l: ['Tanışma ve Aile İş Birliği', 'Ders Başarısını Destekleme', 'Devamsızlık', 'Uyum Süreci', 'Geçmiş Olsun Ziyareti'] }),
      alan('durum', 'Mevcut Durum ve Görüşme Özeti', 'uzun', { l: ['Öğrencinin ev ortamındaki çalışma koşulları görülmüştür.', 'Öğrencinin okul yaşamı ve ders durumu aileyle konuşulmuştur.', 'Ailenin okul çalışmaları hakkında bilgi alması sağlanmıştır.'] }),
      alan('beklenti', 'Velinin Okuldan Beklentileri', 'uzun', { l: ['Düzenli bilgilendirme yapılması.', 'Üniversite hazırlığında rehberlik desteği verilmesi.', 'Eksik konularda ek çalışma yapılması.'] }),
      alan('sonuc', 'Değerlendirme ve Sonuç', 'uzun', { l: ['Ziyaret olumlu geçmiş, aileyle iletişim güçlenmiştir.', 'Öğrencinin gelişimi okul ve aile iş birliğiyle izlenecektir.', 'Yönlendirmeye gerek görülmemiştir.'] }),
      alan('kurum', 'Yönlendirilen Kurum', 'metin', { l: ['Rehberlik Servisi', 'Rehberlik ve Araştırma Merkezi', 'Sağlık Kuruluşu'] }), alan('kurumNeden', 'Yönlendirme Nedeni'),
      alan('ogretmen', 'Sınıf Rehber Öğretmeni', 'ogretmen'), alan('rehber', 'Rehber Öğretmen', 'ogretmen'), alan('yonetici', 'Okul Yöneticisi'), MUDUR],
      yap: function (B, v, o) {
        B.antet('VELİ (EV) ZİYARETİ TUTANAĞI');
        B.bilgi([['Ziyaret Tarihi', tarihYaz(v.tarih), 'Ziyaret Saati', saat(v)], ['Öğrencinin Adı Soyadı', o.ad, 'Sınıfı / Okul No', sinifNo(v)], ['Görüşülen Kişi', v.veli, 'Yakınlığı', v.yakin], ['Ziyaret Nedeni', v.neden]]);
        B.alanlar([['Mevcut Durum ve Görüşme Özeti', v.durum, 4], ['Velinin Okuldan Beklentileri', v.beklenti, 1.9], ['Değerlendirme ve Sonuç', v.sonuc, 2.5]]);
        B.bilgi([['Yönlendirilen Kurum', v.kurum, 'Yönlendirme Nedeni', v.kurumNeden]], 0.9);
        B.p('Ziyareti Yapanlar ve Veli', { b: 1, ara: 3 });
        B.uyeler([[v.ogretmen, 'Sınıf Rehber Öğretmeni'], [v.rehber, 'Rehber Öğretmen'], [v.yonetici, 'Okul Yöneticisi'], [v.veli, 'Veli']]);
        B.mudurSag(v.mudur);
      } },
    { ad: 'Öğrenci Görüşme Formu', a: [alan('ogrenci', 'Öğrenci', 'ogrenci'), alan('ogretmen', 'Görüşmeyi Yapan', 'ogretmen'), alan('gorev', 'Görevi', 'metin', { l: ['Sınıf Rehber Öğretmeni', 'Rehber Öğretmen', 'Mentor Öğretmen', 'Branş Öğretmeni'] }),
      alan('konu', 'Görüşme Konusu', 'metin', { l: ['Ders Çalışma Düzeni', 'Sınav Hazırlığı', 'Hedef Belirleme', 'Meslek ve Üniversite Seçimi', 'Arkadaş İlişkileri', 'Devamsızlık'] }),
      alan('calisma', 'Çalışma Alanı', 'cok', { l: ['Eğitsel Rehberlik', 'Mesleki Rehberlik', 'Mentorluk'], diger: 1 })].concat([1, 2, 3].reduce(function (a, n) {
        return a.concat(alan('t' + n, n + '. Görüşme Tarihi', 'tarih'), alan('g' + n, n + '. Görüşme' + (n > 1 ? ' / İzleme' : ''), 'uzun', { l: n === 1 ? ['Öğrencinin mevcut durumu ve ihtiyaçları belirlenmiştir.', 'Hedefleri konuşulmuş, haftalık çalışma planı hazırlanmıştır.', 'Zorlandığı dersler ve konular belirlenmiştir.'] : ['Çalışma planına uyumu değerlendirilmiştir.', 'Deneme sonuçlarındaki değişim incelenmiştir.', 'Plan, ihtiyaca göre güncellenmiştir.'] }));
      }, []), [alan('sonuc', 'Sonuç ve Öneriler', 'uzun', { l: ['Öğrencinin planlı çalışma alışkanlığı gelişmiştir.', 'Görüşmelerin düzenli sürdürülmesi önerilmiştir.', 'Veliyle iş birliği yapılması uygun görülmüştür.'] }), MUDUR]),
      yap: function (B, v, o) {
        B.antet('ÖĞRENCİ GÖRÜŞME FORMU');
        B.bilgi([['Öğrencinin Adı Soyadı', o.ad, 'Sınıfı / Okul No', sinifNo(v)], ['Görüşmeyi Yapan', v.ogretmen, 'Görevi', v.gorev], ['Görüşme Konusu', v.konu], ['Çalışma Alanı', secenek(this.a[4].l, v.calisma, v.calismaDiger)]]);
        B.alanlar([1, 2, 3].map(function (n) { return [n + '. Görüşme' + (n > 1 ? ' / İzleme' : '') + '          Tarih: ' + tarihYaz(v['t' + n]), v['g' + n], 3.4]; }).concat([['Sonuç ve Öneriler', v.sonuc, 3]]));
        B.bosluk(); B.imzalar([[o.ad, 'Öğrenci'], [v.ogretmen, 'Görüşmeyi Yapan'], [v.mudur, 'Okul Müdürü']]);
      } },
    { ad: 'Velilere Yönelik Etkinlik Tutanağı', a: [alan('ad', 'Etkinliğin Adı', 'metin', { l: ['Veli Bilgilendirme Toplantısı', 'Sınav Kaygısı ve Aile Tutumu Semineri', 'YKS ve Tercih Bilgilendirmesi', 'Bilinçli Teknoloji Kullanımı Semineri'] }), alan('tur', 'Etkinliğin Türü', 'cok', { l: ['Seminer', 'Gezi', 'Atölye', 'Söyleşi'], diger: 1 })].concat(ETKINLIK, [alan('konusmaci', 'Konuşmacı / Görevli'), alan('unvan', 'Unvanı / Kurumu'),
      alan('amac', 'Etkinliğin Amacı', 'uzun', { l: ['Okul ve aile iş birliğini güçlendirmek.', 'Velileri sınav süreci hakkında bilgilendirmek.', 'Velilerin öğrencilerine etkili destek vermesini sağlamak.'] }), alan('calisma', 'Yapılan Çalışmalar', 'uzun', { l: ['Açılış konuşması yapılmıştır.', 'Konuya ilişkin sunum gerçekleştirilmiştir.', 'Velilerin soruları yanıtlanmıştır.', 'Katılımcılara bilgilendirme broşürü dağıtılmıştır.'] }), alan('sonuc', 'Sonuç ve Değerlendirme', 'uzun', { l: SONUC }),
      alan('ekler', 'Ekler', 'cok', { l: ['Fotoğraf', 'Veli Katılım Listesi'], diger: 1 }), alan('foto', 'Fotoğraf Adedi', 'sayi'), alan('ogretmen', 'Etkinlik Sorumlusu', 'ogretmen'), alan('rehber', 'Rehber Öğretmen', 'ogretmen'), MUDUR]),
      yap: function (B, v) {
        B.antet('VELİLERE YÖNELİK ETKİNLİK TUTANAĞI');
        B.bilgi([['Etkinliğin Adı', v.ad], ['Etkinliğin Türü', secenek(this.a[1].l, v.tur, v.turDiger)]].concat(etkinlikSatirlari(v), [['Konuşmacı / Görevli', v.konusmaci, 'Unvanı / Kurumu', v.unvan]]));
        B.alanlar([['Etkinliğin Amacı', v.amac, 2.2], ['Yapılan Çalışmalar', v.calisma, 5], ['Sonuç ve Değerlendirme', v.sonuc, 3]]);
        B.p(ekler(['Fotoğraf', 'Veli Katılım Listesi'], v), { ara: 6 });
        B.p('Yukarıda bilgileri yazılı etkinlik gerçekleştirilmiş, bu tutanak düzenlenerek imza altına alınmıştır.', { ara: 8 });
        B.imzalar([[v.ogretmen, 'Etkinlik Sorumlusu'], [v.rehber, 'Rehber Öğretmen'], [v.mudur, 'Okul Müdürü']]);
      } },
    { ad: 'Veli Katılım Listesi', a: LISTE_UST.concat([alan('kisiler', 'Öğrenciler', 'ogrenciler'), alan('ogretmen', 'Etkinlik Sorumlusu', 'ogretmen'), MUDUR]),
      yap: function (B, v) {
        B.antet('VELİ KATILIM LİSTESİ'); listeUst(B, v);
        B.liste(['Sıra', 'Velinin Adı Soyadı', 'Öğrencinin Adı Soyadı', 'Sınıfı', 'İmza'], [1.2, 5.2, 5.2, 1.9, 3.5], doldur((v.kisiler || []).map(function (k, i) { return [i + 1, '', k.ad, k.sinif, '']; }), 22, 5), 0.68);
        B.imzalar([[v.ogretmen, 'Etkinlik Sorumlusu'], [v.mudur, 'Okul Müdürü']]);
      } },
    { ad: 'Faaliyet / Etkinlik Tutanağı', a: [alan('ad', 'Faaliyetin Adı'), alan('tur', 'Faaliyet Türü', 'metin', { l: FAALIYET })].concat(ETKINLIK, [alan('ogretmen', 'Sorumlu Öğretmen', 'ogretmen'), alan('kulup', 'Sınıf / Kulüp', 'metin', { l: SINIFLAR }), alan('kurum', 'İş Birliği Yapılan Kurum veya Kişi'),
      alan('amac', 'Faaliyetin Amacı', 'uzun', { l: ['Öğrencilerin araştırma ve üretme becerilerini geliştirmek.', 'Öğrencilerin takım çalışması deneyimi kazanmasını sağlamak.', 'Öğrencileri ulusal ve uluslararası yarışmalara hazırlamak.', 'Öğrencilerin sosyal ve kültürel gelişimini desteklemek.'] }), alan('calisma', 'Yapılan Çalışmalar', 'uzun', { l: ['Görev dağılımı yapılmıştır.', 'Hazırlık çalışmaları tamamlanmıştır.', 'Öğrenciler çalışmalarını sunmuştur.', 'Uygulama ve atölye çalışması yapılmıştır.', 'Sonuçlar birlikte değerlendirilmiştir.'] }), alan('sonuc', 'Sonuç ve Değerlendirme', 'uzun', { l: SONUC }),
      alan('ekler', 'Ekler', 'cok', { l: ['Fotoğraf', 'Katılım Listesi', 'Resmî Yazı / Onay'], diger: 1 }), alan('foto', 'Fotoğraf Adedi', 'sayi'), alan('gorevli', 'Görevli Öğretmen', 'ogretmen'), MUDUR]),
      yap: function (B, v) {
        B.antet('FAALİYET / ETKİNLİK TUTANAĞI');
        B.bilgi([['Faaliyetin Adı', v.ad], ['Faaliyet Türü', v.tur]].concat(etkinlikSatirlari(v), [['Sorumlu Öğretmen', v.ogretmen, 'Sınıf / Kulüp', v.kulup], ['İş Birliği Yapılan Kurum veya Kişi', v.kurum]]));
        B.alanlar([['Faaliyetin Amacı', v.amac, 2.2], ['Yapılan Çalışmalar', v.calisma, 5], ['Sonuç ve Değerlendirme', v.sonuc, 3]]);
        B.p(ekler(['Fotoğraf', 'Katılım Listesi', 'Resmî Yazı / Onay'], v), { ara: 6 });
        B.p('Yukarıda bilgileri yazılı faaliyet gerçekleştirilmiş, bu tutanak düzenlenerek imza altına alınmıştır.', { ara: 8 });
        B.imzalar([[v.ogretmen, 'Sorumlu Öğretmen'], [v.gorevli, 'Görevli Öğretmen'], [v.mudur, 'Okul Müdürü']]);
      } },
    { ad: 'Öğrenci Katılım Listesi', a: LISTE_UST.concat([alan('kisiler', 'Öğrenciler', 'ogrenciler'), alan('ogretmen', 'Sorumlu Öğretmen', 'ogretmen'), MUDUR]),
      yap: function (B, v) {
        B.antet('ÖĞRENCİ KATILIM LİSTESİ'); listeUst(B, v);
        B.liste(['Sıra', 'Sınıfı', 'Okul No', 'Adı Soyadı', 'İmza'], [1.2, 2.2, 2.4, 7.2, 4], doldur((v.kisiler || []).map(function (k, i) { return [i + 1, k.sinif, k.no, k.ad, '']; }), 22, 5), 0.68);
        B.imzalar([[v.ogretmen, 'Sorumlu Öğretmen'], [v.mudur, 'Okul Müdürü']]);
      } },
    { ad: 'Öğretmen Katılım Listesi', a: [alan('ad', 'Eğitimin / Etkinliğin Adı', 'metin', { l: ['Mesleki Gelişim Semineri', 'ÖBA Eğitimi', 'Öğretmenler Kurulu Toplantısı', 'Zümre Toplantısı', 'Sosyal ve Kültürel Etkinlik', 'İş Sağlığı ve Güvenliği Eğitimi'] })].concat(LISTE_UST.slice(1), [alan('hocalar', 'Öğretmenler', 'ogretmenler'), alan('ogretmen', 'Sorumlu', 'ogretmen'), MUDUR]),
      yap: function (B, v) {
        B.antet('ÖĞRETMEN KATILIM LİSTESİ'); listeUst(B, v, 'Eğitimin / Etkinliğin Adı');
        B.liste(['Sıra', 'Adı Soyadı', 'Branşı', 'İmza'], [1.2, 6.8, 5, 4], doldur((v.hocalar || []).map(function (h, i) { return [i + 1, h.ad, h.brans, '']; }), 22, 4), 0.68);
        B.imzalar([[v.ogretmen, 'Sorumlu'], [v.mudur, 'Okul Müdürü']]);
      } },
    { ad: 'Faaliyet İzin Yazısı', a: [alan('tarih', 'Yazının Tarihi', 'tarih'), alan('ad', 'Faaliyetin Adı', 'metin', { l: FAALIYET }), alan('gun', 'Faaliyet Tarihi', 'tarih'), alan('dersler', 'Ders Saatleri', 'cok', { l: ['1', '2', '3', '4', '5', '6', '7', '8'] }), alan('calisma', 'Katılacakları Çalışma', 'metin', { l: ['Hazırlık', 'Sunum', 'Prova', 'Proje', 'Deney', 'Atölye', 'Antrenman', 'Müsabaka', 'Yarışma', 'Seminer', 'Gezi'] }), alan('kisiler', 'Öğrenciler', 'ogrenciler'), MUDUR],
      yap: function (B, v) {
        B.antet('FAALİYET İZİN YAZISI');
        B.p('Tarih: ' + tarihYaz(v.tarih), { hiza: 'r', ara: 4 });
        B.p('Konu: ' + (v.ad || '………………………………………') + ' Faaliyet İzni', { ara: 12 });
        B.p('SAYIN ÖĞRETMENLERİMİZE', { hiza: 'c', b: 1, sz: 12, ara: 8 });
        B.p('Okulumuzda yürütülen ' + (v.ad || '………………………………………………') + ' kapsamında, aşağıda adı yazılı öğrencilerimiz ' + tarihYaz(v.gun) + ' tarihinde ' + (v.dersler && v.dersler.length ? v.dersler.slice().sort().join(', ') + '.' : '………………') + ' ders saatlerinde ' + (v.calisma ? v.calisma.toLocaleLowerCase('tr') : '………………………………………') + ' çalışmasına katılacaktır.', { ara: 3, girinti: 1 });
        B.p('Adı geçen öğrencilerin belirtilen ders saatlerinde izinli sayılmaları ve ders defterine bu doğrultuda işlenmeleri hususunda gereğini rica ederim.', { ara: 8, girinti: 1 });
        B.liste(['Sıra', 'Sınıf', 'Okul No', 'Adı Soyadı'], [1.8, 2.8, 3.2, 9.2], doldur((v.kisiler || []).map(function (k, i) { return [i + 1, k.sinif, k.no, k.ad]; }), 16, 4), 0.64);
        B.mudurSag(v.mudur, v.tarih || '');
      } },
    { ad: 'Veli İzin Belgesi', a: [alan('ogrenci', 'Öğrenci', 'ogrenci'), alan('ad', 'Faaliyetin Adı', 'metin', { l: FAALIYET }), alan('yer', 'Faaliyetin Yeri'), alan('gidis', 'Gidiş Tarihi', 'tarih'), alan('gidisSaat', 'Gidiş Saati', 'zaman'), alan('donus', 'Dönüş Tarihi', 'tarih'), alan('donusSaat', 'Dönüş Saati', 'zaman'), alan('ulasim', 'Ulaşım Şekli', 'metin', { l: ['Okul Servisi', 'Kiralık Otobüs', 'Toplu Taşıma', 'Yürüyerek', 'Veli Aracı'] }), alan('ogretmen', 'Sorumlu Öğretmen', 'ogretmen'), alan('veli', 'Velinin Adı Soyadı'), alan('yakin', 'Yakınlığı', 'metin', { l: YAKINLIK }), alan('tel', 'Telefon', 'tel'), alan('acil', 'Acil Durum Telefonu', 'tel'), alan('tarih', 'Belge Tarihi', 'tarih'), MUDUR],
      yap: function (B, v, o) {
        function an(g, s) { return g || s ? [g ? tarihYaz(g) : '', s].filter(Boolean).join(' / ') : ''; }
        B.antet('VELİ İZİN BELGESİ');
        B.bilgi([['Öğrencinin Adı Soyadı', o.ad, 'Sınıfı / Okul No', sinifNo(v)], ['Faaliyetin Adı', v.ad], ['Faaliyetin Yeri', v.yer], ['Gidiş Tarihi / Saati', an(v.gidis, v.gidisSaat), 'Dönüş Tarihi / Saati', an(v.donus, v.donusSaat)], ['Ulaşım Şekli', v.ulasim, 'Sorumlu Öğretmen', v.ogretmen]], 0.95);
        B.bosluk(8);
        B.p(mudurluk() + 'NE', { hiza: 'c', b: 1, sz: 12, ara: 12 });
        B.p('Velisi bulunduğum, yukarıda bilgileri yazılı öğrencinin belirtilen faaliyete katılmasına izin veriyorum.', { ara: 10, girinti: 1 });
        B.p('Faaliyet sırasında çekilen fotoğraf ve videoların okulun internet sitesinde ve sosyal medya hesaplarında paylaşılmasına:', { ara: 6, girinti: 1 });
        B.p('☐ İzin veriyorum          ☐ İzin vermiyorum', { hiza: 'c', ara: 16 });
        B.bilgi([['Velinin Adı Soyadı', v.veli, 'Yakınlığı', v.yakin], ['Telefon', v.tel, 'Acil Durum Telefonu', v.acil], ['Sağlık Durumu ile İlgili Bilinmesi Gerekenler', ''], ['Tarih', tarihYaz(v.tarih), 'Veli İmzası', '']], 1.1);
        B.bosluk(20); B.tablo([10, 7], [{ h: 0.55, kalsin: 1, c: [{ m: '' }, { m: 'Uygundur', hiza: 'c', sz: 11 }] }], false); B.mudurSag(v.mudur, '');
      } },
    { ad: 'EBAP Okul Komisyonu Toplantı Tutanağı', a: [alan('tarih', 'Toplantı Tarihi', 'tarih'), alan('no', 'Toplantı No', 'sayi'), alan('saat', 'Toplantı Saati', 'saat'), alan('yer', 'Toplantı Yeri', 'metin', { l: ['Müdür Odası', 'Toplantı Salonu', 'Öğretmenler Odası'] }),
      alan('gundem', 'Gündem', 'uzun', { l: ['Açılış ve yoklama.', 'EBAP kapsamında yapılan çalışmaların değerlendirilmesi.', 'Yeni dönem faaliyet planının görüşülmesi.', 'Görev dağılımının yapılması.', 'Dilek ve temenniler.'] }), alan('gorusme', 'Görüşmeler', 'uzun', { l: ['Önceki kararların durumu gözden geçirilmiştir.', 'Ölçütlere göre eksik kalan çalışmalar belirlenmiştir.', 'Yürütülen faaliyetlerin belgeleri incelenmiştir.', 'Üyelerin önerileri alınmıştır.'] }), alan('karar', 'Alınan Kararlar', 'uzun', { l: ['Eksik belgelerin tamamlanmasına karar verilmiştir.', 'Faaliyet takviminin öğretmenlerle paylaşılmasına karar verilmiştir.', 'Kararlar oy birliğiyle alınmıştır.'] }),
      MUDUR, alan('yardimci', 'Müdür Yardımcısı'), alan('ogretmen', 'Öğretmen', 'ogretmen'), alan('ogretmen2', 'Öğretmen', 'ogretmen'), alan('rehber', 'Rehber Öğretmen', 'ogretmen')],
      yap: function (B, v) {
        B.antet('EBAP OKUL KOMİSYONU TOPLANTI TUTANAĞI');
        B.bilgi([['Toplantı Tarihi', tarihYaz(v.tarih), 'Toplantı No', v.no], ['Toplantı Saati', saat(v), 'Toplantı Yeri', v.yer]]);
        B.alanlar([['Gündem', v.gundem, 3.2], ['Görüşmeler', v.gorusme, 5.2], ['Alınan Kararlar', v.karar, 4]]);
        B.p('Komisyon Üyeleri', { b: 1, ara: 3 });
        B.uyeler([[v.mudur, 'Okul Müdürü (Başkan)'], [v.yardimci, 'Müdür Yardımcısı'], [v.ogretmen, 'Öğretmen'], [v.ogretmen2, 'Öğretmen'], [v.rehber, 'Rehber Öğretmen']]);
      } }
  ];
  // Bundan sonraki belgelerin düzeni yazıyla kurulur (y): bir kez yazılır, duzen() ve uygulamadaki BelgeYapan aynı satırları okur (ANDROID/araclar/veri.mjs taşır).
  // Değer: alanın k'sı, @ad, @sinifNo, @siniflar ya da içinde {k|boşken yazılacak} geçen yazı ({k:k} küçük harfle). Listede sütun: [başlık, en, sira | ad | no | sinif | brans | ''].
  var SINAV = ['1. Dönem 1. Yazılı', '1. Dönem 2. Yazılı', '2. Dönem 1. Yazılı', '2. Dönem 2. Yazılı', 'Uygulama Sınavı', 'Deneme Sınavı'];
  var SINAV_UST = [alan('ders', 'Ders'), alan('sinav', 'Sınav', 'metin', { l: SINAV })], S_YER = alan('yer', 'Sınav Yeri', 'metin', { l: ['Sınıf', 'Konferans Salonu', 'Kütüphane', 'Laboratuvar'] });
  var SINIF = alan('sinif', 'Sınıf', 'metin', { l: SINIFLAR }), OGRENCILER = alan('kisiler', 'Öğrenciler', 'ogrenciler'), YARDIMCI = alan('yardimci', 'Müdür Yardımcısı'), ULASIM = ['Okul Servisi', 'Kiralık Otobüs', 'Toplu Taşıma', 'Yürüyerek'];
  var K_SINIF = ['Sınıfı', 2, 'sinif'], K_NO = ['Okul No', 2.2, 'no'];
  BELGELER.push(
    { ad: 'Olay / Disiplin Tutanağı', a: [alan('tarih', 'Olay Tarihi', 'tarih'), alan('zaman', 'Olay Saati', 'zaman'), alan('yer', 'Olayın Yeri', 'metin', { l: ['Sınıf', 'Koridor', 'Okul Bahçesi', 'Kantin', 'Laboratuvar', 'Spor Salonu', 'Pansiyon', 'Okul Dışı'] }),
      alan('tur', 'Olayın Türü', 'cok', { l: ['Tartışma / Kavga', 'Eşyaya Zarar', 'Kurallara Uymama', 'Kaza / Yaralanma', 'Kayıp Eşya'], diger: 1 }), alan('kisiler', 'İlgili Öğrenciler', 'ogrenciler'),
      alan('ozet', 'Olayın Özeti', 'uzun', { l: [] }), alan('tanik', 'Tanıklar'), alan('islem', 'Yapılan İşlem', 'uzun', { l: ['Öğrencilerle ayrı ayrı görüşülmüştür.', 'Öğrencilerin yazılı ifadeleri alınmıştır.', 'Velilere bilgi verilmiştir.', 'Öğrenci sağlık kuruluşuna yönlendirilmiştir.', 'Durum okul yönetimine bildirilmiştir.'] }),
      alan('ogretmen', 'Tutanağı Düzenleyen', 'ogretmen'), alan('gorevli', 'Nöbetçi Öğretmen', 'ogretmen'), YARDIMCI],
      y: [['antet', 'OLAY TUTANAĞI'], ['bilgi', [['Olay Tarihi', 'tarih', 'Olay Saati', 'zaman'], ['Olayın Yeri', 'yer'], ['Olayın Türü', 'tur'], ['Tanıklar', 'tanik']]], ['baslik', 'İlgili Öğrenciler'], ['liste', 'kisiler', [K_SINIF, K_NO, ['Adı Soyadı', 7.6, 'ad'], ['İmza', 4, '']], 3, 0.68],
        ['alanlar', [['Olayın Özeti', 'ozet', 5.4], ['Yapılan İşlem', 'islem', 3]]], ['p', 'Yukarıda açıklanan olayla ilgili bu tutanak birlikte düzenlenmiş ve imza altına alınmıştır.', { ara: 8 }], ['imzalar', [['ogretmen', 'Düzenleyen'], ['gorevli', 'Nöbetçi Öğretmen'], ['yardimci', 'Müdür Yardımcısı']]]] },
    { ad: 'Öğrenci İfade Tutanağı', a: [alan('ogrenci', 'Öğrenci', 'ogrenci'), alan('tarih', 'İfade Tarihi', 'tarih'), alan('zaman', 'İfade Saati', 'zaman'), alan('konu', 'İfadenin Konusu'), alan('olayTarih', 'Olay Tarihi', 'tarih'), alan('yer', 'Olayın Yeri'), alan('ifade', 'Öğrencinin İfadesi', 'uzun', { l: [] }), alan('ogretmen', 'İfadeyi Alan', 'ogretmen'), alan('gorevli', 'Hazır Bulunan Öğretmen', 'ogretmen')],
      y: [['antet', 'ÖĞRENCİ İFADE TUTANAĞI'], ['bilgi', [['Öğrencinin Adı Soyadı', '@ad', 'Sınıfı / Okul No', '@sinifNo'], ['İfade Tarihi', 'tarih', 'İfade Saati', 'zaman'], ['İfadenin Konusu', 'konu'], ['Olay Tarihi', 'olayTarih', 'Olayın Yeri', 'yer']]], ['alanlar', [['Öğrencinin İfadesi', 'ifade', 12]]],
        ['p', 'Yukarıdaki ifade bana aittir. Okudum, doğruluğunu kabul ederek imzaladım.', { ara: 8 }], ['imzalar', [['@ad', 'Öğrenci'], ['ogretmen', 'İfadeyi Alan'], ['gorevli', 'Hazır Bulunan Öğretmen']]]] },
    { ad: 'Sınıf İmza / Yoklama Çizelgesi', a: [alan('ad', 'Çizelgenin Adı', 'metin', { l: ['İmza Çizelgesi', 'Yoklama Çizelgesi', 'Kitap Dağıtım Çizelgesi', 'Belge Teslim Çizelgesi', 'Kurs Yoklama Çizelgesi'] }), alan('tarih', 'Tarih', 'tarih'), OGRENCILER, alan('sutun', 'Sütun Başlıkları (Virgülle Ayırın)', 'metin', { l: ['İmza', 'Teslim Aldı, İmza', '1, 2, 3, 4, 5, 6, 7, 8', 'Pzt, Sal, Çar, Per, Cum'] }), alan('ogretmen', 'Sorumlu Öğretmen', 'ogretmen'), MUDUR],
      y: [['antet', '{ad:b|SINIF ÇİZELGESİ}'], ['bilgi', [['Sınıf', '@siniflar', 'Tarih', 'tarih']], 0.7], ['cizelge', 'kisiler', 'sutun', 34, 0.56], ['imzalar', [['ogretmen', 'Sorumlu Öğretmen'], ['mudur', 'Okul Müdürü']]]] },
    { ad: 'Sınav Tutanağı', a: SINAV_UST.concat([SINIF, alan('tarih', 'Sınav Tarihi', 'tarih'), alan('saat', 'Sınav Saati', 'saat'), S_YER, alan('mevcut', 'Sınıf Mevcudu', 'sayi'), alan('giren', 'Sınava Giren', 'sayi'), alan('kagit', 'Teslim Alınan Kâğıt', 'sayi'), alan('kisiler', 'Sınava Girmeyen Öğrenciler', 'ogrenciler'),
      alan('aciklama', 'Açıklamalar', 'uzun', { l: ['Sınav zamanında başlamış ve bitirilmiştir.', 'Sınav sırasında olumsuz bir durum yaşanmamıştır.', 'Sınav kâğıtları sayılarak teslim alınmıştır.'] }), alan('gozcu', 'Gözcü Öğretmen', 'ogretmen'), alan('gozcu2', 'Gözcü Öğretmen', 'ogretmen'), alan('ogretmen', 'Ders Öğretmeni', 'ogretmen')]),
      y: [['antet', 'SINAV TUTANAĞI'], ['bilgi', [['Ders', 'ders', 'Sınıf', 'sinif'], ['Sınav', 'sinav', 'Sınav Yeri', 'yer'], ['Sınav Tarihi', 'tarih', 'Sınav Saati', 'saat'], ['Sınıf Mevcudu', 'mevcut', 'Sınava Giren', 'giren'], ['Teslim Alınan Kâğıt', 'kagit']]], ['baslik', 'Sınava Girmeyen Öğrenciler'], ['liste', 'kisiler', [K_SINIF, K_NO, ['Adı Soyadı', 11.6, 'ad']], 6, 0.68],
        ['alanlar', [['Açıklamalar', 'aciklama', 3.6]]], ['p', 'Yukarıda bilgileri yazılı sınav yapılmış, bu tutanak düzenlenerek imza altına alınmıştır.', { ara: 8 }], ['imzalar', [['gozcu', 'Gözcü Öğretmen'], ['gozcu2', 'Gözcü Öğretmen'], ['ogretmen', 'Ders Öğretmeni']]]] },
    { ad: 'Kopya Tutanağı', a: [alan('ogrenci', 'Öğrenci', 'ogrenci')].concat(SINAV_UST, [alan('tarih', 'Sınav Tarihi', 'tarih'), alan('zaman', 'Tespit Saati', 'zaman'), S_YER, alan('yontem', 'Tespit Edilen Durum', 'cok', { l: ['Yazılı Not', 'Telefon / Elektronik Cihaz', 'Başka Öğrenciden Bakma', 'Kâğıt Değiştirme'], diger: 1 }), alan('delil', 'Tutanağa Eklenen Materyal'),
      alan('aciklama', 'Açıklama', 'uzun', { l: ['Öğrencinin sınav kâğıdı alınmış ve sınavı sonlandırılmıştır.', 'Kullanılan materyal tutanağa eklenmiştir.', 'Durum okul yönetimine bildirilmiştir.'] }), alan('gozcu', 'Gözcü Öğretmen', 'ogretmen'), alan('gozcu2', 'Gözcü Öğretmen', 'ogretmen'), alan('ogretmen', 'Ders Öğretmeni', 'ogretmen')]),
      y: [['antet', 'KOPYA TUTANAĞI'], ['bilgi', [['Öğrencinin Adı Soyadı', '@ad', 'Sınıfı / Okul No', '@sinifNo'], ['Ders', 'ders', 'Sınav', 'sinav'], ['Sınav Tarihi', 'tarih', 'Tespit Saati', 'zaman'], ['Sınav Yeri', 'yer'], ['Tespit Edilen Durum', 'yontem'], ['Tutanağa Eklenen Materyal', 'delil']]], ['alanlar', [['Açıklama', 'aciklama', 6]]],
        ['p', 'Yukarıda bilgileri yazılı öğrencinin sınav sırasında kopya çektiği tespit edilmiş, bu tutanak birlikte düzenlenerek imza altına alınmıştır.', { ara: 8 }], ['imzalar', [['gozcu', 'Gözcü Öğretmen'], ['gozcu2', 'Gözcü Öğretmen'], ['ogretmen', 'Ders Öğretmeni']]], ['bosluk', 8], ['imzalar', [['@ad', 'Öğrenci']]]] },
    { ad: 'Telafi (Mazeret) Sınavı Listesi', a: SINAV_UST.concat([alan('tarih', 'Sınav Tarihi', 'tarih'), alan('saat', 'Sınav Saati', 'saat'), S_YER, OGRENCILER, alan('ogretmen', 'Ders Öğretmeni', 'ogretmen'), MUDUR]),
      y: [['antet', 'TELAFİ (MAZERET) SINAVI LİSTESİ'], ['bilgi', [['Ders', 'ders', 'Sınav', 'sinav'], ['Sınav Tarihi', 'tarih', 'Sınav Saati', 'saat'], ['Sınav Yeri', 'yer']], 0.7], ['liste', 'kisiler', [K_SINIF, K_NO, ['Adı Soyadı', 6.4, 'ad'], ['İmza', 3.2, ''], ['Puan', 2, '']], 20, 0.68], ['imzalar', [['ogretmen', 'Ders Öğretmeni'], ['mudur', 'Okul Müdürü']]]] },
    { ad: 'Sosyal Kulüp Toplantı Tutanağı', a: [alan('kulup', 'Kulübün Adı'), alan('no', 'Toplantı No', 'sayi'), alan('tarih', 'Toplantı Tarihi', 'tarih'), alan('saat', 'Toplantı Saati', 'saat'), alan('yer', 'Toplantı Yeri', 'metin', { l: YER }), alan('sayi', 'Katılan Öğrenci Sayısı', 'sayi'),
      alan('gundem', 'Gündem', 'uzun', { l: ['Açılış ve yoklama.', 'Kulüp temsilcisi ve kurulların seçilmesi.', 'Yıllık çalışma planının görüşülmesi.', 'Yapılan çalışmaların değerlendirilmesi.', 'Dilek ve temenniler.'] }), alan('gorusme', 'Görüşmeler', 'uzun', { l: ['Öğrencilerin önerileri alınmıştır.', 'Aylık çalışmalar gözden geçirilmiştir.', 'Yapılacak etkinlikler görüşülmüştür.'] }),
      alan('karar', 'Alınan Kararlar', 'uzun', { l: ['Görev dağılımı yapılmıştır.', 'Çalışma planı kabul edilmiştir.', 'Kararlar oy birliğiyle alınmıştır.'] }), alan('baskan', 'Kulüp Temsilcisi'), alan('ogretmen', 'Danışman Öğretmen', 'ogretmen'), alan('ogretmen2', 'Danışman Öğretmen', 'ogretmen')],
      y: [['antet', 'SOSYAL KULÜP TOPLANTI TUTANAĞI'], ['bilgi', [['Kulübün Adı', 'kulup'], ['Toplantı Tarihi', 'tarih', 'Toplantı No', 'no'], ['Toplantı Saati', 'saat', 'Toplantı Yeri', 'yer'], ['Katılan Öğrenci Sayısı', 'sayi']]], ['alanlar', [['Gündem', 'gundem', 3.6], ['Görüşmeler', 'gorusme', 5.6], ['Alınan Kararlar', 'karar', 4.4]]], ['imzalar', [['baskan', 'Kulüp Temsilcisi'], ['ogretmen', 'Danışman Öğretmen'], ['ogretmen2', 'Danışman Öğretmen']]]] },
    { ad: 'Sosyal Kulüp Yıl Sonu Raporu', a: [alan('kulup', 'Kulübün Adı'), alan('yil', 'Eğitim Öğretim Yılı', 'metin', { l: ['2026-2027', '2027-2028', '2028-2029'] }), alan('sayi', 'Üye Sayısı', 'sayi'), alan('tarih', 'Rapor Tarihi', 'tarih'),
      alan('calisma', 'Yıl İçinde Yapılan Çalışmalar', 'uzun', { l: ['Yıllık çalışma planı uygulanmıştır.', 'Belirli gün ve hafta etkinlikleri düzenlenmiştir.', 'Öğrenci çalışmaları sergilenmiştir.'] }), alan('toplum', 'Toplum Hizmeti Çalışmaları', 'uzun', { l: ['Çevre temizliği çalışması yapılmıştır.', 'Yardım kampanyasına destek verilmiştir.', 'Ağaç dikme etkinliğine katılım sağlanmıştır.'] }),
      alan('sorun', 'Karşılaşılan Güçlükler', 'uzun', { l: ['Önemli bir güçlükle karşılaşılmamıştır.', 'Çalışma süresi yetersiz kalmıştır.'] }), alan('sonuc', 'Sonuç ve Öneriler', 'uzun', { l: SONUC }), alan('ogretmen', 'Danışman Öğretmen', 'ogretmen'), alan('ogretmen2', 'Danışman Öğretmen', 'ogretmen'), MUDUR],
      y: [['antet', 'SOSYAL KULÜP YIL SONU RAPORU'], ['bilgi', [['Kulübün Adı', 'kulup'], ['Eğitim Öğretim Yılı', 'yil', 'Üye Sayısı', 'sayi'], ['Rapor Tarihi', 'tarih']]], ['alanlar', [['Yıl İçinde Yapılan Çalışmalar', 'calisma', 5.6], ['Toplum Hizmeti Çalışmaları', 'toplum', 3.4], ['Karşılaşılan Güçlükler', 'sorun', 2.2], ['Sonuç ve Öneriler', 'sonuc', 3]]], ['imzalar', [['ogretmen', 'Danışman Öğretmen'], ['ogretmen2', 'Danışman Öğretmen'], ['mudur', 'Okul Müdürü']]]] },
    { ad: 'Gezi Planı', a: [alan('ad', 'Gezinin Adı'), alan('yer', 'Gidilecek Yer'), alan('gidis', 'Gidiş Tarihi', 'tarih'), alan('gidisSaat', 'Gidiş Saati', 'zaman'), alan('donus', 'Dönüş Tarihi', 'tarih'), alan('donusSaat', 'Dönüş Saati', 'zaman'), alan('ulasim', 'Ulaşım Şekli', 'metin', { l: ULASIM }), alan('sayi', 'Öğrenci Sayısı', 'sayi'),
      alan('amac', 'Gezinin Amacı', 'uzun', { l: ['Derste işlenen konuları yerinde görmek.', 'Öğrencilere üniversite ve meslekleri tanıtmak.', 'Tarihî ve kültürel değerleri tanıtmak.', 'Öğrencilerin sosyal gelişimini desteklemek.'] }), alan('program', 'Gezi Programı', 'uzun', { l: [] }),
      alan('onlem', 'Alınacak Önlemler', 'uzun', { l: ['Veli izin belgeleri alınacaktır.', 'Her durakta yoklama yapılacaktır.', 'İlk yardım çantası bulundurulacaktır.', 'Araç ve sürücü belgeleri kontrol edilecektir.'] }), alan('ogretmen', 'Gezi Sorumlusu', 'ogretmen'), alan('hocalar', 'Görevli Öğretmenler', 'ogretmenler'), OGRENCILER, MUDUR],
      y: [['antet', 'GEZİ PLANI'], ['bilgi', [['Gezinin Adı', 'ad'], ['Gidilecek Yer', 'yer'], ['Gidiş Tarihi / Saati', '{gidis}  {gidisSaat}', 'Dönüş Tarihi / Saati', '{donus}  {donusSaat}'], ['Ulaşım Şekli', 'ulasim', 'Öğrenci Sayısı', 'sayi']]], ['alanlar', [['Gezinin Amacı', 'amac', 2.2], ['Gezi Programı', 'program', 4.4], ['Alınacak Önlemler', 'onlem', 2.8]]],
        ['baslik', 'Görevli Öğretmenler'], ['liste', 'hocalar', [['Adı Soyadı', 6.8, 'ad'], ['Branşı', 5, 'brans'], ['İmza', 4, '']], 3, 0.68], ['imzalar', [['ogretmen', 'Gezi Sorumlusu'], ['mudur', 'Okul Müdürü']]],
        ['sayfa'], ['p', 'GEZİYE KATILACAK ÖĞRENCİLER', { hiza: 'c', b: 1, sz: 13, ara: 8 }], ['liste', 'kisiler', [K_SINIF, K_NO, ['Adı Soyadı', 7.6, 'ad'], ['Veli Telefonu', 4, '']], 30, 0.68]] },
    { ad: 'Gezi Sonuç Raporu', a: [alan('ad', 'Gezinin Adı'), alan('yer', 'Gidilen Yer'), alan('gidis', 'Gidiş Tarihi', 'tarih'), alan('donus', 'Dönüş Tarihi', 'tarih'), alan('sayi', 'Katılan Öğrenci Sayısı', 'sayi'), alan('ulasim', 'Ulaşım Şekli', 'metin', { l: ULASIM }), alan('calisma', 'Yapılan Çalışmalar', 'uzun', { l: ['Gezi, plana uygun olarak tamamlanmıştır.', 'Rehber eşliğinde inceleme yapılmıştır.', 'Öğrenciler gözlemlerini not almıştır.'] }),
      alan('kazanim', 'Öğrencilere Katkısı', 'uzun', { l: ['Derste işlenen konular yerinde görülmüştür.', 'Öğrencilerin mesleklere ilişkin bilgisi artmıştır.', 'Öğrenciler arasındaki iletişim güçlenmiştir.'] }), alan('sorun', 'Karşılaşılan Güçlükler', 'uzun', { l: ['Önemli bir güçlükle karşılaşılmamıştır.'] }), alan('sonuc', 'Sonuç ve Öneriler', 'uzun', { l: SONUC }), alan('ogretmen', 'Gezi Sorumlusu', 'ogretmen'), alan('gorevli', 'Görevli Öğretmen', 'ogretmen'), MUDUR],
      y: [['antet', 'GEZİ SONUÇ RAPORU'], ['bilgi', [['Gezinin Adı', 'ad'], ['Gidilen Yer', 'yer'], ['Gidiş Tarihi', 'gidis', 'Dönüş Tarihi', 'donus'], ['Katılan Öğrenci Sayısı', 'sayi', 'Ulaşım Şekli', 'ulasim']]], ['alanlar', [['Yapılan Çalışmalar', 'calisma', 5], ['Öğrencilere Katkısı', 'kazanim', 3.2], ['Karşılaşılan Güçlükler', 'sorun', 2.2], ['Sonuç ve Öneriler', 'sonuc', 3]]], ['imzalar', [['ogretmen', 'Gezi Sorumlusu'], ['gorevli', 'Görevli Öğretmen'], ['mudur', 'Okul Müdürü']]]] },
    { ad: 'Proje / Performans Görevi Teslim Tutanağı', a: [alan('ders', 'Ders'), alan('tur', 'Görevin Türü', 'cok', { l: ['Proje', 'Performans Çalışması'], diger: 1 }), alan('konu', 'Görevin Konusu'), alan('tarih', 'Son Teslim Tarihi', 'tarih'), OGRENCILER, alan('ogretmen', 'Ders Öğretmeni', 'ogretmen'), MUDUR],
      y: [['antet', 'PROJE / PERFORMANS GÖREVİ TESLİM TUTANAĞI'], ['bilgi', [['Ders', 'ders', 'Son Teslim Tarihi', 'tarih'], ['Görevin Türü', 'tur'], ['Görevin Konusu', 'konu']], 0.7], ['liste', 'kisiler', [K_SINIF, K_NO, ['Adı Soyadı', 5.6, 'ad'], ['Teslim Tarihi', 3, ''], ['İmza', 3, '']], 22, 0.62], ['imzalar', [['ogretmen', 'Ders Öğretmeni'], ['mudur', 'Okul Müdürü']]]] },
    { ad: 'Başarı Belgesi', yatay: 1, a: [OGRENCILER, alan('ad', 'Başarı Gösterilen Çalışma', 'metin', { l: FAALIYET }), alan('tarih', 'Belge Tarihi', 'tarih'), alan('ogretmen', 'Sorumlu Öğretmen', 'ogretmen'), MUDUR],
      y: [['belge', 'BAŞARI BELGESİ', '{ad|……………………………………………………} kapsamında gösterdiğin başarıdan dolayı seni kutlar, başarılarının devamını dileriz.']] },
    { ad: 'Katılım Belgesi', yatay: 1, a: [alan('ad', 'Faaliyetin Adı', 'metin', { l: FAALIYET }), OGRENCILER, alan('tarih', 'Belge Tarihi', 'tarih'), alan('ogretmen', 'Sorumlu Öğretmen', 'ogretmen'), MUDUR],
      y: [['belge', 'KATILIM BELGESİ', '{ad|……………………………………………………} kapsamındaki çalışmalara katılarak gösterdiğin ilgi ve emek için teşekkür ederiz.']] },
    { ad: 'Malzeme / Zimmet Teslim Tutanağı', a: [alan('tarih', 'Teslim Tarihi', 'tarih'), alan('yer', 'Kullanılacağı Yer'), alan('malzeme', 'Malzemeler (Her Satıra: Ad, Adet, Açıklama)', 'uzun', { l: [] }), alan('eden', 'Teslim Eden', 'ogretmen'), alan('ogretmen', 'Teslim Alan', 'ogretmen'), MUDUR],
      y: [['antet', 'MALZEME TESLİM TUTANAĞI'], ['bilgi', [['Teslim Tarihi', 'tarih', 'Kullanılacağı Yer', 'yer']]], ['satirlar', 'malzeme', [['Malzemenin Adı', 7.6], ['Adet', 2], ['Seri No / Açıklama', 6.2]], 14, 0.7], ['p', 'Yukarıda adı ve adedi yazılı malzemeler sağlam ve eksiksiz olarak teslim edilmiş, teslim alınmıştır.', { ara: 8 }], ['imzalar', [['eden', 'Teslim Eden'], ['ogretmen', 'Teslim Alan'], ['mudur', 'Okul Müdürü']]]] },
    { ad: 'Nöbet Günlük Raporu', a: [alan('tarih', 'Nöbet Tarihi', 'tarih'), alan('yer', 'Nöbet Yeri', 'metin', { l: ['Bahçe', 'Giriş Kat', '1. Kat', '2. Kat', '3. Kat', 'Kantin', 'Pansiyon'] }), alan('ogretmen', 'Nöbetçi Öğretmen', 'ogretmen'), alan('gorevli', 'Nöbetçi Öğretmen', 'ogretmen'), alan('bosDers', 'Boş Geçen Dersler ve Yapılan Görevlendirme', 'uzun', { l: ['Boş geçen ders olmamıştır.'] }),
      alan('duzen', 'Binanın ve Bahçenin Durumu', 'uzun', { l: ['Derslikler ve koridorlar düzenli bulunmuştur.', 'Bahçe ve giriş kontrol edilmiştir.', 'Lavaboların temizliği kontrol edilmiştir.'] }), alan('olay', 'Nöbet Sırasındaki Olaylar', 'uzun', { l: ['Olumsuz bir durum yaşanmamıştır.'] }), alan('oneri', 'Görüş ve Öneriler', 'uzun', { l: [] }), YARDIMCI],
      y: [['antet', 'NÖBET GÜNLÜK RAPORU'], ['bilgi', [['Nöbet Tarihi', 'tarih', 'Nöbet Yeri', 'yer']]], ['alanlar', [['Boş Geçen Dersler ve Yapılan Görevlendirme', 'bosDers', 3.4], ['Binanın ve Bahçenin Durumu', 'duzen', 3.4], ['Nöbet Sırasındaki Olaylar', 'olay', 5], ['Görüş ve Öneriler', 'oneri', 2.6]]], ['imzalar', [['ogretmen', 'Nöbetçi Öğretmen'], ['gorevli', 'Nöbetçi Öğretmen'], ['yardimci', 'Müdür Yardımcısı']]]] },
    { ad: 'Öğretmen İzin Dilekçesi', a: [alan('tarih', 'Dilekçe Tarihi', 'tarih'), alan('ogretmen', 'Öğretmen', 'ogretmen'), alan('brans', 'Branşı'), alan('tur', 'İzin Türü', 'metin', { l: ['Mazeret İzni', 'Yıllık İzin', 'Aylıksız İzin'] }), alan('neden', 'İzin Nedeni', 'metin', { l: ['Ailevi Durum', 'Sağlık Kontrolü', 'Evlilik', 'Doğum', 'Vefat', 'Sınav'] }), alan('gidis', 'İzin Başlangıcı', 'tarih'), alan('donus', 'İzin Bitişi', 'tarih'), alan('gun', 'Gün Sayısı', 'sayi'), alan('adres', 'İzin Adresi'), alan('tel', 'Telefon', 'tel'), MUDUR],
      y: [['p', '@mudurlugune', { hiza: 'c', b: 1, sz: 12, once: 60, ara: 24 }], ['p', 'Okulunuzda {brans:k|………………………} öğretmeni olarak görev yapmaktayım. {gidis} – {donus} tarihleri arasında {neden:k|………………………………} nedeniyle {gun|……} gün {tur:k|………………………} kullanmak istiyorum.', { ara: 4, girinti: 1 }], ['p', 'Gereğini bilgilerinize arz ederim.', { ara: 24, girinti: 1 }],
        ['sag', 'ogretmen', 'Öğretmen', 'tarih', 'İmza'], ['bosluk', 30], ['bilgi', [['İzin Adresi', 'adres'], ['Telefon', 'tel']]], ['bosluk', 40], ['p', 'Uygundur', { hiza: 'c', ara: 4 }], ['imzalar', [['mudur', 'Okul Müdürü']]]] }
  );
  function duzen(b, B, v) {
    var o = v.ogrenci || {}, bir = function (k) { return b.a.filter(function (x) { return x.k === k; })[0] || {}; };
    function deger(k) {
      if (k.indexOf('{') !== -1) return doldurYazi(k);
      if (k === '@ad') return o.ad || ''; if (k === '@sinifNo') return sinifNo(v);
      if (k === '@siniflar') return (v.kisiler || []).map(function (x) { return x.sinif; }).filter(function (x, i, l) { return x && l.indexOf(x) === i; }).join(', ');
      var a = bir(k);
      return a.t === 'tarih' ? tarihYaz(v[k]) : a.t === 'saat' ? saat(v) : a.t === 'cok' ? secenek(a.l, v[k], v[k + 'Diger']) : v[k] || '';
    }
    function doldurYazi(m) {
      return m.replace(/\{(@?\w+)(?::([kb]))?(?:\|([^}]*))?\}/g, function (_, k, h, bos) { var d = deger(k) || bos || ''; return h === 'k' ? d.toLocaleLowerCase('tr') : h === 'b' ? d.toLocaleUpperCase('tr') : d; });
    }
    function ikili(l) { return l.map(function (x) { return [deger(x[0]), x[1]]; }); }
    function sirali(kafa, satirlar, bos, yuk) { B.liste(['Sıra'].concat(kafa.map(function (k) { return k[0]; })), [1.2].concat(kafa.map(function (k) { return k[1]; })), doldur(satirlar.map(function (s, i) { return [i + 1].concat(s); }), bos, kafa.length + 1), yuk); }
    var ADIM = {
      antet: function (m) { B.antet(doldurYazi(m)); },
      baslik: function (m) { B.p(m, { b: 1, ara: 3 }); },
      p: function (m, ek) { B.p(m === '@mudurlugune' ? mudurluk() + 'NE' : doldurYazi(m), ek); },
      bosluk: function (n) { B.bosluk(n); },
      sayfa: function () { B.p('', { bosluk: 1, sayfa: 1 }); },
      bilgi: function (l, yuk) { B.bilgi(l.map(function (x) { return x.map(function (m, i) { return i % 2 ? deger(m) : m; }); }), yuk); },
      alanlar: function (l) { B.alanlar(l.map(function (x) { return [x[0], deger(x[1]), x[2]]; })); },
      imzalar: function (l) { B.imzalar(ikili(l)); },
      sag: function (k, unvan, tarih, imza) { B.mudurSag(deger(k), v[tarih] || '', unvan, imza); },
      liste: function (k, kafa, bos, yuk) { sirali(kafa, (v[k] || []).map(function (x) { return kafa.map(function (s) { return s[2] ? x[s[2]] : ''; }); }), bos, yuk); },
      satirlar: function (k, kafa, bos, yuk) { sirali(kafa, (v[k] || '').split('\n').filter(function (m) { return m.trim(); }).map(function (m) { var p = m.split(',').map(function (x) { return x.trim(); }), n = kafa.length; return kafa.map(function (_, i) { return i < n - 1 ? p[i] || '' : p.slice(i).join(', '); }); }), bos, yuk); },
      cizelge: function (k, sutun, bos, yuk) {
        var s = (v[sutun] || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 8); if (!s.length) s = ['İmza'];
        ADIM.liste(k, [['Sınıfı', 1.6, 'sinif'], ['Okul No', 1.9, 'no'], ['Adı Soyadı', 5.3, 'ad']].concat(s.map(function (x) { return [x, 7 / s.length, '']; })), bos, yuk);
      },
      belge: function (ad, metin) {   // her öğrenciye bir sayfa
        var l = (v.kisiler || []).length ? v.kisiler : [{ ad: '' }];
        l.forEach(function (x, i) {
          B.p('', { bosluk: 20, sayfa: i > 0 }); B.antet(''); B.p(ad, { hiza: 'c', b: 1, sz: 30, once: 16, ara: 36 });
          B.p(x.ad || '……………………………………………', { hiza: 'c', b: 1, sz: 22, ara: 4 }); B.p([x.sinif, x.no].filter(Boolean).join(' / '), { hiza: 'c', sz: 13, ara: 30 });
          B.p(doldurYazi(metin), { hiza: 'c', sz: 16, ara: 32 }); B.p(deger('tarih'), { hiza: 'c', sz: 13, ara: 24 }); B.imzalar([[v.ogretmen, 'Sorumlu Öğretmen'], [v.mudur, 'Okul Müdürü']]);
        });
      }
    };
    b.y.forEach(function (x) { ADIM[x[0]].apply(null, x.slice(1)); });
  }
  function parcala(b, v) { var B = Belge(); if (b.y) duzen(b, B, v); else b.yap(B, v, v.ogrenci || {}); if (!b.yatay) tamamla(B, v); return B.parcalar; }
  // İmzacı ve belgeyi oluşturan her belgede bulunur: şablonda geçmiyorsa sona eklenir.
  function tamamla(B, v) {
    function gecer(ad) { return B.parcalar.some(function (p) { return p.en ? p.satirlar.some(function (s) { return s.c.some(function (h) { return String(h.m || '').indexOf(ad) !== -1; }); }) : p.m.indexOf(ad) !== -1; }); }
    var yetkili = v.mudur === undefined ? KURUM.yetkili : v.mudur;
    if (yetkili && !gecer(yetkili)) { B.bosluk(8); B.mudurSag(yetkili); }
    if (KURUM.olusturan && !gecer(KURUM.olusturan)) B.p('Belgeyi Oluşturan: ' + KURUM.olusturan + (KURUM.gorev ? ' (' + KURUM.gorev + ')' : ''), { sz: 9, once: 6 });
  }
  function ekler(l, v) {
    var s = v.ekler || [];
    return 'Ekler:   ' + secenek(l, s, v.eklerDiger).replace(/(☐|☒) Fotoğraf/, function (_, k) { return k + ' Fotoğraf (' + (v.foto || '……') + ' adet)'; });
  }

  // ─────────── WORD (.docx) ───────────
  function xml(m) { return String(m).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function tw(cm) { return Math.round(cm * 566.93); }
  var HIZA = { c: 'center', r: 'right', l: 'left' };
  function wp(m, o) {
    var sz = o.sz || 11;
    var kosu = String(m).split(/([☐☒])/).filter(Boolean).map(function (x) {
      var kutu = x === '☐' || x === '☒';
      return '<w:r><w:rPr>' + (kutu ? '<w:rFonts w:ascii="Segoe UI Symbol" w:hAnsi="Segoe UI Symbol" w:eastAsia="Segoe UI Symbol" w:cs="Segoe UI Symbol"/>' : '') + (o.b && !kutu ? '<w:b/>' : '') + '<w:sz w:val="' + Math.round(sz * 2) + '"/></w:rPr><w:t xml:space="preserve">' + xml(x) + '</w:t></w:r>';
    }).join('');
    return '<w:p><w:pPr>' + (o.kalsin ? '<w:keepNext/>' : '') + (o.sayfa ? '<w:pageBreakBefore/>' : '') + '<w:spacing w:before="' + (o.once || 0) * 20 + '" w:after="' + (o.ara || 0) * 20 + '"' + (o.bosluk ? ' w:line="' + o.bosluk * 20 + '" w:lineRule="exact"' : o.girinti ? ' w:line="300" w:lineRule="auto"' : '') + '/>' +
      (o.girinti ? '<w:ind w:firstLine="709"/>' : '') + '<w:jc w:val="' + (HIZA[o.hiza] || (o.girinti ? 'both' : 'left')) + '"/></w:pPr>' + kosu + '</w:p>';
  }
  function wTablo(t) {
    var kenar = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (k) { return '<w:' + k + ' w:val="' + (t.cizgi ? 'single' : 'nil') + '"' + (t.cizgi ? ' w:sz="4" w:space="0" w:color="000000"' : '') + '/>'; }).join('');
    return '<w:tbl><w:tblPr><w:tblW w:w="' + tw(t.en.reduce(function (a, b) { return a + b; }, 0)) + '" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>' + kenar + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>' + t.en.map(function (e) { return '<w:gridCol w:w="' + tw(e) + '"/>'; }).join('') + '</w:tblGrid>' +
      t.satirlar.map(function (s) {
        var i = 0;
        return '<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="' + tw(s.h) + '" w:hRule="atLeast"/>' + (s.baslik ? '<w:tblHeader/>' : '') + '</w:trPr>' + s.c.map(function (h) {
          var n = h.bir || 1, en = 0; for (var q = 0; q < n; q++) en += t.en[i++];
          return '<w:tc><w:tcPr><w:tcW w:w="' + tw(en) + '" w:type="dxa"/>' + (n > 1 ? '<w:gridSpan w:val="' + n + '"/>' : '') + (h.gri ? '<w:shd w:val="clear" w:color="auto" w:fill="EFEFEF"/>' : '') + '<w:vAlign w:val="' + (h.ust ? 'top' : 'center') + '"/></w:tcPr>' +
            String(h.m || '').split('\n').map(function (m) { return wp(m, { b: h.b, sz: h.sz || 10.5, hiza: h.hiza, kalsin: s.kalsin }); }).join('') + '</w:tc>';
        }).join('') + '</w:tr>';
      }).join('') + '</w:tbl>';
  }
  function docx(parcalar, ad, yatay) {
    var govde = parcalar.map(function (p, i) {
      // Word arka arkaya iki tabloyu birleştirir: aralarına görünmeyen satır girer.
      return p.en ? (i && parcalar[i - 1].en ? wp('', { bosluk: 1 }) : '') + wTablo(p) : wp(p.m, p);
    }).join('') + (parcalar[parcalar.length - 1].en ? wp('', { bosluk: 1 }) : '');
    var W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', bas = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006/';
    return zip([
      ['[Content_Types].xml', bas + '<Types xmlns="' + P + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
      ['_rels/.rels', bas + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="' + P + 'relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
      ['docProps/core.xml', bas + '<cp:coreProperties xmlns:cp="' + P + 'metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>' + xml(ad) + '</dc:title><dc:creator>' + xml(KURUM.okul) + '</dc:creator></cp:coreProperties>'],
      ['word/_rels/document.xml.rels', bas + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + R + '/styles" Target="styles.xml"/></Relationships>'],
      ['word/styles.xml', bas + '<w:styles ' + W + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="22"/><w:lang w:val="tr-TR"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>'],
      ['word/document.xml', bas + '<w:document ' + W + ' xmlns:r="' + R + '" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>' + govde + '<w:sectPr><w:pgSz ' + (yatay ? 'w:w="16838" w:h="11906" w:orient="landscape"' : 'w:w="11906" w:h="16838"') + '/><w:pgMar w:top="794" w:right="1134" w:bottom="737" w:left="1134" w:header="400" w:footer="400" w:gutter="0"/>' +
        (yatay ? '<w:pgBorders w:offsetFrom="page">' + ['top', 'left', 'bottom', 'right'].map(function (k) { return '<w:' + k + ' w:val="double" w:sz="12" w:space="24" w:color="000000"/>'; }).join('') + '</w:pgBorders>' : '') + '</w:sectPr></w:body></w:document>']
    ]);
  }
  var CRC = null;
  function crc32(d) {
    if (!CRC) { CRC = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
    var s = 0xFFFFFFFF; for (var i = 0; i < d.length; i++) s = CRC[(s ^ d[i]) & 255] ^ (s >>> 8);
    return (s ^ 0xFFFFFFFF) >>> 0;
  }
  function zip(dosyalar) {   // sıkıştırmasız zip
    var kod = new TextEncoder(), govde = [], dizin = [], konum = 0, dizinBoy = 0;
    dosyalar.forEach(function (f) {
      var ad = kod.encode(f[0]), v = typeof f[1] === 'string' ? kod.encode(f[1]) : new Uint8Array(f[1]), crc = crc32(v);
      function kayit(boy, merkez) {
        var b = new DataView(new ArrayBuffer(boy)), k = merkez ? 2 : 0;
        b.setUint32(0, merkez ? 0x02014b50 : 0x04034b50, true); if (merkez) b.setUint16(4, 20, true);
        b.setUint16(4 + k, 20, true); b.setUint16(6 + k, 0x0800, true); b.setUint16(12 + k, 0x21, true); b.setUint32(14 + k, crc, true); b.setUint32(18 + k, v.length, true); b.setUint32(22 + k, v.length, true); b.setUint16(26 + k, ad.length, true);
        if (merkez) b.setUint32(42, konum, true);
        return new Uint8Array(b.buffer);
      }
      dizin.push(kayit(46, true), ad); dizinBoy += 46 + ad.length;
      govde.push(kayit(30, false), ad, v); konum += 30 + ad.length + v.length;
    });
    var son = new DataView(new ArrayBuffer(22));
    son.setUint32(0, 0x06054b50, true); son.setUint16(8, dosyalar.length, true); son.setUint16(10, dosyalar.length, true); son.setUint32(12, dizinBoy, true); son.setUint32(16, konum, true);
    return new Blob(govde.concat(dizin, [new Uint8Array(son.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  // ─────────── PDF (A4 tuvali) ───────────
  // bitti(tuval): biten sayfayı hemen dosyaya çevirir; sınıf boyu belgede tuvaller bellekte birikmez.
  function tuvaller(parcalar, yatay, bitti) {
    var CM = 88, PT = CM / 28.3465, W = Math.round((yatay ? 29.7 : 21) * CM), H = Math.round((yatay ? 21 : 29.7) * CM), SOL = 2 * CM, UST = 1.4 * CM, ALT = H - 1.3 * CM, l = [], c, y;
    function kapat() { if (bitti && l.length) l.push(bitti(l.pop())); }
    function cerceve(b, k) { c.lineWidth = k; c.strokeRect(b * CM, b * CM, W - 2 * b * CM, H - 2 * b * CM); }
    function yeni() { kapat(); var t = document.createElement('canvas'); t.width = W; t.height = H; c = t.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = '#000'; c.textBaseline = 'alphabetic'; if (yatay) { cerceve(0.8, 4); cerceve(0.95, 1.6); } l.push(t); y = UST; }
    function font(sz, b) { c.font = (b ? '700 ' : '400 ') + sz * PT + 'px "Times New Roman", Tinos, "Liberation Serif", serif'; }
    function satirla(m, gen, ilk) {
      var cik = [];
      String(m || '').split('\n').forEach(function (par) {
        var s = '', bosluk = ilk || 0;
        par.split(/(\s+)/).forEach(function (k) {
          while (c.measureText(s + k).width > gen - bosluk) {
            if (s.trim()) { cik.push(s.replace(/\s+$/, '')); s = ''; bosluk = 0; if (/^\s+$/.test(k)) { k = ''; break; } continue; }
            var n = k.length - 1; while (n > 1 && c.measureText(k.slice(0, n)).width > gen - bosluk) n--;
            if (k.length <= 1) break;
            cik.push(k.slice(0, n)); k = k.slice(n); bosluk = 0;
          }
          s += k;
        });
        cik.push(s);
      });
      return cik;
    }
    function satirYaz(m, x, taban, gen, hiza) { var g = c.measureText(m).width; c.fillText(m, hiza === 'c' ? x + (gen - g) / 2 : hiza === 'r' ? x + gen - g : x, taban); }
    function olc(t, s) {
      var i = 0, boy = s.h * CM;
      var h = s.c.map(function (k) {
        var en = 0; for (var q = 0; q < (k.bir || 1); q++) en += t.en[i++] * CM;
        var sz = k.sz || 10.5; font(sz, k.b);
        var satir = satirla(k.m, en - 0.38 * CM), aralik = sz * PT * 1.15;
        boy = Math.max(boy, satir.length * aralik + 0.12 * CM);
        return { k: k, en: en, satir: satir, aralik: aralik, sz: sz };
      });
      return { s: s, h: h, boy: boy };
    }
    function ciz(t, o) {
      var x = (W - t.en.reduce(function (a, b) { return a + b; }, 0) * CM) / 2;
      o.h.forEach(function (h) {
        if (h.k.gri) { c.fillStyle = '#efefef'; c.fillRect(x, y, h.en, o.boy); c.fillStyle = '#000'; }
        if (t.cizgi) { c.lineWidth = 1.6; c.strokeStyle = '#000'; c.strokeRect(x, y, h.en, o.boy); }
        font(h.sz, h.k.b);
        var yy = h.k.ust ? y + 0.04 * CM : y + (o.boy - h.satir.length * h.aralik) / 2;
        h.satir.forEach(function (m, n) { satirYaz(m, x + 0.19 * CM, yy + n * h.aralik + h.sz * PT * 0.92, h.en - 0.38 * CM, h.k.hiza); });
        x += h.en;
      });
      y += o.boy;
    }
    yeni();
    parcalar.forEach(function (p, pi) {
      if (p.sayfa) yeni();
      if (p.bosluk) { y += p.bosluk * PT; return; }
      if (p.en) {
        var sat = p.satirlar.map(function (s) { return olc(p, s); }), kafa = sat[0].s.baslik ? sat[0] : null;
        sat.forEach(function (o, i) {
          var gerek = o.boy; for (var j = i; sat[j].s.kalsin && sat[j + 1]; j++) gerek += sat[j + 1].boy;
          if (p.satirlar.length === 1 && p.satirlar[0].kalsin && parcalar[pi + 1]) gerek += 3 * CM;
          if (y + Math.min(gerek, ALT - UST) > ALT + 1) { yeni(); if (kafa && i) ciz(p, kafa); }
          ciz(p, o);
        });
        return;
      }
      var sz = p.sz || 11, aralik = sz * PT * (p.girinti ? 1.44 : 1.15), ilk = p.girinti ? 1.25 * CM : 0; font(sz, p.b);
      var s = satirla(p.m, W - 2 * SOL, ilk); y += (p.once || 0) * PT;
      if (y + s.length * aralik > ALT) { yeni(); }
      font(sz, p.b);
      s.forEach(function (m, n) { satirYaz(m, SOL + (n ? 0 : ilk), y + sz * PT * 0.95, W - 2 * SOL, p.hiza); y += aralik; });
      y += (p.ara || 0) * PT;
    });
    kapat();
    return l;
  }

  return { siniflar: SINIFLAR, belgeler: BELGELER, kurum: KURUM, parcala: parcala, docx: docx, tuvaller: tuvaller, tarihYaz: tarihYaz };
})();
