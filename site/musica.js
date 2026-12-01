/* ══════════════════════════════════════════════════════════
   musica.js · botão "Nossa música", fixo no canto da tela
   Abre um cartãozinho com o player do Suno ("No Pé da Capela").
   Fechar o cartão só esconde: o player continua carregado e a
   música segue tocando enquanto a pessoa navega. Pra pausar,
   abre de novo e pausa no próprio player.
   (No plano grátis o Suno não libera o MP3; se um dia tiver o
   arquivo, dá pra trocar por um <audio> próprio.)
   ══════════════════════════════════════════════════════════ */
(() => {
  const EMBED = 'https://suno.com/embed/e1d577bb-8bde-4942-96ae-4f7db4ffdd5a';
  const botao = document.createElement('button');
  botao.type = 'button'; botao.className = 'musica-botao mono';
  botao.setAttribute('aria-expanded', 'false'); botao.setAttribute('aria-controls', 'musicaCartao');
  botao.title = 'Nossa música';
  botao.innerHTML = '<span class="mb-nota" aria-hidden="true">♪</span><span class="mb-txt">Nossa música</span>';
  const cartao = document.createElement('div');
  cartao.className = 'musica-cartao'; cartao.id = 'musicaCartao'; cartao.setAttribute('role', 'dialog'); cartao.setAttribute('aria-label', 'Nossa música');
  document.body.append(cartao, botao);

  let carregado = false;
  const abrir = sim => {
    if (sim && !carregado) {   // só carrega o player na primeira vez que a pessoa abre
      cartao.innerHTML = `<iframe src="${EMBED}" title="No Pé da Capela, no Suno" allow="autoplay; encrypted-media" referrerpolicy="no-referrer-when-downgrade"></iframe><p class="mc-dica">Dá o play e pode fechar: a música continua.</p>`;
      carregado = true;
    }
    cartao.classList.toggle('aberto', sim);
    botao.setAttribute('aria-expanded', String(sim));
    botao.querySelector('.mb-txt').textContent = sim ? 'Fechar o player' : 'Nossa música';
    botao.querySelector('.mb-nota').textContent = sim ? '×' : '♪';
  };
  botao.addEventListener('click', e => { e.stopPropagation(); abrir(!cartao.classList.contains('aberto')); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && cartao.classList.contains('aberto')) abrir(false); });
  document.addEventListener('click', e => { if (cartao.classList.contains('aberto') && !cartao.contains(e.target)) abrir(false); });
})();
