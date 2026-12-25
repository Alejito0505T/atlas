// La voz propia de Atlas, en su propio hilo: convierte el texto en audio con el procesador, sin enviar nada. Es para computadores: en un celular tardaría demasiado.
// El motor es Supertonic 3, de Supertone (pesos con licencia OpenRAIL-M). Las voces son sintéticas: no son de una persona ni imitan a nadie.
const AQUI = new URL('./habla/', import.meta.url).href, TASA = 44100, TROZO = 3072, CANALES = 144;
const INDICE = {" ":2,"!":3,"\"":4,"$":5,"%":6,"&":7,"'":8,"(":9,")":10,"*":11,"+":12,",":13,"-":14,".":15,"/":16,"0":17,"1":18,"2":19,"3":20,"4":21,"5":22,"6":23,"7":24,"8":25,"9":26,":":27,";":28,"<":29,"=":30,">":31,"?":32,"A":33,"B":34,"C":35,"D":36,"E":37,"F":38,"G":39,"H":40,"I":41,"J":42,"K":43,"L":44,"M":45,"N":46,"O":47,"P":48,"Q":49,"R":50,"S":51,"T":52,"U":53,"V":54,"W":55,"X":56,"Y":57,"Z":58,"^":59,"a":60,"b":61,"c":62,"d":63,"e":64,"f":65,"g":66,"h":67,"i":68,"j":69,"k":70,"l":71,"m":72,"n":73,"o":74,"p":75,"q":76,"r":77,"s":78,"t":79,"u":80,"v":81,"w":82,"x":83,"y":84,"z":85,"{":86,"}":87,"~":88,"\u0301":146,"\u0303":148,"\u0308":152,"\u0300":145,"\u0302":147,"\u00bf":111,"\u00a1":98};

