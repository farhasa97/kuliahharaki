// Kelakuan bar atas yang dikongsi laman web dan LMS: menu telefon, serta Dashboard dan Log keluar bila sudah log masuk.
// Halaman pelayan di-cache, jadi status log masuk disemak di pelayar. LMS (body[data-spa]) menetapkannya sendiri.
(function () {
  var akar = document.documentElement;
  function tetapLogMasuk(ya) { akar.classList.toggle('log-masuk', !!ya); }
  window.KH_rangka = { tetapLogMasuk: tetapLogMasuk };

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#menu-butang, #keluar, #menu-nav a');
    if (!t) return;
    var nav = document.getElementById('menu-nav'), btn = document.getElementById('menu-butang');
    if (t.id === 'menu-butang') {
      var buka = nav.classList.toggle('buka');
      btn.setAttribute('aria-expanded', String(buka));
    } else if (t.id === 'keluar') {
      e.preventDefault();
      fetch('/auth/keluar', { method: 'POST' }).catch(function () {}).then(function () { tetapLogMasuk(false); location.assign('/'); });
    } else if (nav) {
      nav.classList.remove('buka');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  });

  if (!document.body.hasAttribute('data-spa')) {
    fetch('/api/saya', { credentials: 'same-origin' })
      .then(function (r) { tetapLogMasuk(r.ok); })
      .catch(function () {});
  }
})();
