// La IA en la nube: para conversar, redactar y programar en cualquier equipo, sin descargar nada. Solo se usa si la persona acepta, y nunca recibe fotos, documentos ni conversaciones delicadas.
const Nube = {
  url: document.documentElement.dataset.nube || '', agotada: 0,
  get hay() { return !!this.url; },
  get acepta() { return guardado.leer('nube', '') === 'si'; },
  // ¿se puede ofrecer? Hay direccion, la persona no dijo que no y queda cupo
  get puede() { return this.hay && guardado.leer('nube', '') !== 'no' && Date.now() >= this.agotada; },
  poner(si) { guardado.poner('nube', si ? 'si' : 'no'); },
  // pregunta una sola vez. Si dice que no, no insiste: se cambia en Privacidad y ajustes
  async permiso() {
    if (!this.hay || Date.now() < this.agotada) return false; const v = guardado.leer('nube', ''); if (v) return v === 'si';
    const si = await preguntar({ titulo: '¿Usar la IA en la nube?', texto: 'Para conversar, redactar y programar, Atlas necesita enviar lo que escribes, con los últimos mensajes de esta conversación, a una IA de Cloudflare. Cloudflare dice que no lo guarda ni entrena con ello. Tus fotos y documentos se quedan en tu equipo. No escribas datos privados. Puedes cambiarlo en Privacidad y ajustes.', si: 'Sí, usarla', no: 'No, gracias' });
    this.poner(si); return si;
  },
  // los ultimos turnos que se pueden enviar: nada de archivos, ni de momentos delicados, ni con claves o datos de contacto
  async mensajes(c, texto) {
    const M = c.mensajes.slice(-6).filter((m, i, L) => !m.delicado && !m.archivo && !m.adjunto && !L[i + 1]?.archivo && !m.ejercicio).map(m => ({ de: m.de, texto: m.texto.slice(0, 900) })), bien = await Cerebro.pedir('salida', [texto, ...M.map(m => m.texto)]);
    if (!bien[0]) return null; const R = M.filter((_, i) => bien[i + 1]); while (R.length && R[0].de !== 'tu') R.shift(); return [...R, { de: 'tu', texto: texto.slice(0, 2500) }];
  },
  async escribir(modo, mensajes, recibir, senal) {
    const tope = AbortSignal.timeout(60000); let r; try { r = await fetch(this.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modo, mensajes }), signal: AbortSignal.any ? AbortSignal.any([senal, tope]) : senal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' }); } catch (e) { if (senal.aborted) throw e; throw Error('red'); }
    if (!r.ok) { const f = (await r.json().catch(() => ({}))).falta || 'ia'; if (f === 'cupo' || f === 'dia') this.agotada = Date.now() + 9e5; throw Error(f); }
    const l = r.body.pipeThrough(new TextDecoderStream()).getReader(); let resto = '', todo = '';
    for (;;) {
      const { value, done } = await l.read(); if (done) break; resto += value; const L = resto.split('\n'); resto = L.pop();
      for (const x of L) { if (!x.startsWith('data:')) continue; const y = x.slice(5).trim(); if (!y || y === '[DONE]') continue; let j; try { j = JSON.parse(y); } catch { continue; } const t = j.choices?.[0]?.delta?.content ?? j.response; if (typeof t === 'string' && t && todo.length < 12000) { todo += t; recibir(t); } }
    } if (!todo.trim()) throw Error('ia'); return todo;
  },
  // la voz, a texto. Va como WAV en base64
  async oir(wav) {
    let b = ''; for (let i = 0; i < wav.length; i += 32766) b += btoa(String.fromCharCode(...wav.subarray(i, i + 32766))); let r;
    try { r = await fetch(this.url + '/oir', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: b, signal: AbortSignal.timeout(40000), credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' }); } catch (e) { throw Error('red'); }
    const j = await r.json().catch(() => ({})); if (!r.ok) { if (j.falta === 'cupo' || j.falta === 'dia') this.agotada = Date.now() + 9e5; throw Error(j.falta || 'ia'); }
    const t = typeof j.texto === 'string' ? j.texto.replace(/\s+/g, ' ').trim().slice(0, 1500) : ''; return /^(?:¡?gracias(?: por ver(?: el v[ií]deo)?)?[.!]*|subt[ií]tulos .*|.*amara\.org.*|m[uú]sica[.]?|\W*)$/i.test(t) ? '' : t;      // lo que esa IA inventa cuando solo hay ruido
  },
  // la respuesta, o null si esto no va a la nube. {texto} ya se fue mostrando; {falta} explica por que no se pudo
  async responder(c, texto, r, antes, recibir, senal) {
    const modo = NECESITA[r.clase] ? r.clase === 'leccion' ? 'saber' : r.clase : r.clase; if (!['charla', 'escribir', 'codigo', 'facil', 'saber'].includes(modo) || !this.puede) return null;
    const M = await this.mensajes(c, modo === 'facil' ? texto : r.pedido || r.completa || texto); if (!M) return { falta: 'Veo un dato privado o un tema delicado en tu mensaje, así que **no lo envié** a la IA en la nube. Si es un dato, como un teléfono o una clave, quítalo y vuelve a pedírmelo.' };
    if (modo === 'facil' && !M.some(m => m.de === 'atlas') && antes) { if (!(await Cerebro.pedir('salida', [antes.texto]))[0]) return null; M.splice(0, M.length, { de: 'tu', texto: 'Explica esto más fácil:\n\n' + antes.texto.slice(0, 3000) }); }
    if (!await this.permiso()) return null; if (senal.aborted) throw new DOMException('', 'AbortError');
    recibir({ paso: 'Escribiendo con la IA en la nube' }); let dicho = ''; const di = t => { dicho += t; recibir({ texto: t }); };
    try { await this.escribir(modo, M, di, senal); } catch (e) { if (senal.aborted) throw e; const f = this.FALTA[e.message] || 'La IA en la nube no respondió. Prueba otra vez en un momento.'; if (!dicho) return { falta: f }; di('\n\n*Se cortó antes de terminar.*'); }
    di('\n\n*Lo escribió una IA en la nube y puede equivocarse.*'); return { texto: dicho };
  },
  FALTA: { cupo: 'La IA en la nube ya usó su cupo gratis de hoy. Vuelve mañana.', dia: 'Ya usaste bastante la IA en la nube por hoy. Vuelve mañana.', rapido: 'Vas muy rápido. Espera un minuto y vuelve a pedirlo.', red: 'No pude llegar a la IA en la nube. Revisa tu Internet.', largo: 'Ese texto es muy largo para la IA en la nube. Prueba con una parte.' },
};
