/* ══════════════════════════════════════════════════════════
   agua.js · o vídeo da abertura vira superfície de água
   O vídeo é desenhado num canvas WebGL; cada toque ou passada
   do mouse joga uma "gota" que abre anéis de onda sobre a imagem.
   Se o WebGL não existir, o vídeo continua normal por baixo.
   ══════════════════════════════════════════════════════════ */
(() => {
  const secao = document.querySelector('.abertura');
  const video = document.getElementById('aberturaVideo');
  if (!secao || !video) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'agua';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
  if (!gl) return;

  const MAX = 12;
  const vs = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() { v_uv = a_pos * .5 + .5; gl_Position = vec4(a_pos, 0., 1.); }`;
  const fs = `
    precision mediump float;
    uniform sampler2D u_tex;
    uniform vec2 u_aspect;      // proporção da tela (x/y, 1)
    uniform vec2 u_escala;      // recorte "cover" do vídeo
    uniform vec2 u_desloc;
    uniform vec4 u_gotas[${MAX}]; // x, y, idade (s), força
    varying vec2 v_uv;
    void main() {
      vec2 desl = vec2(0.);
      float brilho = 0.;
      for (int i = 0; i < ${MAX}; i++) {
        vec4 g = u_gotas[i];
        if (g.w <= 0.) continue;
        vec2 d = (v_uv - g.xy) * u_aspect;
        float r = length(d);
        float frente = g.z * .42;                       // raio do anel cresce com o tempo
        float dist = r - frente;
        float onda = sin(dist * 48.) * exp(-abs(dist) * 12.) * exp(-g.z * 1.1) * g.w;
        vec2 dir = r > .0001 ? d / r : vec2(0.);
        desl += dir * onda * .03 / u_aspect;
        brilho += onda;
      }
      vec2 uv = (v_uv + desl) * u_escala + u_desloc;
      vec3 cor = texture2D(u_tex, uv).rgb;
      cor += brilho * .11;                               // a crista da onda pega luz, o vale escurece
      gl_FragColor = vec4(cor, 1.);
    }`;

  const compilar = (tipo, src) => {
    const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compilar(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { return; }   // sem shader, sem efeito: o vídeo segue normal
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const uAspect = gl.getUniformLocation(prog, 'u_aspect');
  const uEscala = gl.getUniformLocation(prog, 'u_escala');
  const uDesloc = gl.getUniformLocation(prog, 'u_desloc');
  const uGotas  = gl.getUniformLocation(prog, 'u_gotas');

  /* tamanho: no máximo 1.5x a densidade da tela, para não pesar no celular */
  let W = 0, H = 0;
  const medir = () => {
    const r = secao.getBoundingClientRect();
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    W = Math.round(r.width * dpr); H = Math.round(r.height * dpr);
    canvas.width = W; canvas.height = H;
    gl.viewport(0, 0, W, H);
  };

  /* gotas */
  const gotas = [];
  const pingar = (x, y, forca) => {
    gotas.push({ x, y, t0: performance.now(), forca });
    if (gotas.length > MAX) gotas.shift();
  };
  const posicao = e => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
  };
  let ultima = 0, ux = -1, uy = -1;
  secao.addEventListener('pointermove', e => {
    const [x, y] = posicao(e), agora = performance.now();
    if (agora - ultima < 70 || Math.hypot(x - ux, y - uy) < .02) return;
    ultima = agora; ux = x; uy = y;
    pingar(x, y, e.pointerType === 'mouse' ? .45 : .7);
  }, { passive: true });
  secao.addEventListener('pointerdown', e => { const [x, y] = posicao(e); pingar(x, y, 1.2); }, { passive: true });

  /* desenho */
  const dados = new Float32Array(MAX * 4);
  let visivel = true, comecou = false;
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(secao);

  function quadro() {
    requestAnimationFrame(quadro);
    if (!visivel || video.readyState < 2 || (!comecou && (video.paused || video.currentTime === 0))) return;
    if (!comecou) {
      comecou = true;
      medir();
      secao.classList.add('com-agua');                // esconde o vídeo cru: o canvas passa a mostrar a imagem
      setTimeout(() => pingar(.66, .42, 1.3), 2600);   // uma gota sozinha, pra mostrar que a imagem é água
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); } catch (e) { return; }

    // recorte "cover": o vídeo preenche a tela sem distorcer
    const ca = W / H, va = video.videoWidth / video.videoHeight || 16 / 9;
    if (ca > va) { gl.uniform2f(uEscala, 1, va / ca); gl.uniform2f(uDesloc, 0, (1 - va / ca) / 2); }
    else         { gl.uniform2f(uEscala, ca / va, 1); gl.uniform2f(uDesloc, (1 - ca / va) / 2, 0); }
    gl.uniform2f(uAspect, ca, 1);

    const agora = performance.now();
    while (gotas.length && (agora - gotas[0].t0) > 3500) gotas.shift();
    dados.fill(0);
    gotas.forEach((g, i) => { dados.set([g.x, g.y, (agora - g.t0) / 1000, g.forca], i * 4); });
    gl.uniform4fv(uGotas, dados);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }


  video.insertAdjacentElement('afterend', canvas);
  addEventListener('resize', () => { if (comecou) medir(); });
  requestAnimationFrame(quadro);
})();
