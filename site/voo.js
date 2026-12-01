/* ══════════════════════════════════════════════════════════
   voo.js
   1. Rota: os 48 voos BSB ⇄ CGH se desenham conforme a rolagem,
      um arco por voo, contando voos e quilômetros. No fim, um
      arco dourado sai para Maceió: o próximo, com todo mundo.
   2. Cartão de embarque: quem confirma presença recebe um cartão
      com nome, voo e chegada (window.MP_cartao).
   ══════════════════════════════════════════════════════════ */
(() => {
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ns = 'http://www.w3.org/2000/svg';
  const fmt = n => n.toLocaleString('pt-BR');

  /* ── 1 · rota ─────────────────────────────────────────── */
  const rota = document.getElementById('rotaVoos');
  if (rota) {
    const visual = rota.querySelector('.rota-visual');
    const A = [250, 120], B = [370, 238], M = [700, 70];   // BSB, CGH, MCZ (posição relativa no mapa)
    const N = 48;
    let svg = `<svg class="rota-mapa" viewBox="0 0 800 290" aria-hidden="true">`;
    for (let i = 0; i < N; i++) {
      const lado = i % 2 ? 1 : -1, curva = 18 + (i * 13) % 70;
      const mx = (A[0] + B[0]) / 2 + lado * curva * .9, my = (A[1] + B[1]) / 2 - lado * curva * .55;
      svg += `<path class="rota-arco" d="M${A} Q${mx},${my} ${B}" pathLength="1"/>`;
    }
    svg += `<path class="rota-mcz" d="M${B} Q560,40 ${M}" pathLength="1"/>`;
    svg += `<circle class="rota-pt" cx="${A[0]}" cy="${A[1]}" r="4"/><circle class="rota-pt" cx="${B[0]}" cy="${B[1]}" r="4"/><circle class="rota-pt mcz" cx="${M[0]}" cy="${M[1]}" r="5"/>`;
    svg += `<text x="${A[0] - 16}" y="${A[1] - 14}" text-anchor="end">BSB</text><text x="${A[0] - 16}" y="${A[1] + 4}" text-anchor="end" class="pq">Brasília</text>`;
    svg += `<text x="${B[0] + 16}" y="${B[1] + 20}">CGH</text><text x="${B[0] + 16}" y="${B[1] + 38}" class="pq">Congonhas</text>`;
    svg += `<text x="${M[0]}" y="${M[1] - 18}" text-anchor="middle" class="ouro">MCZ</text><text x="${M[0]}" y="${M[1] + 28}" text-anchor="middle" class="pq">Maceió · 14.11.27</text>`;
    svg += `<g class="rota-aviao2"><path d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2h0A1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" transform="translate(-12,-12)"/></g></svg>`;
    const placar = `<div class="rota-placar"><div><span class="rota-num" id="rotaN">0</span><span class="rota-legenda mono">voos entre nós</span></div><div><span class="rota-num" id="rotaKm">0</span><span class="rota-legenda mono">km no ar</span></div></div>`;
    visual.outerHTML = `<div class="rota-visual2">${svg}${placar}</div>`;
    const stats = rota.querySelector('.rota-stats');
    if (stats) stats.querySelectorAll('div')[1]?.remove();   // os km agora estão no placar
    const arcos = [...rota.querySelectorAll('.rota-arco')], mcz = rota.querySelector('.rota-mcz');
    const aviao = rota.querySelector('.rota-aviao2'), nEl = document.getElementById('rotaN'), kmEl = document.getElementById('rotaKm');

    const pintar = p => {                                  // p de 0 a 1
      const voos = Math.min(N, p / .82 * N);
      arcos.forEach((a, i) => { const f = Math.max(0, Math.min(1, voos - i)); a.style.strokeDashoffset = 1 - f; a.classList.toggle('feito', f >= 1); });
      const atual = Math.min(N - 1, Math.floor(voos));
      const f2 = Math.max(0, Math.min(1, (p - .84) / .16));
      mcz.style.strokeDashoffset = 1 - f2;
      let alvo, t;
      if (f2 > 0) { alvo = mcz; t = f2; } else { alvo = arcos[atual]; t = voos - atual; if (atual % 2) t = 1 - t; }   // vai e volta
      const L = alvo.getTotalLength(), pt = alvo.getPointAtLength(L * Math.min(.999, t)), pt2 = alvo.getPointAtLength(L * Math.min(1, t + .01));
      let ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180 / Math.PI; if (alvo !== mcz && atual % 2) ang += 180;
      aviao.setAttribute('transform', `translate(${pt.x},${pt.y}) rotate(${ang + 90}) scale(.9)`);
      aviao.classList.toggle('ouro', f2 > 0);
      nEl.textContent = Math.round(voos);
      kmEl.textContent = fmt(Math.round(voos / N * 83520));
      rota.classList.toggle('chegou', f2 >= 1);
    };
    if (reduz || !window.gsap || !window.ScrollTrigger) pintar(1);
    else {
      gsap.registerPlugin(ScrollTrigger); pintar(0);
      ScrollTrigger.create({ trigger: rota, start: 'top 85%', end: 'bottom 80%', scrub: .6, onUpdate: st => pintar(st.progress) });
    }
  }

  /* ── 2 · cartão de embarque ───────────────────────────── */
  const cartao = document.getElementById('cartao');
  const casamento = new Date('2027-11-14T00:00:00-03:00');
  window.MP_cartao = ({ nome, origem, voo, chegada, chegaPor, acompanhantes }) => {
    const dest = chegaPor === 'REC' ? ['REC', 'Recife'] : ['MCZ', 'Maceió'];
    if (!cartao) return;
    const iata = (origem || '').slice(0, 3).toUpperCase() || '···';
    const cidade = (origem || '').split('·')[1]?.trim() || 'De onde você estiver';
    const dias = Math.max(0, Math.ceil((casamento - new Date()) / 864e5));
    const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const barras = Array.from({ length: 38 }, (_, i) => `<i style="width:${[1, 2, 1, 3, 1, 2][(i * 7 + nome.length) % 6]}px"></i>`).join('');
    cartao.innerHTML = `
      <article class="embarque" aria-label="Seu cartão de embarque para o casamento">
        <div class="emb-corpo">
          <div class="emb-topo mono"><span>Cartão de embarque</span><span>Mariana &amp; Pedro</span></div>
          <div class="emb-rota">
            <div><b>${esc(iata)}</b><span class="mono">${esc(cidade)}</span></div>
            <svg viewBox="0 0 120 24" aria-hidden="true"><path d="M2 20 Q60 -6 118 20" fill="none" stroke="currentColor" stroke-dasharray="2 4"/><path class="emb-av" d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2h0A1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" transform="translate(50,-1) rotate(90 12 12) scale(.8)"/></svg>
            <div><b>${dest[0]}</b><span class="mono">${dest[1]}</span></div>
          </div>
          <div class="emb-grade">
            <div><span class="mono">Passageiro</span><strong>${esc(nome)}${acompanhantes > 0 ? ` <em>+${acompanhantes}</em>` : ''}</strong></div>
            <div><span class="mono">Voo</span><strong>${esc(voo) || 'A definir'}</strong></div>
            <div><span class="mono">Chegada</span><strong>${esc(chegada) || 'Sexta, 12/11'}</strong></div>
            <div><span class="mono">Destino final</span><strong>Patacho, AL</strong></div>
            <div><span class="mono">Embarque</span><strong>14 nov 2027</strong></div>
            <div><span class="mono">Portão</span><strong>Capela da Villa</strong></div>
          </div>
        </div>
        <div class="emb-canhoto">
          <span class="mono">Faltam</span><b>${dias}</b><span class="mono">dias</span>
          <div class="emb-barras" aria-hidden="true">${barras}</div>
          <span class="mono emb-assento">Assento: perto da pista</span>
        </div>
      </article>
      <p class="emb-dica mono">Tira um print e manda no grupo.</p>`;
    if (!reduz && window.gsap) {
      gsap.fromTo(cartao.querySelector('.embarque'), { yPercent: -18, opacity: 0, rotate: -2, clipPath: 'inset(0 0 100% 0)' },
        { yPercent: 0, opacity: 1, rotate: 0, clipPath: 'inset(0 0 0% 0)', duration: 1.3, ease: 'expo.out' });
    }
    cartao.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'center' });
  };
})();
