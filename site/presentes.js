/* ══════════════════════════════════════════════════════════
   presentes.js · 09 · Presentes
   Para mudar presentes: edite a lista PRESENTES (categoria, nome,
   comentario, valor). valor: null = valor livre (sempre o último).
   Cada presente pode ter linkCartao próprio; senão usa o geral.
   ══════════════════════════════════════════════════════════ */
const PRESENTES_CONFIG = {
  pixChave: 'pedro.stellato.lima@gmail.com',
  pixNome: 'PEDRO STELLATO LIMA',        // ✏️ conferir: nome do titular como está no banco (máx. 25 caracteres)
  pixCidade: 'SAO PAULO',
  linkCartao: 'https://link.mercadopago.com.br/casamentomariepe', // Mercado Pago, valor aberto
  destino: null,                          // ✏️ ex.: 'lua de mel'; se preenchido, mostra a frase no topo
};

const CATEGORIAS = ['Da nossa história', 'Pra Mari', 'Pro Pedro', 'Do fim de semana', 'Pra vida a dois', 'Lua de mel'];

const PRESENTES = [
  { categoria: 'Da nossa história', nome: 'McLanche Feliz da primeira noite', comentario: 'Onde tudo começou, de madrugada.', valor: 60 },
  { categoria: 'Da nossa história', nome: "Uber da festa até o McDonald's", comentario: 'Ninguém lembra quem pagou.', valor: 45 },
  { categoria: 'Da nossa história', nome: 'Almoço de domingo', comentario: 'O da certeza.', valor: 300 },
  { categoria: 'Da nossa história', nome: 'Seguro pra Mari nunca mais quase perder um voo', comentario: '', valor: 150 },
  { categoria: 'Da nossa história', nome: 'Reembolso das milhas da ponte aérea', comentario: 'Foram muitas.', valor: 500 },
  { categoria: 'Pra Mari', nome: 'Café pra aguentar o plantão', comentario: '', valor: 80 },
  { categoria: 'Pra Mari', nome: 'Kit sobrevivência pós-plantão', comentario: '', valor: 120 },
  { categoria: 'Pra Mari', nome: 'Um plantão de folga', comentario: '', valor: 800 },
  { categoria: 'Pra Mari', nome: 'Paciência extra pra aguentar o Pedro', comentario: 'Renovável.', valor: 100 },
  { categoria: 'Pro Pedro', nome: 'Garantia de que o noivo não vai chorar no altar', comentario: 'Spoiler: não funciona.', valor: 99 },
  { categoria: 'Pro Pedro', nome: 'Aula de dança de emergência', comentario: 'Antes da festa, por favor.', valor: 250 },
  { categoria: 'Pro Pedro', nome: 'Protetor FPS 70', comentario: 'Pro noivo não virar camarão.', valor: 70 },
  { categoria: 'Pro Pedro', nome: 'Pro Pedro não falar de trabalho na lua de mel', comentario: 'A Mari agradece.', valor: 300 },
  { categoria: 'Do fim de semana', nome: 'Boia de flamingo pro Jangaday', comentario: '', valor: 120 },
  { categoria: 'Do fim de semana', nome: 'Cota pra maré colaborar no sábado', comentario: '', valor: 77 },
  { categoria: 'Do fim de semana', nome: 'Pizza extra no sábado à noite', comentario: '', valor: 90 },
  { categoria: 'Do fim de semana', nome: 'Rodada de caipirinha no Patacho', comentario: '', valor: 200 },
  { categoria: 'Do fim de semana', nome: 'Pro DJ tocar a sua música', comentario: 'Sem garantia de que vai tocar.', valor: 250 },
  { categoria: 'Do fim de semana', nome: 'Patrocínio oficial da ressaca de segunda', comentario: 'É feriado, lembra?', valor: 150 },
  { categoria: 'Pra vida a dois', nome: 'Terapia de casal preventiva', comentario: '', valor: 400 },
  { categoria: 'Pra vida a dois', nome: 'Mediação da briga de quem lava a louça', comentario: '', valor: 110 },
  { categoria: 'Pra vida a dois', nome: 'Cota pro primeiro aniversário de casamento', comentario: '', valor: 500 },
  { categoria: 'Pra vida a dois', nome: 'Pra quem não vem e tá com peso na consciência', comentario: 'A gente entende. Mais ou menos.', valor: 400 },
  { categoria: 'Lua de mel', nome: 'Massagem pros noivos depois da festa', comentario: '', valor: 350 },
  { categoria: 'Lua de mel', nome: 'Jantar romântico', comentario: '', valor: 600 },
  { categoria: 'Lua de mel', nome: 'Passeio de barco', comentario: '', valor: 800 },
  { categoria: 'Lua de mel', nome: 'Upgrade da lua de mel', comentario: '', valor: 2000 },
  { categoria: null, nome: 'Não li nada, só quero ajudar', comentario: '', valor: null },
];

