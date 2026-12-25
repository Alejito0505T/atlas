// Las cuentas: opcionales. Sirven para tener lo mismo en varios equipos. Todo se cifra aqui, antes de salir, y el servidor solo guarda bultos cerrados.
// Las llaves viven en IndexedDB de forma que el navegador las usa pero no las entrega. Lo que se habla en una crisis nunca sale de este equipo.
const te = new TextEncoder(), td = new TextDecoder(), azar = n => crypto.getRandomValues(new Uint8Array(n)), B64 = {
  a(b) { let s = ''; b = new Uint8Array(b); for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  de: t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)),
};
const Bodega = {                                          // un cajon pequeño en IndexedDB
  bd: null,
  abre() { return this.bd ||= new Promise((ok, mal) => { const r = indexedDB.open('atlas-cuenta', 1); r.onupgradeneeded = () => r.result.createObjectStore('x'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }); },
  async haz(modo, f) { const d = await this.abre(); return new Promise((ok, mal) => { const t = d.transaction('x', modo), r = f(t.objectStore('x')); t.oncomplete = () => ok(r?.result); t.onabort = t.onerror = () => mal(t.error); }); },
  leer(k) { return this.haz('readonly', s => s.get(k)); }, poner(k, v) { return this.haz('readwrite', s => s.put(v, k)); }, quitar(k) { return this.haz('readwrite', s => s.delete(k)); },
};

// ---------- cifrado ----------
const Cripto = {
  S: crypto.subtle, EC: { name: 'ECDSA', namedCurve: 'P-256' }, LETRAS: '0123456789ABCDEFGHJKMNPQRSTVWXYZ',
  sha: async x => new Uint8Array(await crypto.subtle.digest('SHA-256', typeof x === 'string' ? te.encode(x) : x)),
  async deriva(b, para, uso) { const k = await this.S.importKey('raw', b, 'HKDF', false, ['deriveBits', 'deriveKey']), h = { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: te.encode('atlas|1|' + para) }; return uso === 'bits' ? new Uint8Array(await this.S.deriveBits(h, k, 256)) : this.S.deriveKey(h, k, uso === 'huella' ? { name: 'HMAC', hash: 'SHA-256', length: 256 } : { name: 'AES-GCM', length: 256 }, false, uso === 'huella' ? ['sign'] : ['encrypt', 'decrypt']); },
  async cerrar(k, b, nota) { const iv = azar(12), c = new Uint8Array(await this.S.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(nota) }, k, b)), r = new Uint8Array(12 + c.length); r.set(iv); r.set(c, 12); return B64.a(r); },
  async abrir(k, t, nota) { const b = B64.de(t); return new Uint8Array(await this.S.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: te.encode(nota) }, k, b.subarray(12))); },
  pasar: async (b, f) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(f)).arrayBuffer()),
  // el codigo de rescate: 15 bytes al azar escritos sin letras que se confundan
  escribir(b) { let n = 0n, s = ''; for (const x of b) n = n << 8n | BigInt(x); for (let i = 0; i < 24; i++) { s = this.LETRAS[Number(n & 31n)] + s; n >>= 5n; } return s.match(/.{4}/g).join('-'); },
  leer(t) { const s = t.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); if (s.length !== 24 || [...s].some(c => !this.LETRAS.includes(c))) return null; let n = 0n; for (const c of s) n = n << 5n | BigInt(this.LETRAS.indexOf(c)); const b = new Uint8Array(15); for (let i = 14; i >= 0; i--) { b[i] = Number(n & 255n); n >>= 8n; } return b; },
};

