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

  // ---------- animasi futuristik banner: rangkaian zarah, denyut data dan imbasan cahaya (CSS) ----------
  // Ringan: DPR dihadkan, bilangan zarah ikut saiz, berhenti bila banner di luar skrin atau tab tersembunyi.
  // Dengan prefers-reduced-motion hanya satu bingkai statik dilukis.
  function pasangFx(kanvas) {
    if (kanvas.dataset.sedia) return;
    kanvas.dataset.sedia = '1';
    const k = kanvas.closest('.hero-k'), c = kanvas.getContext('2d');
    if (!k || !c) return;
    const gaya = getComputedStyle(document.documentElement);
    const warna = (nama, lalai) => (gaya.getPropertyValue(nama).trim() || lalai);
    const TERANG = warna('--sm', '#FEDB76'), AKSEN = warna('--su2', '#FEB605');
    const lemah = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
    let w = 0, h = 0, dpr = 1, zarah = [], denyut = [], tampak = true, rAF = 0, t0 = 0;
    const saiz = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = kanvas.clientWidth; h = kanvas.clientHeight;
      kanvas.width = Math.round(w * dpr); kanvas.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(22, Math.min(lemah ? 34 : 64, Math.round((w * h) / 22000)));
      zarah = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28, r: 1 + Math.random() * 1.6 }));
    };
    const JARAK = () => Math.min(150, Math.max(95, w / 9));
    function lukis(t) {
      c.clearRect(0, 0, w, h);
      const J = JARAK(), J2 = J * J;
      c.lineWidth = 1;
      for (let i = 0; i < zarah.length; i++) {
        const a = zarah[i];
        for (let j = i + 1; j < zarah.length; j++) {
          const b = zarah[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 < J2) { c.globalAlpha = (1 - d2 / J2) * .32; c.strokeStyle = TERANG; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
        }
      }
      c.fillStyle = TERANG;
      for (const p of zarah) { c.globalAlpha = .75; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.2832); c.fill(); }
      // denyut data: cincin yang mengembang dari satu zarah
      for (const d of denyut) {
        const u = (t - d.mula) / 1800; if (u < 0 || u > 1) continue;
        c.globalAlpha = (1 - u) * .7; c.strokeStyle = AKSEN; c.lineWidth = 1.5;
        c.beginPath(); c.arc(d.p.x, d.p.y, 4 + u * 46, 0, 6.2832); c.stroke();
      }
      c.globalAlpha = 1;
    }
    function bingkai(t) {
      rAF = 0;
      if (!tampak || document.hidden) return;
      for (const p of zarah) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
      }
      denyut = denyut.filter((d) => t - d.mula < 1800);
      if (denyut.length < 3 && Math.random() < .018) denyut.push({ p: zarah[(Math.random() * zarah.length) | 0], mula: t });
      lukis(t);
      rAF = requestAnimationFrame(bingkai);
    }
    const jalan = () => { if (!rAF && !kurang) rAF = requestAnimationFrame(bingkai); };
    saiz();
    if (kurang) { lukis(0); } else jalan();
    let pemasaSaiz = 0;
    addEventListener('resize', () => { clearTimeout(pemasaSaiz); pemasaSaiz = setTimeout(() => { saiz(); if (kurang) lukis(0); }, 150); });
    document.addEventListener('visibilitychange', jalan);
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { tampak = es[0].isIntersecting; if (tampak) jalan(); }).observe(k);
  }
  function pasangVideo(v) {
    if (v.dataset.sedia) return;
    v.dataset.sedia = '1';
    v.muted = true;
    if (kurang) { v.removeAttribute('autoplay'); return; }
    v.play?.().catch(() => { /* penjimat data atau polisi autoplay: poster / latar gelap kekal */ });
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { if (es[0].isIntersecting) v.play?.().catch(() => {}); else v.pause?.(); }).observe(v);
  }

  function pasang(akar = document) {
    akar.querySelectorAll('[data-karusel]').forEach(pasangKarusel);
    akar.querySelectorAll('[data-hk-fx]').forEach(pasangFx);
    akar.querySelectorAll('.hk-video').forEach(pasangVideo);
    pasangMasuk(akar);
    skrol();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => pasang()); else pasang();
  window.KH_gerak = { pasang };
})();
