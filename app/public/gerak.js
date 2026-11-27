// Gerakan laman web dan LMS: carousel hero, kesan masuk semasa skrol (kiri/kanan/naik berperingkat), tulisan "hantu"
// yang bergerak mendatar mengikut skrol, dan bayang bar atas. Menghormati prefers-reduced-motion.
// LMS memanggil window.KH_gerak.pasang(elemen) selepas memaparkan halaman baharu.
(() => {
  'use strict';
  const kurang = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!kurang) document.documentElement.classList.add('js');

  // ---------- kesan masuk ----------
  // [pemilih, mod]: 'up' = elemen itu naik; 'alt' = anak bersilih kiri/kanan; 'anak' = setiap anak naik berperingkat
  const PETA = [
    ['h2.tajuk-s', 'up'], ['.lencana-baris', 'alt'], ['.grid-3', 'alt'], ['.hk-kad', 'anak'], ['.kandungan .sempit', 'up'],
    ['.senarai-kuliah', 'anak'], ['.penapis', 'up'], ['.kad-stat', 'anak'], ['#senaraiSaya', 'anak'], ['.profil-kepala', 'up'],
    ['.kaki-grid', 'anak'], ['.lihat-semua', 'up'],
  ];
  let io = null;
  function tunjuk(el) {
    el.classList.add('in');
    const jeda = parseFloat(el.style.getPropertyValue('--d')) || 0;
    setTimeout(() => { el.removeAttribute('data-anim'); el.classList.remove('in'); }, jeda * 1000 + 1300); // lepaskan supaya hover tidak terhalang
  }
  function tanda(el, mod, i) {
    el.dataset.anim = mod;
    el.style.setProperty('--d', Math.min(i, 6) * 0.09 + 's');
    io.observe(el);
  }
  function pasangMasuk(akar) {
    if (kurang || !('IntersectionObserver' in window)) return;
    io = io || new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); tunjuk(e.target); } }), { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    for (const [sel, mod] of PETA) {
      akar.querySelectorAll(sel).forEach((bekas) => {
        if (bekas.dataset.gerak) return;
        bekas.dataset.gerak = '1';
        if (mod === 'up') return tanda(bekas, 'up', 0);
        [...bekas.children].slice(0, 12).forEach((el, i) => tanda(el, mod === 'alt' ? (i % 2 ? 'right' : 'left') : 'up', i));
      });
    }
  }

  // ---------- tulisan hantu + bar atas ----------
  let menunggu = false;
  function skrol() {
    menunggu = false;
    document.querySelector('.kepala')?.classList.toggle('scrolled', scrollY > 8);
    if (kurang) return;
    const vh = innerHeight;
    document.querySelectorAll('.hantu').forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))); // 0 bila masuk dari bawah, 1 bila keluar di atas
      el.style.setProperty('--tx', ((p * 2 - 1) * -180) + 'px');
    });
  }
  addEventListener('scroll', () => { if (!menunggu) { menunggu = true; requestAnimationFrame(skrol); } }, { passive: true });
  addEventListener('resize', skrol);

  // ---------- carousel hero ----------
  function pasangKarusel(k) {
    if (k.dataset.sedia) return;
    k.dataset.sedia = '1';
    const slaid = [...k.querySelectorAll('.hk-slaid')];
    if (slaid.length < 2) return;
    const titik = [...k.querySelectorAll('.hk-titik button')];
    const masa = k.querySelector('.hk-masa');
    const TEMPOH = 6500;
    let i = 0, pemasa = null, henti = false;
    const papar = (n) => {
      i = (n + slaid.length) % slaid.length;
      slaid.forEach((s, j) => { const a = j === i; s.classList.toggle('aktif', a); s.toggleAttribute('inert', !a); s.setAttribute('aria-hidden', String(!a)); });
      titik.forEach((t, j) => t.setAttribute('aria-current', String(j === i)));
      mula();
    };
    const mula = () => {
      clearTimeout(pemasa);
      if (masa) { masa.classList.remove('jalan'); void masa.offsetWidth; }
      if (kurang || henti || document.hidden) return;
      if (masa) { masa.style.setProperty('--tempoh', TEMPOH + 'ms'); masa.classList.add('jalan'); }
      pemasa = setTimeout(() => papar(i + 1), TEMPOH);
    };
    k.querySelector('.hk-anak.kiri')?.addEventListener('click', () => papar(i - 1));
    k.querySelector('.hk-anak.kanan')?.addEventListener('click', () => papar(i + 1));
    titik.forEach((t, j) => t.addEventListener('click', () => papar(j)));
    k.addEventListener('mouseenter', () => { henti = true; mula(); });
    k.addEventListener('mouseleave', () => { henti = false; mula(); });
    k.addEventListener('focusin', () => { henti = true; mula(); });
    k.addEventListener('focusout', () => { henti = false; mula(); });
    k.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') papar(i - 1); if (e.key === 'ArrowRight') papar(i + 1); });
    document.addEventListener('visibilitychange', mula);
    // leret di telefon
    let x0 = null;
    k.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
    k.addEventListener('pointerup', (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 45) papar(i + (dx < 0 ? 1 : -1)); });
    papar(0);
  }

  function pasang(akar = document) {
    akar.querySelectorAll('[data-karusel]').forEach(pasangKarusel);
    pasangMasuk(akar);
    skrol();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => pasang()); else pasang();
  window.KH_gerak = { pasang };
})();
