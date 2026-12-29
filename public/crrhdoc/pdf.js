// Çizilmiş A4 tuvallerinden PDF; dosyayı cihaza indirir (APK'da köprü kaydeder).
(function () {
  // jpegler: her sayfa için Uint8Array. A4 = 595 x 842 punto; en boydan büyükse yatay.
  function pdfYap(jpegler, en, boy) {
    var pEn = en > boy ? 842 : 595, pBoy = en > boy ? 595 : 842;
    var parcalar = [], konum = 0, yerler = [], kod = new TextEncoder();
    function ekle(p) { if (typeof p === 'string') p = kod.encode(p); parcalar.push(p); konum += p.length; }
    function nesne(no, govde, veri) {
      yerler[no] = konum;
      ekle(no + ' 0 obj\n' + govde);
      if (veri) { ekle('\nstream\n'); ekle(veri); ekle('\nendstream'); }
      ekle('\nendobj\n');
    }
    ekle('%PDF-1.4\n');
    var n = jpegler.length;
    nesne(1, '<< /Type /Catalog /Pages 2 0 R >>');
    nesne(2, '<< /Type /Pages /Count ' + n + ' /Kids [' + jpegler.map(function (_, i) { return (3 + i * 3) + ' 0 R'; }).join(' ') + '] >>');
    jpegler.forEach(function (j, i) {
      var s = 3 + i * 3, cizim = 'q ' + pEn + ' 0 0 ' + pBoy + ' 0 0 cm /R Do Q';
      nesne(s, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pEn + ' ' + pBoy + '] /Resources << /XObject << /R ' + (s + 2) + ' 0 R >> >> /Contents ' + (s + 1) + ' 0 R >>');
      nesne(s + 1, '<< /Length ' + cizim.length + ' >>', cizim);
      nesne(s + 2, '<< /Type /XObject /Subtype /Image /Width ' + en + ' /Height ' + boy + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + j.length + ' >>', j);
    });
    var xref = konum, toplam = 3 + n * 3;
    ekle('xref\n0 ' + toplam + '\n0000000000 65535 f \n');
    for (var k = 1; k < toplam; k++) ekle(String(yerler[k]).padStart(10, '0') + ' 00000 n \n');
    ekle('trailer\n<< /Size ' + toplam + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
    return new Blob(parcalar, { type: 'application/pdf' });
  }

  // Çizilmiş A4 tuvallerinden PDF 
  window.tuvalJpeg = function (t) {   // tuvali JPEG'e çevirir ve belleğini boşaltır
    var ikili = atob(t.toDataURL('image/jpeg', 0.92).split(',')[1]), d = new Uint8Array(ikili.length);
    for (var i = 0; i < ikili.length; i++) d[i] = ikili.charCodeAt(i);
    d.en = t.width; d.boy = t.height; t.width = t.height = 0;
    return d;
  };
  window.jpegPdf = function (jpegler) { return pdfYap(jpegler, jpegler[0].en, jpegler[0].boy); };
  window.dosyaIndir = function (blob, ad) {
    ad = ad.replace(/[\\/:*?"<>|]+/g, ' ').trim();
    if (window.CrrhKopru) {
      var o = new FileReader();
      o.onload = function () { window.CrrhKopru.kaydet(ad, blob.type, o.result.split(',')[1]); };
      o.readAsDataURL(blob); return;
    }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = ad;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  };
})();
