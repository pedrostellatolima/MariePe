/* ══════════════════════════════════════════════════════════
   vida.js · a camada de movimento do site
   1. Fotos vivas: a foto vira o trecho do filme do mesmo momento
      quando chega na tela (figure[data-viva]).
   2. Câmera: toda foto se desloca dentro da moldura enquanto a
      página rola, e se abre com uma cortina quando aparece.
   3. Títulos: cada linha sobe de trás de uma máscara, uma vez.
   ══════════════════════════════════════════════════════════ */
(() => {
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── 1 · fotos vivas ─────────────────────────────────────── */
  const vivas = $$('figure[data-viva]');
  vivas.forEach(fig => {
    const v = document.createElement('video');
    v.className = 'viva-video';
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.preload = 'none';
    if (fig.dataset.vivaPos) v.style.objectPosition = fig.dataset.vivaPos;
    v.addEventListener('playing', () => fig.classList.add('viva-on'));
    fig.appendChild(v);
  });
  const ioVivas = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target.querySelector('.viva-video');
    if (e.isIntersecting) {
      if (!v.src) v.src = e.target.dataset.viva;      // só baixa quando a foto chega perto
      const p = v.play(); if (p && p.catch) p.catch(() => {});   // bloqueado? fica a foto
    } else v.pause();
  }), { threshold: .35 });
  vivas.forEach(f => ioVivas.observe(f));


  /* ── 4 · a capela que se pinta sozinha ────────────────────
     Sem arrastar nada: conforme a página desce, a aquarela aparece
     no papel como tinta molhada se espalhando, e depois a mesma
     mancha vira a foto de verdade. Volta se subir a página. */
  const vira = document.getElementById('viraFoto');
  if (vira) {
    const tela = vira.querySelector('.vira-real'), ctx = tela.getContext('2d');
    const imgAq = vira.querySelector('.vira-aquarela');
    const real = new Image();
    const camada = document.createElement('canvas'), cc = camada.getContext('2d');
    const mask = document.createElement('canvas'), mc = mask.getContext('2d');
    const MW = 96, MH = 72; mask.width = MW; mask.height = MH;
    const md = mc.createImageData(MW, MH);
    // ruído de várias camadas (fixo): é o desenho das bordas da tinta
    let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const grade = (n) => { const g = []; for (let i = 0; i < (n + 1) * (n + 1); i++) g.push(r()); return g; };
    const oit = [[4, grade(4), .5], [9, grade(9), .3], [22, grade(22), .2]];
    const ruido = new Float32Array(MW * MH), ruido2 = new Float32Array(MW * MH);
    const amostra = (n, g, x, y) => { const fx = x * n, fy = y * n, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const a = g[iy * (n + 1) + ix], b = g[iy * (n + 1) + ix + 1], c = g[(iy + 1) * (n + 1) + ix], d = g[(iy + 1) * (n + 1) + ix + 1];
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const u = x / (MW - 1) * .999, w = y / (MH - 1) * .999; let n = 0;
      oit.forEach(([k, g, p]) => n += amostra(k, g, u, w) * p);
      const dc = Math.hypot(u - .5, (w - .55) * 1.2);            // a tinta nasce do meio
      ruido[y * MW + x] = n * .55 + dc * .75;
      ruido2[y * MW + x] = n * .6 + (1 - w) * .25 + dc * .35;     // a foto chega de baixo, pelo gramado
    }
    const norm = a => { let lo = 9, hi = -9; a.forEach(x => { lo = Math.min(lo, x); hi = Math.max(hi, x); }); a.forEach((x, i) => a[i] = (x - lo) / (hi - lo)); };
    norm(ruido); norm(ruido2);
    let W = 0, H = 0, ultimo = -1, pronto = 0;
    const medir = () => { const dpr = Math.min(2, devicePixelRatio || 1); W = tela.width = camada.width = Math.round(vira.clientWidth * dpr); H = tela.height = camada.height = Math.round(vira.clientHeight * dpr); ultimo = -1; };
    const capa = (img) => { const iw = img.naturalWidth, ih = img.naturalHeight, e = Math.max(W / iw, H / ih); return [(W - iw * e) / 2, (H - ih * e) / 2, iw * e, ih * e]; };
    const mascara = (campo, t, borda) => {                 // t: 0 nada, 1 tudo
      const lim = t * (1 + borda) - borda;
      for (let i = 0; i < MW * MH; i++) { const a = Math.max(0, Math.min(1, (lim - campo[i]) / borda + 1)); md.data[i * 4 + 3] = a * a * 255; }
      mc.putImageData(md, 0, 0);
    };
    const pinta = (img, campo, t, borda) => {
      if (t <= 0) return; cc.clearRect(0, 0, W, H);
      cc.globalCompositeOperation = 'source-over'; cc.drawImage(img, ...capa(img));
      if (t < 1) { mascara(campo, t, borda); cc.globalCompositeOperation = 'destination-in'; cc.imageSmoothingEnabled = true; cc.drawImage(mask, 0, 0, W, H); }
      ctx.drawImage(camada, 0, 0);
    };
    const desenhar = p => {
      if (!W) medir();
      const q = Math.round(p * 400) / 400; if (q === ultimo) return; ultimo = q;
      ctx.clearRect(0, 0, W, H);
      const t1 = Math.min(1, p / .5), t2 = Math.max(0, (p - .55) / .4);
      if (pronto & 1) pinta(imgAq, ruido, t1 * t1 * (3 - 2 * t1), .18);
      if (pronto & 2) pinta(real, ruido2, Math.min(1, t2), .12);
      vira.style.setProperty('--p', p.toFixed(3));
    };
    const progresso = () => { const b = vira.getBoundingClientRect(), vh = innerHeight; return Math.max(0, Math.min(1, (vh * .92 - b.top) / (vh * .92 - vh * .12 + b.height * .1))); };
    let pedido = false;
    const rolar = () => { if (pedido) return; pedido = true; requestAnimationFrame(() => { pedido = false; desenhar(reduz ? 1 : progresso()); }); };
    vira.classList.add('pinta');
    const carregar = () => {
      const ok = bit => () => { pronto |= bit; ultimo = -1; rolar(); };
      if (imgAq.complete && imgAq.naturalWidth) ok(1)(); else imgAq.addEventListener('load', ok(1), { once: true });
      imgAq.loading = 'eager';
      real.onload = ok(2); real.src = 'assets/logo/capela-nos.jpg';
    };
    new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); carregar(); } }), { rootMargin: '600px 0px' }).observe(vira);
    addEventListener('scroll', rolar, { passive: true });
    addEventListener('resize', () => { medir(); rolar(); });
  }

  if (reduz || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  const ease = n => (gsap.parseEase(n) ? n : 'power3.out');

  /* ── 2 · câmera nas fotos ────────────────────────────────── */
  const fotos = $$('main figure').filter(f => !f.closest('.abertura') && !f.closest('.lightbox') && !f.classList.contains('vf-aquarela'));
  fotos.forEach(fig => {
    fig.classList.remove('rv');
    const midia = fig.querySelectorAll('img, .viva-video');
    // a foto é um pouco maior que a moldura e desliza dentro dela conforme a rolagem
    gsap.fromTo(midia, { yPercent: -7, scale: 1.14 }, {
      yPercent: 7, scale: 1.14, ease: 'none',
      scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });
  // cortina: cada grupo de fotos se abre de baixo pra cima, em onda (não em fila)
  const grupos = new Map();
  fotos.forEach(f => { const g = f.parentElement; if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(f); });
  grupos.forEach((figs, pai) => {
    gsap.fromTo(figs, { clipPath: 'inset(100% 0% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, ease: ease('movimento'),
      stagger: { each: .14, ease: 'power2.out' },
      scrollTrigger: { trigger: pai, start: 'top 82%', once: true }
    });
  });

  /* ── 3 · títulos que sobem por linha ─────────────────────── */
  if (window.SplitText) {
    $$('main h2.titulo').filter(h => !h.closest('.abertura')).forEach(h => {
      h.classList.remove('rv', 'd1', 'd2', 'd3');
      const s = new SplitText(h, { type: 'lines', mask: 'lines', linesClass: 'linha' });
      gsap.from(s.lines, {
        yPercent: 105, duration: .95, ease: ease('entrada'), stagger: .09,
        scrollTrigger: { trigger: h, start: 'top 86%', once: true }
      });
    });
  }

  addEventListener('load', () => ScrollTrigger.refresh());
})();
