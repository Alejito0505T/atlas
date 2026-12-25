// El enchufe: lo que en el Atlas de escritorio hacia un servidor, aqui lo hace tu propio navegador.
// Tus conversaciones se guardan en este navegador (localStorage). Solo sale una cosa, y solo si «Wikipedia» esta encendido: las palabras del tema que se busca.
const politica = window.trustedTypes ? trustedTypes.createPolicy('atlas', { createHTML: s => s, createScriptURL: s => { if (!s.startsWith('blob:' + location.origin + '/') && s !== SITIO + 'sw.js') throw TypeError('Direccion no permitida'); return s; } }) : { createHTML: s => s, createScriptURL: s => s };
const SITIO = new URL('./', location.href).href.split(/[?#]/)[0];
// un hilo nace de un blob para que herede las reglas de seguridad de esta pagina; el sitio gratis no deja ponerselas de otra forma
const hilo = archivo => { const u = URL.createObjectURL(new Blob([`import ${JSON.stringify(SITIO + archivo + '?h=' + (document.documentElement.dataset.h || ''))};`], { type: 'text/javascript' })), w = new Worker(politica.createScriptURL(u), { type: 'module' }); w.suelta = () => URL.revokeObjectURL(u); return w; };

// ---------- lo guardado ----------
const guardado = {
  leer(k, si) { try { const x = localStorage.getItem('atlas.' + k); return x == null ? si : JSON.parse(x); } catch (e) { return si; } },
  poner(k, v) { try { localStorage.setItem('atlas.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  quitar(k) { try { localStorage.removeItem('atlas.' + k); } catch (e) { /* sin memoria */ } },
  claves() { try { return Object.keys(localStorage).filter(k => k.startsWith('atlas.')); } catch (e) { return []; } },
};
const Chats = {
  vivos: new Map(),                                 // si el navegador no deja guardar, la conversacion vive mientras la pestana este abierta
  lista() { return guardado.leer('lista', []).concat([...this.vivos.values()].filter(c => c.suelta).map(({ id, titulo, fecha }) => ({ id, titulo, fecha }))).sort((a, b) => b.fecha - a.fecha); },
  abrir(id) { return this.vivos.get(id) || guardado.leer('chat.' + id, null) || { id, titulo: '', mensajes: [] }; },
  guardar(c) {
    c.fecha = Date.now() / 1000; this.vivos.set(c.id, c); const l = guardado.leer('lista', []).filter(x => x.id !== c.id); l.unshift({ id: c.id, titulo: c.titulo, fecha: c.fecha });
    while (l.length > 200) guardado.quitar('chat.' + l.pop().id);
    while (!guardado.poner('chat.' + c.id, c) || !guardado.poner('lista', l)) { if (l.length < 2) { c.suelta = true; return; } guardado.quitar('chat.' + l.pop().id); }      // sin espacio: se va la mas vieja
    c.suelta = false;
  },
  borrar(id) { this.vivos.delete(id); guardado.quitar('chat.' + id); guardado.poner('lista', guardado.leer('lista', []).filter(x => x.id !== id)); },
};

// ---------- el cerebro ----------
const Cerebro = {
  w: null, n: 0, pide: new Map(), listo: null, estado: 'Despertando…', alCambiar: () => {},
  encender() {
    this.listo = new Promise((ok, mal) => {
      const w = this.w = hilo('obrero.js'); this.estado = 'Despertando…'; this.alCambiar();
      w.onmessage = ({ data: d }) => {
        if (d.listo) { w.suelta(); this.estado = 'Listo'; this.alCambiar(); return ok(); }
        if (d.matematicas) return;
        if (d.abrir) { this.estado = 'No arrancó'; this.alCambiar(); return mal(Error('Atlas no pudo arrancar en este navegador. Actualízalo o prueba con otro. ' + d.error.slice(-160))); }
        const p = this.pide.get(d.n); if (!p) return; clearTimeout(p.t); if (d.espera) return; if (d.empieza) { p.t = setTimeout(() => this.cortar(), 14000); return; }
        this.pide.delete(d.n); for (const k in d.archivos || {}) guardado.poner('archivo.' + k, d.archivos[k]); d.error ? p.mal(Error('Algo falló por dentro. Pregúntalo de otra forma.')) : p.ok(d.r); if (d.error) console.error(d.error);
      };
      w.onerror = e => { e.preventDefault?.(); this.estado = 'No arrancó'; this.alCambiar(); mal(Error('Tu navegador no dejó arrancar a Atlas. Necesita uno de 2023 en adelante.')); };
      const a = {}; for (const k of ['tarjetas.json', 'progreso.json']) { const t = guardado.leer('archivo.' + k); if (typeof t === 'string') a[k] = t; } w.postMessage({ abrir: 1, archivos: a });
    }); this.listo.catch(() => {});
  },
  async pedir(que, ...datos) { await this.listo; const n = ++this.n; return new Promise((ok, mal) => { this.pide.set(n, { ok, mal, que }); this.w.postMessage({ n, que, datos }); }); },
  cortar() { this.w.terminate(); for (const p of this.pide.values()) { clearTimeout(p.t); p.mal(Error(p.que === 'archivo' ? 'Ese archivo tardó demasiado y lo detuve. Prueba con uno más corto.' : 'Esa cuenta es demasiado larga y la detuve. Prueba con algo más corto.')); } this.pide.clear(); this.encender(); },
};

// ---------- Wikipedia ----------
const FOTO = /^https:\/\/(?:thumb|upload)\.wikimedia\.org\/[^\s"'<>]+\.(?:jpe?g|png|gif|webp)$/i;
const Sitios = {                                      // datos en vivo: solo sale lo que se pregunta (una ciudad, una moneda, una palabra)
  permitidos: /^https:\/\/www\.wikidata\.org\/w\/api\.php\?origin=\*&format=json&action=wbget(?:claims|entities)&|^https:\/\/(?:api\.open-meteo\.com|geocoding-api\.open-meteo\.com|open\.er-api\.com|www\.datos\.gov\.co)\//,
  async hecho(clave, art, senal, avisa) { const P = {}; for (let i = 0; i < 6; i++) { const r = await Cerebro.pedir('hecho', clave, art.q, art.titulo, P); if (!r.pide) return r; P[r.pide] = await this.traer(r.pide, senal, avisa); } return {}; },
  async traer(u, senal, avisa, otra) { if (!this.permitidos.test(u)) throw Error('Sitio no permitido'); const wiki = u.startsWith('https://www.wikidata.org/'), r = await fetch(u, { signal: senal, credentials: 'omit', referrerPolicy: 'no-referrer', ...(wiki && { headers: { 'Api-User-Agent': `Atlas-Web/1.0 (${SITIO})` } }) });
    if (wiki && r.status === 429 && !otra) { const s = Math.min(20, +r.headers.get('retry-after') || 8); avisa?.(`Wikidata pide esperar ${s} segundos`); await new Promise(ok => setTimeout(ok, s * 1000 + 300)); if (senal?.aborted) throw new DOMException('', 'AbortError'); return this.traer(u, senal, avisa, 1); }
    if (!r.ok) throw Error('Ese sitio no respondió'); return r.text(); },
  async mundo(texto, senal) { const P = {}; for (let i = 0; i < 5; i++) { const r = await Cerebro.pedir('mundo', texto, P); if (!r.pide) return r; P[r.pide] = await this.traer(r.pide, senal); } throw Error('No pude completar la consulta'); },
  async palabra(r, senal) {
    const W = async d => (await (await fetch('https://es.wiktionary.org/w/api.php?' + new URLSearchParams({ origin: '*', action: 'query', format: 'json', formatversion: '2', redirects: '1', maxage: '86400', smaxage: '86400', ...d }), { signal: senal, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Api-User-Agent': `Atlas-Web/1.0 (${SITIO})` } })).json()).query || {};
    const texto = async t => { const p = (await W({ prop: 'extracts', explaintext: '1', titles: t })).pages?.[0]; return p?.extract ? Cerebro.pedir('definir', p.title, { [p.title]: p.extract }, r.quiere || '') : null; };
    let x = await texto(r.palabra); if (!x) { const pela = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), h = (await W({ list: 'search', srsearch: r.palabra, srlimit: '6' })).search?.find(s => pela(s.title) === pela(r.palabra) && s.title !== r.palabra); if (h) x = await texto(h.title); } return x;
  },
};
const Wiki = {
  // Wikipedia pide identificarse y no preguntar demasiado seguido. Si dice «espera», se espera una vez.
  async traer(datos, senal, avisa, otra) {
    const u = 'https://es.wikipedia.org/w/api.php?' + new URLSearchParams({ origin: '*', action: 'query', format: 'json', formatversion: '2', maxage: '86400', smaxage: '86400', ...datos }), r = await fetch(u, { signal: senal, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Api-User-Agent': `Atlas-Web/1.0 (${SITIO})` } });
    if (r.status === 429 && !otra) { const s = Math.min(20, +r.headers.get('retry-after') || 8); avisa?.(`Wikipedia pide esperar ${s} segundos`); await new Promise(ok => setTimeout(ok, s * 1000 + 300)); if (senal?.aborted) throw new DOMException('', 'AbortError'); return this.traer(datos, senal, avisa, 1); }
    if (!r.ok) throw Error('Wikipedia no respondió'); return (await r.json()).query?.pages || [];
  },
  // el articulo que mejor responde: {titulo, url, parrafos}
  async hallar(consulta, pregunta, senal, avisa, fijo) {
    if (fijo) { const a = await this.leer(fijo, senal, avisa); if (a?.parrafos.length) return a; }
    for (const corta of new Set([consulta.trim().replace(/^(?:el|la|los|las) /, ''), consulta.trim()])) if (corta.length > 1 && corta.split(/\s+/).length < 7) { const a = await this.leer(corta, senal, avisa); if (a?.parrafos.length && !a.varios) return a; }      // el articulo que se llama asi manda: «delfines» es el animal, no un señor Delfin
    const P = (await this.traer({ generator: 'search', gsrsearch: consulta, gsrlimit: '8', prop: 'extracts|pageprops', ppprop: 'disambiguation', exintro: '1', explaintext: '1', exlimit: 'max', exchars: '700' }, senal, avisa)).filter(p => p.extract && !p.pageprops?.disambiguation && !/desambiguaci|puede referirse a:|puede hacer referencia a:/i.test(p.title + p.extract.slice(0, 160))).sort((a, b) => a.index - b.index);
    if (!P.length) return null; const N = await Cerebro.pedir('ordenar', pregunta, consulta, P.map(p => [p.title, p.extract])), k = P.map((p, i) => [N[i], p]).sort((a, b) => b[0] - a[0])[0]; if (k[0] < .2) return null;
    return this.leer(k[1].title, senal, avisa, k[1].extract);
  },
  async leer(titulo, senal, avisa, siNo = '') {
    const [a] = await this.traer({ titles: titulo, redirects: '1', piprop: 'thumbnail|name', pilicense: 'free', pithumbsize: '480', prop: 'extracts|pageimages|pageprops', ppprop: 'wikibase_item|disambiguation', explaintext: '1', exsectionformat: 'plain' }, senal, avisa), t = (a?.extract || siNo).slice(0, 120000), n = a?.title || titulo, f = a?.thumbnail?.source?.split('?')[0]; if (!t) return null;
    return { titulo: n, varios: a?.pageprops?.disambiguation != null || /puede (?:referirse|hacer referencia) a:/i.test(t.slice(0, 200)), q: a?.pageprops?.wikibase_item || '', url: 'https://es.wikipedia.org/wiki/' + encodeURIComponent(n.replace(/ /g, '_')), imagen: FOTO.test(f || '') ? { src: f, alto: a.thumbnail.height, ancho: a.thumbnail.width, titulo: n, url: 'https://es.wikipedia.org/wiki/Archivo:' + encodeURIComponent(a.pageimage) } : null, parrafos: t.split('\n').map(x => x.trim()).filter(x => x.length > 60) };
  },
};

// ---------- acciones ----------
const nuevoId = () => [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join('');
const ACCIONES = {
  estado: () => ({ chats: Chats.lista() }),
  chat: ({ id }) => Chats.abrir(id),
  borrar: ({ id }) => { Chats.borrar(id); return {}; },
  cortar: ({ id, desde }) => { const c = Chats.abrir(id); c.mensajes.length = Math.min(c.mensajes.length, desde); c.delicado = c.mensajes.some(m => m.delicado) ? 1 : 0; Chats.guardar(c); return {}; },
  buscar({ texto }) {
    const pela = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), q = pela(texto), R = [];
    for (const { id, titulo } of Chats.lista()) { const m = Chats.abrir(id).mensajes.find(m => pela(m.texto).includes(q)); if (m || pela(titulo).includes(q)) { const i = m ? Math.max(0, pela(m.texto).indexOf(q) - 40) : 0; R.push({ id, titulo, trozo: m ? (i ? '…' : '') + m.texto.slice(i, i + 130).replace(/[*#`$]/g, '') + '…' : '' }); } if (R.length > 24) break; } return { resultados: R };
  },
  escuela: d => Cerebro.pedir('pagina', d),
  proteger: d => Cerebro.pedir('proteger', d),
};
async function pedir(a, d = {}) { try { return await ACCIONES[a](d); } catch (e) { avisar(e.message); throw e; } }

const NECESITA = { codigo: 'Escribir código a tu medida', escribir: 'Escribir textos a tu medida', charla: 'Conversar de temas abiertos', leccion: 'Adaptar la explicación a lo que pides' };
// responde un mensaje. Va avisando con recibir({paso | texto | quita, pon | opciones | fuentes})
const FACIL = /^(?:expl[ií]ca(?:me)?lo|dilo|d[ií]melo) (?:de forma |de manera )?(?:m[aá]s )?(?:f[aá]cil|sencill[oa]|simple)\W*$/i;
const PIDE_QR = /^\W*(?:cr[eé]a\w*|haz\w*|gen[eé]ra\w*|quiero|necesito|dame)?\s*(?:me\s+)?(?:un\s+|el\s+)?(?:c[oó]digo\s+)?qr\s+(?:de|para|con|que diga|que abra|a|:)\s*(?:el enlace |la p[aá]gina |el texto )?[«"“]?(.{2,900}?)[»"”]?\s*$/i;
// lo que se arma con uno o dos articulos: un quiz, una linea de tiempo o una comparacion
const ARTICULO = {
  async quiz_de(r, senal, avisa) {
    avisa(`Buscando «${r.consulta}» en Wikipedia`); let a = null; try { a = await Wiki.hallar(r.consulta, r.consulta, senal, avisa); } catch (e) { if (senal.aborted) throw e; }
    if (a) avisa((r.tarjetas ? 'Haciendo tarjetas con: ' : 'Armando el quiz con: ') + a.titulo); const x = a && await Cerebro.pedir('quiz_de', r.tema, a.titulo, a.parrafos.slice(0, 200), r.cuantas || 5, r.tarjetas || 0);
    return x?.texto ? { ...x, fuentes: [{ titulo: 'Wikipedia · ' + a.titulo, url: a.url }] } : { texto: r.sin_ia, opciones: r.opciones };
  },
  async cronologia(r, senal, avisa) {
    avisa(`Buscando «${r.consulta}» en Wikipedia`); let a = null; try { a = await Wiki.hallar(r.consulta, r.consulta, senal, avisa); } catch (e) { if (senal.aborted) throw e; }
    if (a) avisa('Sacando las fechas de: ' + a.titulo); const x = a && await Cerebro.pedir('cronologia', a.titulo, a.parrafos.slice(0, 200), r.tema), f = a ? [{ titulo: 'Wikipedia · ' + a.titulo, url: a.url }] : [];
    return x?.texto ? { texto: x.texto, fuentes: f, imagen: a.imagen, opciones: [['', 'quiz de ' + r.tema]] } : r.leccion ? { texto: r.leccion } : { texto: a ? `El artículo de **${a.titulo}** no trae suficientes fechas para una línea de tiempo.` : `No encontré un artículo claro sobre **${r.tema}**. Prueba con el nombre exacto.`, fuentes: f, opciones: a && [['', 'háblame de ' + a.titulo]] };
  },
  async comparar(r, senal, avisa) {
    const N = [r.a, r.b].map((n, i, L) => /^cristiano$/i.test(n) && /messi|neymar|mbapp|maradona|pel[eé]|futbol/i.test(L[1 - i]) ? 'Cristiano Ronaldo' : n), A = []; for (const n of N) { avisa(`Buscando «${n}» en Wikipedia`); try { A.push(await Wiki.hallar(n, n, senal, avisa, r.paises ? n[0].toUpperCase() + n.slice(1) : undefined)); } catch (e) { if (senal.aborted) throw e; A.push(null); } }
    const falta = N.filter((n, i) => !A[i]); if (falta.length) return { texto: `No encontré un artículo claro sobre **${falta.join('** ni sobre **')}**, así que no puedo comparar sin inventar. Prueba con el nombre completo.` };
    let D = null; if (r.paises) { avisa('Mirando los datos en Wikidata'); const Q = [['Población', 'poblacion'], ['Superficie', 'area'], ['Moneda', 'moneda'], ['Idioma oficial', 'idioma']];
      const uno = async a => { const R = []; for (const [, k] of Q) { let v = ''; try { const h = await Sitios.hecho(k, a, senal, avisa), m = [...(h.texto || '').matchAll(/\*\*(.+?)\*\*( \(\d{4}\))?/g)].at(-1); v = m ? m[1] + (m[2] || '') : ''; } catch (e) { if (senal.aborted) throw e; } R.push(v); } return R; }, [x, y] = await Promise.all(A.map(uno));
      D = [...(r.capitales ? [['Capital', ...r.capitales]] : []), ...Q.map(([q], i) => [q, x[i], y[i]]).filter(f => f[1] || f[2])]; }
    const x = await Cerebro.pedir('comparar', ...A.map((a, i) => [a.titulo, a.parrafos.slice(0, 3), N[i]]), D);
    return { texto: x.texto + `\n\n*Texto de Wikipedia, licencia CC BY-SA 4.0.${D ? ' Los datos de la tabla son de Wikidata (CC0).' : ''}*`, fuentes: A.map(a => ({ titulo: 'Wikipedia · ' + a.titulo, url: a.url })), opciones: N.map(n => ['', 'háblame de ' + n]) };
  },
};
// lo que la persona tiene encendido, y sus propias habilidades
const misHabilidades = () => { const h = guardado.leer('mias', []); return Array.isArray(h) ? h.filter(x => x && typeof x === 'object').slice(0, 40) : []; };
const contexto = (c, mas) => ({ mensajes: c.mensajes.slice(-8).map(({ imagen, adjunto, archivo, ...m }) => m), delicado: c.delicado || 0, apagados: [].concat(guardado.leer('apagados', [])).filter(x => typeof x === 'string'), mias: misHabilidades(), ia: +!!(IA.lista || Nube.puede), ...mas });
async function qrDe(texto) {
  const m = PIDE_QR.exec(texto); if (!m) return null;
  try { return { imagen: await crearQR(m[1]), texto: `Este código QR ${/^(?:https?:\/\/|www\.)/i.test(m[1]) ? 'abre' : 'dice'} \`${m[1].replace(/`/g, '')}\`.\n\nNo caduca y no pasa por ningún sitio: lo dibujé aquí mismo. Pruébalo con otro celular antes de imprimirlo.` }; } catch (e) { return { texto: 'No pude crear ese código. Prueba con un texto más corto.' }; }
}
// un pedido con varias partes: cada una se resuelve por separado, con las mismas reglas, y al final se juntan
async function porPasos(c, texto, red, r, recibir, senal) {
  const n = r.pasos.length, t = { mensajes: c.mensajes.slice(-6).map(m => ({ ...m, ejercicio: undefined })), delicado: 0 }, S = { r: {}, dicho: '', fuentes: [], opciones: null, guarda: {}, usoIA: true, imagen: null }, sobran = [...r.sobran || []], notas = new Set();
  const di = x => { S.dicho += x; recibir({ texto: x }); }, limpio = x => x.replace(/[*#`_|<>[\]$\n]/g, ' ').replace(/\s+/g, ' ').trim(), rec = d => { if (d.quita) S.dicho = S.dicho.replace(d.quita, () => d.pon); if (d.texto) S.dicho += d.texto; if (d.texto || d.quita || d.paso) recibir(d); };
  if (r.ajena) di(`*Habilidad «${limpio(r.nombre)}», escrita por otra persona.*\n\n`); recibir({ paso: r.nombre ? `Habilidad: ${limpio(r.nombre)}` : `Son ${n} pedidos. Voy uno por uno` });
  for (const [i, p] of r.pasos.entries()) {
    if (senal.aborted) throw new DOMException('', 'AbortError'); let x, q = p;
    try { const k = await qrDe(p) || await Cerebro.pedir('pensar', p, contexto(t, { dentro: 1, estilo: r.estilo || '' })); if (k.tapa) { S.r.tapa = (S.r.tapa || texto).replace(p, () => k.tapa); if (S.r.tapa.includes(p)) S.r.tapa = '•••'; q = k.tapa; }
      if (k.delicado) { S.r.delicado = 1; S.guarda.delicado = 1; S.guarda.animo = k.animo; recibir({ quita: S.dicho, pon: '' }); S.dicho = ''; di(k.texto); S.opciones = k.opciones || null; S.fuentes = []; S.imagen = null; return S; }      // si una parte habla de una crisis, eso es lo unico que importa
      if (n > 1) di(`${S.dicho ? '\n\n' : ''}### ${i + 1}. ${limpio(q)[0]?.toUpperCase() || ''}${limpio(q).slice(1, 90)}\n\n`); if (k.paso) recibir({ paso: k.paso });
      x = await resolver(t, p, red, k, rec, senal); }
    catch (e) { if (e.name === 'AbortError' || senal.aborted) throw e; di(`No pude con esta parte. ${e.message}`); continue; }
    const cola = /\n\n\*([^*\n]*CC BY-SA 4\.0[^*\n]*)\*\s*$/.exec(x.dicho); if (n > 1 && cola && !x.usoIA) { notas.add(cola[1]); x.dicho = x.dicho.slice(0, cola.index); } if (!x.usoIA) di(n > 1 ? x.dicho.replace(/^#{1,3} /gm, '#### ') : x.dicho);
    for (const f of x.fuentes) if (!S.fuentes.some(g => g.url === f.url)) S.fuentes.push(f); S.imagen ||= x.imagen; if (x.r.reloj) S.r.reloj = x.r.reloj; S.guarda.tema = x.guarda.tema || S.guarda.tema;
    t.mensajes.push({ de: 'tu', texto: p }, { de: 'atlas', texto: x.dicho, tema: x.guarda.tema, mate: x.guarda.mate });
    if (x.guarda.ejercicio) { S.guarda.ejercicio = x.guarda.ejercicio; S.guarda.libro = x.guarda.libro; S.opciones = x.opciones; sobran.unshift(...r.pasos.slice(i + 1)); break; }      // un juego o un quiz espera tu respuesta: lo demas queda para despues
    if (n === 1 || i === n - 1) S.opciones = x.opciones; S.guarda.mate = x.guarda.mate;
  }
  if (notas.size) di('\n\n' + [...notas].map(x => `*${x}*`).join('\n')); if (sobran.length) { const l = sobran.map(x => `«${limpio(x).slice(0, 80)}»`).join(', '); if (S.guarda.ejercicio) di(`\n\n*Cuando termines, pídeme lo que falta: ${l}.*`); else { di(`\n\nHice ${n === 1 ? 'el primero' : `los primeros ${n}`}. Falta: ${l}.`); S.opciones = sobran.slice(0, 4).map(x => ['', x]); } }
  return S;
}
// de lo que respondio el cerebro a un texto listo: con lo que ya sabe, con los sitios de consulta o con la IA
async function resolver(c, texto, red, r, recibir, senal) {
  const corta = () => { if (senal.aborted) throw new DOMException('', 'AbortError'); };
  let dicho = r.texto, fuentes = [], opciones = r.opciones || null, guarda = { ...r }, usoIA = !!r.dicha, imagen = r.imagen || null; const antes = c.mensajes.at(-1);
  if ((IA.lista || red && Nube.puede) && !c.delicado && antes?.de === 'atlas' && FACIL.test(texto.trim())) { r.texto = dicho = undefined; Object.assign(r, { clase: 'facil', completa: texto, sin_red: 1, sistema: r.sistema || 'Eres Atlas. Explicas en español sencillo, de «tú».', tema: antes.tema }); guarda = {}; }
  if (dicho == null) {
    let art = null, mat = '', sueltos = [], nota = '', deNube = null;
    if (r.clase === 'mundo' || r.clase === 'palabra') {
      if (!red) dicho = `Para eso necesito Internet, y la tienes apagada en Atlas. Enciéndela abajo, en **Internet**, y vuelve a preguntar.`;
      else { recibir({ paso: r.clase === 'mundo' ? 'Consultando datos en vivo' : `Buscando «${r.palabra}» en el Wikcionario` });
        try { const x = r.clase === 'mundo' ? await Sitios.mundo(r.completa, senal) : await Sitios.palabra(r, senal); dicho = x ? x.texto + (r.clase === 'palabra' ? '\n\n*Del Wikcionario, licencia CC BY-SA 4.0.*' : '') : `No encontré **${r.palabra}** en el diccionario. Revisa cómo está escrita.`; fuentes = r.clase === 'palabra' ? x ? [{ titulo: 'Wikcionario · ' + x.titulo, url: 'https://es.wiktionary.org/wiki/' + encodeURIComponent(x.titulo) }] : [] : x.fuentes; }
        catch (x) { corta(); dicho = 'No pude consultar ese dato ahora. Revisa tu Internet y prueba otra vez en un momento.'; } corta(); }
    }
    if (dicho == null && ARTICULO[r.clase]) {
      if (!red) dicho = r.leccion || r.sin_ia && r.tarjetas && r.sin_ia || `Para eso leo artículos de Wikipedia, y tienes Internet apagada en Atlas. Enciéndela abajo, en **Internet**, y vuelve a preguntar.`;
      else { const x = await ARTICULO[r.clase](r, senal, t => recibir({ paso: t })); corta(); dicho = x.texto; fuentes = x.fuentes || []; imagen = x.imagen || null; opciones = x.opciones || null; guarda = { tema: r.tema || r.a || '', ejercicio: x.ejercicio, delicado: c.delicado }; return { r, dicho, fuentes, opciones, guarda, usoIA, imagen }; }
    }
    if (dicho == null) {
    if (red && r.consulta && !r.sin_red) { recibir({ paso: `Buscando «${r.consulta}» en Wikipedia` }); try { art = await Wiki.hallar(r.consulta, r.completa, senal, t => recibir({ paso: t }), r.titulo_fijo); } catch (e) { corta(); recibir({ paso: 'No pude llegar a Wikipedia' }); } corta(); if (art) recibir({ paso: 'Leyendo: ' + art.titulo }); }
    if (art?.q && r.dato) try {                      // el dato exacto, de Wikidata; el articulo queda para dar contexto
      recibir({ paso: 'Mirando el dato en Wikidata' }); const h = await Sitios.hecho(r.dato, art, senal, t => recibir({ paso: t })); corta(); nota = h.nota ? h.nota + '\n\n' : '';
      if (h.texto) { const de = art; if (h.sigue && h.sigue !== art.titulo) try { art = await Wiki.leer(h.sigue, senal, t => recibir({ paso: t })) || art; } catch (e) { corta(); }
        const x = await Cerebro.pedir('contar', art.titulo, art.titulo, art.parrafos.slice(0, 2), true); dicho = `${h.texto}\n\n${x.texto.replace(/^\*\*.*?\*\*\s+/, '')}\n\n*El dato es de Wikidata (CC0) y el texto, de Wikipedia (CC BY-SA 4.0).*`;
        imagen = art.imagen; fuentes = [{ titulo: 'Wikidata · ' + de.titulo, url: 'https://www.wikidata.org/wiki/' + de.q }, { titulo: 'Wikipedia · ' + art.titulo, url: art.url }]; }
    } catch (e) { corta(); }
    if (dicho == null) {
    if (art || r.leccion) [mat, sueltos] = await Cerebro.pedir('material', r.completa, art?.titulo || '', art?.parrafos || [], r.leccion || ''); corta();
    if (art) imagen = art.imagen; if (art) fuentes = [{ titulo: 'Wikipedia · ' + art.titulo, url: art.url }];
    // en una crisis responde un texto escrito y revisado, nunca un modelo pequeño; y los datos sueltos no se los inventa
    if (IA.lista && !art && !r.respaldo && (NECESITA[r.clase] || r.clase === 'facil' || r.clase === 'saber') && (r.clase !== 'saber' || r.privado)) {
      usoIA = true; if (!IA.activa) { recibir({ paso: 'Encendiendo la IA' }); await IA.activar(MODELOS[0].clave); corta(); } if (r.clase === 'facil') { mat = antes.texto; r.pedido = `Vuelve a explicar esto con palabras muy sencillas y un ejemplo cotidiano. No agregues cifras, fechas ni nombres que no estén aquí:\n\n${antes.texto.slice(0, 3000)}`; }
      const M = [{ role: 'system', content: r.sistema }, ...(r.clase === 'facil' ? [] : c.mensajes.slice(-6)).map(m => ({ role: m.de === 'tu' ? 'user' : 'assistant', content: m.texto.slice(0, 900) })), { role: 'user', content: r.pedido || await Cerebro.pedir('pedido', r.completa, mat, r.largo || 'normal') }]; dicho = '';
      recibir({ paso: r.clase === 'codigo' ? 'Escribiendo el código' : 'Escribiendo' }); await IA.escribir(M, t => { dicho += t; recibir({ texto: t }); }, senal, { tope: { codigo: 1400, charla: 420, escribir: 900 }[r.clase] || 600, calor: r.clase === 'charla' ? .6 : .3 }); corta(); if (!dicho.trim()) throw Error('La IA no devolvió texto. Prueba de nuevo.');
      const l = await Cerebro.pedir('limpiar', dicho, mat, r.completa, r.largo || 'normal'); if (l.texto !== dicho) { recibir({ quita: dicho, pon: l.texto }); dicho = l.texto; } if (l.quitadas) recibir({ paso: `Quité ${l.quitadas === 1 ? 'una frase' : l.quitadas + ' frases'} con datos sin comprobar` });
      if (r.privado) { const nota = '\n\n*Lo escribió una IA pequeña y puede equivocarse. Si es de salud, legal o de dinero, confírmalo con un profesional.*'; dicho += nota; recibir({ texto: nota }); }
    } else if (r.respaldo || r.sin_ia) dicho = r.respaldo || r.sin_ia;
    else if (red && !art && !r.leccion && !c.delicado && (deNube = await Nube.responder(c, texto, r, antes, recibir, senal))) { corta(); dicho = deNube.texto || deNube.falta; usoIA = !!deNube.texto; opciones = null; }
    else if (art) {
      let x = await Cerebro.pedir('contar', r.completa, art.titulo, art.parrafos.slice(0, 160), r.largo === 'corto');
      if (!x.hallo && r.consulta2) { try { recibir({ paso: `Buscando «${r.consulta2}»` }); const b = await Wiki.hallar(r.consulta2, r.completa, senal, t => recibir({ paso: t })); if (b && b.titulo !== art.titulo) { const y = await Cerebro.pedir('contar', r.completa, b.titulo, b.parrafos.slice(0, 160), r.largo === 'corto'); if (y.hallo) { x = y; art = b; imagen = b.imagen; fuentes = [{ titulo: 'Wikipedia · ' + b.titulo, url: b.url }]; } } } catch (e) { corta(); } }
      dicho = nota + x.texto + '\n\n*Texto de Wikipedia, licencia CC BY-SA 4.0.*';
    }
    else if (r.leccion) dicho = `**${r.titulo[0].toUpperCase() + r.titulo.slice(1)}**\n\n${r.leccion}`;
    else {
      const que = NECESITA[r.clase]; dicho = que ? `${que} todavía no me sale bien.\n\nLo que sí hago aquí mismo: explicar temas, resolver matemáticas paso a paso, buscar en Wikipedia, leer tus fotos y documentos, y ponerte a practicar.` : r.privado ? 'No encontré una lección sobre eso. Como parece algo personal, **no lo busqué en Wikipedia**: así no sale de tu equipo.' : red ? 'No encontré nada claro sobre eso. Prueba con el nombre del tema, por ejemplo «fotosíntesis».' : 'No tengo una lección sobre eso, e Internet está apagada en Atlas. Enciéndela abajo si quieres que lo busque en Wikipedia.';
      if (!opciones?.length) opciones = [['', '¿Qué puedes hacer?'], ['', 'quiz de cultura general'], ['', 'ponme ejercicios de álgebra']]; else if (!que) dicho += '\n\n¿Te refieres a una de estas?';
    }
    }
    if (art) opciones = IA.lista || red && Nube.puede ? [['', 'Explícamelo más fácil']] : null;
    }
    guarda = { tema: art?.titulo || r.tema || '', delicado: c.delicado, imagen, animo: r.animo };
  }
  return { r, dicho, fuentes, opciones, guarda, usoIA, imagen };
}
async function conversar({ id, texto, red, adjunto }, recibir, senal) {
  const c = id ? Chats.abrir(id) : { id: nuevoId(), titulo: '', mensajes: [] }, corta = () => { if (senal.aborted) throw new DOMException('', 'AbortError'); };
  recibir({ id: c.id, lugar: c.mensajes.length }); if (Cerebro.estado !== 'Listo') recibir({ paso: 'Despertando. La primera vez descarga unos 11 MB' });
  let r = !adjunto && !c.delicado && await qrDe(texto) || null;
  if (r) corta();
  else if (adjunto || !c.delicado && c.mensajes.some(m => m.archivo)) r = await Adjuntos.responder(c, texto, adjunto, recibir, senal); corta();
  r ||= await Cerebro.pedir('pensar', texto, contexto(c)); corta(); if (r.tapa) recibir({ tapa: r.tapa }); if (r.paso) recibir({ paso: r.paso });
  const S = r.clase === 'pasos' ? await porPasos(c, texto, red, r, recibir, senal) : await resolver(c, texto, red, r, recibir, senal), { dicho, fuentes, opciones, guarda, usoIA, imagen } = S; corta(); r = S.r; if (r.tapa) recibir({ tapa: r.tapa }); if (r.reloj) recibir({ reloj: r.reloj });
  if (!usoIA) recibir({ texto: dicho }); if (opciones?.length) recibir({ opciones }); if (fuentes.length) recibir({ fuentes }); if (imagen) recibir({ imagen });
  const mio = r.tapa || texto; if (!c.titulo) c.titulo = (mio || adjunto?.nombre || '').replace(/\s+/g, ' ').slice(0, 60); if (r.delicado) c.delicado = 1;
  c.mensajes.push({ de: 'tu', texto: mio, entera: r.entera, adjunto: adjunto ? { nombre: adjunto.nombre, tipo: adjunto.tipo, mini: adjunto.mini, clave: adjunto.clave } : undefined }, { de: 'atlas', texto: dicho, archivo: r.archivo, fuentes, imagen: imagen || undefined, animo: guarda.animo, opciones: opciones || undefined, ejercicio: guarda.ejercicio, mate: guarda.mate, tema: guarda.tema, libro: guarda.libro, delicado: guarda.delicado }); Chats.guardar(c); if (!r.tapa && !adjunto) Cuenta.pregunta(texto, c);
}
// prueba un programa de Python en un hilo que se bota al terminar
function probarPython(cod, sal) {
  return new Promise(ok => { const w = hilo('taller.js'), L = []; let t = setTimeout(() => fin('No pudo arrancar.'), 40000); const fin = x => { clearTimeout(t); w.terminate(); w.suelta(); if (x) L.push(x); sal(L.join('\n') || '(no imprimió nada)'); ok(); };
    sal('Abriendo Python…'); w.onmessage = ({ data: d }) => { if (d.t != null) { L.push(d.t); sal(L.join('\n')); } if (d.empieza) { clearTimeout(t); t = setTimeout(() => fin('(detenido: tardó más de 10 segundos)'), 10000); sal('Ejecutando…'); } if (d.fin) fin(); }; w.onerror = () => fin('Tu navegador no dejó abrir Python.'); w.postMessage({ codigo: cod }); });
}
function borrarTodo() { Cerebro.w?.terminate(); Chats.vivos.clear(); for (const k of guardado.claves()) { try { localStorage.removeItem(k); } catch (e) { /* nada */ } } }
Cerebro.encender();
