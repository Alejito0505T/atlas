// Lee imagenes y PDF dentro del navegador, en su propio hilo: nada se envia. Reconoce letras (Tesseract), codigos QR (jsQR) y el texto de un PDF (PDF.js).
const AQUI = new URL('./lector/', import.meta.url).href;
const gz = async (f, tipo) => { const r = await fetch(AQUI + f); if (!r.ok) throw Error('network'); return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); };
let ocr = null;
async function letras() {
  if (ocr) return ocr; postMessage({ paso: 'Preparando el lector (la primera vez descarga 3 MB)' });
  const [{ default: Nucleo }, wasmBinary, idioma] = await Promise.all([import(AQUI + 'letras.mjs'), gz('letras.wasm.gz'), gz('espanol.gz')]);
  const M = await Nucleo({ wasmBinary, print() {}, printErr() {} }); M.FS.writeFile('./spa.traineddata', idioma); const api = new M.TessBaseAPI(); if (api.Init(null, 'spa', 1) === -1) throw Error('El lector no arrancó'); return ocr = { M, api };
}
const sinMarcas = t => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
// a una medida comoda para leer, en grises, con contraste, y siempre letra oscura sobre fondo claro
function preparar(b, lado) {
  const e = Math.min(lado / Math.max(b.width, b.height), 3), W = Math.max(1, Math.round(b.width * e)), H = Math.max(1, Math.round(b.height * e)), c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, W, H); return [c, x, x.getImageData(0, 0, W, H)];
}
async function leerLetras(b) {
  const { M, api } = await letras(), [c, x, d] = preparar(b, 2200), p = d.data, h = new Uint32Array(256); postMessage({ paso: 'Leyendo las letras' });
  for (let i = 0; i < p.length; i += 4) { const g = (p[i] * 77 + p[i + 1] * 151 + p[i + 2] * 28) >> 8; p[i] = g; h[g]++; }
  const n = p.length / 4, corte = f => { let s = 0; for (let g = 0; g < 256; g++) { s += h[g]; if (s >= n * f) return g; } return 255; }, bajo = corte(.02), alto = Math.max(bajo + 20, corte(.98)), voltea = corte(.5) < 110;
  for (let i = 0; i < p.length; i += 4) { let g = Math.max(0, Math.min(255, (p[i] - bajo) * 255 / (alto - bajo))); if (voltea) g = 255 - g; p[i] = p[i + 1] = p[i + 2] = g; }
  x.putImageData(d, 0, 0); M.FS.writeFile('/input', new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer()));
  const lee = modo => { api.SetVariable('tessedit_pageseg_mode', String(modo)); api.SetVariable('preserve_interword_spaces', '1'); api.SetVariable('hocr_char_boxes', '0'); if (api.SetImageFile(1, 0) === 1) throw Error('No pude abrir esa imagen'); api.Recognize(null); const h = api.GetHOCRText(0), malos = []; for (const m of h.matchAll(/<span class='ocr_(?:line|header|caption|textfloat)'[\s\S]*?(?=<span class='ocr_(?:line|header|caption|textfloat)'|<\/p>)/g)) { const k = [...m[0].matchAll(/x_wconf (\d+)/g)].map(z => +z[1]); if (k.length && k.reduce((a, b) => a + b) / k.length < 42 && !esCuenta(sinMarcas(m[0].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim())) malos.push(sinMarcas(m[0].replace(/<[^>]+>/g, ' ')).replace(/\s/g, '')); }
    return { texto: api.GetUTF8Text().split('\n').filter(z => { const i = malos.indexOf(z.replace(/\s/g, '')); if (i < 0 || !z.trim()) return true; malos.splice(i, 1); return false; }).join('\n'), seguro: api.MeanTextConf() }; };
  let modo = 3, r = lee(3); if (r.seguro < 60 || r.texto.trim().length < 6) { const s = lee(11); if (s.seguro > r.seguro + 5 || r.texto.trim().length < 6 && s.seguro > 50) { r = s; modo = 11; } }
  if (r.texto.split('\n').some(esCuenta)) try { if (modo === 3 && !api.GetHOCRText) return r; if (modo === 3) lee(3); r.texto = await repasarCuentas(M, api.GetHOCRText(0), x, c, r.texto); } catch (e) { console.warn(e); } return r;
}
// Un renglon de matematicas se lee dos veces. El lector de español confunde los exponentes, asi que se buscan por su forma (chicos y arriba), se leen aparte y se ponen en su sitio con ^.
const esCuenta = t => /\d/.test(t) && /[=+×÷*\/^<>-]/.test(t) && !/[a-záéíóúñ]{4,}/i.test(t) && t.trim().length > 2 && t.length < 90;
async function repasarCuentas(M, hocr, x, lienzo, texto) {
  const L = [...hocr.matchAll(/<span class='ocr_line'[^>]*?bbox (\d+) (\d+) (\d+) (\d+)[\s\S]*?(?=<span class='ocr_line'|<\/p>)/g)].map(m => ({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], t: sinMarcas(m[0].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() })).filter(l => esCuenta(l.t)).slice(0, 25); if (!L.length) return texto;
  postMessage({ paso: 'Repasando las cuentas' }); M.FS.writeFile('./eng.traineddata', await gz('cuentas.gz')); const api = new M.TessBaseAPI(); if (api.Init(null, 'eng', 1) === -1) return texto;
  const leer = async (c, modo, solo) => { api.SetVariable('tessedit_pageseg_mode', String(modo)); api.SetVariable('tessedit_char_whitelist', solo); api.SetVariable('hocr_char_boxes', '1'); M.FS.writeFile('/r', new Uint8Array(await (await c.convertToBlob({ type: 'image/png' })).arrayBuffer())); M.FS.writeFile('/input', M.FS.readFile('/r')); api.SetImageFile(1, 0); api.Recognize(null); return [...api.GetHOCRText(0).matchAll(/x_bboxes (\d+) \d+ (\d+) \d+; x_conf ([\d.]+)'>([^<]*)</g)].map(m => ({ a: +m[1], b: +m[2], c: +m[3], t: sinMarcas(m[4]) })); };
  const listo = [];
  for (const l of L) {
    const m = 14, X = Math.max(0, l.x0 - m), Y = Math.max(0, l.y0 - m), W = Math.min(lienzo.width, l.x1 + m) - X, H = Math.min(lienzo.height, l.y1 + m) - Y; if (W < 20 || H < 12 || W * H > 1.5e6) continue;
    const d = x.getImageData(X, Y, W, H), p = d.data, v = new Uint8Array(W * H), P = [];
    for (let s = 0; s < v.length; s++) if (!v[s] && p[s * 4] < 135) { const q = [s], g = { x0: W, x1: 0, y0: H, y1: 0, n: 0, px: [] }; v[s] = 1; while (q.length) { const k = q.pop(), i = k % W, j = (k - i) / W; g.n++; g.px.push(k); if (i < g.x0) g.x0 = i; if (i > g.x1) g.x1 = i; if (j < g.y0) g.y0 = j; if (j > g.y1) g.y1 = j; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const I = i + a, J = j + b, K = J * W + I; if (I >= 0 && J >= 0 && I < W && J < H && !v[K] && p[K * 4] < 135) { v[K] = 1; q.push(K); } } } if (g.n > 6) P.push(g); }
    const alto = g => g.y1 - g.y0 + 1, T = P.map(alto).sort((a, b) => b - a), G = T[Math.floor(T.length * .2)] || 1, B = P.filter(g => alto(g) > G * .8 && alto(g) < G * 1.25).map(g => g.y1).sort((a, b) => a - b), base = B[Math.floor(B.length / 2)] ?? H, techo = base - G;
    // un «+» tiene los brazos en el centro; una «÷», un punto arriba y otro abajo de la raya
    const esMas = g => { const w = g.x1 - g.x0 + 1, h = alto(g), F = new Set(), C = new Set(); for (const s of g.px) { const i = (s % W - g.x0) / w, j = ((s - s % W) / W - g.y0) / h; if (i > .36 && i < .64) F.add(Math.floor(j * 12)); if (j > .36 && j < .64) C.add(Math.floor(i * 12)); } return w / h > .75 && w / h < 1.35 && F.size > 10 && C.size > 10 && g.px.filter(s => { const i = (s % W - g.x0) / w, j = ((s - s % W) / W - g.y0) / h; return (i < .3 || i > .7) && (j < .3 || j > .7); }).length < g.n * .06; };
    const punto = (r, si) => P.some(g => alto(g) < G * .3 && g.x1 - g.x0 < G * .3 && Math.abs(g.x0 + g.x1 - r.x0 - r.x1) < G * .25 && (si ? g.y1 < r.y0 && r.y0 - g.y1 < G * .4 : g.y0 > r.y1 && g.y0 - r.y1 < G * .4)), raya = P.filter(r => alto(r) < G * .22 && r.x1 - r.x0 > G * .35 && punto(r, 1) && punto(r, 0));
    const E = []; for (const g of P.sort((a, b) => a.x0 - b.x0)) if (alto(g) > G * .34 && alto(g) < G * .82 && base - g.y1 > G * .32 && g.y0 < techo + G * .3 && g.x1 - g.x0 > G * .1 && g.x1 - g.x0 < G * .75 && !esMas(g) && P.some(o => o !== g && o.x1 <= g.x0 + 3 && g.x0 - o.x1 < G * .45 && (base - o.y1 < G * .3 || E.includes(o)))) E.push(g);
    const exp = []; for (const g of E) { const w = g.x1 - g.x0 + 1, h = alto(g), k = 60 / h, c = new OffscreenCanvas(Math.round(w * k) + 60, 120), z = c.getContext('2d'); z.fillStyle = '#fff'; z.fillRect(0, 0, c.width, 120); const o = new OffscreenCanvas(w, h), oz = o.getContext('2d'), od = oz.createImageData(w, h); od.data.fill(255); for (const s of g.px) { const i = s % W - g.x0, j = (s - s % W) / W - g.y0, e = (j * w + i) * 4; od.data[e] = od.data[e + 1] = od.data[e + 2] = p[s * 4]; } oz.putImageData(od, 0, 0); z.imageSmoothingQuality = 'high'; z.drawImage(o, 30, 30, w * k, 60); const r = await leer(c, 10, '0123456789n'), t = r.map(q => q.t).join(''); exp.push({ x: g.x0, t: /^[1-9n]$/.test(t) ? t : '', g }); }
    for (const e of exp) if (e.t) for (const s of e.g.px) for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) { const k = (s + a * W + b) * 4; if (k >= 0 && k < p.length) p[k] = p[k + 1] = p[k + 2] = 255; }
    const c = new OffscreenCanvas(W, H); c.getContext('2d').putImageData(d, 0, 0); const V = await leer(c, 7, ''); let R = [];
    for (const q of V) {                            // dos letras no pueden salir de la misma mancha: se queda la mas segura
      const u = P.filter(g => !exp.some(e => e.t && e.g === g)).map(g => [Math.abs(g.x0 + g.x1 - q.a - q.b) / 2, g]).sort((a, b) => a[0] - b[0])[0]; if (q.t !== '=' && raya.some(r => Math.abs(r.x0 + r.x1 - q.a - q.b) < G * .5)) q.t = '÷'; q.g = u && u[0] < G * .4 && u[1].x1 - u[1].x0 < G * 1.15 ? u[1] : null;
      const o = q.g && R.find(r => r.g === q.g); if (!o) R.push(q); else if (q.c > o.c) R[R.indexOf(o)] = q;
    } if (!R.length) continue;
    R = R.filter(q => q.g || !R.some(o => o !== q && o.g && (Math.min(o.b, q.b) - Math.max(o.a, q.a)) > (q.b - q.a) * .5)).sort((a, b) => (a.g?.x0 ?? a.a) - (b.g?.x0 ?? b.a));
    let s = ''; R.forEach((q, i) => { const o = R[i - 1]; if (o && (q.g?.x0 ?? q.a) - (o.g?.x1 ?? o.b) > G * .28) s += ' '; s += q.t; for (const e of exp) if (e.t && !e.ya && e.x > (q.a + (q.g?.x1 ?? q.b)) / 2 && (!R[i + 1] || e.x < (R[i + 1].a + R[i + 1].b) / 2)) { s += (e.junto = s.endsWith('^' + (exp[exp.indexOf(e) - 1]?.t || '#'))) ? e.t : '^' + e.t; e.ya = 1; } }); listo.push([l.t, s]);
  }
  api.End(); const pega = t => t.replace(/\s/g, ''); return texto.split('\n').map(t => { const i = listo.findIndex(([v]) => pega(v) === pega(t)); return i < 0 ? t : listo.splice(i, 1)[0][1]; }).join('\n');
}
async function leerQR(b) {
  const { default: j } = await import(AQUI + 'qr.mjs'), leer = typeof j === 'function' ? j : j.default;
  for (const lado of [900, 1600, 500]) { const [, , d] = preparar(b, lado), r = leer(d.data, d.width, d.height, { inversionAttempts: 'attemptBoth' }); if (r?.data) return r.data.slice(0, 3000); } return '';
}
async function imagen(blob) {
  const b = await createImageBitmap(blob).catch(() => { throw Error('Ese formato de imagen no se pudo abrir. Prueba con JPG o PNG.'); }); if (b.width * b.height > 6e7) throw Error('Esa imagen es demasiado grande.');
  const qr = await leerQR(b).catch(() => ''), r = await leerLetras(b); return { qr, texto: r.texto.slice(0, 20000), seguro: r.seguro, ancho: b.width, alto: b.height };
}
async function pdf(datos) {
  postMessage({ paso: 'Abriendo el PDF' }); globalThis.pdfjsWorker = await import(AQUI + 'pdf.hilo.mjs'); const P = await import(AQUI + 'pdf.mjs');
  let doc; try { doc = await P.getDocument({ data: datos, isEvalSupported: false, useSystemFonts: false, disableFontFace: true, useWasm: false, stopAtErrors: false, verbosity: 0 }).promise; } catch (e) { throw Error(/password/i.test(e.name + e.message) ? 'Ese PDF tiene contraseña. Ábrelo, guarda una copia sin clave y pásame esa.' : 'No pude abrir ese PDF. Puede estar dañado.'); }
  const T = []; let largo = 0; const N = Math.min(doc.numPages, 400);
  for (let i = 1; i <= N && largo < 6e5; i++) { if (i % 10 === 0) postMessage({ paso: `Leyendo la página ${i} de ${doc.numPages}` }); const c = await (await doc.getPage(i)).getTextContent(); let s = '', y = null, alto = 10; for (const t of c.items) { if (t.str == null) continue; const v = t.transform[5]; if (y != null && (Math.abs(v - y) > alto * 1.7 || Math.abs(v - y) > 2 && t.str && t.height && Math.abs(t.height - alto) > alto * .2)) s += '\n\n'; else if (y != null && Math.abs(v - y) > 2 && !s.endsWith('\n')) s += '\n'; s += t.str; if (t.str) { y = v; alto = t.height || alto; } if (t.hasEOL && !s.endsWith('\n')) s += '\n'; } s = s.replace(/-\n(?=[a-záéíóúñ])/g, '').replace(/([^\n])\n(?=[^\n])/g, '$1 ').replace(/ {2,}/g, ' ').trim(); largo += s.length; T.push(s); }
  return { paginas: T, total: doc.numPages };
}
onmessage = async ({ data: d }) => { try { postMessage({ fin: d.pdf ? await pdf(new Uint8Array(await d.pdf.arrayBuffer())) : await imagen(d.imagen) }); } catch (e) { console.error(e); postMessage({ error: /network|fetch|import/i.test(e.message) ? 'No pude descargar el lector. Revisa tu Internet: la primera vez lo necesita.' : e.message.slice(0, 200) }); } };
