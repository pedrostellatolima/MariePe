/* ══════════════════════════════════════════════════════════
   hospedagem.js · 06 · Hospedagem
   Tudo que muda fica no objeto HOSPEDAGEM logo abaixo:
   quartos livres, preços, WhatsApp da Elaine, prazo.
   Fotos: assets/quartos/{id}/01.jpg a 05.jpg (é só trocar os arquivos).
   ══════════════════════════════════════════════════════════ */
const HOSPEDAGEM = {
  whatsappElaine: '5582981589293',      // Central de Reservas Villa
  prazoPrioridade: '2027-03-31',
  criancaIdadeMax: null,                // ✏️ até que idade conta como criança (confirmar com a Villa)
  criancaGratisAte: 2,                  // bebês até 2 anos não pagam (e não ocupam cama extra)
  extraAdulto: 0.60,
  extraCrianca: 0.30,
  maxPessoas: 4,                        // ninguém reserva mais de 4 num quarto
  maxBebes: 2,
  fotosPorQuarto: 5,
  mostrarOutrasOpcoes: false,           // true = mostra a 06.1 (pousadas, casas e chalés) logo abaixo
  // maxPessoas: a Villa aceita só uma cama extra por quarto (2 + 1). Pra 4 pessoas, só o Deluxe Família.
  quartos: [
    { id: 'compact',           nome: 'Compact',           basePix: 2424.60, baseCartao: 2694.00, disponiveis: 2, maxPessoas: 3, descricao: '13 m², cama queen. Compacto e prático, pra quem vai passar o dia no mar.' },
    { id: 'standard-terreo',   nome: 'Standard Térreo',   basePix: 4973.40, baseCartao: 5526.00, disponiveis: 2, maxPessoas: 3, descricao: '30 m², cama king, no térreo.' },
    { id: 'standard-superior', nome: 'Standard Superior', basePix: 5319.00, baseCartao: 5910.00, disponiveis: 4, maxPessoas: 3, descricao: '30 m², cama king, no andar de cima.' },
    { id: 'comfort',           nome: 'Comfort',           basePix: 6051.60, baseCartao: 6724.00, disponiveis: 2, maxPessoas: 3, descricao: '40 m², cama king e banheira de hidromassagem na área externa.' },
    { id: 'deluxe-familia',    nome: 'Deluxe Família',    basePix: 7173.90, baseCartao: 7971.00, disponiveis: 2, maxPessoas: 4, descricao: '110 m², dois ambientes, hidromassagem e duas TVs. Pra até 4 pessoas da mesma família.' },
    { id: 'deluxe',            nome: 'Deluxe',            basePix: 8672.40, baseCartao: 9636.00, disponiveis: 1, maxPessoas: 3, descricao: '110 m², dois ambientes, hidromassagem e sofá italiano. O mais especial da Villa.' },
  ],
};
window.HOSPEDAGEM = HOSPEDAGEM;

