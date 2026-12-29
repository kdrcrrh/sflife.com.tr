// CRRH-DOC ekranları. Hiçbir bilgi sunucuya gönderilmez.
(function () {
  function yap(etiket, sinif, metin) { var e = document.createElement(etiket); if (sinif) e.className = sinif; if (metin != null) e.textContent = metin; return e; }
  function el(id) { return document.getElementById(id); }
  function oku(k, ad) { try { return k.getItem(ad); } catch (e) { return null; } }
  function sakla(k, ad, d) { try { k.setItem(ad, d); } catch (e) {} }
  var secili = null, degerler = {}, taslaklar = {}, sayac = 0, KURUM = CRRH.kurum;

  if (window.CrrhKopru) document.documentElement.classList.add("uygulama");
  // ─────────── RENK PALETİ ───────────
  var TEMALAR = [['yesil', 'Premium Yeşil'], ['gozlemevi', 'Gözlemevi'], ['metro', 'Metro'], ['prizma', 'Prizma'], ['usturlap', 'Usturlap'], ['sarmal', 'Sarmal'], ['defter', 'Defter'], ['elementler', 'Elementler'], ['mikroskop', 'Mikroskop'], ['tahta', 'Kara Tahta'], ['devre', 'Devre Kartı'], ['sanat', 'Sanat'], ['edebiyat', 'Edebiyat'], ['bilgisayar', 'Bilgisayar'], ['yapayzeka', 'Yapay Zeka']];
  TEMALAR.forEach(function (t) { var o = yap('option', '', t[1]); o.value = t[0]; el('tema').appendChild(o); });
  function temaKoy(t) { document.documentElement.dataset.tema = t; el('tema').value = t; }
  var kayitliTema = oku(localStorage, 'crrh-tema');
  temaKoy(TEMALAR.some(function (t) { return t[0] === kayitliTema; }) ? kayitliTema : 'yesil');
  el('tema').onchange = function () { temaKoy(this.value); sakla(localStorage, 'crrh-tema', this.value); };

  // ─────────── OKUL TÜRÜ ───────────
  // Seçilen tür ad kutusunun sonuna yazılır; kullanıcı yalnız okulun özel adını ekler.
  var TURLER = [['Ortaokul', ['Ortaokulu', 'İmam Hatip Ortaokulu', 'Yatılı Bölge Ortaokulu']],
    ['Lise', ['Anadolu Lisesi', 'Fen Lisesi', 'Sosyal Bilimler Lisesi', 'Anadolu İmam Hatip Lisesi', 'Proje İmam Hatip Lisesi', 'Mesleki ve Teknik Anadolu Lisesi', 'Çok Programlı Anadolu Lisesi', 'Güzel Sanatlar Lisesi', 'Spor Lisesi']],
    ['Diğer', ['Anaokulu', 'İlkokulu', 'Özel Eğitim Uygulama Okulu', 'Bilim ve Sanat Merkezi', 'Halk Eğitimi Merkezi']]];
  var turAdlari = [];
  TURLER.forEach(function (k) {
    var g = yap('optgroup'); g.label = k[0];
    k[1].forEach(function (t) { turAdlari.push(t); var o = yap('option', '', t); o.value = t; g.appendChild(o); });
    el('g-tur').appendChild(g);
  });
  function turBul(ad) {   // en uzun eşleşen: "Anadolu İmam Hatip Lisesi", "İmam Hatip Ortaokulu"
    var a = ' ' + ad.trim().toLocaleUpperCase('tr');
    return turAdlari.filter(function (t) { return a.endsWith(' ' + t.toLocaleUpperCase('tr')); }).sort(function (x, y) { return y.length - x.length; })[0] || '';
  }
  function adDenetle() { var v = el('g-okul').value.trim(); el('g-okul').setCustomValidity(v && turBul(v) === v ? 'Okulun adını da yazın.' : ''); }
  el('g-tur').onchange = function () {
    var e = el('g-okul'), v = e.value.trim(), eski = turBul(v), ozel = v.slice(0, v.length - eski.length).trim();
    if (!this.value) return;
    e.value = ozel + ' ' + this.value; adDenetle();
    if (!ozel) { e.focus(); e.setSelectionRange(0, 0); }
  };
  el('g-okul').oninput = function () { el('g-tur').value = turBul(this.value); adDenetle(); };

  // ─────────── EKRANLAR ───────────
  function goster(ad) {
    ['giris', 'katalog', 'form'].forEach(function (e) { el('ekran-' + e).hidden = e !== ad; });
    el('geri').hidden = ad !== 'form';
    el('baslik').textContent = ad === 'form' ? secili.ad : 'CRRH-DOC';
    scrollTo(0, 0);
  }
  function katalogAc() {
    el('kurum-ozet').textContent = KURUM.okul + ' · Oluşturan: ' + KURUM.olusturan + ' · İmza: ' + KURUM.yetkili + ' (' + KURUM.unvan + ')';
    goster('katalog'); onizlemeleriCiz();
  }
  function formAc(i) {
    secili = CRRH.belgeler[i];
    degerler = taslaklar[i] = taslaklar[i] || {};   // aynı şablona dönülünce yazılanlar durur
    el('mesaj').textContent = ''; formCiz(); goster('form');
  }
  window.onpopstate = function (e) { if (!KURUM.okul) return goster('giris'); var i = e.state && e.state.sablon; if (i != null) formAc(i); else katalogAc(); };
  el('geri').onclick = function () { history.back(); };
  el('kurum-degistir').onclick = function () { goster('giris'); };
  var GIRIS = ['okul', 'yetkili', 'unvan', 'olusturan', 'gorev'];   // KURUM alanları; formdaki kutular g-<ad>
  el('giris-formu').onsubmit = function (e) {
    e.preventDefault();
    var d = GIRIS.map(function (k) { return el('g-' + k).value.trim(); });
    if (d.some(function (x) { return !x; })) return;
    GIRIS.forEach(function (k, i) { KURUM[k] = d[i]; });
    sakla(sessionStorage, 'crrh-kurum', JSON.stringify(d));
    Object.keys(taslaklar).forEach(function (i) { delete taslaklar[i].mudur; delete taslaklar[i].ogretmen; });
    katalogKur(); katalogAc();
  };

  // ─────────── KATALOG ───────────
  // Kartta şablonun boş hâlinin ilk sayfası, belgeyi çizen kodla çizilir.
  var kartlar = [], ciziyor = false, tur = 0;
  function katalogKur() {
    tur++; ciziyor = false; el('katalog').textContent = '';
    kartlar = CRRH.belgeler.map(function (b, i) {
      var d = yap('button', 'sablon'), kagit = yap('span', 'kagit'); d.type = 'button';
      d.append(kagit, yap('b', '', b.ad));
      d.onclick = function () { history.pushState({ sablon: i }, ''); formAc(i); };
      el('katalog').appendChild(d);
      return { b: b, kagit: kagit };
    });
  }
  function onizlemeleriCiz() {
    if (ciziyor) return; ciziyor = true;
    var bu = tur;
    (function sonraki() {   // teker teker: sayfa takılmasın, tuvaller birikmesin
      if (bu !== tur) return;
      var x = kartlar.filter(function (k) { return !k.kagit.firstChild; })[0];
      if (!x) { ciziyor = false; return; }
      var s = CRRH.tuvaller(CRRH.parcala(x.b, { mudur: KURUM.yetkili, ogretmen: KURUM.olusturan }), x.b.yatay), t = yap('canvas'), c = t.getContext('2d');
      t.width = 420; t.height = Math.round(420 * s[0].height / s[0].width); t.setAttribute('aria-hidden', 'true');
      c.imageSmoothingQuality = 'high'; c.drawImage(s[0], 0, 0, t.width, t.height);
      s.forEach(function (y) { y.width = y.height = 0; });
      x.kagit.appendChild(t); setTimeout(sonraki, 0);
    })();
  }

  // ─────────── FORM ───────────
  function etiketli(ad, e) { var l = yap('label', '', ad); l.appendChild(e); return l; }
  function yazi(yer, ek) { var e = yap('input'); e.autocomplete = 'off'; e.maxLength = 160; e.placeholder = yer || ''; Object.assign(e, ek); return e; }
  function girdi(tip, k, ek) {
    var e = yazi('', Object.assign({ type: tip }, ek));
    e.value = degerler[k] || ''; e.oninput = function () { degerler[k] = e.value.trim(); }; return e;
  }
  function dugme(metin, sinif, is) { var d = yap('button', sinif, metin); d.type = 'button'; d.onclick = is; return d; }
  function cip(metin, secik, is) { var d = dugme(metin, 'cip', is); if (secik != null) d.setAttribute('aria-pressed', secik); return d; }
  // Hazır seçenekler: listeden seçilir, listede yoksa yazılır. liste öğesi yazı ya da [küme adı, yazılar].
  function secmeli(ad, liste, deger, degisti) {
    var kap = yap('div', 'alan secmeli'), s = yap('select'), e = yazi('', { value: deger || '' }), hepsi = [];
    function ekle(yer, v, m) { var o = yap('option', '', m); o.value = v; yer.appendChild(o); }
    ekle(s, '', 'Seçin…');
    liste.forEach(function (x) {
      if (!Array.isArray(x)) { hepsi.push(x); return ekle(s, x, x); }
      var g = yap('optgroup'); g.label = x[0]; x[1].forEach(function (y) { hepsi.push(y); ekle(g, y, y); }); s.appendChild(g);
    });
    ekle(s, '*', 'Kendim Yazacağım');
    s.value = !deger ? '' : hepsi.indexOf(deger) !== -1 ? deger : '*';
    e.hidden = s.value !== '*'; e.setAttribute('aria-label', ad);
    e.oninput = function () { degisti(e.value.trim()); };
    s.onchange = function () { var d = s.value === '*'; e.hidden = !d; degisti(d ? e.value.trim() : s.value); if (d) e.focus(); };
    kap.append(etiketli(ad, s), e); return kap;
  }
  function menulu(a) {
    if (!a.l || !a.l.length) return etiketli(a.ad, girdi('text', a.k));
    return secmeli(a.ad, a.l, degerler[a.k], function (v) { degerler[a.k] = v; });
  }
  function kisiListesi(a) {
    var ogretmen = a.t === 'ogretmenler', l = degerler[a.k] = degerler[a.k] || [];
    var k = yap('div', 'alan kisiler'), baslik = yap('p', 'alan-adi'), cipler = yap('div', 'cipler'), satir = yap('div', 'ekle-satir');
    var sinif = '';
    if (!ogretmen) satir.appendChild(secmeli('Sınıfı', CRRH.siniflar, '', function (v) { sinif = v; }));
    var kutular = (ogretmen ? [['ad', 'Adı Soyadı'], ['brans', 'Branşı']] : [['no', 'Okul No'], ['ad', 'Adı Soyadı']]).map(function (x) {
      var e = yazi(x[1], { maxLength: 80 }); e.setAttribute('aria-label', x[1]); e.dataset.k = x[0];
      e.onkeydown = function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); ekle(); } };
      satir.appendChild(e); return e;
    });
    function ciz() {
      baslik.textContent = a.ad + (l.length ? ' (' + l.length + ')' : ''); cipler.textContent = '';
      l.forEach(function (x, i) {
        var d = cip([x.no, x.ad, x.sinif || x.brans].filter(Boolean).join(' · ') + ' ×', null, function () { l.splice(i, 1); ciz(); });
        d.setAttribute('aria-label', x.ad + ': Çıkar'); cipler.appendChild(d);
      });
    }
    function ekle() {
      var x = {}; kutular.forEach(function (e) { x[e.dataset.k] = e.value.trim(); });
      if (!x.ad) return kutular[ogretmen ? 0 : 1].focus();
      if (!ogretmen) x.sinif = sinif;   // sınıf menüde kalır: aynı sınıftan art arda yazılır
      l.push(x); kutular.forEach(function (e) { e.value = ''; }); ciz();
      kutular[0].focus();
    }
    satir.appendChild(dugme('Ekle', 'kucuk', ekle));
    var toplu = yap('details'), ta = yap('textarea'); ta.rows = 6;
    ta.placeholder = ogretmen ? 'Her satıra bir öğretmen:\nAdı Soyadı, Branşı' : 'Her satıra bir öğrenci:\nSınıfı, Okul No, Adı Soyadı\nyalnız Adı Soyadı da olur';
    ta.setAttribute('aria-label', 'Toplu Liste');
    toplu.append(yap('summary', '', 'Listeyi Toplu Yapıştır'), ta, dugme('Listeyi Ekle', 'kucuk', function () {
      ta.value.split('\n').forEach(function (m) {
        var p = m.split(/[\t,;]/).map(function (x) { return x.trim(); }).filter(Boolean);
        if (!p.length) return;
        if (ogretmen) l.push({ ad: p[0], brans: p.slice(1).join(', ') });
        else l.push(p.length >= 3 ? { sinif: p[0], no: p[1], ad: p.slice(2).join(' ') } : p.length === 2 ? { sinif: '', no: p[0], ad: p[1] } : { sinif: '', no: '', ad: p[0] });
      });
      ta.value = ''; ciz();
    }));
    k.append(baslik, cipler, satir, toplu); ciz(); return k;
  }
  function bugun() { var t = new Date(), iki = function (s) { return ('0' + s).slice(-2); }; return t.getFullYear() + '-' + iki(t.getMonth() + 1) + '-' + iki(t.getDate()); }
  function alanCiz(a) {
    var k = yap('div', 'alan');
    if (a.t === 'tarih' && degerler[a.k] === undefined) degerler[a.k] = bugun();   // silinirse boş kalır
    if (a.t === 'tarih' || a.t === 'zaman') return etiketli(a.ad, girdi(a.t === 'tarih' ? 'date' : 'time', a.k));
    if (a.t === 'sayi') return etiketli(a.ad, girdi('number', a.k, { min: 0, inputMode: 'numeric' }));
    if (a.t === 'tel') return etiketli(a.ad, girdi('tel', a.k, { maxLength: 20 }));
    if (a.t === 'saat') { k.className = 'iki'; k.append(etiketli(a.ad + ' (Başlangıç)', girdi('time', 'saat1')), etiketli(a.ad + ' (Bitiş)', girdi('time', 'saat2'))); return k; }
    if (a.t === 'ogretmen') { if (a.k === 'ogretmen' && degerler.ogretmen === undefined) degerler.ogretmen = KURUM.olusturan; return etiketli(a.ad, girdi('text', a.k)); }
    if (a.t === 'mudur') { if (degerler.mudur === undefined) degerler.mudur = KURUM.yetkili; return etiketli(KURUM.unvan, girdi('text', 'mudur')); }
    if (a.t === 'metin') return menulu(a);
    if (a.t === 'cok') {
      var secim = degerler[a.k] = degerler[a.k] || [], c = yap('div', 'cipler');
      a.l.forEach(function (m) {
        var d = cip(m, secim.indexOf(m) !== -1, function () { var i = secim.indexOf(m); if (i === -1) secim.push(m); else secim.splice(i, 1); d.setAttribute('aria-pressed', i === -1); });
        c.appendChild(d);
      });
      k.append(yap('p', 'alan-adi', a.ad), c);
      if (a.diger) { var e = girdi('text', a.k + 'Diger', { placeholder: 'Diğer', maxLength: 60 }); e.setAttribute('aria-label', a.ad + ' (Diğer)'); k.appendChild(e); }
      return k;
    }
    if (a.t === 'uzun') {
      var ta = yap('textarea'), cu = yap('div', 'cipler'); ta.rows = 4; ta.maxLength = 1400; ta.value = degerler[a.k] || ''; ta.oninput = function () { degerler[a.k] = ta.value.trim(); };
      a.l.forEach(function (m) {
        var d = cip(m, false, function () { ta.value = ta.value.indexOf(m) !== -1 ? ta.value.replace(m, '').replace(/ {2,}/g, ' ').trim() : (ta.value.trim() + ' ' + m).trim(); ta.oninput(); ciz(); });
        function ciz() { d.setAttribute('aria-pressed', ta.value.indexOf(m) !== -1); }
        ta.addEventListener('input', ciz); ciz(); cu.appendChild(d);
      });
      k.append(etiketli(a.ad, ta), cu); return k;
    }
    if (a.t === 'ogrenci') {
      var o = degerler.ogrenci = degerler.ogrenci || { ad: '', no: '', sinif: '' }, al = yap('div', 'iki');
      var kutu = function (alan, ad) { var e = yazi('', { maxLength: 80, value: o[alan] }); e.oninput = function () { o[alan] = e.value.trim(); }; return etiketli(ad, e); };
      al.append(secmeli('Sınıfı', CRRH.siniflar, o.sinif, function (v) { o.sinif = v; }), kutu('no', 'Okul No'));
      k.append(kutu('ad', 'Öğrencinin Adı Soyadı'), al); return k;
    }
    return kisiListesi(a);
  }
  function formCiz() { var f = el('alanlar'); f.textContent = ''; secili.a.forEach(function (a) { f.appendChild(alanCiz(a)); }); }
  el('temizle').onclick = function () {
    var d = this;
    if (!d.dataset.emin) { d.dataset.emin = 1; d.textContent = 'Emin Misiniz? Tekrar Basın'; setTimeout(function () { delete d.dataset.emin; d.textContent = 'Formu Temizle'; }, 4000); return; }
    Object.keys(degerler).forEach(function (k) { delete degerler[k]; }); el('mesaj').textContent = ''; formCiz();
  };

  // ─────────── DOSYA ───────────
  function indir(tur, d) {
    var b = secili, v = degerler, ad = [b.ad, (v.ogrenci && v.ogrenci.ad) || v.ad || '', v.tarih ? CRRH.tarihYaz(v.tarih) : ''].filter(Boolean).join(' - ');
    d.disabled = true; el('mesaj').textContent = 'Belge hazırlanıyor…';
    setTimeout(function () {
      try {
        var p = CRRH.parcala(b, v);
        dosyaIndir(tur === 'word' ? CRRH.docx(p, b.ad, b.yatay) : jpegPdf(CRRH.tuvaller(p, b.yatay, tuvalJpeg)), ad + (tur === 'word' ? '.docx' : '.pdf'));
        el('mesaj').textContent = '';
      } catch (e) { el('mesaj').textContent = 'Belge hazırlanamadı. Yeniden deneyin.'; }
      d.disabled = false;
    }, 30);
  }
  el('word').onclick = function () { indir('word', this); };
  el('pdf').onclick = function () { indir('pdf', this); };

  // ─────────── AÇILIŞ ───────────
  var kayit = null;
  try { kayit = JSON.parse(oku(sessionStorage, 'crrh-kurum')); } catch (e) {}
  if (kayit && kayit.length === GIRIS.length) { GIRIS.forEach(function (k, i) { KURUM[k] = el('g-' + k).value = kayit[i]; }); el('g-tur').value = turBul(KURUM.okul); katalogKur(); history.replaceState(null, ''); katalogAc(); }
  else goster('giris');
})();
