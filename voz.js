// La voz de Atlas: leer en voz alta lo que respondió y escuchar lo que la persona dice.
// Hablar usa la voz propia de Atlas en los computadores que pueden con ella, y si no, una de las que ya trae el equipo que no envíe el texto a Internet.
// Escuchar empieza únicamente al tocar el micrófono. Si el navegador sabe pasar la voz a texto sin salir del equipo, se usa eso; si no, se pide permiso para enviarla a la IA en la nube.
const Propia = {
  VOCES: [['cercano', 'Cercano'], ['hondo', 'Hondo']], MB: 125, w: null, lista: false, cargando: null, lenta: false,
  // en celulares, equipos con poca memoria o datos limitados se usa la voz del equipo
  get puede() { const n = navigator, c = n.connection; return !this.lenta && !guardado.leer('voz.lenta', 0) && !(n.userAgentData?.mobile || /Android|iPhone|iPad|Mobile/i.test(n.userAgent) || n.maxTouchPoints > 1 && /Mac/.test(n.platform)) && (n.deviceMemory || 8) >= 4 && !(c && (c.saveData || c.type === 'cellular' || /2g|3g/.test(c.effectiveType))) && 'DecompressionStream' in window; },
  get cual() { const k = guardado.leer('voz.cual', 'hondo'); return this.puede ? this.VOCES.findIndex(v => v[0] === k) : -1; },
  get efecto() { return guardado.leer('voz.efecto', 'no') === 'si'; },
  cargar() {
    return this.cargando ||= new Promise((ok, mal) => {
      const w = this.w = hilo('habla.js'), falla = () => { w.terminate(); w.suelta(); this.w = this.cargando = null; this.lista = false; mal(Error('voz')); };
      w.onerror = e => { e.preventDefault?.(); falla(); }; w.onmessage = ({ data: d }) => { if (d.listo) { w.suelta(); this.lista = true; w.onmessage = ({ data: x }) => this.oye?.(x); w.onerror = e => { e.preventDefault?.(); this.oye?.({ error: 'no' }); }; ok(); } else falla(); }; w.postMessage({ abrir: 1 });
    });
  },
  // el sonido: un poco de cuerpo y volumen parejo; con el efecto, además, un eco corto de sala
  salida(x) {
    const f = (t, hz, g = 0, q = 1) => { const n = x.createBiquadFilter(); n.type = t; n.frequency.value = hz; n.gain.value = g; n.Q.value = q; return n; }, k = x.createDynamicsCompressor(), v = x.createGain(), e = this.efecto; k.threshold.value = -20; k.ratio.value = 2.2; k.attack.value = .008; k.release.value = .12; v.gain.value = 1.15;
    const L = [f('highpass', e ? 130 : 75), f('peaking', 3200, e ? 4 : 1.5), k, v]; L.reduce((a, b) => (a.connect(b), b)); v.connect(x.destination);
    if (e) for (const [s, g] of [[.013, .28], [.022, .2], [.037, .12]]) { const d = x.createDelay(.1), q = x.createGain(); d.delayTime.value = s; q.gain.value = g; k.connect(d).connect(q).connect(v); }
    return L[0];
  },
  // dice las frases una tras otra: mientras suena una, se calcula la siguiente. Promesa: true si llegó al final
  decir(F, turno) {
    const x = Voz.audio, a = this.salida(x), voz = Math.max(0, this.cual), n = turno.n = Propia.turno = (Propia.turno || 0) + 1; let hora = 0, van = 0, suma = 0, dura = 0;
    return new Promise(ok => {
      const pide = i => { if (i < F.length) this.w.postMessage({ texto: F[i], voz, pasos: 5, turno: n }); }; turno.calla = () => { this.w?.postMessage({ callar: n + 1 }); this.oye = null; turno.F?.forEach(s => { try { s.stop(); } catch { /* ya terminó */ } }); a.disconnect(); ok(true); }; turno.F = [];
      this.oye = d => {
        if (d.turno !== n && !d.error) return; if (d.error) { this.oye = null; return ok(F.slice(van)); }
        const b = x.createBuffer(1, d.audio.length, 44100), s = x.createBufferSource(); b.copyToChannel(d.audio, 0); s.buffer = b; s.connect(a); hora = Math.max(hora, x.currentTime + .05); s.start(hora); hora += b.duration + .28; turno.F.push(s); van++; suma += d.tardo; dura += b.duration; Voz.marcar(Voz.boton, true);
        if (van >= 2 && suma > dura * 1.15) { this.lenta = true; guardado.poner('voz.lenta', 1); }      // este equipo no alcanza a hablar sin pausas: la próxima vez usa la voz del equipo
        if (van < F.length) pide(van); else { this.oye = null; s.onended = () => ok(true); }
      }; pide(0);
    });
  },
};
const Voz = {
  audio: null,
  despertar() { try { this.audio ||= new AudioContext({ sampleRate: 44100 }); this.audio.resume(); } catch { /* sin sonido */ } },      // los navegadores solo dejan sonar después de un toque
  boton: null, porVoz: false,                          // porVoz: la pregunta llegó hablada, así que la respuesta también se dice
  get contesta() { return guardado.leer('voz.contesta', 'si') !== 'no'; },
  get voces() { return 'speechSynthesis' in window ? speechSynthesis.getVoices().filter(v => /^es\b/i.test(v.lang) && v.localService) : []; },
  // la que la persona escogió; si no, una latina, y entre ellas una grave
  get suya() { const V = this.voces, n = guardado.leer('voz.cual', ''), p = v => (/^es[-_](CO|MX|US|419)/i.test(v.lang) ? 2 : 0) + (/pablo|ra[uú]l|jorge|diego|carlos|juan|andr[eé]s|gonzalo|male\b|hombre/i.test(v.name) ? 1 : 0); return V.find(v => v.name === n) || V.sort((a, b) => p(b) - p(a))[0] || null; },
  limpio: t => hablable(Formula.hablar(t)).replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/^\s*[-•]\s+/gm, '').replace(/[ \t]+/g, ' ').trim(),
  // en frases cortas: algunos equipos se callan a mitad de un texto largo
  frases: t => t.split(/\n+/).flatMap(l => l.match(/[^.!?…]+(?:[.!?…]+(?=\s|$)|[.!?…](?=\S))*[.!?…]*/g) || []).reduce((L, f) => { const u = L.at(-1); if (!f.trim()) return L; if (u && u.length + f.length < (L.length < 2 ? 60 : 160)) L[L.length - 1] = u + f; else L.push(f); return L; }, []).map(f => f.trim()),
  marcar(b, si, t) { if (!b) return; b.classList.toggle('sonando', si); b.replaceChildren(icono(si ? 'alto' : 'oir'), t || (si ? 'Parar' : 'Escuchar')); },
  parar() { const t = this.turno; this.turno = null; t?.calla?.(); if ('speechSynthesis' in window) speechSynthesis.cancel(); this.marcar(this.boton, false); this.boton = null; },
  async decir(t, b) {
    const mismo = b && this.boton === b; this.parar(); if (mismo) return;
    this.despertar(); const turno = this.turno = {}, F = this.frases(this.limpio(t)), v = this.suya; this.boton = b || null; this.marcar(b, true); if (!F.length) return this.parar();
    if (Propia.cual >= 0 && this.audio) {
      if (!Propia.lista) { const p = Propia.cargar(); if (v) { p.catch(() => {}); if (!this.dijo) avisar(`Estoy cargando mi propia voz (${Propia.MB} MB, solo la primera vez). Mientras tanto uso la de tu equipo.`); this.dijo = 1; } else { this.marcar(b, true, 'Preparando la voz…'); await p.catch(() => {}); if (this.turno !== turno) return; } }
      if (Propia.lista) { this.marcar(b, true, 'Preparando…'); const r = await Propia.decir(F, turno); if (this.turno !== turno) return; if (r === true) return this.parar(); F.splice(0, F.length, ...r); this.marcar(b, true); }      // si algo falla a mitad, sigue la voz del equipo
    }
    if (!v) { this.parar(); return avisar('Tu equipo no tiene una voz en español instalada. No uso las de Internet para no enviar el texto.'); }
    const sigue = () => { if (this.turno !== turno) return; const f = F.shift(); if (!f) return this.parar(); const u = turno.u = new SpeechSynthesisUtterance(f); u.voice = v; u.lang = v.lang; u.rate = .98; u.pitch = .9; u.onend = sigue; u.onerror = () => { if (this.turno === turno) this.parar(); }; speechSynthesis.speak(u); }; sigue();
  },
};
if ('speechSynthesis' in window) speechSynthesis.getVoices();      // algunos navegadores las cargan solo cuando alguien pregunta
addEventListener('pagehide', () => Voz.parar());