(() => {   // roda na hora: o script fica no fim do <body>, antes do mapa-destino.js (defer)
  const H = HOSPEDAGEM, $ = s => document.querySelector(s);
  const brl = v => 'R$ ' + (Math.round(v * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* 06.1 só entra na página quando liberada */
  const tpl = $('#outrasOpcoes');
  if (tpl) { if (H.mostrarOutrasOpcoes) $('#hospedagem').after(tpl.content.cloneNode(true)); tpl.remove(); }

  /* contador + prazo */
  const livres = H.quartos.reduce((t, q) => t + q.disponiveis, 0);
  const prazo = new Date(H.prazoPrioridade + 'T23:59:59-03:00');
  const prazoTxt = prazo.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  let quadros = '<i class="noivos" title="Quarto dos noivos"></i>';
  for (let i = 0; i < 13; i++) quadros += `<i class="${i < livres ? '' : 'ocupado'}"></i>`;
  $('#estoque').innerHTML = `
    <div class="estoque-topo">
      <div>
        <div class="estoque-num"><b>${livres}</b><span class="mono">${livres === 1 ? 'quarto ainda livre' : 'quartos ainda livres'} pra convidados</span></div>
        <div class="estoque-barra" aria-hidden="true">${quadros}</div>
      </div>
      <div class="prazo">
        <span class="mono">Prioridade até</span>
        <strong>${prazoTxt}</strong>
        <small>Depois disso, os quartos que sobrarem vão para outros convidados.</small>
      </div>
    </div>`;

  /* nota de condições */
  $('#hospNota').innerHTML = `
    <p><strong>12 a 15 de novembro de 2027</strong> · 3 diárias · café da manhã incluso</p>
    <p><strong>Pagamento:</strong> PIX com 10% de desconto ou até 10x sem juros no cartão</p>
    <p><strong>Cama extra:</strong> +60% do valor do quarto pra adulto, +30% pra criança${H.criancaIdadeMax ? ` (até ${H.criancaIdadeMax} anos)` : ''}. Bebês até ${H.criancaGratisAte} anos não pagam.</p>
    <p><strong>Capacidade:</strong> uma cama extra por quarto, até 3 pessoas. Pra 4 pessoas, o Deluxe Família.</p>`;

  /* cards */
  const grade = $('#quartos');
  grade.innerHTML = H.quartos.map(q => {
    const fotos = Array.from({ length: H.fotosPorQuarto }, (_, i) =>
      i ? `<img data-src="assets/quartos/${q.id}/0${i + 1}.jpg" alt="${q.nome}, foto ${i + 1}" draggable="false" />`
        : `<img src="assets/quartos/${q.id}/01.jpg" alt="${q.nome}, foto 1" loading="lazy" draggable="false" />`).join('');
    const bolas = Array.from({ length: H.fotosPorQuarto }, (_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('');
    return `<article class="quarto" data-id="${q.id}">
      <div class="q-fotos">
        <div class="q-trilho" tabindex="0" aria-label="Fotos do ${q.nome}">${fotos}</div>
        <button class="q-seta ant" type="button" aria-label="Foto anterior">‹</button>
        <button class="q-seta prox" type="button" aria-label="Próxima foto">›</button>
        <div class="q-bolas" aria-hidden="true">${bolas}</div>
      </div>
      <div class="q-corpo">
        <h3>${q.nome}</h3>
        <p class="q-desc">${q.descricao}</p>
        <div class="q-preco"></div>
        <div class="q-rodape"><span class="q-status mono"></span><span class="q-acao"></span></div>
      </div>
    </article>`;
  }).join('');

  /* carrossel: a faixa de fotos anda por transform (igual no Safari, Chrome e celular).
     Arrasta com o dedo ou mouse, setas no computador, bolinhas mostram a posição. */
  grade.querySelectorAll('.quarto').forEach(card => {
    const trilho = card.querySelector('.q-trilho'), bolas = card.querySelectorAll('.q-bolas i');
    const n = trilho.children.length;
    let idx = 0, x0 = 0, y0 = 0, dx = 0, arrastando = false, horizontal = null, moveu = false;
    const mostrar = (anima = true) => {
      trilho.style.transition = anima ? 'transform .45s cubic-bezier(.23,1,.32,1)' : 'none';
      trilho.style.transform = `translate3d(${-idx * 100}%,0,0)`;
      bolas.forEach((b, k) => b.classList.toggle('on', k === idx));
    };
    const ir = d => { idx = (idx + d + n) % n; mostrar(); };
    card.querySelector('.ant').onclick = () => ir(-1);
    card.querySelector('.prox').onclick = () => ir(1);
    trilho.addEventListener('keydown', e => { if (e.key === 'ArrowRight') ir(1); if (e.key === 'ArrowLeft') ir(-1); });
    trilho.addEventListener('pointerdown', e => {
      if (e.button) return;
      arrastando = true; horizontal = null; moveu = false; x0 = e.clientX; y0 = e.clientY; dx = 0;
    });
    addEventListener('pointermove', e => {
      if (!arrastando) return;
      dx = e.clientX - x0; const dy = e.clientY - y0;
      if (horizontal === null && Math.abs(dx) + Math.abs(dy) > 6) horizontal = Math.abs(dx) > Math.abs(dy);
      if (!horizontal) return;
      moveu = true;
      const w = trilho.parentElement.clientWidth || 1;
      trilho.style.transition = 'none';
      trilho.style.transform = `translate3d(calc(${-idx * 100}% + ${dx}px),0,0)`;
    }, { passive: true });
    const soltar = () => {
      if (!arrastando) return; arrastando = false;
      if (moveu && Math.abs(dx) > 40) ir(dx < 0 ? 1 : -1); else mostrar();
    };
    addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
    trilho.addEventListener('click', e => {
      if (moveu) { moveu = false; return; }           // foi arrasto, não abre
      const img = e.target.closest('img'); if (!img) return;
      const lb = $('#qLightbox'); lb.querySelector('img').src = img.src; lb.querySelector('img').alt = img.alt; lb.hidden = false;
    });
    trilho.addEventListener('dragstart', e => e.preventDefault());
    mostrar(false);
  });
  // as fotos 2 a 5 de cada quarto só baixam quando o card chega perto da tela (o lazy do navegador não enxerga fotos escondidas de lado)
  const carregar = card => card.querySelectorAll('img[data-src]').forEach(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { carregar(e.target); io.unobserve(e.target); } }), { rootMargin: '400px 0px' });
    grade.querySelectorAll('.quarto').forEach(c => io.observe(c));
  } else grade.querySelectorAll('.quarto').forEach(carregar);
  const lb = document.createElement('div');
  lb.id = 'qLightbox'; lb.className = 'q-lightbox'; lb.hidden = true;
  lb.innerHTML = '<button class="fechar mono" type="button">Fechar ✕</button><img alt="" />';
  lb.onclick = () => { lb.hidden = true; };
  document.body.appendChild(lb);
  addEventListener('keydown', e => { if (e.key === 'Escape') lb.hidden = true; });

  /* seletor de pessoas */
  const estado = { adultos: 2, criancas: 0, bebes: 0 };
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const msg = q => {
    const extra = [estado.criancas && plural(estado.criancas, 'criança', 'crianças'), estado.bebes && plural(estado.bebes, 'bebê de até 2 anos', 'bebês de até 2 anos')].filter(Boolean);
    const cri = extra.length === 2 ? `, ${extra[0]} e ${extra[1]}` : extra.length ? ` e ${extra[0]}` : '';
    const t = `Oi, Elaine! Sou convidado(a) do casamento da Mari e do Pedro e quero reservar um quarto ${q.nome}, de 12 a 15/11/2027, pra ${plural(estado.adultos, 'adulto', 'adultos')}${cri}.`;
    return `https://wa.me/${H.whatsappElaine}?text=${encodeURIComponent(t)}`;
  };
  const preco = q => {
    const adExtra = Math.max(0, estado.adultos - 2);
    const criExtra = estado.criancas;   // bebês (até criancaGratisAte anos) ficam de fora: não pagam
    const f = 1 + H.extraAdulto * adExtra + H.extraCrianca * criExtra;
    const pix = q.basePix * f, cartao = q.baseCartao * f;
    return { pix, parcela: cartao / 10, diaria: pix / 3 };
  };
  const atualizar = () => {
    const total = estado.adultos + estado.criancas;
    $('#nAdultos').textContent = estado.adultos; $('#nCriancas').textContent = estado.criancas; $('#nBebes').textContent = estado.bebes;
    document.querySelectorAll('#pessoas button').forEach(b => {
      const d = +b.dataset.d, k = b.dataset.p;
      b.disabled = d < 0 ? estado[k] <= (k === 'adultos' ? 1 : 0) : (k === 'bebes' ? estado.bebes >= H.maxBebes : total >= H.maxPessoas);
    });
    const ordem = H.quartos.map((q, i) => ({ q, i, cabe: total <= q.maxPessoas && q.disponiveis > 0 }))
      .sort((a, b) => (b.cabe - a.cabe) || (a.i - b.i));
    ordem.forEach(({ q, cabe }, pos) => {
      const card = grade.querySelector(`[data-id="${q.id}"]`);
      card.style.order = pos;
      const esgotado = q.disponiveis <= 0, naoCabe = total > q.maxPessoas;
      card.classList.toggle('apagado', esgotado || naoCabe);
      const p = preco(q);
      card.querySelector('.q-preco').innerHTML = (esgotado || naoCabe) ? '' :
        `<div class="q-total"><b>${brl(p.pix)}</b> <span>no PIX · 3 diárias</span></div>
         <div class="q-sub">ou 10x de ${brl(p.parcela)} sem juros</div>
         <div class="q-sub">${brl(p.diaria)} por diária</div>`;
      const st = card.querySelector('.q-status');
      st.className = 'q-status mono' + (esgotado ? ' esgotado' : q.disponiveis === 1 ? ' ultimo' : '');
      st.textContent = esgotado ? 'Esgotado' : q.disponiveis === 1 ? '● Último quarto' : `● ${q.disponiveis} disponíveis`;
      card.querySelector('.q-acao').innerHTML = esgotado ? '' : naoCabe
        ? `<span class="q-nao">Não comporta ${total} pessoas. Pra 4, veja o Deluxe Família</span>`
        : `<a class="btn" href="${msg(q)}" target="_blank" rel="noopener">Reservar</a>`;
    });
  };
  document.querySelectorAll('#pessoas button').forEach(b => b.addEventListener('click', () => {
    estado[b.dataset.p] += +b.dataset.d; atualizar();
  }));
  atualizar();
})();