(() => {
  const C = PRESENTES_CONFIG, $ = s => document.querySelector(s);
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reais = v => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });

  /* ── Pix copia e cola (BR Code, EMV + CRC16) ── */
  const campo = (id, v) => id + String(v.length).padStart(2, '0') + v;
  const limpa = (s, n) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ]/g, '').toUpperCase().slice(0, n);
  const crc16 = s => {
    let c = 0xFFFF;
    for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1; c &= 0xFFFF; }
    return c.toString(16).toUpperCase().padStart(4, '0');
  };
  const pix = valor => {
    let p = campo('00', '01') + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', C.pixChave))
      + campo('52', '0000') + campo('53', '986') + (valor ? campo('54', valor.toFixed(2)) : '')
      + campo('58', 'BR') + campo('59', limpa(C.pixNome, 25)) + campo('60', limpa(C.pixCidade, 15))
      + campo('62', campo('05', '***')) + '6304';
    return p + crc16(p);
  };
  window.MP_pix = pix;

  /* ── topo ── */
  if (C.destino) $('.presentes-lead p').insertAdjacentHTML('beforeend', ` Tudo vai direto pra nossa ${esc(C.destino)}.`);

  /* ── filtros + cards ── */
  $('#presFiltros').innerHTML = ['Todos', ...CATEGORIAS].map((c, i) =>
    `<button class="filtro${i ? '' : ' ativo'}" type="button" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
  const grade = $('#presentesGrid');
  grade.innerHTML = PRESENTES.map((p, i) => `
    <article class="presente${p.valor ? '' : ' livre'}" data-cat="${esc(p.categoria || '')}">
      <span class="mono">${esc(p.categoria || 'Do jeito que quiser')}</span>
      <h3>${esc(p.nome)}</h3>
      ${p.comentario ? `<p><em>${esc(p.comentario)}</em></p>` : '<p></p>'}
      ${p.valor ? `<span class="presente-valor">${reais(p.valor)}</span>` : `<label class="presente-livre"><span>R$</span><input inputmode="numeric" pattern="[0-9]*" placeholder="Você escolhe" aria-label="Valor do presente" data-livre /></label>`}
      <button class="btn vazado" type="button" data-i="${i}">Presentear</button>
    </article>`).join('');
  $('#presFiltros').addEventListener('click', e => {
    const b = e.target.closest('.filtro'); if (!b) return;
    $('#presFiltros').querySelectorAll('.filtro').forEach(x => x.classList.toggle('ativo', x === b));
    const cat = b.dataset.cat;
    grade.querySelectorAll('.presente').forEach(el => { el.hidden = !(cat === 'Todos' || el.dataset.cat === cat); });
  });
  const soNumeros = el => el.addEventListener('input', () => { el.value = el.value.replace(/\D/g, '').slice(0, 6); });
  grade.querySelectorAll('[data-livre]').forEach(soNumeros);

  /* ── modal ── */
  const modal = $('#presModal'), livreIn = $('#pmLivreIn'); soNumeros(livreIn);
  document.body.appendChild(modal);   // fora do <main>, que tem efeitos que prendem o position:fixed
  let atual = null, codigo = '', ultimoFoco = null;
  const copiar = async () => {
    if (!codigo) return false;
    try { await navigator.clipboard.writeText(codigo); return true; } catch (_) { return false; }
  };
  const montarPix = valor => {
    codigo = valor > 0 ? pix(valor) : '';
    $('#pmPix').classList.toggle('esperando', !codigo);
    $('#pmQr').innerHTML = '';
    if (codigo && window.qrcode) { const q = qrcode(0, 'M'); q.addData(codigo); q.make(); $('#pmQr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
    else if (!codigo) $('#pmQr').innerHTML = '<span class="mono">Digite o valor acima</span>';
    $('#pmCartaoTxt').textContent = `No Mercado Pago, é só digitar ${valor > 0 ? reais(valor) : 'o valor'}. Dá pra parcelar, com juros da maquininha.`;
  };
  const abrir = (p, valor) => {
    atual = p; ultimoFoco = document.activeElement;
    $('#pmNome').textContent = p.nome;
    $('#pmValor').textContent = p.valor ? reais(p.valor) : '';
    $('#pmLivre').hidden = !!p.valor;
    livreIn.value = p.valor ? '' : (valor || '');
    $('#pmChave').textContent = `Chave: ${C.pixChave} · ${C.pixNome}`;
    $('#pmCartao').href = p.linkCartao || C.linkCartao;
    montarPix(p.valor || +livreIn.value);
    modal.hidden = false; document.documentElement.classList.add('modal-aberto');
    requestAnimationFrame(() => modal.classList.add('aberto'));
    (p.valor ? $('#pmCopiar') : livreIn).focus();
    if (codigo) copiar().then(ok => ok && window.MP_toast && MP_toast('Código Pix copiado', 'É só colar no app do banco.'));
    try { window.MPDB && MPDB.salvarPresente({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), presente: p.nome, valor: p.valor || +livreIn.value || 0, status: 'intencao', criadaEm: new Date().toISOString() }); } catch (_) {}
  };
  const fechar = () => {
    modal.classList.remove('aberto'); document.documentElement.classList.remove('modal-aberto');
    setTimeout(() => { modal.hidden = true; }, 250); ultimoFoco && ultimoFoco.focus();
  };
  livreIn.addEventListener('input', () => montarPix(+livreIn.value));
  grade.addEventListener('click', e => {
    const b = e.target.closest('button[data-i]'); if (!b) return;
    const card = b.closest('.presente'), inp = card.querySelector('[data-livre]');
    abrir(PRESENTES[+b.dataset.i], inp ? inp.value : '');
  });
  $('#pmCopiar').addEventListener('click', async () => {
    const b = $('#pmCopiar'); if (!codigo) { livreIn.focus(); return; }
    const ok = await copiar();
    b.textContent = ok ? 'Copiado!' : 'Não deu pra copiar'; b.classList.add('feito');
    setTimeout(() => { b.textContent = 'Copiar código Pix'; b.classList.remove('feito'); }, 2000);
  });
  $('#pmFechar').addEventListener('click', fechar);
  modal.addEventListener('click', e => { if (e.target === modal) fechar(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) fechar(); });
})();

/* ── 11 · Dúvidas: botões de WhatsApp do Pedro e da Mari (números em site-config.js) ── */
(() => {
  const C = window.MP_CONFIG || {};
  [['#zapPedro', C.whatsPedro], ['#zapMari', C.whatsMari]].forEach(([sel, num]) => {
    const a = document.querySelector(sel); if (!a) return;
    if (num) a.href = `https://wa.me/${num}?text=${encodeURIComponent('Oi! Tenho uma dúvida sobre o casamento.')}`;
    else { a.setAttribute('aria-disabled', 'true'); a.title = '✏️ falta o número'; a.addEventListener('click', e => e.preventDefault()); }
  });
})();
