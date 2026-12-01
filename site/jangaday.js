/* ══════════════════════════════════════════════════════════
   JANGADAY · o jogo
   Leve o barquinho até as piscinas naturais: desvie das pedras,
   junte conchas e estrelas-do-mar. 45 segundos, 3 boias de vida.
   Controles: ↑ ↓ (ou W S) no teclado · toque em cima/embaixo no celular
   ══════════════════════════════════════════════════════════ */
(() => {
  const raiz = document.getElementById('jogo');
  if (!raiz) return;
  const canvas = raiz.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const $ = s => raiz.querySelector(s);
  const hudPontos = $('[data-hud="pontos"]'), hudVidas = $('[data-hud="vidas"]'), hudBarra = $('[data-hud="barra"]');
  const telaInicio = $('[data-tela="inicio"]'), telaFim = $('[data-tela="fim"]');

  const DURACAO = 45;                       // segundos até as piscinas naturais
  const RECORDE_KEY = 'mp_jangaday_recorde';
  const FAIXAS = [.52, .69, .86];           // altura (fração da tela) das 3 faixas de mar

  let W = 0, H = 0, dpr = 1;
  let estado = 'inicio';                    // inicio · jogando · fim
  let t = 0, ultimo = 0, pontos = 0, vidas = 3, faixa = 1, barcoY = 0, invencivel = 0, proximo = 0, fimVitoria = false;
  let objetos = [], particulas = [], visivel = true;

  /* o mesmo barquinho do site, rasterizado uma vez */
  const barcoImg = new Image();
  const desenhoBarco = window.MP_BARCO_SVG || '';
  if (desenhoBarco) {
    const css = getComputedStyle(document.documentElement);
    const comCores = desenhoBarco
      .replace(/var\(--barco\)/g, css.getPropertyValue('--barco').trim() || '#5fc0b3')
      .replace(/var\(--boia\)/g, css.getPropertyValue('--boia').trim() || '#e0573f')
      .replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="428"')
      .replace(/class="barco-balanco"/, '');
    barcoImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(comCores);
  }

  function medir() {
    const r = raiz.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!barcoY) barcoY = FAIXAS[faixa] * H;
  }

  /* ── desenho do cenário ── */
  const ondaY = (base, amp, per, vel, x) => base + Math.sin((x + t * vel) / per) * amp;
  function cenario() {
    const ceu = ctx.createLinearGradient(0, 0, 0, H * .4);
    ceu.addColorStop(0, '#b7c8d4'); ceu.addColorStop(1, '#ece9e0');
    ctx.fillStyle = ceu; ctx.fillRect(0, 0, W, H);

    // sol e nuvens
    const sol = ctx.createRadialGradient(W * .78, H * .16, 0, W * .78, H * .16, H * .14);
    sol.addColorStop(0, 'rgba(255,250,232,.95)'); sol.addColorStop(1, 'rgba(255,250,232,0)');
    ctx.fillStyle = sol; ctx.fillRect(0, 0, W, H * .4);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 4; i++) {
      const x = ((i * 0.3 * W - t * 12 * (i + 1)) % (W + 300) + W + 300) % (W + 300) - 150;
      ctx.beginPath(); ctx.ellipse(x, H * (.08 + i * .05), 90 + i * 20, 14, 0, 0, Math.PI * 2); ctx.fill();
    }
    // gaivotas
    ctx.strokeStyle = 'rgba(50,62,36,.45)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const x = ((W * (.2 + i * .25) - t * 30) % W + W) % W, y = H * (.12 + .04 * Math.sin(t + i));
      const a = 5 + Math.sin(t * 6 + i) * 2;
      ctx.beginPath(); ctx.moveTo(x - 7, y - a); ctx.quadraticCurveTo(x - 3, y, x, y); ctx.quadraticCurveTo(x + 3, y, x + 7, y - a); ctx.stroke();
    }

    // piscinas naturais aparecem no horizonte perto do fim
    const p = Math.min(1, t / DURACAO);
    if (p > .7) {
      const x = W * (1.25 - (p - .7) / .3 * .5);
      ctx.fillStyle = '#9ad6cb';
      ctx.beginPath(); ctx.ellipse(x, H * .4, W * .22, H * .025, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath(); ctx.ellipse(x, H * .395, W * .1, H * .01, 0, 0, Math.PI * 2); ctx.fill();
    }

    // camadas de mar (atrás do barco: as duas primeiras)
    mar(0); mar(1);
  }
  const CAMADAS = [
    { base: .38, cor: '#a8c6c1', amp: 4, per: 60, vel: 40 },
    { base: .5,  cor: '#8bb5af', amp: 6, per: 80, vel: 70 },
    { base: .66, cor: '#73a49e', amp: 8, per: 100, vel: 110 },
    { base: .83, cor: '#5f948e', amp: 10, per: 130, vel: 160 }
  ];
  function mar(i) {
    const c = CAMADAS[i];
    ctx.fillStyle = c.cor;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, ondaY(c.base * H, c.amp, c.per, c.vel, x));
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    if (i > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.5;
      for (let x = ((-t * c.vel) % 240 + 240) % 240 - 240; x < W; x += 240) {
        const y = ondaY(c.base * H, c.amp, c.per, c.vel, x) + 8;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 20, y - 3, x + 40, y); ctx.stroke();
      }
    }
  }

  /* ── objetos ── */
  const tamanho = () => H * .07;
  function desenharObjeto(o) {
    const s = tamanho(), y = FAIXAS[o.faixa] * H - s * .15 + Math.sin(t * 3 + o.x * .02) * 2;
    ctx.save(); ctx.translate(o.x, y);
    if (o.tipo === 'pedra') {
      ctx.fillStyle = '#4d5b57';
      ctx.beginPath(); ctx.moveTo(-s * .7, s * .3); ctx.quadraticCurveTo(-s * .6, -s * .55, 0, -s * .6); ctx.quadraticCurveTo(s * .7, -s * .5, s * .75, s * .3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6c7b76'; ctx.beginPath(); ctx.ellipse(-s * .1, -s * .35, s * .25, s * .1, -.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-s * .9, s * .3); ctx.quadraticCurveTo(0, s * .1, s * .95, s * .3); ctx.stroke();
    } else if (o.tipo === 'concha') {
      ctx.rotate(Math.sin(t * 2 + o.x) * .15);
      ctx.fillStyle = '#f4dcc6'; ctx.strokeStyle = '#c99a7a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, s * .35); ctx.arc(0, s * .35, s * .5, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(0, s * .35); ctx.lineTo(Math.sin(k * .32) * s * .48, s * .35 - Math.cos(k * .32) * s * .48); ctx.stroke(); }
    } else {
      ctx.rotate(t * 1.5);
      ctx.fillStyle = '#e8a25c'; ctx.beginPath();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? s * .22 : s * .5, a = k * Math.PI / 5 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function particula(x, y, cor, n = 10) {
    for (let i = 0; i < n; i++) particulas.push({ x, y, vx: (Math.random() - .3) * 160, vy: -Math.random() * 160 - 40, vida: .7, cor });
  }

  /* ── barco ── */
  function desenharBarco() {
    const bw = H * .5, bh = bw * 214 / 360;
    const alvoY = FAIXAS[faixa] * H;
    barcoY += (alvoY - barcoY) * .18;
    const x = W * .06, y = barcoY - bh * .78;
    const incl = (alvoY - barcoY) / H * -1.2 + Math.sin(t * 2.4) * .02;
    ctx.save();
    if (invencivel > 0 && Math.floor(invencivel * 12) % 2) ctx.globalAlpha = .35;
    ctx.translate(x + bw / 2, y + bh * .8); ctx.rotate(incl); ctx.translate(-bw / 2, -bh * .8);
    if (barcoImg.complete && barcoImg.naturalWidth) ctx.drawImage(barcoImg, 0, Math.sin(t * 2.6) * 3, bw, bh);
    else { ctx.fillStyle = '#fff'; ctx.fillRect(0, bh * .6, bw, bh * .2); }
    ctx.restore();
    // esteira
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - i * 18, barcoY - 2 + i * 3); ctx.quadraticCurveTo(x - 30 - i * 20, barcoY + i * 4, x - 60 - i * 26, barcoY + 4 + i * 4); ctx.stroke(); }
    return { x0: x + bw * .12, x1: x + bw * .95 };
  }

  /* ── laço principal ── */
  function quadro(agora) {
    if (!visivel) { ultimo = agora; return requestAnimationFrame(quadro); }
    const dt = Math.min(.05, (agora - (ultimo || agora)) / 1000); ultimo = agora;
    if (estado === 'jogando') t += dt; else t += dt * .4;

    ctx.clearRect(0, 0, W, H);
    cenario();

    if (estado === 'jogando') {
      const p = t / DURACAO;
      const vel = W * (.32 + p * .35);
      proximo -= dt;
      if (proximo <= 0 && p < .93) {
        const r = Math.random();
        const tipo = r < .38 ? 'pedra' : r < .85 ? 'concha' : 'estrela';
        objetos.push({ x: W + 60, faixa: Math.floor(Math.random() * 3), tipo });
        if (tipo === 'pedra' && Math.random() < p * .7) objetos.push({ x: W + 60, faixa: (objetos[objetos.length - 1].faixa + 1 + Math.floor(Math.random() * 2)) % 3, tipo: 'pedra' });
        proximo = .95 - p * .45 + Math.random() * .3;
      }
      objetos.forEach(o => o.x -= vel * dt);
    }

    // objetos atrás do barco (faixas acima) e na frente (faixas abaixo)
    objetos.filter(o => o.faixa < faixa).forEach(desenharObjeto);
    mar(2);
    const casco = desenharBarco();
    objetos.filter(o => o.faixa >= faixa).forEach(desenharObjeto);
    mar(3);

    if (estado === 'jogando') {
      invencivel = Math.max(0, invencivel - dt);
      objetos = objetos.filter(o => {
        if (o.x < -80) return false;
        const pegou = o.faixa === faixa && o.x > casco.x0 && o.x < casco.x1;
        if (!pegou) return true;
        const y = FAIXAS[o.faixa] * H;
        if (o.tipo === 'pedra') {
          if (invencivel > 0) return true;
          vidas--; invencivel = 1.2; particula(o.x, y, '#ffffff', 14);
          raiz.classList.add('bateu'); setTimeout(() => raiz.classList.remove('bateu'), 300);
          if (vidas <= 0) acabar(false);
        } else {
          const v = o.tipo === 'estrela' ? 30 : 10;
          pontos += v; particula(o.x, y - 10, o.tipo === 'estrela' ? '#e8a25c' : '#f4dcc6');
        }
        return false;
      });
      if (t >= DURACAO && estado === 'jogando') acabar(true);
      hud();
    }

    particulas = particulas.filter(q => (q.vida -= dt) > 0);
    particulas.forEach(q => {
      q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt;
      ctx.globalAlpha = Math.max(0, q.vida / .7); ctx.fillStyle = q.cor;
      ctx.beginPath(); ctx.arc(q.x, q.y, 3, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    });
    requestAnimationFrame(quadro);
  }

  function hud() {
    hudPontos.textContent = String(pontos).padStart(3, '0');
    hudVidas.innerHTML = '<i></i>'.repeat(Math.max(0, vidas)) + '<i class="perdeu"></i>'.repeat(3 - Math.max(0, vidas));
    hudBarra.style.transform = `scaleX(${Math.min(1, t / DURACAO)})`;
  }

  function comecar() {
    estado = 'jogando'; t = 0; pontos = 0; vidas = 3; faixa = 1; objetos = []; particulas = []; invencivel = 0; proximo = .8;
    telaInicio.hidden = true; telaFim.hidden = true;
    raiz.classList.add('jogando');
    canvas.focus({ preventScroll: true });
    hud();
  }

  function acabar(venceu) {
    estado = 'fim'; fimVitoria = venceu;
    raiz.classList.remove('jogando');
    if (venceu) pontos += 100 + vidas * 50;
    let recorde = 0;
    try { recorde = +localStorage.getItem(RECORDE_KEY) || 0; } catch (_) {}
    const novo = pontos > recorde;
    if (novo) { recorde = pontos; try { localStorage.setItem(RECORDE_KEY, pontos); } catch (_) {} }
    $('[data-fim="titulo"]').textContent = venceu ? 'Chegou nas piscinas naturais!' : 'Encalhou nas pedras';
    $('[data-fim="texto"]').textContent = venceu
      ? `${pontos} pontos, com ${vidas} ${vidas === 1 ? 'boia sobrando' : 'boias sobrando'}. No sábado é de verdade.`
      : `${pontos} pontos antes de bater. O capitão de verdade é mais cuidadoso, prometemos.`;
    $('[data-fim="recorde"]').textContent = novo ? 'Novo recorde neste aparelho' : `Seu recorde: ${recorde}`;
    telaFim.hidden = false;
    hud();
  }

  /* ── controles ── */
  const subir = () => { if (estado === 'jogando') faixa = Math.max(0, faixa - 1); };
  const descer = () => { if (estado === 'jogando') faixa = Math.min(2, faixa + 1); };
  canvas.addEventListener('keydown', e => {
    if (estado !== 'jogando') return;
    if (['ArrowUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); subir(); }
    if (['ArrowDown', 's', 'S'].includes(e.key)) { e.preventDefault(); descer(); }
  });
  canvas.addEventListener('pointerdown', e => {
    if (estado !== 'jogando') return;
    const r = canvas.getBoundingClientRect();
    (e.clientY - r.top) < r.height * .62 ? subir() : descer();
  });
  raiz.querySelectorAll('[data-acao="jogar"]').forEach(b => b.addEventListener('click', comecar));
  const btnDividir = $('[data-acao="dividir"]');
  if (btnDividir) btnDividir.addEventListener('click', async () => {
    const texto = `Fiz ${pontos} pontos no Jangaday da Mari e do Pedro. Duvido você passar! ${location.href.split('#')[0]}#jangaday`;
    try { if (navigator.share) await navigator.share({ text: texto }); else { await navigator.clipboard.writeText(texto); btnDividir.textContent = 'Copiado ✓'; } } catch (_) {}
  });

  // pausa quando a seção sai da tela, para não gastar bateria
  new IntersectionObserver(es => es.forEach(e => { visivel = e.isIntersecting; })).observe(raiz);
  addEventListener('resize', medir);
  medir(); hud();
  requestAnimationFrame(quadro);
})();
