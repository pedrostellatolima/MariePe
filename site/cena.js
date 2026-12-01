/* ══════════════════════════════════════════════════════════
   cena.js · céu, mar e barquinho + estoque de quartos
   Usado pelo index.html e pelo hospedagem.html
   ══════════════════════════════════════════════════════════ */
(() => {
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ── o barquinho verde-água das fotos (casco branco, dois andares, boia laranja) ── */
  const BARCO = (casal = true) => `
  <svg viewBox="0 0 360 214" aria-hidden="true">
    <g class="barco-balanco">
      ${casal ? `
      <!-- o casal no deck de cima -->
      <g>
        <circle cx="182" cy="19" r="5.2" fill="#c9a36f"/>
        <path d="M176 20c-1 6 1 9 0 12" stroke="#c9a36f" stroke-width="4" stroke-linecap="round" fill="none"/>
        <path d="M182 25l-9 37h18z" fill="#fbf8f1" stroke="#b9b3a4" stroke-width=".8"/>
        <circle cx="198" cy="18" r="5" fill="#5b4636"/>
        <rect x="193" y="24" width="10" height="17" rx="2" fill="#e9e4d6" stroke="#b9b3a4" stroke-width=".8"/>
        <rect x="193.5" y="41" width="4" height="21" fill="#d8d0bd"/>
        <rect x="198.5" y="41" width="4" height="21" fill="#d8d0bd"/>
        <path d="M188 33l6-2" stroke="#e9e4d6" stroke-width="3" stroke-linecap="round"/>
      </g>` : ''}
      <!-- guarda-corpo do deck de cima -->
      <g stroke="var(--barco)" stroke-width="2.4" stroke-linecap="round">
        <line x1="96" y1="48" x2="322" y2="48"/>
        <line x1="96" y1="58" x2="322" y2="58"/>
        ${[96, 130, 164, 214, 248, 286, 322].map(x => `<line x1="${x}" y1="48" x2="${x}" y2="70"/>`).join('')}
      </g>
      <!-- escada lateral -->
      <g stroke="var(--barco)" stroke-width="2.4" stroke-linecap="round">
        <line x1="48" y1="146" x2="92" y2="50"/>
        <line x1="60" y1="148" x2="104" y2="52"/>
        ${[0, 1, 2, 3, 4, 5].map(i => { const t = i / 6 + .06; return `<line x1="${48 + 44 * t}" y1="${146 - 96 * t}" x2="${60 + 44 * t}" y2="${148 - 96 * t}"/>`; }).join('')}
      </g>
      <!-- teto do deck de baixo / piso do deck de cima -->
      <rect x="84" y="68" width="246" height="7" rx="1.5" fill="var(--barco)"/>
      <!-- colunas do deck de baixo -->
      <g fill="var(--barco)">
        ${[94, 150, 206, 262, 318].map(x => `<rect x="${x}" y="75" width="4" height="58"/>`).join('')}
      </g>
      <!-- boia -->
      <g>
        <circle cx="236" cy="98" r="11" fill="none" stroke="var(--boia)" stroke-width="6"/>
        <path d="M236 87v5M236 104v5M225 98h5M242 98h5" stroke="#fff" stroke-width="2.4"/>
      </g>
      <!-- guarda-corpo de baixo -->
      <line x1="94" y1="112" x2="322" y2="112" stroke="var(--barco)" stroke-width="2" opacity=".8"/>
      <!-- casco -->
      <path d="M22 133h318l-14 30c-2 5-7 8-12 8H48c-6 0-11-3-14-8z" fill="#f6f5f0" stroke="#c8d4d0" stroke-width="1"/>
      <rect x="28" y="139" width="306" height="7" fill="var(--barco)"/>
      <path d="M36 158h290" stroke="#d9e3e0" stroke-width="1.4"/>
      <!-- motor de popa -->
      <rect x="330" y="128" width="12" height="22" rx="3" fill="#4d5b57"/>
    </g>
    <ellipse class="esteira" cx="180" cy="182" rx="170" ry="7" fill="rgba(255,255,255,.35)"/>
  </svg>`;

  /* ── uma faixa de ondas com 2 períodos (para o loop de translateX -50% ser contínuo) ── */
  const onda = (cor, amp, periodo, espuma) => {
    const W = 2880, H = 200, y0 = amp + 4;
    let d = `M0 ${y0}`;
    for (let x = 0; x < W; x += periodo) {
      d += ` Q${x + periodo / 4} ${y0 - amp} ${x + periodo / 2} ${y0} T${x + periodo} ${y0}`;
    }
    d += ` V${H} H0 Z`;
    let linhas = '';
    if (espuma) {
      for (let x = 30; x < W; x += periodo) linhas += `<path d="M${x} ${y0 + 3} q${periodo * .12} -3 ${periodo * .24} 0" stroke="rgba(255,255,255,.55)" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="${cor}"/>${linhas}</svg>`;
  };

  /* ── monta a cena dentro de cada .cena-mar ── */
  $$('.cena-mar').forEach(el => {
    const semBarco = el.hasAttribute('data-sem-barco');
    const semCasal = el.hasAttribute('data-sem-casal');
    el.insertAdjacentHTML('afterbegin', `
      <div class="sol"></div>
      <div class="nuvem n1"></div><div class="nuvem n2"></div><div class="nuvem n3"></div><div class="nuvem n4"></div>
      <div class="mar">
        <div class="o1">${onda('var(--mar-1)', 6, 360, false)}</div>
        <div class="o2">${onda('var(--mar-2)', 9, 480, true)}</div>
        <div class="o3">${onda('var(--mar-3)', 12, 620, true)}</div>
        <div class="o4">${onda('var(--mar-4)', 16, 820, true)}</div>
      </div>`);
    // o barco fica entre a 2ª e a 3ª camada de onda: parece navegar "dentro" do mar
    if (!semBarco) {
      const barco = document.createElement('div');
      barco.className = 'barco-wrap';
      barco.innerHTML = BARCO(!semCasal) + '<div class="reflexo"></div>';
      $('.mar', el).insertBefore(barco, $('.o3', el));
    }
  });
  // as divs .oN embrulham o svg; a animação está no svg (classe herdada via seletor)
  $$('.mar > div[class^="o"]').forEach(d => { const s = d.firstElementChild; s.classList.add(d.className); d.replaceWith(s); });

  window.MP_BARCO_SVG = BARCO(true);   // usado pelo jogo do Jangaday

  /* ── mini barco da barra "travessia" ── */
  window.MP_MINI_BARCO = `<svg viewBox="0 0 40 24" aria-hidden="true"><rect x="10" y="4" width="22" height="2" fill="var(--barco)"/><rect x="12" y="6" width="2" height="8" fill="var(--barco)"/><rect x="28" y="6" width="2" height="8" fill="var(--barco)"/><circle cx="23" cy="10" r="2.4" fill="none" stroke="var(--boia)" stroke-width="1.4"/><path d="M3 14h35l-3 6c-.5 1-1.5 1.5-2.5 1.5H9c-1.2 0-2.2-.6-2.8-1.6z" fill="#fff" stroke="var(--verde)" stroke-width=".8"/><rect x="5" y="15.5" width="31" height="1.6" fill="var(--barco)"/></svg>`;

  /* ══ ESTOQUE DE QUARTOS ══════════════════════════════════ */
  const Q = window.MP_QUARTOS;
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const linkReserva = categoria => {
    if (!Q || !Q.contato.whatsapp) return null;
    const msg = `Oi, ${Q.contato.nome}! Sou convidado(a) do casamento da Mariana e do Pedro e queria reservar ${categoria ? 'um quarto ' + categoria : 'um quarto'} de 12 a 15 de novembro de 2027.`;
    return `https://wa.me/${Q.contato.whatsapp}?text=${encodeURIComponent(msg)}`;
  };

  window.MP_renderEstoque = alvo => {
    if (!Q || !alvo) return;
    const total = Q.categorias.reduce((t, c) => t + c.total, 0);
    const ocupados = Q.categorias.reduce((t, c) => t + c.reservados, 0);
    const livres = total - ocupados;
    const noivos = Q.categorias.reduce((t, c) => t + (c.noivos || 0), 0);
    const prazo = new Date(Q.prioridadeAte + 'T23:59:59-03:00');
    const encerrado = Date.now() > prazo.getTime();
    const prazoTxt = prazo.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

    // um quadradinho por quarto: dourado = noivos, cheio = reservado, vazio = livre
    let quadros = '';
    for (let i = 0; i < total; i++) {
      const cls = i < noivos ? 'noivos' : i < ocupados ? 'ocupado' : '';
      quadros += `<i class="${cls}" title="${cls === 'noivos' ? 'Quarto dos noivos' : cls ? 'Reservado' : 'Disponível'}"></i>`;
    }

    const linhas = Q.categorias.map(c => {
      const sobra = c.total - c.reservados;
      const estado = sobra <= 0 ? ['esgotado', 'Esgotado'] : sobra === 1 ? ['ultimo', 'Último quarto'] : ['', `${sobra} disponíveis`];
      const link = sobra > 0 ? linkReserva(c.nome) : null;
      return `<tr class="${sobra <= 0 ? 'sem-vaga' : ''}">
        <td class="cat">${esc(c.nome)}<small>${c.total} ${c.total > 1 ? 'quartos' : 'quarto'} · ${esc(c.pessoas)}</small></td>
        <td class="cap">${esc(c.pessoas)}</td>
        <td class="valor">${brl(c.pix)}<small>no PIX · ou ${brl(c.cartao)} em 10x</small></td>
        <td><span class="vagas ${estado[0]}">${estado[1]}</span></td>
        <td>${link ? `<a class="btn vazado" style="padding:.6rem .9rem" href="${link}" target="_blank" rel="noopener">Quero esse</a>` : ''}</td>
      </tr>`;
    }).join('');

    const geral = linkReserva('');
    alvo.innerHTML = `
      <div class="estoque-topo">
        <div>
          <div class="estoque-num"><b>${livres}</b><span class="mono">de ${total - noivos} quartos livres para convidados</span></div>
          <div class="estoque-barra" aria-hidden="true">${quadros}</div>
        </div>
        <div class="prazo ${encerrado ? 'encerrado' : ''}">
          <span class="mono">${encerrado ? 'Prioridade encerrada' : 'Prioridade até'}</span>
          <strong>${encerrado ? 'Quartos abertos a todos' : prazoTxt}</strong>
          <small>${encerrado ? 'Quem reservar primeiro, fica.' : 'Depois disso, os quartos que sobrarem vão para outros convidados.'}</small>
        </div>
      </div>
      <table class="quartos">
        <thead><tr><th>Categoria</th><th>Capacidade</th><th>3 diárias</th><th>Situação</th><th></th></tr></thead>
        <tbody>${linhas}</tbody>
      </table>
      <p class="letra-miuda">${esc(Q.periodo)}. ${esc(Q.pagamento)}. ${esc(Q.extras)}</p>
      <div class="passos">
        <div class="passo"><span class="mono">Passo 01</span><h4>Escolha o quarto</h4><p>Veja acima o que ainda está livre. Todos são para 2 adultos.</p></div>
        <div class="passo"><span class="mono">Passo 02</span><h4>Fale com a ${esc(Q.contato.nome)}</h4><p>A reserva é direto com a ${esc(Q.contato.papel)}. Diga que é convidado(a) do nosso casamento.</p></div>
        <div class="passo"><span class="mono">Passo 03</span><h4>Pague e avise a gente</h4><p>${esc(Q.pagamento)}. Depois manda um oi pra gente saber que você vem.</p></div>
      </div>
      <div style="margin-top:1.6rem;display:flex;gap:.7rem;flex-wrap:wrap">
        ${geral ? `<a class="btn" href="${geral}" target="_blank" rel="noopener">Falar com a ${esc(Q.contato.nome)} no WhatsApp ↗</a>`
                : `<a class="btn" aria-disabled="true" href="#">Falar com a ${esc(Q.contato.nome)} (✏️ falta o número)</a>`}
      </div>`;
  };

  /* ══ COMPORTAMENTOS COMUNS ═══════════════════════════════ */
  // revelação ao rolar
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: .14, rootMargin: '0px 0px -6% 0px' });
  window.MP_observar = els => els.forEach(el => io.observe(el));
  window.MP_observar($$('.rv'));

  // menu
  const burger = $('#burger'), links = $('#navLinks');
  if (burger && links) {
    burger.addEventListener('click', () => burger.setAttribute('aria-expanded', links.classList.toggle('aberto')));
    $$('a', links).forEach(a => a.addEventListener('click', () => { links.classList.remove('aberto'); burger.setAttribute('aria-expanded', false); }));
  }

  // toast
  let toastT;
  window.MP_toast = (titulo, texto) => {
    const t = $('#toast'); if (!t) return;
    $('#toastTitulo').textContent = titulo; $('#toastTexto').textContent = texto;
    t.classList.add('on'); clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('on'), 4200);
  };
})();