// Prueba privada: mientras dure, la página publicada no muestra las cuentas a nadie, salvo a quien abrió el enlace de invitación en este navegador
const Ensayo = {
  si: raiz.dataset.ensayo === '1', get codigo() { return this.si ? guardado.leer('ensayo', '') : ''; },
  mira() { const m = /^#ensayo=([\w-]{22}|no)$/.exec(location.hash); if (!this.si || !m) return false; history.replaceState(null, '', location.pathname + location.search); guardado.poner('ensayo', m[1] === 'no' ? '' : m[1]); return true; },
};
Ensayo.mira(); addEventListener('hashchange', () => Ensayo.mira() && location.reload());
const POLITICA = 1, SINCRO = /^(?:chat\.[\w-]{1,40}|archivo\.(?:tarjetas|progreso)\.json|atajos|mias|apagados|alias)$/;
const Cuenta = {
  url: raiz.dataset.cuentas || '', google: raiz.dataset.google || '',
  s: null, llave: null, info: null, estado: '', cambio: 0, malas: 0, grandes: 0,      // s: la sesion; llave: la clave de la cuenta en claro, solo en memoria y solo despues de entrar o confirmar
  get hay() { return !!(this.url && (!Ensayo.si || Ensayo.codigo) && window.isSecureContext && window.indexedDB && window.CompressionStream && crypto.subtle); },
  FALTA: { confirmar: 'Confirma otra vez que eres tú.', codigo: 'Ese código no es el de ninguna cuenta. Revísalo letra por letra.', llave: 'Esa llave no pertenece a ninguna cuenta de Atlas.', copiada: 'Por seguridad no acepté esa llave: parece una copia.', espera: 'Demasiados intentos desde tu red. Espera una hora.', cerrado: 'Por ahora no se pueden crear cuentas nuevas.', lleno: 'Hoy ya no caben más cuentas nuevas. Prueba mañana.', repetida: 'Esa llave o ese Google ya tienen una cuenta. Entra con ellos.', permiso: 'Ese permiso no sirve o ya venció. Pide uno nuevo.', menores: 'Ya autorizaste el máximo de cuentas, o esta cuenta es de un menor.', google: 'Google no confirmó tu entrada. Inténtalo otra vez.', nueva: 'Ese Google todavía no tiene cuenta en Atlas. Créala aquí.', reto: 'Pasó mucho tiempo. Inténtalo otra vez.', rapido: 'Vas muy rápido. Espera un minuto.', cupo: 'Tu cuenta está llena. Borra conversaciones viejas.', cupo_dia: 'El servicio de cuentas llegó a su límite gratis de hoy. Lo tuyo sigue guardado en este equipo.', sesion: 'Tu sesión se cerró. Entra otra vez.', cerrada: 'Cerraste esta sesión desde otro equipo.', red: 'No pude llegar al servicio de cuentas. Revisa tu Internet.' },

  // ---------- hablar con el servidor ----------
  desfase: 0,
  async pedir(ruta, d = {}, s) {
    const cuerpo = JSON.stringify(d), h = { 'Content-Type': 'application/json' }; let r, j;
    for (let i = 0; i < 2; i++) {
      if (s) { const t = Date.now() + this.desfase; h.Authorization = `Atlas ${s.sesion}.${t}.${B64.a(await Cripto.S.sign({ name: 'ECDSA', hash: 'SHA-256' }, s.firma, te.encode(`${ruta}\n${t}\n${B64.a(await Cripto.sha(cuerpo))}`)))}`; }
      try { r = await fetch(this.url + ruta, { method: 'POST', headers: h, body: cuerpo, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: AbortSignal.timeout(30000) }); j = await r.json(); } catch (e) { throw this.falla('red'); }
      if (j.falta === 'reloj' && j.ahora) { this.desfase = j.ahora - Date.now(); continue; } break;
    }
    if (r.ok) return j; if (s && s === this.s && (j.falta === 'sesion' || j.falta === 'cerrada')) await this.perdida(j.falta); throw Object.assign(this.falla(j.falta), j);
  },
  falla(k) { return Object.assign(Error(this.FALTA[k] || 'El servicio de cuentas no respondió. Prueba en un momento.'), { falta: k }); },
  // quien responde por los datos: se pide solo al abrir «Tu cuenta», y sin esa respuesta no se puede crear una
  responde: null, quien() { return this.pide ||= this.pedir('/responde').then(q => this.responde = q).finally(() => { this.pide = this.responde && Promise.resolve(this.responde); }); },
  mio(ruta, d) { if (!this.s) throw this.falla('sesion'); return this.pedir(ruta, d, this.s); },
  equipo() { const u = navigator.userAgent, n = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'Navegador'; return `${n} en ${/Android/.test(u) ? 'Android' : /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Windows/.test(u) ? 'Windows' : /Mac OS/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : 'Linux'}`; },
  async par() { const k = await Cripto.S.generateKey(Cripto.EC, false, ['sign', 'verify']); return { firma: k.privateKey, publica: B64.a(await Cripto.S.exportKey('raw', k.publicKey)) }; },
  sal: () => Cripto.sha('atlas|sobre|1'),
  async deCodigo(b) { return { sobre: await Cripto.deriva(b, 'sobre'), rescate: B64.a(await Cripto.deriva(b, 'entrar', 'bits')) }; },

  // ---------- llaves de acceso: huella, cara o PIN ----------
  get conLlave() { return !!(window.PublicKeyCredential && navigator.credentials); },
  async crearLlave(persona, reto, atada, clave, alias, tengo = []) {
    const c = await navigator.credentials.create({ publicKey: { rp: { name: 'Atlas', id: location.hostname }, user: { id: B64.de(persona), name: alias || 'Mi cuenta de Atlas', displayName: alias || 'Mi cuenta de Atlas' }, challenge: await Cripto.sha(`${reto}.${atada}`), pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' }, excludeCredentials: tengo.map(x => ({ type: 'public-key', id: B64.de(x) })), attestation: 'none', timeout: 120000, extensions: { prf: { eval: { first: await this.sal() } } } } });
    const p = c.getClientExtensionResults().prf; let s = p?.results?.first;
    if (!s && p?.enabled) try { s = (await navigator.credentials.get({ publicKey: { rpId: location.hostname, challenge: azar(32), allowCredentials: [{ type: 'public-key', id: c.rawId }], userVerification: 'required', extensions: { prf: { eval: { first: await this.sal() } } } } })).getClientExtensionResults().prf?.results?.first; } catch (e) { /* esta llave entra, pero pedira el codigo en un equipo nuevo */ }
    return { id: B64.a(c.rawId), cliente: B64.a(c.response.clientDataJSON), datos: B64.a(c.response.getAuthenticatorData()), publica: B64.a(c.response.getPublicKey()), alg: c.response.getPublicKeyAlgorithm(), nombre: this.equipo(), sobre: s ? await Cripto.cerrar(await Cripto.deriva(new Uint8Array(s), 'llave'), clave, persona) : null };
  },
  async usarLlave(reto, atada) {
    const c = await navigator.credentials.get({ publicKey: { rpId: location.hostname, challenge: await Cripto.sha(`${reto}.${atada}`), allowCredentials: [], userVerification: 'required', timeout: 120000, extensions: { prf: { eval: { first: await this.sal() } } } } }), s = c.getClientExtensionResults().prf?.results?.first;
    return { llave: { id: B64.a(c.rawId), cliente: B64.a(c.response.clientDataJSON), datos: B64.a(c.response.authenticatorData), firma: B64.a(c.response.signature) }, prf: s && new Uint8Array(s) };
  },
  decir(e) { return e.falta ? e.message : e.name === 'NotAllowedError' ? 'No se completó. Inténtalo otra vez, o usa otra forma.' : e.name === 'InvalidStateError' ? 'Este equipo ya está agregado a tu cuenta.' : /^(?:NotSupported|Security|Constraint)Error$/.test(e.name) ? 'Este equipo no permite usar huella, cara o PIN aquí. Usa otra forma.' : 'No pude hacerlo. Inténtalo otra vez.'; },

  // ---------- crear y entrar ----------
  async crear({ con, mayor, permiso, alias, g }) {
    const persona = B64.a(azar(16)), par = g?.par || await this.par(), reto = g?.reto || (await this.pedir('/reto', { para: 'crear' })).reto, clave = azar(32), codigo = azar(15), k = await this.deCodigo(codigo);
    const d = { reto, sesion: par.publica, equipo: this.equipo(), persona, sobre: await Cripto.cerrar(k.sobre, clave, persona), rescate: k.rescate, politica: POLITICA, ...(Ensayo.codigo && { ensayo: Ensayo.codigo }), ...(mayor ? { mayor: true } : { permiso }) };
    if (con === 'llave') d.llave = await this.crearLlave(persona, reto, par.publica, clave, alias); if (con === 'google') { d.google = g.token; d.clave = B64.a(clave); }
    const r = await this.pedir('/crear', d); await this.instalar(r.sesion, persona, par, clave, r.menor); if (alias) guardado.poner('alias', alias); return Cripto.escribir(codigo);
  },
  async entrar({ con, codigo, g }) {
    const par = g?.par || await this.par(), reto = g?.reto || (await this.pedir('/reto', { para: 'entrar' })).reto, d = { reto, sesion: par.publica, equipo: this.equipo() }; let k, u;
    if (con === 'codigo') { const b = Cripto.leer(codigo); if (!b) throw this.falla('codigo'); k = await this.deCodigo(b); d.rescate = k.rescate; } else if (con === 'llave') { u = await this.usarLlave(reto, par.publica); d.llave = u.llave; } else d.google = g.token;
    const r = await this.pedir('/entrar', d), s = { sesion: r.sesion, firma: par.firma }; let clave = null;
    if (r.clave) clave = B64.de(r.clave); else if (k) clave = await Cripto.abrir(k.sobre, r.sobre, r.persona); else if (u.prf && r.sobre) clave = await Cripto.abrir(await Cripto.deriva(u.prf, 'llave'), r.sobre, r.persona).catch(() => null);
    const yo = await this.pedir('/yo', {}, s);
    while (!clave) {      // la llave abrio la puerta, pero este equipo aun no tiene con que descifrar: se pide el codigo una sola vez
      const t = await preguntar({ titulo: 'Escribe tu código de rescate', texto: 'Tu cuenta abrió. Falta el código para descifrar lo guardado en este equipo. Se pide una sola vez.', campo: '', si: 'Abrir' }); if (!t) { await this.pedir('/salir', {}, s).catch(() => {}); throw this.falla('confirmar'); }
      const b = Cripto.leer(t); try { clave = b && await Cripto.abrir((await this.deCodigo(b)).sobre, yo.sobre, r.persona); } catch (e) { /* no era */ } if (!clave) avisar('Ese código no abre esta cuenta. Revísalo.');
      else if (u.prf) await this.pedir('/llave/sobre', { id: r.llave, sobre: await Cripto.cerrar(await Cripto.deriva(u.prf, 'llave'), clave, r.persona) }, s).catch(() => {});
    }
    await this.apartar(); await this.instalar(r.sesion, r.persona, par, clave, !!yo.menor);
  },
  async instalar(sesion, persona, par, clave, menor) {
    this.s = { sesion, persona, firma: par.firma, datos: await Cripto.deriva(clave, 'datos'), ids: await Cripto.deriva(clave, 'ids', 'huella'), menor }; this.llave = clave; this.info = null;
    await Bodega.poner('yo', this.s); await Bodega.poner('sync', { rev: 0, id: '', M: {} }); if (menor) guardado.quitar('mejorar'); this.pintar();
  },
  // lo que ya habia en este equipo: se suma a la cuenta, o se guarda aparte hasta que la persona salga
  locales: () => guardado.claves().map(k => k.slice(6)).filter(k => SINCRO.test(k)),
  async apartar() {
    const K = this.locales(), n = K.filter(k => k.startsWith('chat.')).length; if (!n && !K.some(k => k.startsWith('archivo.') || k === 'mias' || k === 'atajos')) return;
    if (await preguntar({ titulo: '¿Sumar lo que hay en este equipo?', texto: `Aquí hay ${n ? plural(n, 'conversación', 'conversaciones') : 'tarjetas o ajustes'} de antes. Si es tuyo, lo sumo a tu cuenta. Si es de otra persona, lo aparto y vuelve cuando cierres tu sesión.`, si: 'Es mío, súmalo', no: 'Apartarlo' })) return;
    const X = {}; for (const k of K) { X[k] = localStorage.getItem('atlas.' + k); localStorage.removeItem('atlas.' + k); } localStorage.setItem('atlas.aparte', JSON.stringify(X)); this.relista(); this.archivosNuevos();
  },
  async olvidar(borrar) {
    this.s = this.llave = this.info = null; await Bodega.quitar('yo'); await Bodega.quitar('sync'); Chats.vivos.clear(); if (borrar) { for (const k of this.locales()) localStorage.removeItem('atlas.' + k); this.relista(); }
    guardado.quitar('borradas'); const X = guardado.leer('aparte', null); if (X && borrar) { for (const [k, v] of Object.entries(X)) if (SINCRO.test(k) && typeof v === 'string') try { localStorage.setItem('atlas.' + k, v); } catch (e) { /* sin espacio */ } guardado.quitar('aparte'); this.relista(); }
  },
  async perdida(que) { await this.olvidar(que === 'cerrada'); if (que === 'cerrada') { cofre.poner('avisa', 'cerrada'); return location.reload(); } avisar(this.FALTA.sesion); this.pintar(); },
  async salir() {
    if (!await preguntar({ titulo: '¿Cerrar sesión?', texto: 'Lo guardado en tu cuenta sigue allá y se borra de este equipo. Las conversaciones sobre momentos difíciles solo están aquí: también se borran.', si: 'Cerrar sesión' })) return;
    await this.sincronizar(); if (this.estado === 'mal' && !await preguntar({ titulo: 'Hay cambios sin guardar', texto: 'No pude llevar lo último a tu cuenta. Si sales ahora, eso se pierde.', si: 'Salir igual', no: 'Quedarme', peligro: 1 })) return;
    await this.mio('/salir').catch(() => {}); await this.olvidar(true); location.reload();
  },

  // ---------- Google: solo dice «esta persona es la misma de antes». No se le pide ni nombre ni correo ----------
  async irGoogle(que, mas = {}) {
    const par = que === 'poner' ? null : await this.par(), reto = (await (que === 'poner' ? this.mio('/confirmar/reto') : this.pedir('/reto', { para: que }))).reto, state = B64.a(azar(16));
    await Bodega.poner('pendiente', { ...mas, que, par, reto, state, hasta: Date.now() + 28e4 });
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: this.google, redirect_uri: SITIO, response_type: 'id_token', scope: 'openid', nonce: B64.a(await Cripto.sha(`${reto}.${par ? par.publica : this.s.sesion}`)), state, prompt: 'select_account', hl: 'es' }));
  },
  async volver() {
    const h = new URLSearchParams(location.hash.slice(1)); if (!h.has('state') || !(h.has('id_token') || h.has('error'))) return; history.replaceState(null, '', location.pathname + location.search);      // lo primero: que no quede en la barra ni en el historial
    const p = await Bodega.leer('pendiente'); await Bodega.quitar('pendiente'); if (!p || p.state !== h.get('state') || Date.now() > p.hasta || !h.get('id_token')) { ir('cuenta'); return avisar(this.FALTA.google); }
    const g = { token: h.get('id_token'), reto: p.reto, par: p.par }; ir('cuenta');
    try {
      if (p.que === 'crear') { const c = await this.crear({ con: 'google', mayor: p.mayor, permiso: p.permiso, alias: p.alias, g }); PAG.cuenta.codigo(c); this.sincronizar(); }
      else if (p.que === 'entrar') { await this.entrar({ con: 'google', g }); avisar('Listo, ya entraste'); ir('cuenta'); this.sincronizar(); }
      else { await this.mio('/google/poner', { google: g.token, reto: g.reto, clave: p.clave }); avisar('Ya puedes entrar con Google'); ir('cuenta'); }
    } catch (e) { avisar(this.decir(e)); if (e.falta === 'nueva') PAG.cuenta.paso('crear'); }
  },

  // ---------- confirmar que sigue siendo la misma persona ----------
  confirmar(conClave) {
    return new Promise((ok, mal) => {
      const d = $('cuadro'), c = nodo('form', 'cuadro'), f = nodo('div', 'fila'), e = campo('XXXX-XXXX-XXXX-XXXX-XXXX-XXXX', 'Código de rescate'), z = nodo('p', 'error'); let hecho = false; e.autocomplete = 'off'; e.className = 'codigo'; c.method = 'dialog';
      const va = async x => { try { z.textContent = ''; await x(); hecho = true; d.close(); ok(); } catch (y) { z.textContent = this.decir(y); } }, puede = this.conLlave && (this.info?.llaves || []).some(l => !conClave || l.abre);
      const manda = async (de, abre) => { const { reto } = await this.mio('/confirmar/reto'), x = await de(reto), r = await this.mio('/confirmar', { reto, ...x.d }); if (r.sobre && x.k) this.llave = await Cripto.abrir(await x.k(), r.sobre, this.s.persona); };
      c.append(nodo('h2', '', 'Confirma que eres tú'), nodo('p', '', 'Esto cambia algo importante de tu cuenta.')); if (puede) { const b = boton('Usar huella, cara o PIN', () => va(() => manda(async reto => { const u = await this.usarLlave(reto, this.s.sesion); return { d: { llave: u.llave }, k: u.prf && (() => Cripto.deriva(u.prf, 'llave')) }; })), 'lleno ancho'); b.type = 'button'; c.append(b, nodo('p', 'trozo', 'O escribe tu código de rescate:')); }
      const n = boton('Cancelar', () => d.close()), a = boton('Confirmar', null, puede ? '' : 'lleno'); n.type = 'button'; c.append(e, z, f); f.append(n, a);
      if (this.info?.google) c.append(nodo('p', 'trozo', '¿No tienes el código? Cierra sesión y vuelve a entrar con Google: durante cinco minutos no te lo pido.'));
      c.onsubmit = x => { x.preventDefault(); va(() => manda(async () => { const b = Cripto.leer(e.value); if (!b) throw this.falla('codigo'); const k = await this.deCodigo(b); return { d: { rescate: k.rescate }, k: async () => k.sobre }; })); };
      d.replaceChildren(c); d.onclick = null; d.onclose = () => { if (!hecho) mal(Object.assign(this.falla('confirmar'), { cancelo: 1 })); }; d.showModal(); (puede ? c.querySelector('button') : e).focus();
    });
  },
  async delicada(f, conClave) { if (conClave && !this.llave) await this.confirmar(true); try { return await f(); } catch (e) { if (e.falta !== 'confirmar') throw e; await this.confirmar(conClave); return f(); } },
  async codigoNuevo() { return this.delicada(async () => { const b = azar(15), k = await this.deCodigo(b); await this.mio('/codigo', { rescate: k.rescate, sobre: await Cripto.cerrar(k.sobre, this.llave, this.s.persona) }); return Cripto.escribir(b); }, true); },
  async otraLlave() { return this.delicada(async () => { const { reto } = await this.mio('/confirmar/reto'); await this.mio('/llave/agregar', { reto, llave: await this.crearLlave(this.s.persona, reto, this.s.sesion, this.llave, guardado.leer('alias', ''), (this.info?.llaves || []).map(l => l.id)) }); }, true); },
  async ponerGoogle() { return this.delicada(async () => { await this.mio('/google/quitar'); await this.irGoogle('poner', { clave: B64.a(this.llave) }); }, true); },
  async permiso() { return this.delicada(async () => { const b = azar(15); await this.mio('/menor/permiso', { permiso: B64.a(b), representante: true }); return Cripto.escribir(b); }); },

  // ---------- llevar y traer ----------
  async idDe(k) { return B64.a((await Cripto.S.sign('HMAC', this.s.ids, te.encode(k))).slice(0, 16)); },
  huella: async t => B64.a((await Cripto.sha(t)).slice(0, 12)),
  async empacar(k, v, n) { return Cripto.cerrar(this.s.datos, await Cripto.pasar(te.encode(JSON.stringify({ k, v })), new CompressionStream('deflate-raw')), `${this.s.persona}|${n}`); },
  // si el bulto fue cambiado, cambiado de sitio o es de otra cuenta, no abre
  async desempacar(x) { try { const j = JSON.parse(td.decode(await Cripto.pasar(await Cripto.abrir(this.s.datos, x.dato, `${this.s.persona}|${x.id}`), new DecompressionStream('deflate-raw')))); if (!SINCRO.test(j.k) || typeof j.v !== 'string' || await this.idDe(j.k) !== x.id) throw 0; JSON.parse(j.v); return j; } catch (e) { return null; } },
  delicado(k, t) { if (!k.startsWith('chat.')) return false; try { const c = JSON.parse(t); return !!c.delicado || c.mensajes.some(m => m.delicado); } catch (e) { return true; } },
  crudo: k => { try { return localStorage.getItem('atlas.' + k); } catch (e) { return null; } },
  escribe(k, v) { try { localStorage.setItem('atlas.' + k, v); if (k.startsWith('chat.')) Chats.vivos.delete(k.slice(5)); return true; } catch (e) { return false; } },
  // dos equipos cambiaron lo mismo: nada se pierde
  unir(k, aqui, alla) {
    const a = JSON.parse(aqui), b = JSON.parse(alla);
    if (k.startsWith('chat.')) { const m = Math.min(a.mensajes.length, b.mensajes.length), igual = [...Array(m)].every((_, i) => a.mensajes[i].texto === b.mensajes[i].texto); if (igual) return a.mensajes.length > b.mensajes.length || a.mensajes.length === b.mensajes.length && a.fecha >= b.fecha ? aqui : alla; const n = nuevoId(); this.escribe('chat.' + n, JSON.stringify({ ...a, id: n, titulo: (a.titulo + ' (copia)').slice(0, 68) })); return alla; }
    if (k === 'archivo.tarjetas.json') { const M = new Map(JSON.parse(b).map(x => [x.id, x])); for (const x of JSON.parse(a)) if (!M.has(x.id) || M.get(x.id).toca < x.toca) M.set(x.id, x); return JSON.stringify(JSON.stringify([...M.values()], null, 1)); }
    if (k === 'archivo.progreso.json') { const x = JSON.parse(a), y = JSON.parse(b), m = { ...y.materias }; for (const [q, v] of Object.entries(x.materias)) m[q] = m[q] ? [Math.max(m[q][0], v[0]), Math.max(m[q][1], v[1])] : v; return JSON.stringify(JSON.stringify({ materias: m, dias: [...new Set([...y.dias, ...x.dias])].sort().slice(-400) }, null, 1)); }
    if (Array.isArray(a) && Array.isArray(b)) { const y = new Set(b.map(x => JSON.stringify(x?.id ?? x?.[0] ?? x))); return JSON.stringify([...b, ...a.filter(x => !y.has(JSON.stringify(x?.id ?? x?.[0] ?? x)))]); }
    return a && b && typeof a === 'object' && typeof b === 'object' ? JSON.stringify({ ...b, ...a }) : alla;
  },
  async traer(S, movidas) {
    for (;;) {
      const r = await this.mio('/bajar', { rev: S.rev, id: S.id });
      for (const x of r.cosas) {
        S.rev = x.rev; S.id = x.id; const ya = Object.keys(S.M).find(k => S.M[k][2] === x.id); if (ya && S.M[ya][0] === x.rev) continue;
        if (x.dato === null) { if (ya) { const t = this.crudo(ya); if (t != null && await this.huella(t) === S.M[ya][1]) { localStorage.removeItem('atlas.' + ya); Chats.vivos.delete(ya.slice(5)); movidas.add(ya); } S.M[ya] = [x.rev, null, x.id]; } continue; }
        const j = await this.desempacar(x); if (!j) { this.malas++; if (ya) S.M[ya] = [x.rev, null, x.id]; continue; } const { k, v } = j, t = this.crudo(k), h = await this.huella(v), antes = S.M[k]; S.M[k] = [x.rev, h, x.id];
        // (un bulto dañado del que aqui hay una copia buena queda anotado para volver a subirla)
        if (t === v || guardado.leer('borradas', []).includes(k) || t != null && this.delicado(k, t)) continue;
        const n = t == null || antes && await this.huella(t) === antes[1] ? v : this.unir(k, t, v); if (n !== t && this.escribe(k, n)) movidas.add(k);
      }
      await Bodega.poner('sync', S); if (!r.hay) return;
    }
  },
  async llevar(S) {
    const L = [], borradas = guardado.leer('borradas', []); this.grandes = 0; let choque = false;
    for (const k of this.locales()) { const t = this.crudo(k); if (t == null || this.delicado(k, t)) continue; const h = await this.huella(t), m = S.M[k]; if (m?.[1] === h) continue; const n = m?.[2] || await this.idDe(k), dato = await this.empacar(k, t, n); if (dato.length > 2e5) { this.grandes++; continue; } L.push({ k, h, x: { id: n, rev: m?.[0] || 0, dato } }); }
    for (const k of borradas) if (S.M[k]?.[1] && this.crudo(k) == null) L.push({ k, h: null, x: { id: S.M[k][2], rev: S.M[k][0], dato: null } });
    while (L.length) {
      const T = []; let b = 0; while (L.length && T.length < 25 && b + (L[0].x.dato?.length || 0) < 14e5) { b += L[0].x.dato?.length || 0; T.push(L.shift()); }
      const { revs } = await this.mio('/subir', { cosas: T.map(t => t.x) }); T.forEach((t, i) => { if (revs[i] == null) choque = true; else S.M[t.k] = [revs[i], t.h, t.x.id]; }); await Bodega.poner('sync', S);
    }
    if (!choque && borradas.length) { const q = new Set(borradas); guardado.poner('borradas', guardado.leer('borradas', []).filter(k => !q.has(k))); } return choque;
  },
  async sincronizar() {
    if (!this.s) return; if (corte) return this.toca(); clearTimeout(this.t); const f = async () => {
      const s = await Bodega.leer('yo'); if (!s) { this.s = this.llave = null; return this.pintar(); } if (s.sesion !== this.s.sesion) return location.reload();      // otra pestaña salio o entro con otra cuenta
      const S = await Bodega.leer('sync') || { rev: 0, id: '', M: {} }, movidas = new Set(); this.estado = 'va'; this.malas = 0; this.pintar();
      try { for (let i = 0; i < 4; i++) { await this.traer(S, movidas); if (!await this.llevar(S)) break; } this.estado = 'bien'; this.cuando = Date.now(); } catch (e) { if (!this.s) return; this.estado = 'mal'; this.porque = e.falta ? e.message : 'No pude guardar en tu cuenta. Lo intento más tarde.'; if (!e.falta) console.error(e); }
      if (movidas.size) { this.relista(); if ([...movidas].some(k => k.startsWith('archivo.'))) this.archivosNuevos(); if (vistaActual === 'chat' && id && !corte && movidas.has('chat.' + id)) this.crudo('chat.' + id) == null ? nuevo() : abrir(id); await refrescar(); } this.pintar();
    };
    return this.enCurso = (this.enCurso || Promise.resolve()).then(() => navigator.locks ? navigator.locks.request('atlas-sync', f) : f()).catch(e => { this.estado = 'mal'; this.porque = 'No pude guardar en tu cuenta. Lo intento más tarde.'; console.error(e); });
  },
  toca() { if (!this.s) return; clearTimeout(this.t); this.t = setTimeout(() => this.sincronizar(), 6000); },
  relista() { const L = []; for (const k of this.locales()) if (k.startsWith('chat.')) try { const c = JSON.parse(this.crudo(k)); L.push({ id: c.id, titulo: c.titulo, fecha: c.fecha }); } catch (e) { /* dañada */ } L.sort((a, b) => b.fecha - a.fecha); for (const x of L.splice(200)) localStorage.removeItem('atlas.chat.' + x.id); localStorage.setItem('atlas.lista', JSON.stringify(L)); },
  archivosNuevos() { if (Cerebro.pide.size) return setTimeout(() => this.archivosNuevos(), 2000); Cerebro.w.terminate(); Cerebro.encender(); },
  // todo lo que hay en la cuenta, descifrado, para llevarselo
  async todo() { const X = {}; let rev = 0, n = ''; for (;;) { const r = await this.mio('/bajar', { rev, id: n }); for (const x of r.cosas) { rev = x.rev; n = x.id; const j = x.dato && await this.desempacar(x); if (j) X['atlas.' + j.k] = j.v; } if (!r.hay) break; } for (const k of this.locales()) X['atlas.' + k] = this.crudo(k); X['atlas.lista'] = JSON.stringify(Object.keys(X).filter(k => k.startsWith('atlas.chat.')).map(k => { const c = JSON.parse(X[k]); return { id: c.id, titulo: c.titulo, fecha: c.fecha }; }).sort((a, b) => b.fecha - a.fecha)); return X; },

  // ---------- preguntas para mejorar Atlas: aparte de la cuenta, apagado, y se pregunta una sola vez ----------
  get puedeMejorar() { return this.hay && !Ensayo.si && !this.s?.menor; },
  async pregunta(texto, c) {
    if (!this.puedeMejorar) return; const v = guardado.leer('mejorar', ''), n = guardado.leer('van', 0) + 1; if (!v) { guardado.poner('van', n); if (n === 5 && !c.delicado) setTimeout(() => this.ofrecer(), 700); return; }
    if (v !== 'si' || !red || c.delicado || c.mensajes.some(m => m.archivo || m.adjunto) || texto.length > 300 || texto.length < 3 || /\b(?:mi|mis|me llamo|soy|vivo|estudio en|trabajo en|yo)\b|@|https?:/i.test(texto)) return;
    try { if ((await Cerebro.pedir('salida', [texto]))[0]) await this.pedir('/mejorar', { texto }); } catch (e) { /* no importa: es una ayuda */ }
  },
  ofrecer() {
    if (vistaActual !== 'chat' || $('mejorar') || corte) return; const d = nodo('div', 'permiso'), f = nodo('div', 'fila'), pon = v => { guardado.poner('mejorar', v); d.remove(); avisar(v === 'si' ? 'Gracias. Puedes apagarlo en Privacidad y ajustes.' : 'Listo, no te lo vuelvo a preguntar.'); }; d.id = 'mejorar';
    f.append(boton('No, gracias', () => pon('no')), boton('Tengo 18 o más y acepto', () => pon('si'))); d.append(nodo('b', '', '¿Ayudas a mejorar Atlas?'), nodo('p', '', this.MEJORA), f); hoja.append(d); const v = vista; v.scrollTo({ top: v.scrollHeight });
  },
  MEJORA: 'Si aceptas, tus preguntas se guardan sin tu nombre, sin tu cuenta y sin tu dirección de Internet, solo con el día, para saber en qué falla Atlas. No se envían las que hablan de ti, las de un momento difícil ni tus archivos. Se borran al año. Como no llevan nombre, después no se puede encontrar cuáles eran tuyas.',

  pintar() {
    const b = $('cuenta'); if (!b) return; b.hidden = !this.hay; if (!this.hay) return; const n = guardado.leer('alias', ''), t = this.s ? (typeof n === 'string' && n || 'Tu cuenta') : 'Entrar o crear cuenta', e = this.s ? { va: 'Guardando…', bien: 'Al día', mal: 'Sin guardar' }[this.estado] || '' : '';
    b.replaceChildren(icono('personalidad'), nodo('span', '', t), ...(e ? [nodo('em', this.estado === 'mal' ? 'error' : '', e)] : [])); b.title = t; if (vistaActual === 'cuenta') PAG.cuenta.pinta?.();
  },
  async encender() {
    if (!this.hay) return; const p = guardado.poner, q = Chats.borrar; guardado.poner = function (k, v) { const r = p.call(this, k, v); if (SINCRO.test(k)) Cuenta.toca(); return r; };
    Chats.borrar = function (n) { if (Cuenta.s) p.call(guardado, 'borradas', [...new Set([...guardado.leer('borradas', []), 'chat.' + n])]); q.call(this, n); Cuenta.toca(); };
    try { this.s = await Bodega.leer('yo') || null; } catch (e) { this.url = ''; } this.pintar(); if (cofre.leer('avisa')) { avisar(this.FALTA[cofre.leer('avisa')]); cofre.poner('avisa', null); }
    await this.volver().catch(e => { console.error(e); avisar('No pude completar la entrada. Inténtalo otra vez.'); }); this.sincronizar();
    document.addEventListener('visibilitychange', () => { if (this.s && (document.visibilityState === 'visible' ? Date.now() - (this.cuando || 0) > 6e4 : this.t)) this.sincronizar(); }); addEventListener('online', () => this.sincronizar());
  },
};

// ---------- la pagina ----------
const fecha = t => new Date(t).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' }), hace = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 2 ? 'ahora mismo' : m < 60 ? `hace ${m} minutos` : m < 1440 ? `hace ${plural(Math.round(m / 60), 'hora', 'horas')}` : 'el ' + fecha(t); };
TITULOS.cuenta = 'Tu cuenta';
PAG.cuenta = () => {
  const d = nodo('div', 'pag cuenta-pag'), P = PAG.cuenta; let ocupado = false;
  const cabeza = (t, s) => d.replaceChildren(nodo('h2', '', t), ...(s ? [nodo('p', '', s)] : []));
  // mientras algo corre, los botones esperan; si falla, se dice por que
  const va = async (f, z) => { if (ocupado) return; ocupado = true; d.classList.add('ocupada'); z && (z.textContent = ''); try { await f(); } catch (e) { if (!e.falta && !e.name?.endsWith('Error')) console.error(e); if (!e.cancelo) z?.isConnected ? z.textContent = Cuenta.decir(e) : avisar(Cuenta.decir(e)); if (!e.falta && e.name === 'TypeError') console.error(e); } finally { ocupado = false; d.classList.remove('ocupada'); } };
  const puntos = l => { const u = nodo('ul'); l.forEach(x => u.append(nodo('li', '', x))); return u; };
  const politica = () => { const x = nodo('details', 'politica'); x.append(nodo('summary', '', 'Política de datos completa')); const c = nodo('div'), pon = q => c.replaceChildren(...POLITICA_DE_DATOS(q?.nombre ? q : null, Ensayo.si).flatMap(([t, l]) => [nodo('h3', '', t), ...[].concat(l).map(p => nodo('p', '', p))])); pon(Cuenta.responde); if (!Cuenta.responde && !Ensayo.si) Cuenta.quien().then(pon, () => {}); x.append(c); return x; };
  const puerta = (t, nota, ico, f, c = '') => { const b = boton('', f, 'puerta ' + c), s = nodo('span'); s.append(nodo('b', '', t), nodo('em', '', nota)); b.append(icono(ico), s); return b; };

  P.paso = que => {
    d.dataset.paso = que; const z = nodo('p', 'error');
    if (que === 'fuera') {
      cabeza('Tu cuenta', 'Tus conversaciones, tarjetas y habilidades, en todos tus equipos. Es gratis y opcional: Atlas funciona igual sin cuenta.'); const f = nodo('div', 'fila'); f.append(boton('Crear cuenta', () => P.paso('crear'), 'lleno'), boton('Ya tengo cuenta', () => P.paso('entrar')));
      d.append(f, nodo('h3', '', 'Cómo se cuida'), puntos(['Sin contraseñas ni correos: no hay nada de eso que te puedan robar.', 'Todo se cierra con llave en tu equipo antes de salir.', 'Las conversaciones sobre momentos difíciles nunca salen de tu equipo.', 'Puedes llevarte todo o borrar la cuenta cuando quieras.']));
    } else if (que === 'entrar') {
      cabeza('Entrar', 'Usa la misma forma con la que creaste tu cuenta.'); const c = campo('XXXX-XXXX-XXXX-XXXX-XXXX-XXXX', 'Código de rescate'), f = nodo('form', 'agrega'), listo = () => { avisar('Listo, ya entraste'); P.pinta(); Cuenta.sincronizar(); }; c.className = 'codigo'; c.autocomplete = 'off'; c.spellcheck = false;
      if (Cuenta.conLlave) d.append(puerta('Con huella, cara o PIN', 'El que usas para desbloquear tu equipo', 'seguridad', () => va(async () => { await Cuenta.entrar({ con: 'llave' }); listo(); }, z), 'lleno')); if (Cuenta.google) d.append(puerta('Con Google', 'Te lleva a Google y vuelve', 'fuera', () => va(() => Cuenta.irGoogle('entrar'), z)));
      f.onsubmit = e => { e.preventDefault(); va(async () => { await Cuenta.entrar({ con: 'codigo', codigo: c.value }); listo(); }, z); }; f.append(c, boton('Entrar')); d.append(z, nodo('h3', '', 'Con tu código de rescate'), nodo('p', 'trozo', 'Son 24 letras y números que guardaste al crear la cuenta.'), f, boton('Volver', () => P.paso('fuera'), 'volver', 'atras'));
    } else if (que === 'crear') {
      cabeza('Crear cuenta'); let mayor = null, abre = Ensayo.si; const e = nodo('div', 'pest'), n = campo('Un nombre o apodo', 'Cómo quieres que te diga Atlas'), m = nodo('div'), p = campo('XXXX-XXXX-XXXX-XXXX-XXXX-XXXX', 'Permiso de tu acudiente'), l = nodo('label', 'acepta'), a = nodo('input'), L = nodo('div', 'puertas'); n.maxLength = 40; n.autocomplete = 'off'; p.className = 'codigo'; p.autocomplete = 'off'; a.type = 'checkbox'; m.hidden = true;
      const mira = () => { const si = abre && mayor !== null && a.checked && (mayor || Cripto.leer(p.value)); L.querySelectorAll('button').forEach(b => { b.disabled = !si; }); }, edad = (t, v) => { const b = boton(t, () => { mayor = v; m.hidden = v; e.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); mira(); }); b.setAttribute('aria-pressed', false); return b; };
      e.append(edad('Tengo 18 años o más', true), edad('Soy menor de 18', false)); m.append(nodo('p', '', 'Tu papá, tu mamá o tu acudiente tiene que darte permiso. En su cuenta de Atlas toca «Autorizar a un menor» y te da un código. Escríbelo aquí:'), p); p.oninput = a.onchange = mira;
      l.append(a, nodo('span', '', 'Leí y autorizo que Atlas guarde mis datos para tener mi cuenta y llevar lo mío a otros equipos. Es voluntario y lo puedo retirar cuando quiera. Si escribo algo sensible, como mi salud, también se guarda cifrado; no estoy obligado a contarlo.'));
      const datos = () => ({ mayor, permiso: mayor ? undefined : B64.a(Cripto.leer(p.value)), alias: n.value.trim().slice(0, 40) }), hacer = con => va(async () => { P.codigo(await Cuenta.crear({ con, ...datos() })); Cuenta.sincronizar(); }, z);
      if (Cuenta.conLlave) L.append(puerta('Con huella, cara o PIN', 'La más privada: nadie más puede leer lo tuyo, ni quien hizo Atlas', 'seguridad', () => hacer('llave'), 'lleno')); if (Cuenta.google) L.append(puerta('Con Google', 'La más fácil. Atlas guarda la llave de lo tuyo, bajo otra llave', 'fuera', () => va(() => Cuenta.irGoogle('crear', datos()), z))); L.append(puerta('Solo con un código', 'Si tu equipo no tiene huella, cara ni PIN', 'copiar', () => hacer('codigo')));
      d.append(nodo('h3', '', '¿Cuántos años tienes?'), e, m, nodo('h3', '', '¿Cómo te digo? (opcional)'), n, nodo('h3', '', 'Tus datos'), puntos(['Se guarda lo que haces en Atlas: conversaciones, tarjetas, habilidades, atajos y tu apodo. Cifrado.', 'También la fecha en que creaste la cuenta, en qué equipos está abierta y cuándo la usaste.', 'No se guarda tu correo, tu nombre real, tu teléfono ni tu ubicación. No se vende ni se usa para anuncios.']), politica(), l, L, z, boton('Volver', () => P.paso('fuera'), 'volver', 'atras')); mira();
      if (!abre) Cuenta.quien().then(q => { abre = q.abierta; if (abre) mira(); else z.textContent = Cuenta.FALTA.cerrado; }, e => { z.textContent = Cuenta.decir(e); });
    }
  };
  // el codigo se muestra una sola vez
  P.codigo = c => {
    d.dataset.paso = 'codigo'; cabeza('Guarda tu código de rescate', 'Con él vuelves a tu cuenta si pierdes tu equipo o cambias de celular. Atlas no lo tiene: si lo pierdes, nadie puede dártelo otra vez.'); const k = nodo('div', 'codigo-grande', c), f = nodo('div', 'fila'), l = nodo('label', 'acepta'), a = nodo('input'), s = boton('Terminar', () => { P.pinta(true); avisar('Tu cuenta está lista'); }, 'lleno'); a.type = 'checkbox'; s.disabled = true; a.onchange = () => { s.disabled = !a.checked; };
    f.append(boton('Copiar', e => copiar(c, e.currentTarget), '', 'copiar'), boton('Descargar', () => descargar('atlas_codigo_de_rescate.txt', `Código de rescate de Atlas\n\n${c}\n\nSirve para entrar a la cuenta en ${SITIO}\nQuien tenga este código puede entrar. No lo compartas ni lo mandes por chat.\n`), '', 'bajar')); l.append(a, nodo('span', '', 'Ya lo guardé en un lugar seguro. No se lo voy a mandar a nadie.')); d.append(k, f, nodo('p', 'trozo', 'Escríbelo en papel o guárdalo donde guardas tus claves. Nadie de Atlas te lo va a pedir nunca.'), l, s);
  };
  P.permiso = c => { const f = nodo('div', 'fila'); d.dataset.paso = 'permiso'; cabeza('Permiso para un menor', 'Dale este código. Sirve una sola vez y vence en 24 horas.'); f.append(boton('Copiar', e => copiar(c, e.currentTarget), '', 'copiar'), boton('Listo', () => P.pinta(true), 'lleno')); d.append(nodo('div', 'codigo-grande', c), nodo('p', '', 'En Atlas, toca «Crear cuenta», luego «Soy menor de 18» y escribe el código. Lean juntos la política de datos.'), f); };

  P.pinta = async (obliga) => {
    if (!d.isConnected && d.children.length) return; if (!Cuenta.s) { if (obliga === undefined && ['crear', 'entrar'].includes(d.dataset.paso) || ocupado) return; return P.paso('fuera'); } if (['codigo', 'permiso'].includes(d.dataset.paso) && !obliga) return;
    const E = { va: 'Guardando…', bien: `Al día. ${Cuenta.cuando ? 'Guardado ' + hace(Cuenta.cuando) + '.' : ''}`, mal: Cuenta.porque }; if (d.dataset.paso === 'dentro' && !obliga) { const e = d.querySelector('.estado-cuenta'); if (e) { e.textContent = E[Cuenta.estado] || ''; e.classList.toggle('error', Cuenta.estado === 'mal'); const n = guardado.leer('alias', ''); d.querySelector('h2').textContent = n ? `Hola, ${n}` : 'Tu cuenta'; } return; }
    d.dataset.paso = 'dentro'; const alias = guardado.leer('alias', ''); cabeza(alias ? `Hola, ${alias}` : 'Tu cuenta'); const e = nodo('p', 'estado-cuenta', E[Cuenta.estado] || ''), h = nodo('div'); d.append(e, h); let y; try { y = Cuenta.info = await Cuenta.mio('/yo'); } catch (x) { if (Cuenta.s) h.append(nodo('p', 'error', Cuenta.decir(x)), boton('Intentar otra vez', () => P.pinta(true))); return; } if (!h.isConnected) return;
    const otra = (f, ok) => va(async () => { await f(); if (ok) avisar(ok); await P.pinta(true); }), fila = (t, nota, ...b) => { const i = nodo('div', 'item fila'), s = nodo('span'); s.append(nodo('b', '', t), nodo('div', 'trozo', nota)); i.append(s, ...b); return i; };
    const f = nodo('div', 'fila'), t = nodo('div', 'tira'), r = nodo('i'); r.style.width = Math.max(1, y.bytes / y.tope * 100) + '%'; t.append(r); f.append(boton('Guardar ahora', () => va(() => Cuenta.sincronizar()), '', 'repetir'), boton('Cambiar mi apodo', async () => { const n = await preguntar({ titulo: '¿Cómo te digo?', campo: guardado.leer('alias', ''), si: 'Guardar' }); if (n) { guardado.poner('alias', n.slice(0, 40)); Cuenta.pintar(); P.pinta(true); } }, '', 'corregir'), boton('Cerrar sesión', () => va(() => Cuenta.salir()), '', 'fuera'));
    h.append(f, nodo('p', 'trozo', `${plural(y.cosas, 'cosa guardada', 'cosas guardadas')}: ${Math.ceil(y.bytes / 1024).toLocaleString('es-CO')} KB de ${Math.round(y.tope / 1e6)} MB.${Cuenta.grandes ? ` ${plural(Cuenta.grandes, 'conversación muy larga se queda', 'conversaciones muy largas se quedan')} solo en este equipo.` : ''}${Cuenta.malas ? ' Hay cosas que no pude abrir: alguien pudo haberlas dañado, así que no las usé.' : ''}`), t);
    h.append(nodo('h3', '', 'Formas de entrar')); y.llaves.forEach(l => h.append(fila('Huella, cara o PIN', `${l.nombre}. Agregada el ${fecha(l.creada)}, usada ${hace(l.usada)}.`, boton('Quitar', async () => { if (await preguntar({ titulo: '¿Quitar esta forma de entrar?', texto: 'Con ese equipo ya no podrás entrar así. Te quedan las otras formas y tu código de rescate.', si: 'Quitar', peligro: 1 })) otra(() => Cuenta.delicada(() => Cuenta.mio('/llave/borrar', { id: l.id })), 'Quitada'); }))));
    if (Cuenta.google) h.append(fila('Google', y.google ? 'Encendido. Atlas guarda la llave de lo tuyo bajo otra llave, para que Google pueda abrirte.' : 'Más fácil, pero Atlas tendría que guardar la llave de lo tuyo. Hoy solo la tienes tú.', y.google ? boton('Quitar', () => otra(() => Cuenta.delicada(() => Cuenta.mio('/google/quitar')), 'Quitado')) : boton('Conectar', () => otra(() => Cuenta.ponerGoogle()))));
    h.append(fila('Código de rescate', 'Si lo perdiste o alguien lo vio, haz uno nuevo. El anterior deja de servir.', boton('Hacer uno nuevo', () => va(async () => P.codigo(await Cuenta.codigoNuevo()))))); if (Cuenta.conLlave) h.append(boton('Agregar la huella, cara o PIN de este equipo', () => otra(() => Cuenta.otraLlave(), 'Agregada'), '', 'mas'));
    h.append(nodo('h3', '', 'Dónde está abierta')); y.sesiones.forEach(s => h.append(fila(s.equipo + (s.esta ? ' (este)' : ''), `Desde el ${fecha(s.creada)}. Usada ${hace(s.vista)}.`, ...(s.esta ? [] : [boton('Cerrar', () => otra(() => Cuenta.mio('/salir', { id: s.id }), 'Cerrada. Al conectarse, ese equipo borra lo de tu cuenta.'))]))));
    if (!y.menor) { h.append(nodo('h3', '', 'Menores a tu cargo'), nodo('p', 'trozo', 'Si eres papá, mamá o acudiente, puedes autorizar la cuenta de un menor. No verás lo que escribe, pero puedes borrarla.')); y.menores.forEach(m => h.append(fila('Cuenta de un menor', `Autorizada por ti. Creada el ${fecha(m.creada)}.`, boton('Ya cumplió 18', async () => { if (await preguntar({ titulo: '¿Ya cumplió 18 años?', texto: 'La cuenta queda solo a su cargo y ya no podrás borrarla.', si: 'Sí, ya los cumplió' })) otra(() => Cuenta.delicada(() => Cuenta.mio('/menor/soltar', { id: m.id, cumplio: true })), 'Listo'); }), boton('Borrar', async () => { if (await preguntar({ titulo: '¿Borrar la cuenta del menor?', texto: 'Se borra todo lo que guardó en su cuenta. No se puede deshacer.', si: 'Borrar', peligro: 1 })) otra(() => Cuenta.delicada(() => Cuenta.mio('/menor/borrar', { id: m.id })), 'Borrada'); }, 'peligro'))));
      h.append(boton('Autorizar a un menor', async () => { if (await preguntar({ titulo: '¿Eres su representante legal?', texto: 'Al aceptar declaras que eres papá, mamá o representante legal del menor, que hablaste con él o ella, y que autorizas a Atlas a guardar sus datos según la política de datos.', si: 'Sí, lo autorizo' })) va(async () => P.permiso(await Cuenta.permiso())); }, '', 'mas')); }
    const g = nodo('div', 'fila'); g.append(boton('Descargar mis datos', () => va(async () => { descargar(`atlas_mis_datos_${new Date().toLocaleDateString('en-CA')}.json`, JSON.stringify({ atlas: 1, datos: await Cuenta.todo(), cuenta: { creada: new Date(y.creada).toISOString(), autorizacion: { fecha: new Date(y.autorizo).toISOString(), version: y.politica }, menor: !!y.menor, formasDeEntrar: y.llaves.map(l => ({ nombre: l.nombre, creada: new Date(l.creada).toISOString() })), google: y.google, equipos: y.sesiones.map(s => ({ equipo: s.equipo, desde: new Date(s.creada).toISOString(), ultimaVez: new Date(s.vista).toISOString() })) } }), 'application/json'); }), '', 'bajar'),
      boton('Cerrar sesión en todas partes', async () => { if (await preguntar({ titulo: '¿Cerrar en todos los equipos?', texto: 'También en este. Cada equipo borra lo de tu cuenta cuando se conecte.', si: 'Cerrar todo' })) va(async () => { await Cuenta.sincronizar(); await Cuenta.mio('/salir', { todas: true }); await Cuenta.olvidar(true); location.reload(); }); }, '', 'fuera'),
      boton('Borrar mi cuenta', async () => { const n = y.menores.length, c = await preguntar({ titulo: '¿Borrar tu cuenta?', texto: `Se borra todo lo guardado en ella${n ? ` y también ${plural(n, 'la cuenta del menor que autorizaste', 'las cuentas de los menores que autorizaste')}` : ''}. No se puede deshacer. Lo de este equipo se queda aquí. Escribe BORRAR para confirmar.`, campo: '', si: 'Borrar mi cuenta', peligro: 1 }); if (c == null) return; if (c.toUpperCase() !== 'BORRAR') return avisar('No se borró: faltó escribir BORRAR.'); va(async () => { await Cuenta.delicada(() => Cuenta.mio('/borrar', { seguro: 'BORRAR', menores: n })); await Cuenta.olvidar(false); Cuenta.pintar(); avisar('Tu cuenta se borró'); ocupado = false; P.pinta(true); }); }, 'peligro', 'basura'));
    h.append(nodo('h3', '', 'Tus datos'), nodo('p', 'trozo', `Autorizaste el ${fecha(y.autorizo)}. Borrar la cuenta retira la autorización.`), g, politica());
  };
  P.pinta(true); return d;
};
Cuenta.encender();
