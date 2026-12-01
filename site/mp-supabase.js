(function () {
  const BUCKET = 'momentos';
  const cfg = window.MP_CONFIG || {};
  const supabaseCfg = cfg.supabase || {};

  function valorPreenchido(v) {
    return !!v && !String(v).includes('COLE_') && !String(v).includes('SEU_') && !String(v).includes('xxxxx');
  }

  const usandoSupabase = !!(
    window.supabase &&
    valorPreenchido(supabaseCfg.url) &&
    valorPreenchido(supabaseCfg.anonKey)
  );

  const client = usandoSupabase
    ? window.supabase.createClient(supabaseCfg.url, supabaseCfg.anonKey)
    : null;

  const fromDbMap = {
    criada_em: 'criadaEm',
    de_quem: 'deQuem',
    mostrar_ranking: 'mostrarRanking',
    storage_path: 'storagePath'
  };
  const toDbMap = Object.fromEntries(Object.entries(fromDbMap).map(([k, v]) => [v, k]));

  function fromDb(row) {
    if (!row) return row;
    return Object.entries(row).reduce((acc, [key, value]) => {
      acc[fromDbMap[key] || key] = value;
      return acc;
    }, {});
  }

  function toDb(obj) {
    const out = {};
    Object.entries(obj || {}).forEach(([key, value]) => {
      if (['file', 'fotoFile', 'audioBlob'].includes(key)) return;
      if (value === undefined) return;
      out[toDbMap[key] || key] = value;
    });
    return out;
  }

  function limparArquivo(obj) {
    const clean = { ...(obj || {}) };
    delete clean.file;
    delete clean.fotoFile;
    delete clean.audioBlob;
    return clean;
  }

  function localGet(chave) {
    try { return JSON.parse(localStorage.getItem(chave)) || []; }
    catch { return []; }
  }

  function localSet(chave, val) {
    localStorage.setItem(chave, JSON.stringify(val));
  }

  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function extFromMime(mime, fallback) {
    const map = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
      'video/mp4': 'mp4',
      'video/quicktime': 'mov',
      'video/webm': 'webm',
      'audio/webm': 'webm',
      'audio/mp4': 'm4a',
      'audio/mpeg': 'mp3'
    };
    return map[mime] || fallback || 'bin';
  }

  function extFromName(name, mime, fallback) {
    const ext = String(name || '').split('.').pop();
    if (ext && ext !== name && ext.length <= 5) return ext.toLowerCase();
    return extFromMime(mime, fallback);
  }

  function dataUrlToBlob(dataUrl) {
    const [header, body] = String(dataUrl).split(',');
    const mime = (header.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream';
    const binary = atob(body || '');
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  async function uploadBlob(folder, blob, ext) {
    const hoje = new Date().toISOString().slice(0, 10);
    const path = `${folder}/${hoje}/${uid()}.${ext || extFromMime(blob.type)}`;
    const { error } = await client.storage
      .from(BUCKET)
      .upload(path, blob, {
        cacheControl: '31536000',
        upsert: false,
        contentType: blob.type || 'application/octet-stream'
      });
    if (error) throw error;
    const { data } = client.storage.from(BUCKET).getPublicUrl(path);
    return { url: data.publicUrl, path };
  }

  async function uploadFile(folder, file) {
    return uploadBlob(folder, file, extFromName(file.name, file.type));
  }

  async function uploadDataUrl(folder, dataUrl) {
    if (!dataUrl || !String(dataUrl).startsWith('data:')) return { url: dataUrl, path: null };
    const blob = dataUrlToBlob(dataUrl);
    return uploadBlob(folder, blob, extFromMime(blob.type));
  }

  async function selectAll(table, order = 'criada_em', ascending = false) {
    const query = client.from(table).select('*');
    if (order) query.order(order, { ascending });
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(fromDb);
  }

  async function insertRow(table, row) {
    const { error } = await client
      .from(table)
      .insert(toDb(row));
    if (error) throw error;
    return row;
  }

  async function updateRow(table, id, patch) {
    const { data, error } = await client
      .from(table)
      .update(toDb(patch))
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return fromDb(data);
  }

  async function deleteRow(table, id) {
    const { error } = await client.from(table).delete().eq('id', id);
    if (error) throw error;
  }

  const localDb = {
    async rsvps() { return localGet('mp_rsvps'); },
    async salvarRSVP(rsvp) {
      const lista = localGet('mp_rsvps');
      lista.push(rsvp);
      localSet('mp_rsvps', lista);
    },
    async fotos() { return localGet('mp_fotos'); },
    async listarFotos() { return localGet('mp_fotos'); },
    async salvarFoto(foto) {
      const lista = localGet('mp_fotos');
      lista.push(limparArquivo(foto));
      localSet('mp_fotos', lista);
    },
    async atualizarFoto(id, patch) {
      localSet('mp_fotos', localGet('mp_fotos').map(x => x.id === id ? { ...x, ...patch } : x));
    },
    async alterarCurtida(id, delta) {
      const lista = localGet('mp_fotos').map(x => x.id === id
        ? { ...x, curtidas: Math.max(0, (x.curtidas || 0) + delta) }
        : x);
      localSet('mp_fotos', lista);
    },
    async mensagens() { return localGet('mp_capsula'); },
    async salvarMensagem(msg) {
      const lista = localGet('mp_capsula');
      lista.push(limparArquivo(msg));
      localSet('mp_capsula', lista);
    },
    async atualizarMensagem(id, patch) {
      localSet('mp_capsula', localGet('mp_capsula').map(x => x.id === id ? { ...x, ...patch } : x));
    },
    async resultados() { return localGet('mp_quiz_resultados'); },
    async listarResultados() { return localGet('mp_quiz_resultados'); },
    async salvarResultado(r) {
      const lista = localGet('mp_quiz_resultados');
      lista.push(r);
      localSet('mp_quiz_resultados', lista);
    },
    async presentes() { return localGet('mp_presentes_log'); },
    async salvarPresente(p) {
      const lista = localGet('mp_presentes_log');
      lista.push(p);
      localSet('mp_presentes_log', lista);
    },
    async atualizarPresente(id, patch) {
      localSet('mp_presentes_log', localGet('mp_presentes_log').map(x => x.id === id ? { ...x, ...patch } : x));
    },
    async hospedagem() { return localGet('mp_hospedagem'); },
    async salvarHosp(item) {
      const lista = localGet('mp_hospedagem');
      lista.push(item);
      localSet('mp_hospedagem', lista);
    },
    async removerHosp(id) { localSet('mp_hospedagem', localGet('mp_hospedagem').filter(x => x.id !== id)); },
    async transporte() { return localGet('mp_transporte'); },
    async salvarTransp(item) {
      const lista = localGet('mp_transporte');
      lista.push(item);
      localSet('mp_transporte', lista);
    },
    async removerTransp(id) { localSet('mp_transporte', localGet('mp_transporte').filter(x => x.id !== id)); },
    async comunicados() { return localGet('mp_comunicados'); },
    async salvarComunicado(c) {
      const lista = localGet('mp_comunicados');
      lista.push(c);
      localSet('mp_comunicados', lista);
    },
    async atualizarComunicado(id, patch) {
      localSet('mp_comunicados', localGet('mp_comunicados').map(x => x.id === id ? { ...x, ...patch } : x));
    },
    async removerComunicado(id) { localSet('mp_comunicados', localGet('mp_comunicados').filter(x => x.id !== id)); },
    async config() {
      try { return JSON.parse(localStorage.getItem('mp_config')) || { mostrarRanking: true }; }
      catch { return { mostrarRanking: true }; }
    },
    async salvarConfigObj(cfgObj) { localStorage.setItem('mp_config', JSON.stringify(cfgObj)); },
    usandoSupabase: () => false,
    async entrarAdmin() {},
    async sairAdmin() {},
    async usuarioAtual() { return null; },
    onChange() { return () => {}; }
  };

  const supabaseDb = {
    async rsvps() { return selectAll('rsvps'); },
    async salvarRSVP(rsvp) {
      return insertRow('rsvps', {
        id: rsvp.id || uid(),
        nome: rsvp.nome,
        acompanhantes: rsvp.acompanhantes || 0,
        criancas: rsvp.criancas || 0,
        restricao: rsvp.restricao || '',
        hospedagem: rsvp.hospedagem || '',
        transporte: rsvp.transporte || '',
        presenca: rsvp.presenca,
        criadaEm: rsvp.criadaEm || new Date().toISOString()
      });
    },
    async fotos() { return selectAll('fotos'); },
    async listarFotos() { return selectAll('fotos'); },
    async salvarFoto(foto) {
      let src = foto.src;
      let storagePath = foto.storagePath || null;
      if (foto.file) {
        const uploaded = await uploadFile('mural', foto.file);
        src = uploaded.url;
        storagePath = uploaded.path;
      }
      return insertRow('fotos', {
        id: foto.id || uid(),
        nome: foto.nome,
        legenda: foto.legenda || '',
        tipo: foto.tipo,
        src,
        storagePath,
        curtidas: 0,
        status: 'pendente',
        criadaEm: foto.criadaEm || new Date().toISOString()
      });
    },
    async atualizarFoto(id, patch) { return updateRow('fotos', id, patch); },
    async alterarCurtida(id, delta) {
      const { error } = await client.rpc('alterar_curtida_foto', { foto_id: id, delta });
      if (error) throw error;
    },
    async mensagens() { return selectAll('capsula'); },
    async salvarMensagem(msg) {
      const foto = await uploadDataUrl('capsula/fotos', msg.foto);
      const audio = await uploadDataUrl('capsula/audios', msg.audio);
      return insertRow('capsula', {
        id: msg.id || uid(),
        nome: msg.nome,
        mensagem: msg.mensagem,
        foto: foto.url || null,
        audio: audio.url || null,
        favorita: false,
        criadaEm: msg.criadaEm || new Date().toISOString()
      });
    },
    async atualizarMensagem(id, patch) { return updateRow('capsula', id, patch); },
    async resultados() { return selectAll('quiz_resultados'); },
    async listarResultados() { return selectAll('quiz_resultados'); },
    async salvarResultado(r) {
      return insertRow('quiz_resultados', {
        id: r.id || uid(),
        nome: r.nome,
        pontos: r.pontos,
        total: r.total,
        criadaEm: r.criadaEm || new Date().toISOString()
      });
    },
    async presentes() { return selectAll('presentes_log'); },
    async salvarPresente(p) {
      return insertRow('presentes_log', {
        id: p.id || uid(),
        presente: p.presente,
        valor: p.valor,
        status: p.status || 'intencao',
        deQuem: p.deQuem || null,
        criadaEm: p.criadaEm || new Date().toISOString()
      });
    },
    async atualizarPresente(id, patch) { return updateRow('presentes_log', id, patch); },
    async hospedagem() { return selectAll('hospedagem', null); },
    async salvarHosp(item) { return insertRow('hospedagem', { id: item.id || uid(), ...item }); },
    async removerHosp(id) { return deleteRow('hospedagem', id); },
    async transporte() { return selectAll('transporte', null); },
    async salvarTransp(item) { return insertRow('transporte', { id: item.id || uid(), ...item }); },
    async removerTransp(id) { return deleteRow('transporte', id); },
    async comunicados() { return selectAll('comunicados'); },
    async salvarComunicado(c) {
      return insertRow('comunicados', {
        id: c.id || uid(),
        titulo: c.titulo,
        texto: c.texto || '',
        ativo: c.ativo !== false,
        criadaEm: c.criadaEm || new Date().toISOString()
      });
    },
    async atualizarComunicado(id, patch) { return updateRow('comunicados', id, patch); },
    async removerComunicado(id) { return deleteRow('comunicados', id); },
    async config() {
      const { data, error } = await client
        .from('config')
        .select('*')
        .eq('id', 'main')
        .maybeSingle();
      if (error) throw error;
      return fromDb(data) || { id: 'main', mostrarRanking: true };
    },
    async salvarConfigObj(cfgObj) {
      const { error } = await client
        .from('config')
        .upsert({ id: 'main', mostrar_ranking: !!cfgObj.mostrarRanking });
      if (error) throw error;
    },
    usandoSupabase: () => true,
    async entrarAdmin(email, password) {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const { data: adminOk, error: adminError } = await client.rpc('is_admin');
      if (adminError || !adminOk) {
        await client.auth.signOut();
        throw new Error('usuario_sem_permissao_admin');
      }
    },
    async sairAdmin() { await client.auth.signOut(); },
    async usuarioAtual() {
      const { data } = await client.auth.getUser();
      if (!data.user) return null;
      const { data: adminOk } = await client.rpc('is_admin');
      return adminOk ? data.user : null;
    },
    onChange(callback) {
      const tables = [
        'rsvps',
        'fotos',
        'capsula',
        'quiz_resultados',
        'presentes_log',
        'hospedagem',
        'transporte',
        'comunicados',
        'config'
      ];
      const channel = client.channel('mp-site-changes');
      tables.forEach(table => {
        channel.on('postgres_changes', { event: '*', schema: 'public', table }, callback);
      });
      channel.subscribe();
      return () => client.removeChannel(channel);
    }
  };

  window.MPDB = usandoSupabase ? supabaseDb : localDb;
  window.MPSupabaseClient = client;
})();
