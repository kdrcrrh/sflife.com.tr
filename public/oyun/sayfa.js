// Sürüm bilgisi surum.json'dan gelir; uygulama da aynı dosyaya bakar.
fetch('surum.json', { cache: 'no-store' }).then((y) => y.json()).then((s) => {
  document.getElementById('surum').textContent = 'Sürüm ' + s.ad + ' · Android telefon ve tablet için.';
  for (const n of s.yeni) {
    const li = document.createElement('li');
    li.textContent = n;
    document.getElementById('yeni').append(li);
  }
}).catch(() => {});