const Oido = {
  MAX: 30, CALLA: 1.7, para: null, ocupado: false,
  get Rec() { return window.SpeechRecognition || window.webkitSpeechRecognition; },
  get graba() { return !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.OfflineAudioContext); },
  get hay() { return isSecureContext && this.graba && (Nube.hay || !!this.Rec?.available); },
  // ¿el navegador puede pasar la voz a texto sin enviarla? Solo cuenta si ya está instalado: no se le pide a nadie descargar nada
  async enCasa() { const R = this.Rec; try { return !!R && typeof R.available === 'function' && 'processLocally' in R.prototype && await R.available({ langs: ['es-ES'], processLocally: true }) === 'available'; } catch { return false; } },
  async permiso() {
    if (guardado.leer('voz.nube', '') === 'si') return true;
    const si = await preguntar({ titulo: '¿Hablarle a Atlas?', texto: `Atlas graba solo mientras el botón está encendido, máximo ${this.MAX} segundos. Tu navegador no sabe pasar la voz a texto por su cuenta, así que ese audio se envía a una IA de Cloudflare que lo escribe. Atlas no lo guarda, y Cloudflare dice que tampoco ni entrena con él. No digas datos privados. Si pasas por un momento difícil, mejor escríbelo: eso no sale de tu equipo. Puedes cambiarlo en Privacidad y ajustes.`, si: 'Sí, usar el micrófono', no: 'No, gracias' });
    if (si) guardado.poner('voz.nube', 'si'); return si;
  },
  ver(estado) {                                        // '' | 'oye' | 'piensa'
    const b = $('mic'), n = estado === 'oye' ? 'Terminar de hablar' : 'Hablarle a Atlas'; b.classList.toggle('oye', estado === 'oye'); b.disabled = estado === 'piensa'; b.title = n; b.setAttribute('aria-label', n); b.setAttribute('aria-pressed', estado === 'oye'); b.style.removeProperty('--nivel');
    if (estado) $('texto').placeholder = estado === 'oye' ? 'Te escucho…' : 'Pasando tu voz a texto…'; else Adjuntos.alCambiar();
  },
  async tocar() {
    if (this.para) return this.para(); if (this.ocupado) return; if (corte) return avisar('Espera a que termine la respuesta.');
    this.ocupado = true; Voz.parar(); Voz.despertar(); if (Voz.contesta && Propia.lista === false && Propia.cual >= 0 && guardado.leer('voz.nube', '') === 'si') Propia.cargar().catch(() => {});
    try {
      const casa = await this.enCasa();
      if (!casa) {
        if (!Nube.hay) return avisar('Tu navegador no sabe pasar la voz a texto.');
        if (id && Chats.abrir(id).delicado) return avisar('En esta conversación tu voz no sale de tu equipo. Escríbeme, aquí estoy.');
        if (Date.now() < Nube.agotada) return avisar('El micrófono ya usó su cupo gratis de hoy. Puedes escribirme.'); if (!await this.permiso()) return;
      }
      const t = await (casa ? this.dictar() : this.grabar()); if (t == null) return; if (!t) return avisar('No te oí bien. Prueba otra vez, más cerca del micrófono.');
      const e = $('texto'), antes = e.value.trim(); if (antes) { e.value = antes + ' ' + t; alto(); return e.focus(); }      // si ya había algo escrito, se agrega y la persona decide cuándo enviar
      Voz.porVoz = true; this.ver(''); mandar(t);
    } catch (e) { avisar(this.FALTA[e.name] || Nube.FALTA[e.message] || 'No pude usar el micrófono. Prueba otra vez.'); } finally { this.para = null; this.ocupado = false; this.ver(''); }
  },
  FALTA: { NotAllowedError: 'El navegador no me dejó usar el micrófono. Actívalo en los permisos de esta página, junto a la dirección.', NotFoundError: 'No encontré un micrófono en este equipo.', NotReadableError: 'Otro programa está usando el micrófono.' },
  // con lo que trae el navegador, sin enviar nada
  dictar() {
    return new Promise((ok, mal) => { const r = new this.Rec(); r.lang = 'es-ES'; r.processLocally = true; if (r.processLocally !== true) return ok(''); let t = ''; const reloj = setTimeout(() => r.stop(), this.MAX * 1000); r.onresult = e => { t = [...e.results].map(x => x[0].transcript).join(' ').trim(); }; r.onerror = e => { if (e.error === 'not-allowed') mal(new DOMException('', 'NotAllowedError')); }; r.onend = () => { clearTimeout(reloj); ok(t); }; r.start(); this.para = () => r.stop(); this.ver('oye'); });
  },
  // graba hasta que la persona se calla, toca otra vez o se acaba el tiempo
  async grabar() {
    const pista = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }), ctx = new AudioContext(), partes = []; let hablo = false, anula = false;
    try {
      await ctx.resume(); const oye = ctx.createAnalyser(); oye.fftSize = 1024; ctx.createMediaStreamSource(pista).connect(oye); const m = new Float32Array(1024), g = new MediaRecorder(pista), ini = Date.now(); let piso = .01, voz = ini;
      g.ondataavailable = e => { if (e.data.size) partes.push(e.data); };
      await new Promise((ok, mal) => {
        const mira = setInterval(() => {
          oye.getFloatTimeDomainData(m); let s = 0; for (const x of m) s += x * x; const n = Math.sqrt(s / m.length), ya = Date.now(); $('mic').style.setProperty('--nivel', Math.min(1, n * 9).toFixed(2));
          if (n > Math.max(.012, piso * 3)) { voz = ya; hablo = true; } else piso = Math.min(.03, piso * .95 + n * .05);
          if (ya - voz > (hablo ? this.CALLA : 6) * 1000 || ya - ini > this.MAX * 1000) this.para?.();
        }, 80), fuera = () => { if (document.hidden) { anula = true; this.para?.(); } };
        this.para = () => { this.para = null; clearInterval(mira); document.removeEventListener('visibilitychange', fuera); if (g.state !== 'inactive') g.stop(); else ok(); };
        g.onstop = ok; g.onerror = e => { this.para?.(); mal(e.error || Error('ia')); }; document.addEventListener('visibilitychange', fuera); g.start(); this.ver('oye');
      });
      pista.getTracks().forEach(x => x.stop()); if (anula) return null; if (!hablo || !partes.length) return ''; this.ver('piensa');
      return await Nube.oir(await this.wav(ctx, new Blob(partes, { type: partes[0].type })));
    } finally { pista.getTracks().forEach(x => x.stop()); ctx.close(); }
  },
  // 16.000 muestras por segundo, un canal: lo que pide la IA que escribe. De paso se pierde todo lo que el archivo traiga del equipo
  async wav(ctx, b) {
    const a = await ctx.decodeAudioData(await b.arrayBuffer()), n = Math.max(1, Math.min(this.MAX + 1, a.duration) * 16000 | 0), o = new OfflineAudioContext(1, n, 16000), f = o.createBufferSource(); f.buffer = a; f.connect(o.destination); f.start(); const x = (await o.startRendering()).getChannelData(0);
    const B = new Uint8Array(44 + 2 * n), d = new DataView(B.buffer), L = (i, t) => [...t].forEach((c, k) => { B[i + k] = c.charCodeAt(0); }); L(0, 'RIFF'); d.setUint32(4, 36 + 2 * n, true); L(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 16000, true); d.setUint32(28, 32000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); L(36, 'data'); d.setUint32(40, 2 * n, true);
    for (let i = 0; i < n; i++) d.setInt16(44 + 2 * i, Math.max(-1, Math.min(1, x[i])) * 32767, true); return B;
  },
};
$('mic').hidden = !Oido.hay; $('mic').onclick = () => Oido.tocar();
