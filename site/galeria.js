/* ══════════════════════════════════════════════════════════
   galeria.js · a mesa de fotos do ensaio
   Inspirado no Veley / Ross ("drag to explore, click & hold") e na
   faixa do Sarah & Matt: as fotos ficam espalhadas numa mesa sem
   fim. Arrasta pra qualquer lado, solta e ela continua deslizando.
   Segurando, a mesa se afasta pra mostrar mais. Quanto mais rápido,
   mais as fotos se inclinam e a imagem corre dentro da moldura.
   Toque sem arrastar abre a foto grande (lightbox de sempre).
   ══════════════════════════════════════════════════════════ */
(() => {
  const mesa = document.getElementById('mosaico');
  if (!mesa) return;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  mesa.classList.add('mesa');
  const plano = document.createElement('div'); plano.className = 'mesa-plano';
  const todos = [...mesa.querySelectorAll('button')];
  todos.forEach(b => { plano.appendChild(b); const i = b.querySelector('img'); if (i) i.loading = 'eager'; });
  mesa.appendChild(plano);
  const dica = document.createElement('div'); dica.className = 'mesa-dica mono';
  dica.innerHTML = '<span>Arrasta pra explorar</span><span>Toca pra ampliar</span>';
  mesa.appendChild(dica);

  // proporções variadas, sempre na mesma ordem: dá ritmo de mesa, não de grade
  const formas = [4 / 5, 1, 3 / 4, 5 / 4, 4 / 5, 2 / 3, 1, 3 / 2];
  let tiles = [], Wp = 0, Hp = 0, colW = 0;
  const montar = () => {
    const vis = todos.filter(b => !b.classList.contains('oculto'));
    const vw = mesa.clientWidth, vh = mesa.clientHeight;
    const celular = vw < 700;
    colW = celular ? Math.round(vw * .52) : Math.round(Math.min(340, Math.max(220, vw * .2)));
    const gap = celular ? 14 : 28;
    // quantas colunas: o plano precisa passar da tela pra dar a volta sem buraco
    let cols = Math.max(3, Math.ceil((vw + colW) / (colW + gap)) + 1);
    // poucas fotos (filtro): repete a série até encher
    let serie = vis.slice();
    const precisa = cols * Math.ceil((vh + colW * 1.5) / (colW * .9)) ;
    while (serie.length < precisa && vis.length) serie = serie.concat(vis);
    // clones para preencher (o botão original fica, os extras são cópias que repassam o clique)
    plano.querySelectorAll('.clone').forEach(c => c.remove());
    const nos = serie.map((b, i) => {
      if (i < vis.length) return b;
      const c = b.cloneNode(true); c.classList.add('clone'); c.setAttribute('tabindex', '-1'); c.setAttribute('aria-hidden', 'true');
      plano.appendChild(c); return c;
    });
    const alturas = new Array(cols).fill(0);
    tiles = nos.map((b, i) => {
      const k = i % cols;
      const forma = formas[(i * 7 + k) % formas.length];
      const w = colW * (forma > 1.2 ? 1.18 : 1), h = Math.round(w / forma);
      const x = k * (colW + gap) + (forma > 1.2 ? -colW * .09 : 0);
      const y = alturas[k] + (alturas[k] === 0 ? (k % 2) * colW * .45 : 0);
      alturas[k] = y + h + gap;
      b.style.width = w + 'px'; b.style.height = h + 'px';
      return { b, img: b.querySelector('img'), x, y, w, h, lerp: .1 + ((i * 37) % 30) / 100 * .6, sx: ox, sy: oy };
    });
    Wp = cols * (colW + gap);
    Hp = Math.max(...alturas);
  };

  // estado do movimento
  let ox = 0, oy = 0, vx = 0, vy = 0, alvoZoom = 1, zoom = 1, arrastando = false, moveu = 0;
  let px = 0, py = 0, pt = 0, ultimoToque = 0, visivel = false, deriva = !reduz;
  const mod = (a, n) => ((a % n) + n) % n;

  const quadro = () => {
    if (!arrastando) {
      ox += vx; oy += vy; vx *= .94; vy *= .94;
      if (deriva && Math.abs(vx) < .05 && Math.abs(vy) < .05) { ox -= .25; oy -= .12; }   // a mesa respira sozinha
    }
    zoom += (alvoZoom - zoom) * .12;
    const vel = Math.hypot(vx, vy);
    const incl = Math.max(-8, Math.min(8, vx * .35));
    const vw = mesa.clientWidth, vh = mesa.clientHeight, cx = vw / 2, cy = vh / 2;
    for (const t of tiles) {
      t.sx += (ox - t.sx) * t.lerp; t.sy += (oy - t.sy) * t.lerp;   // cada foto segue a mão com um atraso próprio
      const x = mod(t.x + t.sx, Wp) - colW * 1.3;
      const y = mod(t.y + t.sy, Hp) - colW * 1.6;
      // aproxima do centro conforme o zoom (segurar = afastar a mesa)
      const zx = cx + (x + t.w / 2 - cx) * zoom - t.w / 2, zy = cy + (y + t.h / 2 - cy) * zoom - t.h / 2;
      t.b.style.transform = `translate3d(${zx.toFixed(1)}px,${zy.toFixed(1)}px,0) scale(${zoom.toFixed(3)}) skewX(${(-incl * .6).toFixed(2)}deg) rotate(${(incl * .25).toFixed(2)}deg)`;
      // a imagem corre dentro da moldura, como uma janela
      const dx = ((zx + t.w / 2 - cx) / vw) * -14, dy = ((zy + t.h / 2 - cy) / vh) * -14;
      t.img.style.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${(1.16 + Math.min(.12, vel * .006)).toFixed(3)})`;
    }
    if (visivel) requestAnimationFrame(quadro);
  };

  const inicio = e => {
    if (e.button !== undefined && e.button !== 0) return;
    arrastando = true; moveu = 0; px = e.clientX; py = e.clientY; pt = performance.now(); vx = vy = 0;
    mesa.classList.add('pegando');
    if (e.pointerType === 'mouse') alvoZoom = .86;
  };
  const mover = e => {
    if (!arrastando) return;
    const dx = e.clientX - px, dy = e.clientY - py, agora = performance.now(), dt = Math.max(8, agora - pt);
    moveu += Math.abs(dx) + Math.abs(dy);
    const toque = e.pointerType !== 'mouse';
    ox += dx; if (!toque) oy += dy;
    vx = dx * 16 / dt; vy = toque ? 0 : dy * 16 / dt;
    px = e.clientX; py = e.clientY; pt = agora; deriva = false;
    if (moveu > 6) dica.classList.add('sumiu');
  };
  const fim = () => {
    if (!arrastando) return;
    arrastando = false; alvoZoom = 1; mesa.classList.remove('pegando');
    if (moveu > 8) { ultimoToque = performance.now(); dica.classList.add('sumiu'); }
    setTimeout(() => { deriva = !reduz; }, 4000);
  };
  mesa.addEventListener('pointerdown', inicio);
  addEventListener('pointermove', mover, { passive: true });
  addEventListener('pointerup', fim); addEventListener('pointercancel', fim);
  // arrastou? então não abre a foto
  mesa.addEventListener('click', e => {
    if (performance.now() - ultimoToque < 250) { e.stopPropagation(); e.preventDefault(); return; }
    const c = e.target.closest('.clone');
    if (c) { e.stopPropagation(); const orig = todos.find(b => b.dataset.i === c.dataset.i); orig && orig.click(); }
  }, true);
  // roda do mouse/trackpad na horizontal move a mesa; a vertical continua rolando a página
  mesa.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); vx -= e.deltaX * .08; deriva = false; }
  }, { passive: false });
  mesa.addEventListener('dragstart', e => e.preventDefault());

  new IntersectionObserver(es => es.forEach(e => {
    const antes = visivel; visivel = e.isIntersecting;
    if (visivel && !antes) requestAnimationFrame(quadro);
  })).observe(mesa);

  montar();
  document.querySelectorAll('#filtros .filtro').forEach(b => b.addEventListener('click', () => requestAnimationFrame(montar)));
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(montar, 150); });
})();
