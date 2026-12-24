// El relieve de Atlas: una carta nautica que se dibuja sola. Curvas de nivel, sondas y tierra.
// Se pinta con el procesador (willReadFrequently) para no quitarle tarjeta de video al modelo,
// y solo trabaja mientras algo se mueve: quieto no cuesta nada.
const Relieve = (() => {
  const quieto = { get matches() { return document.documentElement.classList.contains('quieto'); } };
  const oscuro = () => { const t = document.documentElement.dataset.tema; return t ? t === 'oscuro' : matchMedia('(prefers-color-scheme: dark)').matches; };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // de lo mas hondo a lo mas alto
  const CARTA = {
    claro: { fondo: ['#f8fbfd', '#e9f3f8', '#d6e8f2', '#bcd9e8', '#f3e1ae', '#ead08a'], curva: '#8db4c9', costa: '#6b5621', sonda: '#5b7d92' },
    oscuro: { fondo: ['#0d1b29', '#102436', '#153046', '#1b3f59', '#4b4020', '#5f5229'], curva: '#2f5b78', costa: '#c9ae62', sonda: '#6f93aa' }
  };
  const TONOS = { mar: 205, bosque: 160, noche: 225, ladrillo: 18, ciruela: 300, sol: 45, '': 200 };
  const hsl = (h, s, l) => { s /= 100; l /= 100; const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return '#' + [0, 8, 4].map(n => f(n).toString(16).padStart(2, '0')).join(''); };
  const NIVELES = [-40, -30, -20, -10, -5, 0, 10, 20, 30, 40, 50];

  const azar = semilla => (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(semilla, 1442695041) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
  function ruido(semilla) {
    const r = azar(semilla), s = t => t * t * (3 - 2 * t);
    return (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = s(x - a), v = s(y - b); return (r(a, b) * (1 - u) + r(a + 1, b) * u) * (1 - v) + (r(a, b + 1) * (1 - u) + r(a + 1, b + 1) * u) * v; };
  }

  // altura(x, y) en metros: positiva es tierra
  function pintar(ctx, w, h, altura, color, { celda = 18, sondas = 0, semilla = 1, dpr = 1, grueso = 1, libres = [] } = {}) {
    const cols = Math.ceil(w / celda) + 1, fils = Math.ceil(h / celda) + 1, m = new Float32Array(cols * fils);
    for (let j = 0; j < fils; j++) for (let i = 0; i < cols; i++) m[j * cols + i] = altura(i * celda, j * celda);
    // un pico de un solo punto dejaria una mota: se recorta a la altura de sus vecinos
    for (let j = 1; j < fils - 1; j++) for (let i = 1; i < cols - 1; i++) { const k = j * cols + i, a = m[k - 1], b = m[k + 1], c = m[k - cols], d = m[k + cols]; m[k] = Math.max(Math.min(a, b, c, d), Math.min(Math.max(a, b, c, d), m[k])); }
    // tintas por profundidad, a un tercio de resolucion
    const paso = 3, a = Math.ceil(w / paso), b = Math.ceil(h / paso), img = new ImageData(a, b), d = img.data, tinta = color.fondo.map(rgb);
    for (let y = 0; y < b; y++) {
      const fy = y * paso / celda, j = Math.min(fils - 2, fy | 0), v = fy - j;
      for (let x = 0; x < a; x++) {
        const fx = x * paso / celda, i = Math.min(cols - 2, fx | 0), u = fx - i, k = j * cols + i;
        const z = (m[k] * (1 - u) + m[k + 1] * u) * (1 - v) + (m[k + cols] * (1 - u) + m[k + cols + 1] * u) * v;
        const c = tinta[z < -20 ? 0 : z < -10 ? 1 : z < -5 ? 2 : z < 0 ? 3 : z < 20 ? 4 : 5], p = (y * a + x) * 4;
        d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255;
      }
    }
    pintar.aux ||= document.createElement('canvas');
    const aux = pintar.aux; aux.width = a; aux.height = b; aux.getContext('2d', { willReadFrequently: true }).putImageData(img, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(aux, 0, 0, a * paso, b * paso);
    // curvas de nivel (cuadrados que marchan)
    for (const n of NIVELES) {
      ctx.beginPath();
      for (let j = 0; j < fils - 1; j++) for (let i = 0; i < cols - 1; i++) {
        const k = j * cols + i, A = m[k], B = m[k + 1], C = m[k + cols + 1], D = m[k + cols], t = (A > n) | (B > n) << 1 | (C > n) << 2 | (D > n) << 3;
        if (!t || t === 15) continue;
        const x = i * celda, y = j * celda, ar = [x + (n - A) / (B - A) * celda, y], de = [x + celda, y + (n - B) / (C - B) * celda], ab = [x + (n - D) / (C - D) * celda, y + celda], iz = [x, y + (n - A) / (D - A) * celda];
        const une = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
        if (t === 1 || t === 14) une(iz, ar); else if (t === 2 || t === 13) une(ar, de); else if (t === 4 || t === 11) une(de, ab); else if (t === 8 || t === 7) une(ab, iz);
        else if (t === 3 || t === 12) une(iz, de); else if (t === 6 || t === 9) une(ar, ab); else { une(iz, ar); une(de, ab); }
      }
      ctx.strokeStyle = n >= 0 ? color.costa : color.curva; ctx.globalAlpha = n > 0 ? 0.45 : 1; ctx.lineWidth = (n === 0 ? 1.7 : n % 20 === 0 ? 1.2 : 0.8) * grueso; ctx.lineCap = 'round'; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (!sondas) return;
    // sondas: la profundidad en metros, en cursiva como manda la costumbre de las cartas
    const r = azar(semilla + 7); ctx.fillStyle = color.sonda; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let j = 0; j * sondas < h; j++) for (let i = 0; i * sondas < w; i++) {
      const x = (i + 0.2 + r(i, j) * 0.7) * sondas, y = (j + 0.2 + r(j + 50, i) * 0.7) * sondas, z = altura(x, y);
      if (r(i + 9, j + 3) < 0.35 || Math.abs(z) < 2.5 || libres.some(q => x > q[0] && x < q[2] && y > q[1] && y < q[3])) continue;
      ctx.font = z < 0 ? 'italic 500 12px Archivo, sans-serif' : '600 12px Archivo, sans-serif'; ctx.fillStyle = z < 0 ? color.sonda : color.costa;
      ctx.fillText(Math.round(Math.abs(z)), x, y);
    }
  }

  // ----- la carta de la portada
  function portada(lienzo, textos = '') {
    const ctx = lienzo.getContext('2d', { willReadFrequently: true }), n1 = ruido(11), n2 = ruido(29);
    let w = 0, h = 0, dpr = 1, vivo = false, marcha = 0, inicio = 0, ultimo = 0, pide = 0;
    const cur = { x: 0, y: 0, f: 0 }, meta = { x: 0, y: 0, f: 0 };
    const nace = t => { const k = Math.min(1, Math.max(0, t)); return 1 - (1 - k) ** 3; };
    function altura(x, y, k) {
      const u = x / w, v = y / h, chico = w < 720, g = (cx, cy, r, a) => { const dx = (x - cx * w) / r, dy = (y - cy * h) / r; return a * Math.exp(-(dx * dx + dy * dy)); }, R = Math.min(w, h);
      const q = 34 * (n1(x / 150 + 3, y / 150) - 0.5) + 14 * (n2(x / 62, y / 62 + marcha) - 0.5);
      let z = -34 + q * (0.45 + 0.55 * k);
      z += k * (chico ? g(0.92, 0.06, R * 0.34, 62) + g(0.1, 1.02, R * 0.3, 50) : g(0.93, 0.62, R * 0.36, 66) + g(0.74, 1.02, R * 0.27, 50) + g(0.8, 0.1, R * 0.17, 42) + g(0.02, 1.04, R * 0.22, 44));
      const calma = chico ? Math.exp(-(((v - 0.45) / 0.34) ** 4)) : Math.exp(-(((u - 0.34) / 0.33) ** 4) - ((v - 0.44) / 0.42) ** 4);
      z = z * (1 - calma * 0.8) - 42 * calma;
      if (cur.f > 0.01) { const dx = (x - cur.x) / 92, dy = (y - cur.y) / 92; z += cur.f * 40 * (1 - calma * 0.62) * Math.exp(-(dx * dx + dy * dy)); }
      return z;
    }
    function cuadro(t) {
      pide = 0; if (!vivo) return;
      if (t - ultimo < 38) { pide = requestAnimationFrame(cuadro); return; }          // 25 por segundo bastan
      ultimo = t; inicio ||= t;
      const k = quieto.matches ? 1 : nace((t - inicio) / 1900);
      for (const e of ['x', 'y', 'f']) cur[e] += (meta[e] - cur[e]) * (e === 'f' ? 0.12 : 0.2);
      // donde hay texto no van numeros
      const o = lienzo.getBoundingClientRect(), libres = textos ? [...document.querySelectorAll(textos)].map(e => { const r = e.getBoundingClientRect(); return [r.left - o.left - 16, r.top - o.top - 14, r.right - o.left + 16, r.bottom - o.top + 14]; }) : [];
      pintar(ctx, w, h, (x, y) => altura(x, y, k), CARTA[oscuro() ? 'oscuro' : 'claro'], { celda: 17, sondas: 74, semilla: 5, dpr, libres });
      if (k < 1 || Math.abs(meta.f - cur.f) > 0.01 || Math.hypot(meta.x - cur.x, meta.y - cur.y) > 0.6 && cur.f > 0.01) pedir();
    }
    const pedir = () => { if (!pide && vivo) pide = requestAnimationFrame(cuadro); };
    function medir() { const r = lienzo.parentElement.getBoundingClientRect(); w = r.width; h = r.height; if (!w || !h) return; dpr = Math.min(2, devicePixelRatio || 1); lienzo.width = w * dpr; lienzo.height = h * dpr; pedir(); }
    new ResizeObserver(medir).observe(lienzo.parentElement);
    lienzo.parentElement.addEventListener('pointermove', e => { if (!vivo || e.pointerType === 'touch' || quieto.matches) return; const r = lienzo.getBoundingClientRect(); meta.x = e.clientX - r.left; meta.y = e.clientY - r.top; if (cur.f < 0.02) { cur.x = meta.x; cur.y = meta.y; } meta.f = 1; pedir(); });
    lienzo.parentElement.addEventListener('pointerleave', () => { meta.f = 0; pedir(); });
    return { mostrar() { lienzo.classList.add('ver'); vivo = true; inicio = 0; medir(); setTimeout(pedir, 160); setTimeout(pedir, 600); }, ocultar() { lienzo.classList.remove('ver'); vivo = false; meta.f = cur.f = 0; }, repintar() { pedir(); }, get vivo() { return vivo; } };
  }

  // ----- la caratula de un proyecto: siempre la misma para el mismo nombre
  function caratula(lienzo, nombre, tema = '') {
    let s = 7; for (const c of nombre) s = Math.imul(s, 31) + c.charCodeAt(0) | 0;
    const semilla = Math.abs(s) % 99991, n1 = ruido(semilla), n2 = ruido(semilla + 1), r = azar(semilla), ctx = lienzo.getContext('2d', { willReadFrequently: true }), dpr = Math.min(2, devicePixelRatio || 1);
    const islas = [0, 1, 2].map(i => [0.12 + r(i, 1) * 0.76, 0.1 + r(i, 2) * 0.8, 0.16 + r(i, 3) * 0.24]);
    let cur = null, pide = 0;
    const tono = TONOS[tema] ?? TONOS[Object.keys(TONOS)[semilla % 6]];
    const color = () => oscuro() ? { fondo: [hsl(tono, 38, 14), hsl(tono, 38, 18), hsl(tono, 38, 23), hsl(tono, 38, 29), '#4b4020', '#5f5229'], curva: hsl(tono, 36, 38), costa: '#c9ae62' }
      : { fondo: [hsl(tono, 46, 95), hsl(tono, 46, 90), hsl(tono, 46, 84), hsl(tono, 44, 77), '#f3e1ae', '#ead08a'], curva: hsl(tono, 34, 62), costa: '#6b5621' };
    function dibujar() {
      pide = 0; const w = lienzo.clientWidth || 260, h = lienzo.clientHeight || 110; lienzo.width = w * dpr; lienzo.height = h * dpr;
      pintar(ctx, w, h, (x, y) => { let z = -30 + 38 * (n1(x / 70, y / 70) - 0.42) + 14 * (n2(x / 26, y / 26) - 0.5); for (const [a, b, q] of islas) { const dx = (x - a * w) / (q * h * 1.7), dy = (y - b * h) / (q * h * 1.7); z += 46 * Math.exp(-(dx * dx + dy * dy)); } if (cur) { const dx = (x - cur[0]) / 40, dy = (y - cur[1]) / 40; z += 26 * Math.exp(-(dx * dx + dy * dy)); } return z; }, color(), { celda: 8, dpr });
    }
    const pedir = () => { pide ||= requestAnimationFrame(dibujar); };
    lienzo.addEventListener('repintar', pedir);
    return { dibujar, mover(x, y) { if (quieto.matches) return; cur = [x, y]; pedir(); }, soltar() { cur = null; pedir(); } };
  }
  return { portada, caratula, oscuro };
})();
