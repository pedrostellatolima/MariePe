/* ══════════════════════════════════════════════════════════
   mare.js · ideias vindas da pesquisa dos sites premiados
   1. Secagem: ao rolar, o vídeo da praia perde cor e movimento,
      e a borda rasgada do papel sobe por cima dele.
   2. Papel rasgado: as seções escuras começam com borda de
      aquarela, não com corte reto.
   3. Maré do dia: o fim de semana muda a luz conforme a rolagem
      (fim de tarde, manhã no mar, dourado do casamento, manhã).
   4. Letra a letra: só na frase "no mesmo voo" (um momento só).
   ══════════════════════════════════════════════════════════ */
(() => {
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* borda irregular de papel, sempre a mesma (semente fixa) */
  const borda = (semente, cor, alto) => {
    let s = semente; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const pts = []; const n = 48;
    for (let i = 0; i <= n; i++) {
      const x = i / n * 1000;
      const y = 30 + Math.sin(i * .35 + semente) * 6 + (r() - .5) * 7 + (r() > .9 ? (r() - .5) * 8 : 0);
      pts.push([x, Math.max(4, Math.min(56, y))]);
    }
    const d = 'M0,' + (alto ? 0 : 60) + ' L' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L') + ' L1000,' + (alto ? 0 : 60) + ' Z';
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 1000 60'); svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true'); svg.classList.add('borda-papel');
    const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('fill', cor);
    svg.appendChild(p); return svg;
  };

  const abertura = document.querySelector('.abertura');
  const bordaHero = borda(7, 'var(--papel)', false);
  bordaHero.classList.add('borda-hero');
  abertura && abertura.appendChild(bordaHero);

  [['#programa', 'var(--verde)', 3], ['#ensaio', 'var(--verde-noite)', 11], ['footer', 'var(--verde-noite)', 19]].forEach(([sel, cor, sem]) => {
    const el = document.querySelector(sel); if (!el) return;
    const b = borda(sem, cor, false); b.classList.add('borda-topo'); el.prepend(b);
  });

  if (reduz || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  /* ── 1 · secagem do vídeo ─────────────────────────────── */
  if (abertura) {
    const midia = abertura.querySelectorAll('video, canvas, .video-img, .poster');
    const tl = gsap.timeline({ scrollTrigger: { trigger: abertura, start: 'top top', end: 'bottom top', scrub: .6 } });
    tl.fromTo(midia, { filter: 'saturate(1) sepia(0) brightness(1)', scale: 1 },
                     { filter: 'saturate(.35) sepia(.35) brightness(1.08)', scale: 1.08, ease: 'none' }, 0)
      .fromTo(bordaHero, { yPercent: 0, scaleY: 1 }, { scaleY: 2.4, ease: 'none' }, 0)
      .to(abertura.querySelector('.abertura-conteudo'), { yPercent: -18, opacity: 0, ease: 'none' }, 0);
    // o vídeo pausa quando o papel cobriu: economiza bateria
    ScrollTrigger.create({ trigger: abertura, start: 'bottom 15%', onEnter: () => abertura.querySelectorAll('video').forEach(v => v.pause()),
      onLeaveBack: () => abertura.querySelectorAll('video').forEach(v => { const p = v.play(); p && p.catch && p.catch(() => {}); }) });
  }

  /* ── 3 · maré do dia ─────────────────────────────────── */
  const prog = document.getElementById('programa');
  const dias = prog ? [...prog.querySelectorAll('.dia')] : [];
  if (prog && dias.length === 4) {
    const luz = ['#3b3f33', '#1e4b50', '#5b4523', '#344331'];        // fim de tarde, mar, dourado, manhã
    const ceu = document.createElement('div'); ceu.className = 'ceu'; ceu.setAttribute('aria-hidden', 'true');
    ceu.innerHTML = '<svg viewBox="0 0 1000 120" preserveAspectRatio="none"><path class="ceu-arco" d="M20,115 Q500,-60 980,115" fill="none"/></svg><span class="ceu-sol"></span>';
    prog.querySelector('.dias').before(ceu);
    const arco = ceu.querySelector('.ceu-arco'), sol = ceu.querySelector('.ceu-sol');
    const total = arco.getTotalLength();
    let atual = -1;
    ScrollTrigger.create({
      trigger: prog, start: 'top 60%', end: 'bottom 70%', scrub: true,
      onUpdate: st => {
        const t = st.progress, i = Math.min(3, Math.floor(t * 4));
        const pt = arco.getPointAtLength(total * (.04 + t * .92));
        sol.style.left = (pt.x / 10) + '%'; sol.style.top = (pt.y / 120 * 100) + '%';
        if (i !== atual) {
          atual = i;
          gsap.to(prog, { backgroundColor: luz[i], duration: 1.2, ease: 'power2.out', overwrite: true });
          gsap.to(prog.querySelector('.borda-topo path'), { fill: luz[i], duration: 1.2, ease: 'power2.out', overwrite: true });
          dias.forEach((d, k) => d.classList.toggle('agora', k === i));
          sol.classList.toggle('lua', i === 0);
        }
      },
      onLeaveBack: () => { atual = -1; gsap.to(prog, { backgroundColor: luz[0], duration: .6 }); }
    });
    prog.classList.add('com-mare');
  }

  /* ── 4 · "no mesmo voo" letra a letra ────────────────── */
  const frase = document.querySelector('.historia-destaque');
  if (frase && window.SplitText) {
    gsap.registerPlugin(SplitText);
    const s = new SplitText(frase, { type: 'words,chars' });
    gsap.from(s.chars, {
      yPercent: 60, opacity: 0, filter: 'blur(6px)', duration: .9, ease: 'power3.out', stagger: .028,
      scrollTrigger: { trigger: frase, start: 'top 80%', once: true }
    });
  }
})();
