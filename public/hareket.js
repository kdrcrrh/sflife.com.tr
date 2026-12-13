// Fareyle kutular hafifçe eğilir, CHT penceresinin katmanları derinlik kazanır.
// İnşaat kutusuna basınca yalnız tabela sallanır; bağlantı yoktur.
(function () {
  var azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fare = matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (fare && !azHareket) {
    document.querySelectorAll('.kutu').forEach(function (kutu) {
      var egim = kutu.classList.contains('cht') ? 5 : 2;
      kutu.addEventListener('pointermove', function (o) {
        var k = kutu.getBoundingClientRect();
        var x = ((o.clientX - k.left) / k.width) * 2 - 1;
        var y = ((o.clientY - k.top) / k.height) * 2 - 1;
        kutu.style.setProperty('--px', x.toFixed(3));
        kutu.style.setProperty('--py', y.toFixed(3));
        kutu.style.setProperty('--ry', (x * egim).toFixed(2) + 'deg');
        kutu.style.setProperty('--rx', (-y * egim).toFixed(2) + 'deg');
      });
      kutu.addEventListener('pointerleave', function () {
        ['--px', '--py', '--rx', '--ry'].forEach(function (ad) { kutu.style.removeProperty(ad); });
      });
    });
  }

  var insaat = document.querySelector('.insaat');
  insaat.addEventListener('click', function () {
    insaat.classList.remove('uyar');
    void insaat.offsetWidth;
    insaat.classList.add('uyar');
  });
})();