// ---------- números, signos y siglas en palabras ----------
const UNI = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' ');
const DEC = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'], CEN = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
const corto = s => s.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un');      // «un millón», «veintiún mil», «treinta y un pesos»
const mil = n => n < 30 ? UNI[n] : n < 100 ? DEC[n / 10 | 0] + (n % 10 ? ' y ' + UNI[n % 10] : '') : n === 100 ? 'cien' : CEN[n / 100 | 0] + (n % 100 ? ' ' + mil(n % 100) : '');
export function numero(t) {
  if (t.length > 18 || /^0\d/.test(t)) return [...t].map(d => UNI[d]).join(' ');
  if (t.length > 6) { const i = t.length - 6 - (t.length > 12 ? 6 : 0), a = t.slice(0, i), b = t.slice(i), nombre = t.length > 12 ? ['un billón', 'billones'] : ['un millón', 'millones']; return (a === '1' ? nombre[0] : corto(numero(a)) + ' ' + nombre[1]) + (/^0+$/.test(b) ? '' : ' ' + numero(b)); }
  const n = +t; if (n < 1000) return mil(n); const a = n / 1000 | 0, b = n % 1000; return (a === 1 ? 'mil' : corto(mil(a)) + ' mil') + (b ? ' ' + mil(b) : '');
}
const cifra = t => { const [e, d] = t.replace(/\.(?=\d{3}(?!\d))/g, '').split(/[.,]/); return numero(e) + (d ? ' coma ' + (d.length < 3 && d[0] !== '0' ? numero(d) : [...d.slice(0, 8)].map(x => UNI[x]).join(' ')) : ''); };
const LETRA = { a: 'a', b: 'be', c: 'ce', d: 'de', e: 'e', f: 'efe', g: 'ge', h: 'hache', i: 'i', j: 'jota', k: 'ka', l: 'ele', m: 'eme', n: 'ene', ñ: 'eñe', o: 'o', p: 'pe', q: 'cu', r: 'erre', s: 'ese', t: 'te', u: 'u', v: 'uve', w: 'doble uve', x: 'equis', y: 'ye', z: 'zeta' };
const MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const MEDIDA = { km: 'kilómetro', m: 'metro', cm: 'centímetro', mm: 'milímetro', kg: 'kilogramo', g: 'gramo', mg: 'miligramo', l: 'litro', ml: 'mililitro', h: 'hora', min: 'minuto', s: 'segundo', ms: 'milisegundo', hz: 'hercio', w: 'vatio', kw: 'kilovatio', j: 'julio', n: 'newton', v: 'voltio', gb: 'gigabyte', mb: 'megabyte', kb: 'kilobyte', tb: 'terabyte', ha: 'hectárea' };
const plural = p => /[aeiou]$/.test(p) ? p + 's' : p === 'newton' ? 'newtons' : p + 'es', FEM = /^(?:horas?|hectáreas?)$/;
const fem = s => s.replace(/uno$/, 'una').replace(/cientos/g, 'cientas').replace(/quinientos/g, 'quinientas');
const ABREV = [[/\bEE\.? ?UU\.?/g, 'Estados Unidos'], [/\bp\. ?ej\./gi, 'por ejemplo'], [/\betc\.?(?=\s|$|[,;)])/gi, 'etcétera'], [/\bDr\./g, 'doctor'], [/\bDra\./g, 'doctora'], [/\bSr\./g, 'señor'], [/\bSra\./g, 'señora'], [/\ba\. ?C\./g, 'antes de Cristo'], [/\bd\. ?C\./g, 'después de Cristo'], [/\bvs\.?(?=\s)/gi, 'contra'], [/\bn\.?[º°](?=\s?\d)/gi, 'número'], [/\bpág\./gi, 'página'], [/\baprox\./gi, 'aproximadamente'], [/\ba\. ?m\./gi, 'de la mañana'], [/\bp\. ?m\./gi, 'de la tarde']];
const ROMANO = /\b(siglos?|cap[ií]tulo|tomo|Luis|Felipe|Carlos|Enrique|Juan|Pablo|Benedicto|Guerra Mundial|Fernando|Alfonso|Napole[oó]n)\s+([IVXL]+)\b/g, deRomano = r => { const V = { I: 1, V: 5, X: 10, L: 50 }; let n = 0; [...r].forEach((x, i) => n += V[x] < (V[r[i + 1]] || 0) ? -V[x] : V[x]); return n; };
const N = String.raw`\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?`, re = (p, f = 'g') => new RegExp(p.replaceAll('#', `(${N})`), f);
export function palabras(t) {
  t = ' ' + t.normalize('NFC') + ' '; for (const [a, b] of ABREV) t = t.replace(a, b);
  t = t.replace(ROMANO, (_, a, r) => a + ' ' + numero(String(deRomano(r))));
  t = t.replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g, (m, d, k, a) => MES[k - 1] ? `${numero(d)} de ${MES[k - 1]} de ${numero(a)}` : m);
  t = t.replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g, (_, h, m) => fem(numero(h)) + (+m ? ' y ' + numero(m) : ' en punto'));
  t = t.replace(re(String.raw`(?:US ?\$|USD) ?#`), (_, n) => corto(cifra(n)) + ' dólares').replace(re(String.raw`(?:COP ?)?\$ ?#(\s(?:mil|millones|billones))?`), (_, n, k) => k ? cifra(n) + k + ' de pesos' : corto(cifra(n)) + ' pesos').replace(re('€ ?#|# ?€'), (_, a, b) => corto(cifra(a || b)) + ' euros');
  t = t.replace(/(\d)\s+[−-]\s+(?=\d)/g, '$1 menos ').replace(/(\d)[–-](?=\d)/g, '$1 a ').replace(/(^|[\s(=])[-−](?=\d)/g, '$1menos ').replace(/(?<![\d\/])([1-9])\/([2-9]|10)(?![\d\/])/g, (_, a, b) => (a === '1' ? 'un' : UNI[a]) + ' ' + ['', '', 'medio', 'tercio', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo'][b] + (a === '1' ? '' : 's')).replace(re('# ?%'), (_, n) => cifra(n) + ' por ciento').replace(re('# ?° ?C\\b'), (_, n) => corto(cifra(n)) + ' grados Celsius').replace(re('# ?°'), (_, n) => corto(cifra(n)) + ' grados');
  t = t.replace(re(String.raw`# ?(km\/h|m\/s[²2]|m\/s|km²|km2|m²|m2|m³|m3|[kKcCmMgG]?[mglLwWbB]|min|ms|Hz|h|s|J|N|V|TB|ha)(?![\wáéíóúñ/²³])`), (m, n, u) => {
    const uno = n === '1', C = { 'km/h': ['kilómetro por hora', 'kilómetros por hora'], 'm/s': ['metro por segundo', 'metros por segundo'], 'm/s²': ['metro por segundo al cuadrado', 'metros por segundo al cuadrado'], 'km²': ['kilómetro cuadrado', 'kilómetros cuadrados'], 'm²': ['metro cuadrado', 'metros cuadrados'], 'm³': ['metro cúbico', 'metros cúbicos'] }[u.replace('2', '²').replace('3', '³')], b = MEDIDA[u.toLowerCase()];
    if (!C && !b) return m; const p = C ? C[uno ? 0 : 1] : uno ? b : plural(b); return (FEM.test(p) ? fem(cifra(n)) : corto(cifra(n))) + ' ' + p; });
  t = t.replace(/\b(\d+)(?:º|\.º|o\b)/g, (_, n) => ['', 'primero', 'segundo', 'tercero', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo'][n] || numero(n)).replace(/\b(\d+)(?:ª|\.ª|a\b)/g, (_, n) => ['', 'primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava', 'novena', 'décima'][n] || numero(n));
  t = t.replace(re('#(?=\\s+(?:pesos?|años?|días?|meses|minutos|segundos|kilómetros|metros|grados|puntos|millones|mil|euros|dólares|litros|gramos|kilos)\\b)'), (_, n) => corto(cifra(n))).replace(re('#(?=\\s+(?:horas?|personas?|semanas?|vez|veces|preguntas?|páginas?|palabras?|letras?|lunas?|casas?|tazas?|cucharadas?|mujeres|niñas?|monedas?|partes?|cosas?)\\b)'), (_, n) => fem(cifra(n))).replace(re('#'), (_, n) => ' ' + cifra(n) + ' ');
  t = t.replace(/[=]/g, ' igual a ').replace(/\s\+\s?/g, ' más ').replace(/\s[−-]\s(?=\S)/g, ', ').replace(/[×·]/g, ' por ').replace(/÷/g, ' entre ').replace(/&/g, ' y ').replace(/@/g, ' arroba ').replace(/½/g, ' un medio ').replace(/²/g, ' al cuadrado ').replace(/³/g, ' al cubo ').replace(/π/g, ' pi ').replace(/√/g, ' raíz de ').replace(/≈/g, ' aproximadamente ').replace(/[→⇒]/g, ', ').replace(/%/g, ' por ciento ');
  // siglas: las que se pueden leer se leen («ONU»), las demas se deletrean («ADN»)
  return t.replace(/(?<![\wáéíóúñ])[A-ZÑ]{2,6}(?![\wáéíóúñ])/g, s => { const x = s.toLowerCase(); return /^(?:[bcdfgjklmnpqrstvz]?[aeiou])+[lnrsdz]?$/.test(x) && x.length > 2 && !/^(ia|eeuu)$/.test(x) ? x : [...x].map(c => LETRA[c]).join(' '); }).replace(/(?<![\wáéíóúñü])[b-df-hj-np-tv-xzB-DF-HJ-NP-TV-XZ](?![\wáéíóúñü])/g, c => LETRA[c.toLowerCase()]).replace(/\s+/g, ' ').trim();
}

// ---------- de palabras a audio ----------
let ort, R, voces; const trae = async n => { const r = await fetch(AQUI + n); if (!r.ok) throw Error('network'); return r; };
async function abrir() {
  ort = await import(AQUI + 'ort.mjs'); const w = ort.env.wasm; w.numThreads = 1; w.wasmPaths = { mjs: AQUI + 'cargador.mjs' }; w.wasmBinary = await new Response((await trae('ort.wasm.gz')).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  voces = new Float32Array(await (await trae('voces.bin')).arrayBuffer()); R = {};
  for (const n of ['duracion.onnx', 'texto.onnx.gz', 'onda.onnx.gz', 'sonido.onnx.gz']) { const r = await trae(n), b = new Uint8Array(await (n.endsWith('gz') ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))) : r).arrayBuffer()); R[n.split('.')[0]] = await ort.InferenceSession.create(b, { executionProviders: ['wasm'] }); }
}
export const letras = t => { t = palabras(t).replace(/[«»“”"()[\]{}*_~|\\/<>]/g, ' ').replace(/[–—]/g, ', ').replace(/…/g, '.').normalize('NFKD').replace(/\s+([,.!?;:])/g, '$1').replace(/\s+/g, ' ').trim(); if (!/[.!?;:,]$/.test(t)) t += '.'; return [...`<es>${t}</es>`].map(c => INDICE[c]).filter(x => x != null); };
async function hablar(t, cual, pasos, vel) {
  const ids = letras(t), n = ids.length, T = (d, f, k = 'float32') => new ort.Tensor(k, d, f), base = cual * 12928, ttl = T(voces.slice(base, base + 12800), [1, 50, 256]), dp = T(voces.slice(base + 12800, base + 12928), [1, 8, 16]);
  const text_ids = T(BigInt64Array.from(ids, BigInt), [1, n], 'int64'), text_mask = T(new Float32Array(n).fill(1), [1, 1, n]);
  const seg = Math.min(30, (await R.duracion.run({ text_ids, style_dp: dp, text_mask })).duration.data[0] / vel), m = Math.max(1, Math.ceil(seg * TASA / TROZO)), text_emb = (await R.texto.run({ text_ids, style_ttl: ttl, text_mask })).text_emb;
  const x = new Float32Array(CANALES * m); for (let i = 0; i < x.length; i++) x[i] = Math.sqrt(-2 * Math.log(Math.max(1e-4, Math.random()))) * Math.cos(2 * Math.PI * Math.random());
  let z = T(x, [1, CANALES, m]); const latent_mask = T(new Float32Array(m).fill(1), [1, 1, m]);
  for (let i = 0; i < pasos; i++) z = (await R.sonido.run({ noisy_latent: z, text_emb, style_ttl: ttl, latent_mask, text_mask, current_step: T(Float32Array.of(i), [1]), total_step: T(Float32Array.of(pasos), [1]) })).denoised_latent;
  return (await R.onda.run({ latent: T(z.data, [1, CANALES, m]) })).wav_tts.data.slice(0, seg * TASA | 0);
}
let turno = 0, fila = Promise.resolve();
globalThis.onmessage = ({ data: d }) => {
  if (d.callar) { turno = d.callar; return; }
  fila = fila.then(async () => {
    try {
      if (d.abrir) { await abrir(); return postMessage({ listo: 1 }); }
      if (d.turno < turno) return; const t0 = performance.now(), a = await hablar(d.texto, d.voz, d.pasos, .92); postMessage({ turno: d.turno, audio: a, tardo: (performance.now() - t0) / 1000 }, [a.buffer]);
    } catch (e) { console.error(e); postMessage({ error: /network|fetch|import/i.test(e.message) ? 'red' : 'no', turno: d.turno }); }
  });
};
