/* ══════════════════════════════════════════════════════════
   musica.js · botão da nossa música, fixo no canto da tela
   Toca "No Pé da Capela" o tempo todo, em loop; a pessoa pausa
   quando quiser. Navegador nenhum deixa som tocar sozinho ao abrir
   a página, então ela começa no primeiro toque ou clique na página.
   Arquivo: assets/audio/no-pe-da-capela.mp3 (sem ele, o botão não aparece).
   ══════════════════════════════════════════════════════════ */
(() => {
  const ARQUIVO = 'assets/audio/no-pe-da-capela.mp3';
  const audio = new Audio();
  audio.loop = true; audio.preload = 'none'; audio.volume = 0.55;

  const botao = document.createElement('button');
  botao.type = 'button'; botao.className = 'musica-botao mono'; botao.hidden = true;
  botao.innerHTML = '<span class="mb-barras" aria-hidden="true"><i></i><i></i><i></i></span><span class="mb-txt">Tocar nossa música</span>';
  document.body.appendChild(botao);

  let pausouDePropósito = false;
  try { pausouDePropósito = sessionStorage.getItem('mp-musica') === 'pausada'; } catch (_) {}

  const atualizar = () => {
    const tocando = !audio.paused;
    botao.classList.toggle('tocando', tocando);
    botao.querySelector('.mb-txt').textContent = tocando ? 'Pausar música' : 'Tocar nossa música';
    botao.setAttribute('aria-label', tocando ? 'Pausar a música' : 'Tocar a música No Pé da Capela');
  };
  const tocar = () => { if (!audio.src) audio.src = ARQUIVO; const p = audio.play(); p && p.catch && p.catch(() => {}); };
  audio.addEventListener('play', atualizar); audio.addEventListener('pause', atualizar);

  botao.addEventListener('click', e => {
    e.stopPropagation();
    if (audio.paused) { pausouDePropósito = false; tocar(); }
    else { pausouDePropósito = true; audio.pause(); }
    try { sessionStorage.setItem('mp-musica', pausouDePropósito ? 'pausada' : 'tocando'); } catch (_) {}
  });

  // começa no primeiro toque/clique/tecla em qualquer lugar (exigência dos navegadores)
  const primeiro = e => { if (e && botao.contains(e.target)) return;   // o clique no botão é tratado ali
    ['pointerdown', 'keydown'].forEach(ev => removeEventListener(ev, primeiro, true)); if (!pausouDePropósito) tocar(); };

  // o filme do ensaio e o player do Suno têm som próprio: a música para enquanto eles tocam
  document.addEventListener('play', e => { if (e.target !== audio && e.target.tagName === 'VIDEO' && !e.target.muted) audio.pause(); }, true);

  // só mostra o botão se o arquivo existir
  fetch(ARQUIVO, { method: 'HEAD' }).then(r => {
    if (!r.ok) return;
    botao.hidden = false; atualizar();
    ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, primeiro, true));
  }).catch(() => {});
})();
