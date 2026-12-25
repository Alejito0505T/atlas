// La ventana de Atlas. Sin librerias: todo corre en tu navegador, menos la IA en la nube si la aceptas.
const $ = i => document.getElementById(i), hoja = $('hoja'), vista = $('vista'), raiz = document.documentElement;
let E = {}, id = null, corte = null, vistaActual = 'chat', pagina = 0, red = true;
const cofre = { leer: k => { try { return localStorage['atlas.' + k]; } catch (e) { return undefined; } }, poner(k, v) { try { if (v == null) localStorage.removeItem('atlas.' + k); else localStorage['atlas.' + k] = v; } catch (e) { /* sin memoria */ } } };
red = cofre.leer('red') !== '0';
// las animaciones son decision de quien usa Atlas: se apagan en Privacidad y ajustes o con Ctrl+K
const calma = { get matches() { return document.documentElement.classList.contains('quieto'); } };
const animar = si => { raiz.classList.toggle('quieto', !si); cofre.poner('animar', si ? null : '0'); };

// ---------- piezas ----------
const TRAZOS = {
  habilidades: 'M9.500 4.500a2 2 0 0 1 4 0V7H18v4.500h1.500a2 2 0 0 1 0 4H18V20h-4.500v-1.500a2 2 0 0 0-4 0V20H5v-4.500h1.500a2 2 0 0 0 0-4H5V7h4.500V4.500Z',
  aprender: 'M4 5.500c3 0 6 .5 8 2 2-1.500 5-2 8-2v13c-3 0-6 .5-8 2-2-1.500-5-2-8-2v-13ZM12 7.500v13M15 11l1.500-.5M15 14l1.500-.5', biblioteca: 'M5 4h3.500v16H5V4ZM10 4h3.500v16H10V4ZM15.200 5.100l3.300-.8 3.700 15-3.300.8-3.700-15Z', seguridad: 'M12 3l7.500 3v5.500c0 4.500-3 7.800-7.500 9.500-4.500-1.700-7.500-5-7.500-9.500V6L12 3ZM8.800 12l2.300 2.300 4.200-4.500', ajustes: 'M4 7h9M17 7h3M15 9.500v-5M4 17h3M11 17h9M9 19.500v-5', matraz: 'M9.500 3h5M10.500 3v6L5 18.500c-.6 1.200.2 2.500 1.500 2.500h11c1.300 0 2.100-1.300 1.500-2.500L13.500 9V3M7.500 15h9', atras: 'M14.500 6l-6 6 6 6', sigue: 'M9.500 6l6 6-6 6',
  mas: 'M12 5v14M5 12h14', clip: 'M20 11.500l-8 8a5 5 0 0 1-7-7l8.500-8.500a3.300 3.300 0 0 1 4.700 4.700L9.800 17a1.600 1.600 0 0 1-2.300-2.300l7.500-7.500', herramientas: 'M14.500 6.500a4 4 0 0 1 5-3.800l-2.500 2.600 1.700 1.700 2.600-2.500a4 4 0 0 1-5.300 5L8 17.500A2.100 2.100 0 1 1 5 14.500l8-8', compartir: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7', brujula: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM15.500 8.500l-2 5-5 2 2-5 5-2Z', campana: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15L6 16ZM10 21h4', libro: 'M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2ZM12 6v14', pausa: 'M9 6v12M15 6v12', lupa: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l4.500 4.500', construir: 'M4 20l3-1L19 7l-2-2L5 17l-1 3ZM14.500 7.500l2 2M13 20h7', guias: 'M6 3h8l4 4v14H6V3ZM14 3v4h4M9 12h6M9 16h6',
  ensenar: 'M3 9l9-4 9 4-9 4-9-4ZM7 11v5c3 2.500 7 2.500 10 0v-5M21 9v6', memoria: 'M7 3h10v18l-5-4-5 4V3Z', personalidad: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c1-5 4-7 8-7s7 2 8 7', cerebro: 'M7 7h10v10H7V7ZM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4', examen: 'M5 4h14v17H5V4ZM8.500 10l1.500 1.500 3-3M8.500 16l1.500 1.500 3-3M15.500 10.500h1M15.500 16.500h1',
  plegar: 'M4 5h16v14H4V5ZM9.500 5v14', sol: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400', luna: 'M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z', auto: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 3v18M12 8h7.500M12 13h8.500M12 18h5.500',
  menu: 'M4 7h16M4 12h16M4 17h16', sube: 'M12 19V6M6 11.500L12 5.500l6 6', alto: 'M7.500 7.500h9v9h-9z', baja: 'M12 5v13M6 12.500l6 6 6-6', foto: 'M4 6h16v13H4V6ZM4 16l4.500-4.500 4 4 2.500-2.500 5 5M15.500 10.500h.01', mic: 'M12 14.500a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3ZM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3', red: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', idea: 'M9 17.500h6M10 21h4M8.500 14.500C6.500 13 6 11 6 9.500a6 6 0 0 1 12 0c0 1.500-.5 3.500-2.500 5v3h-7v-3Z',
  copiar: 'M9 9h11v11H9V9ZM5 15H4V4h11v1', bien: 'M5 12.500l4.500 4.500L19 7.500', oir: 'M4 10v4h3.500L12 18V6l-4.500 4H4ZM15.500 9.500c1.300 1.400 1.300 3.600 0 5M18 7c2.700 2.800 2.700 7.200 0 10', repetir: 'M19.500 12a7.500 7.500 0 1 1-2.200-5.300L19.500 9M19.500 4v5h-5', corregir: 'M4 20l3-1L19 7l-2-2L5 17l-1 3Z', x: 'M7 7l10 10M17 7L7 17', play: 'M8 5.500v13l10.500-6.500L8 5.500Z', ojo: 'M2.500 12c5-8 14-8 19 0-5 8-14 8-19 0ZM12 14.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z', bajar: 'M12 4v11M7 10.500l5 5 5-5M5 20h14', carpeta: 'M3.500 6h6l2 2.500h9V19h-17V6Z', fuera: 'M13 5h6v6M19 5l-8.500 8.500M17 14v5H5V7h5', pc: 'M3.500 5h17v11h-17V5ZM9 20h6M12 16v4', movil: 'M8 3h8v18H8V3ZM11 18h2', grande: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', corazon: 'M12 20C5 15 3.500 11.500 3.500 9A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8.500 2c0 2.500-1.500 6-8.500 11Z', basura: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', chat: 'M4 5h16v11H11l-4.500 4v-4H4V5Z', atras: 'M19 12H6M11.500 6L5.500 12l6 6', juego: 'M8 8h8c4 0 5 3 5 6s-3 4.500-5 1.500H8C6 18.500 3 17 3 14s1-6 5-6ZM8 10.500v3M6.500 12h3M15.500 11h.01M17.500 13h.01', tabla: 'M4 5h16v14H4V5ZM4 10h16M10 10v9'
};
const nodo = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const icono = (k, c = '') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('class', 'i ' + c); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', TRAZOS[k]); s.append(p); return s; };
const boton = (x, f, c, ico) => { const b = nodo('button', c, x); b.onclick = f; if (ico) b.prepend(icono(ico)); return b; };
const botonIcono = (ico, nombre, f, c = '') => { const b = nodo('button', 'icono ' + c); b.append(icono(ico)); b.title = nombre; b.setAttribute('aria-label', nombre); b.onclick = f; return b; };
const sello = () => document.querySelector('.sello').cloneNode(true);
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const anima = (n, pasos, ms = 320) => { if (!calma.matches && document.visibilityState === 'visible') n.animate(pasos, { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
function avisar(t) { const a = $('aviso'); a.hidden = true; a.textContent = t; void a.offsetWidth; a.hidden = false; clearTimeout(avisar.t); avisar.t = setTimeout(() => { a.hidden = true; }, 4500); }
// el boton confirma en su sitio: el icono pasa a visto y vuelve
async function copiar(t, b) { try { await navigator.clipboard.writeText(t); } catch (e) { avisar('No pude copiar. Selecciónalo y pulsa Ctrl+C.'); return; } if (!b) return avisar('Copiado'); const s = b.querySelector('svg.i'), v = icono('bien'); s?.replaceWith(v); setTimeout(() => v.replaceWith(icono('copiar')), 1500); }

// pregunta con un cuadro propio. Devuelve true/false, o el texto si lleva campo
function preguntar({ titulo, texto = '', si = 'Aceptar', no = 'Cancelar', campo, peligro }) {
  return new Promise(ok => {
    const d = $('cuadro'), c = nodo('form', 'cuadro'), f = nodo('div', 'fila'), a = boton(si, null, 'lleno'), n = boton(no, () => d.close()); let r = campo == null ? false : null, e;
    a.type = 'submit'; n.type = 'button'; c.method = 'dialog';
    c.append(nodo('h2', '', titulo)); if (texto) c.append(nodo('p', '', texto));
    if (campo != null) { e = nodo('input'); e.type = 'text'; e.value = campo; e.setAttribute('aria-label', titulo); c.append(e); }
    f.append(n, a); c.append(f); c.onsubmit = () => { r = e ? e.value.trim() || null : true; };
    d.replaceChildren(c); d.onclose = () => ok(r); d.onclick = x => { if (x.target === d) d.close(); };
    d.showModal(); if (e) { e.focus(); e.setSelectionRange(0, e.value.lastIndexOf('.') > 0 ? e.value.lastIndexOf('.') : e.value.length); } else (peligro ? n : a).focus();
  });
}

// ---------- texto con formato: todo se escapa antes, asi el modelo no puede meter HTML ----------
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// un texto no puede disfrazar un enlace: solo se vuelven pulsables los de estos sitios; los demas se ven escritos
const CONFIABLE = /^https:\/\/(?:[a-z-]+\.wikipedia\.org|es\.wiktionary\.org|www\.wikidata\.org|open-meteo\.com|www\.exchangerate-api\.com|www\.datos\.gov\.co|creativecommons\.org|github\.com)\//;
const poner = (n, h) => { n.innerHTML = politica.createHTML(h); };
const linea = s => esc(s).split(/(`[^`]+`)/).map(p => /^`[^`]+`$/.test(p) ? '<code>' + p.slice(1, -1) + '</code>' : p.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\s)\*([^*\s][^*]*)\*/g, '$1<i>$2</i>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, t, u) => CONFIABLE.test(u) ? `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>` : `${t} (${u})`)).join('');
function prosa(t) {
  let poner; [t, poner] = Formula.apartar(t); let h = '', lista = '', tabla = 0;
  const cerrar = () => { if (lista) h += `</${lista}>`; lista = ''; if (tabla) h += '</table></div>'; tabla = 0; };
  for (const l of t.split('\n')) {
    let m;
    if (/^\s*\|.*\|\s*$/.test(l)) { if (/^[\s|:\-]+$/.test(l)) continue; const c = l.trim().slice(1, -1).split(/(?<!\\)\|/); if (!tabla) { cerrar(); h += '<div class="tabla"><table>'; } const e = tabla++ ? 'td' : 'th'; h += '<tr>' + c.map(x => `<${e}>${linea(x.trim())}</${e}>`).join('') + '</tr>'; continue; }
    if (m = l.match(/^#+\s+(.*)/)) { cerrar(); h += `<h3>${linea(m[1])}</h3>`; }
    else if (m = l.match(/^>\s?(.*)/)) { cerrar(); if (m[1].trim()) h += `<blockquote>${linea(m[1])}</blockquote>`; }
    else if (m = l.match(/^\s*(?:([-*•])|(\d+)[.)])\s+(.*)/)) { const q = m[1] ? 'ul' : 'ol'; if (lista !== q) { cerrar(); h += q === 'ol' ? `<ol start="${m[2]}">` : '<ul>'; lista = q; } h += `<li>${linea(m[3])}</li>`; }
    else if (l.trim()) { cerrar(); h += `<p>${linea(l)}</p>`; }
  }
  cerrar(); return poner(h.replace(/\\\|/g, '|'));
}
const EXT = { texto: 'txt', python: 'py', py: 'py', javascript: 'js', js: 'js', html: 'html', css: 'css', sql: 'sql', java: 'java', php: 'php', json: 'json', bash: 'sh', powershell: 'ps1', csharp: 'cs', typescript: 'ts', markdown: 'md' };
const LENGUAS = { texto: 'Para copiar', py: 'Python', python: 'Python', js: 'JavaScript', javascript: 'JavaScript', html: 'HTML', css: 'CSS', sql: 'SQL', java: 'Java', php: 'PHP', json: 'JSON', csharp: 'C#', bash: 'Terminal', powershell: 'PowerShell', typescript: 'TypeScript', markdown: 'Markdown' };
const PALABRAS = /^(?:def|class|return|if|elif|else|for|while|in|not|and|or|import|from|as|try|except|finally|with|lambda|yield|pass|break|continue|raise|global|None|True|False|function|const|let|var|new|this|typeof|instanceof|async|await|of|export|default|switch|case|do|throw|catch|null|undefined|true|false|public|private|protected|static|void|int|double|float|boolean|char|String|final|extends|implements|interface|package|using|namespace|select|where|group|by|order|having|insert|into|values|update|set|delete|create|table|join|left|right|inner|outer|on|limit|distinct|count|sum|avg|min|max|is|like|between|primary|key|foreign|references|drop|alter|add|desc|asc|union|echo|foreach)$/;
const SOLO_SQL = /^(?:select|where|group|by|order|having|insert|into|values|update|set|delete|create|table|join|left|right|inner|outer|on|limit|distinct|count|sum|avg|min|max|between|primary|key|references|drop|alter|add|desc|asc|union)$/;
// colores para el codigo. Solo separa trozos y los escapa: nunca ejecuta ni interpreta nada
function resaltar(cod, len = '') {
  if (cod.length > 60000) return esc(cod);
  const l = len.toLowerCase(), sql = l === 'sql', numeral = /^(py|python|bash|sh|powershell|yaml|php)$/.test(l), marca = /^(html|svg|xml)$/.test(l), re = new RegExp([marca ? '<!--[\\s\\S]*?-->' : '\\/\\*[\\s\\S]*?\\*\\/', ...(marca || l === 'css' ? [] : [sql ? '--[^\\n]*' : numeral ? '#[^\\n]*' : '\\/\\/[^\\n]*'])].join('|') + '|' + '("""[\\s\\S]*?"""|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'|`(?:\\\\.|[^`\\\\])*`)|(\\b\\d[\\d_]*(?:\\.\\d+)?\\b)|([A-Za-z_$áéíóúñÁÉÍÓÚÑ][\\w$áéíóúñÁÉÍÓÚÑ]*)', 'g');
  let s = '', fin = 0, m;
  while (m = re.exec(cod)) {
    s += esc(cod.slice(fin, m.index)); fin = re.lastIndex; const t = esc(m[0]);
    const c = m[1] ? 'c-tex' : m[2] ? 'c-num' : m[3] ? !marca && cod[m.index - 1] !== '.' && PALABRAS.test(sql ? m[3].toLowerCase() : m[3]) && (sql || !SOLO_SQL.test(m[3]) || /^(delete|set)$/.test(m[3])) ? 'c-pal' : marca && /<\/?$/.test(cod.slice(Math.max(0, m.index - 2), m.index)) ? 'c-pal' : cod[fin] === '(' ? 'c-fun' : '' : 'c-com';
    s += c ? `<span class="${c}">${t}</span>` : t;
  }
  return s + esc(cod.slice(fin));
}
// un marco sin permisos: corre codigo ajeno sin Internet, sin tus datos y sin ver esta pagina
function caja(datos, clase) { const f = nodo('iframe', clase); f.setAttribute('sandbox', 'allow-scripts'); f.setAttribute('referrerpolicy', 'no-referrer'); f.title = 'Prueba aislada'; const oir = e => { if (e.source === f.contentWindow && e.data?.caja) { removeEventListener('message', oir); f.contentWindow.postMessage(datos, '*'); } }; addEventListener('message', oir); f.src = 'caja.html'; return f; }
function probarJs(cod, sal) {
  const clave = nuevoId(), L = [], f = caja({ codigo: cod, clave }); f.hidden = true; sal('Ejecutando…'); let hecho = false;
  const oir = e => { if (e.source !== f.contentWindow || e.data?.clave !== clave) return; if (e.data.fin) acabar(); else if (L.length < 500) { L.push(String(e.data.t).slice(0, 2000)); sal(L.join('\n')); } };
  const acabar = x => { if (hecho) return; hecho = true; removeEventListener('message', oir); f.remove(); sal((L.join('\n') || '(no imprimió nada)') + (x || '')); }; addEventListener('message', oir); document.body.append(f); setTimeout(() => acabar('\n(detenido: tardó demasiado)'), 7000);
}
function bloqueCodigo(cod, len, vivo) {
  if (len === 'grafica') { if (vivo) return nodo('p', 'espera', 'Dibujando la gráfica…'); try { return dibujarGrafica(JSON.parse(cod)); } catch (e) { /* se muestra como texto */ } }
  const copia = len === 'texto', b = nodo('div', copia ? 'bloque copia' : 'bloque'), c = nodo('header'), pre = nodo('pre'), web = /^(html|svg)$/i.test(len) || /^\s*<!doctype html/i.test(cod), n = nodo('code');
  c.append(nodo('span', '', LENGUAS[len.toLowerCase()] || len || 'Texto'));
  const sal = t => { let s = b.querySelector('.salida'); if (!s) { s = nodo('div', 'salida'); b.append(s); } s.textContent = t; };
  if (!vivo) {
    if (/^(js|javascript)$/i.test(len)) c.append(boton('Probar', () => probarJs(cod, sal), '', 'play'));
    if (/^(py|python)$/i.test(len)) c.append(boton('Probar', async e => { const q = e.currentTarget; q.disabled = true; await probarPython(cod, sal); q.disabled = false; }, '', 'play'));
    if (web) c.append(boton('Ver', e => { const q = e.currentTarget, v = b.querySelector('iframe'); if (v) { v.remove(); pre.hidden = false; q.lastChild.textContent = 'Ver'; } else { b.append(caja({ codigo: cod, html: 1 }, 'previa')); pre.hidden = true; q.lastChild.textContent = 'Código'; } }, '', 'ojo'));
    c.append(boton('Copiar', e => copiar(cod, e.currentTarget), '', 'copiar'), boton('Guardar', () => descargar('atlas.' + (EXT[len.toLowerCase()] || 'txt'), cod), '', 'bajar'));
  }
  if (vivo || copia) n.textContent = cod; else poner(n, resaltar(cod, len));
  pre.append(n); b.append(c, pre); return b;
}
function descargar(nombre, texto, tipo = 'text/plain') { const a = nodo('a'); a.href = URL.createObjectURL(new Blob([texto], { type: tipo + ';charset=utf-8' })); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
function pintar(n, t, vivo) {
  const antes = vivo ? [...n.querySelectorAll('.bloque pre')].map(p => p.scrollLeft) : [];
  n.replaceChildren();
  t.split(/^\s*```/m).forEach((p, i) => {
    if (i % 2) { const k = p.indexOf('\n'), len = (k < 0 ? p : p.slice(0, k)).trim(), cod = k < 0 ? '' : p.slice(k + 1).replace(/\n$/, ''); n.append(bloqueCodigo(cod, len, vivo)); }
    else if (p.trim()) { const d = nodo('div', 'prosa'); poner(d, prosa(p)); n.append(d); }
  });
  n.classList.toggle('escribiendo', !!vivo);
  antes.forEach((x, i) => { const p = n.querySelectorAll('.bloque pre')[i]; if (p) p.scrollLeft = x; });
}

// ---------- graficas: SVG propio, sin librerias ----------
const cifra = n => Math.abs(n) >= 1e6 ? (n / 1e6).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' M' : n.toLocaleString('es-CO', { maximumFractionDigits: 2 });
// funciones: ejes de verdad, cuadricula en numeros redondos, cortes y puntos altos y bajos marcados
function dibujarFuncion(g) {
  const caja = nodo('figure', 'grafica'), NS = 'http://www.w3.org/2000/svg', E1 = (t, a, x) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (x != null) n.textContent = x; return n; }, W = 680, H = 400, m = 14, [x0, x1] = g.x, margen = (g.y[1] - g.y[0]) * .08, y0 = g.y[0] - margen, y1 = g.y[1] + margen;
  const X = v => m + (v - x0) / (x1 - x0) * (W - 2 * m), Y = v => m + (y1 - v) / (y1 - y0) * (H - 2 * m), n2 = v => (+v.toPrecision(4)).toLocaleString('es-CO', { maximumFractionDigits: 3 }), s = E1('svg', { viewBox: `0 0 ${W} ${H}` });
  const paso = d => { const b = 10 ** Math.floor(Math.log10(d / 7)), k = d / 7 / b; return b * (k > 5 ? 10 : k > 2 ? 5 : k > 1 ? 2 : 1); }, px = paso(x1 - x0), py = paso(y1 - y0), ex = Math.min(W - m, Math.max(m, X(0))), ey = Math.min(H - m, Math.max(m, Y(0)));
  for (let v = Math.ceil(x0 / px) * px; v <= x1; v += px) { s.append(E1('line', { x1: X(v), x2: X(v), y1: m, y2: H - m, class: 'guia' })); if (Math.abs(v) > px / 9) s.append(E1('text', { x: X(v), y: Math.min(H - m - 4, ey + 17), 'text-anchor': 'middle', class: 'eje' }, n2(v))); }
  for (let v = Math.ceil(y0 / py) * py; v <= y1; v += py) { s.append(E1('line', { x1: m, x2: W - m, y1: Y(v), y2: Y(v), class: 'guia' })); if (Math.abs(v) > py / 9) { const d = ex > W - 70; s.append(E1('text', { x: d ? ex - 8 : ex + 8, y: Y(v) + 4, 'text-anchor': d ? 'end' : 'start', class: 'eje' }, n2(v))); } }
  if (x0 <= 0 && x1 >= 0) s.append(E1('line', { x1: X(0), x2: X(0), y1: m, y2: H - m, class: 'eje-f' })); if (y0 <= 0 && y1 >= 0) s.append(E1('line', { x1: m, x2: W - m, y1: Y(0), y2: Y(0), class: 'eje-f' }));
  const id = 'r' + Math.random().toString(36).slice(2), dd = E1('defs', {}), cp = E1('clipPath', { id }); cp.append(E1('rect', { x: m, y: m, width: W - 2 * m, height: H - 2 * m })); dd.append(cp); s.append(dd);
  g.curvas.forEach((c, k) => { let d = '', antes = null; for (const [x, y] of c.puntos) { if (y == null || antes != null && Math.abs(y - antes) > (y1 - y0) * 2.5) { antes = y; d += ''; if (y == null) { antes = null; continue; } d += `M${X(x).toFixed(1)} ${Math.max(-900, Math.min(1300, Y(y))).toFixed(1)}`; continue; } d += (antes == null ? 'M' : 'L') + `${X(x).toFixed(1)} ${Math.max(-900, Math.min(1300, Y(y))).toFixed(1)}`; antes = y; } s.append(E1('path', { d, class: 'trazo f' + k, pathLength: 100, 'clip-path': `url(#${id})` })); });
  for (const [x, y, t] of g.marcas) { const c = E1('circle', { cx: X(x), cy: Y(y), r: 5, class: 'punto' + (t === 'corte' ? ' corte' : '') }); c.append(E1('title', {}, `(${n2(x)}; ${n2(y)})`)); s.append(c); }
  const cap = nodo('figcaption', 'curvas'); g.curvas.forEach((c, k) => { const e = nodo('span', g.curvas.length > 1 ? 'curva t-f' + k : 'curva'); poner(e, Formula.pintar(c.nombre)); cap.append(e); });
  const ver = nodo('p', 'trozo', 'Pasa el cursor para leer valores'); s.addEventListener('pointermove', e => { const b = s.getBoundingClientRect(), x = x0 + ((e.clientX - b.left) / b.width * W - m) / (W - 2 * m) * (x1 - x0), p = c => c.puntos.reduce((a, q) => Math.abs(q[0] - x) < Math.abs(a[0] - x) ? q : a); ver.textContent = `x = ${n2(p(g.curvas[0])[0])}   ` + g.curvas.map(c => 'y = ' + (p(c)[1] == null ? 'no existe' : n2(p(c)[1]))).join('   '); });
  s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Gráfica de la función'); caja.append(cap, s, ver); const f = nodo('div', 'pie'); f.append(boton('Copiar datos', e => copiar(g.curvas[0].puntos.map((p, i) => String(p[0]).replace('.', ',') + '\t' + g.curvas.map(c => c.puntos[i][1] == null ? '' : String(c.puntos[i][1]).replace('.', ',')).join('\t')).join('\n'), e.currentTarget), '', 'copiar'), boton('Guardar imagen', () => guardarSvg(s, 'Gráfica'), '', 'bajar')); caja.append(f); return caja;
}
function dibujarGrafica(g) {
  if (g.tipo === 'funcion') return dibujarFuncion(g);
  const caja = nodo('figure', 'grafica'), NS = 'http://www.w3.org/2000/svg', E1 = (t, a, x) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); if (x != null) n.textContent = x; return n; };
  const n = g.valores.length, max = Math.max(0, ...g.valores), min = Math.min(0, ...g.valores), W = 680, total = g.valores.reduce((a, b) => a + b, 0), pct = v => (100 * v / total).toLocaleString('es-CO', { maximumFractionDigits: 1 }) + ' %';
  let s; caja.append(nodo('figcaption', '', g.titulo)); if (g.unidad) caja.append(nodo('p', 'trozo', g.unidad.length > 5 ? g.unidad[0].toUpperCase() + g.unidad.slice(1) : 'en ' + g.unidad));
  if (g.tipo === 'torta') {
    const R = 120, r = 74, H = 270; s = E1('svg', { viewBox: `0 0 ${W} ${Math.max(H, n * 30 + 20)}` }); let a = -Math.PI / 2;
    g.valores.forEach((v, i) => { const b = a + Math.max(.0001, Math.min(6.2831, 2 * Math.PI * v / total)), p = (q, k) => `${140 + k * Math.cos(q)} ${135 + k * Math.sin(q)}`, y = 34 + i * 30, d = E1('path', { d: `M${p(a, R)}A${R} ${R} 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b, R)}L${p(b, r)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 0 ${p(a, r)}Z`, class: 'trozo-g t' + i }); d.append(E1('title', {}, `${g.etiquetas[i]}: ${cifra(v)} (${pct(v)})`)); s.append(d, E1('rect', { x: 310, y: y - 11, width: 13, height: 13, rx: 3, class: 't' + i }), E1('text', { x: 332, y }, g.etiquetas[i]), E1('text', { x: W - 6, y, class: 'dato', 'text-anchor': 'end' }, `${cifra(v)}  (${pct(v)})`)); a = b; });
  } else if (g.tipo === 'linea') {
    const H = 300, L = 64, B = 40, cerca = Math.min(...g.valores) > 0 && Math.min(...g.valores) > max * .5, piso = cerca ? Math.min(...g.valores) - (max - Math.min(...g.valores)) * .25 : min, X = i => L + i * (W - L - 34) / (n - 1), Y = v => 16 + (max - v) / ((max - piso) || 1) * (H - B - 16);
    s = E1('svg', { viewBox: `0 0 ${W} ${H}` }); for (let k = 0; k <= 4; k++) { const v = piso + (max - piso) * k / 4; s.append(E1('line', { x1: L, x2: W - 10, y1: Y(v), y2: Y(v), class: 'guia' }), E1('text', { x: L - 10, y: Y(v) + 4, 'text-anchor': 'end', class: 'eje' }, cifra(+v.toPrecision(3)))); }
    s.append(E1('polyline', { points: g.valores.map((v, i) => X(i) + ',' + Y(v)).join(' '), class: 'trazo', pathLength: 100 })); const salto = Math.ceil(n / 9);
    g.valores.forEach((v, i) => { const c = E1('circle', { cx: X(i), cy: Y(v), r: 4.5, class: 'punto' }); c.append(E1('title', {}, `${g.etiquetas[i]}: ${cifra(v)}`)); s.append(c); if (i % salto === 0) s.append(E1('text', { x: X(i), y: H - 12, 'text-anchor': 'middle', class: 'eje' }, g.etiquetas[i].slice(0, 12))); if (i === n - 1 || v === max && i !== n - 1) s.append(E1('text', { x: X(i), y: Y(v) - 11, 'text-anchor': i === n - 1 ? 'end' : 'middle', class: 'dato' }, cifra(v))); });
  } else {
    const alto = 34, L = Math.min(230, 14 + 8.4 * Math.max(...g.etiquetas.map(e => Math.min(26, e.length)))), ancho = W - L - 96, X0 = L + (0 - min) / ((max - min) || 1) * ancho; s = E1('svg', { viewBox: `0 0 ${W} ${n * alto + 6}` });
    g.valores.forEach((v, i) => { const y = i * alto + 4, w = Math.max(2, Math.abs(v) / ((max - min) || 1) * ancho), b = E1('rect', { x: v < 0 ? X0 - w : X0, y, width: w, height: alto - 10, rx: 4, class: 'barra-g' }); b.style.animationDelay = i * 35 + 'ms'; b.append(E1('title', {}, `${g.etiquetas[i]}: ${cifra(v)}`)); s.append(E1('text', { x: L - 10, y: y + 17, 'text-anchor': 'end' }, g.etiquetas[i].length > 26 ? g.etiquetas[i].slice(0, 25) + '…' : g.etiquetas[i]), b, E1('text', { x: (v < 0 ? X0 : X0 + w) + 9, y: y + 17, class: 'dato' }, cifra(v))); });
  }
  s.setAttribute('role', 'img'); s.setAttribute('aria-label', g.titulo + ': ' + g.etiquetas.map((e, i) => `${e} ${cifra(g.valores[i])}`).join(', ')); caja.append(s);
  const f = nodo('div', 'pie'); f.append(boton('Copiar datos', e => copiar(g.etiquetas.map((x, i) => x + '\t' + String(g.valores[i]).replace('.', ',')).join('\n'), e.currentTarget), '', 'copiar'), boton('Guardar imagen', () => guardarSvg(s, g.titulo), '', 'bajar')); caja.append(f); return caja;
}
// la grafica como PNG: se copian los colores ya calculados porque el SVG suelto no ve la hoja de estilos
function guardarSvg(s, nombre) {
  const c = s.cloneNode(true), A = [s, ...s.querySelectorAll('*')], B = [c, ...c.querySelectorAll('*')], [, , w, h] = s.getAttribute('viewBox').split(' ').map(Number); A.forEach((n, i) => { const e = getComputedStyle(n); B[i].setAttribute('data-e', `fill:${e.fill};stroke:${e.stroke};stroke-width:${e.strokeWidth};font:${e.fontWeight} ${e.fontSize} sans-serif`); });
  c.setAttribute('width', w * 2); c.setAttribute('height', h * 2); const i = new Image(); i.onload = () => { const l = nodo('canvas'), x = l.getContext('2d'); l.width = w * 2 + 60; l.height = h * 2 + 120; x.fillStyle = getComputedStyle(document.body).backgroundColor; x.fillRect(0, 0, l.width, l.height); x.fillStyle = getComputedStyle(document.body).color; x.font = '600 34px sans-serif'; x.fillText(nombre, 30, 56); x.drawImage(i, 30, 90); const a = nodo('a'); a.href = l.toDataURL(); a.download = nombre.replace(/[^\wáéíóúñ ]/gi, '').slice(0, 50) + '.png'; a.click(); };
  i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c).replace(/ data-e=/g, ' style='));
}

// ---------- desplazamiento ----------
const abajo = () => vista.scrollHeight - vista.scrollTop - vista.clientHeight < 90, bajar = () => { vista.scrollTop = vista.scrollHeight; };
vista.addEventListener('scroll', () => { $('alFinal').hidden = vistaActual !== 'chat' || vista.scrollHeight - vista.scrollTop - vista.clientHeight < 260; }, { passive: true });
$('alFinal').onclick = () => vista.scrollTo({ top: vista.scrollHeight, behavior: calma.matches ? 'auto' : 'smooth' });

// ---------- conversar ----------
const hablable = t => t.replace(/```[\s\S]*?```/g, ' (código en pantalla) ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/https?:\S+/g, '').replace(/[*#`|_]/g, ' ');
async function desde(n, t) { if (corte) return; const a = Chats.abrir(id).mensajes[n]?.adjunto; if (a && !Adjuntos.vivos.has(a.clave)) return avisar('Ese archivo no se guardó. Adjúntalo otra vez.'); await pedir('cortar', { id, desde: n }); await abrir(id); if (a) { Adjuntos.cola = Adjuntos.vivos.get(a.clave); Adjuntos.alCambiar(); } if (t != null) mandar(t); }
function fichas(l) {
  const z = nodo('div', 'fuentes');
  l.forEach(f => {
    const t = typeof f === 'string' ? f : f.titulo, web = f.url && CONFIABLE.test(f.url), s = nodo(web ? 'a' : 'span', 'fuente'), [sitio, ...resto] = t.split(' · ');
    if (web) { s.href = f.url; s.target = '_blank'; s.rel = 'noopener noreferrer'; } s.title = t;
    s.append(nodo('i', '', (sitio || '?')[0].toUpperCase()), nodo('span', '', resto.length ? `${resto.join(' · ')} (${sitio})` : t)); z.append(s);
  }); return z;
}
// la foto del articulo, con su enlace de autoria
function foto(i) {
  if (i?.propia) { if (!PROPIA.test(i.src)) return null; const f = nodo('figure', 'foto propia'), g = nodo('img'); g.alt = i.titulo || 'Imagen'; g.src = i.src; f.append(g, boton('Guardar', () => descargar('qr_atlas.png', dato(i.src), 'image/png'), '', 'bajar')); return f; }
  if (!i || !FOTO.test(i.src) || !red) return null; const f = nodo('figure', 'foto'), g = nodo('img'), c = nodo('figcaption'), a = nodo('a', '', 'Imagen: Wikimedia Commons'); g.loading = 'lazy'; g.referrerPolicy = 'no-referrer'; g.decoding = 'async'; g.alt = 'Imagen de ' + i.titulo; g.width = i.ancho || 480; g.height = i.alto || 320; g.onerror = () => f.remove(); g.src = i.src; if (CONFIABLE.test(i.url)) a.href = i.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; c.append(a); f.append(g, c); return f; }
// una imagen guardada como texto, de vuelta a archivo (sin pedirla a la red)
const dato = u => new Blob([Uint8Array.from(atob(u.split(',')[1]), x => x.charCodeAt(0))], { type: u.slice(5, u.indexOf(';')) });
function pie(preg, resp, fuentes, lugar) {
  const caja = document.createDocumentFragment(), p = nodo('div', 'pie');
  if (fuentes?.length) caja.append(fichas(fuentes));
  p.append(boton('Copiar', e => copiar(resp, e.currentTarget), '', 'copiar'), boton('Escuchar', e => Voz.decir(resp, e.currentTarget), 'oir', 'oir'), ...(lugar == null ? [] : [boton('Repetir', () => desde(lugar, preg), '', 'repetir')]));
  caja.append(p); return caja;
}
function mio(t, lugar, a) {
  const n = nodo('div', 'tu', t); if (a) n.prepend(tarjetaAdjunto(a)); if (lugar == null) return n;
  const a0 = a; n.append(botonIcono('corregir', 'Editar mensaje', () => {
    if (corte) return; const a = nodo('textarea'), f = nodo('div', 'fila'); a.value = t; a.rows = Math.min(8, t.split('\n').length + 1); a.setAttribute('aria-label', 'Editar mensaje');
    f.append(boton('Enviar de nuevo', () => desde(lugar, a.value), 'lleno'), boton('Cancelar', () => n.replaceWith(mio(t, lugar, a0)))); n.replaceChildren(a, f); a.focus();
  }, 'editar')); return n;
}
// la ruta de lo que hizo Atlas para responder
function hacerRuta() {
  const d = nodo('details', 'ruta andando'), s = nodo('summary', '', 'Trabajando…'), l = nodo('div', 'derrota'); d.open = true; d.append(s, l); let n = 0;
  return { nodo: d, paso(x) { n++; l.append(nodo('div', 'paso nuevo', x)); s.textContent = x; }, meter(x) { l.append(x); }, cerrar(seg) { d.classList.remove('andando'); d.open = false; s.textContent = `${plural(n, 'paso', 'pasos')} en ${seg} s`; }, get n() { return n; } };
}
const enviando = si => { const b = $('enviar'); b.classList.toggle('para', si); b.setAttribute('aria-label', si ? 'Detener' : 'Enviar'); b.title = si ? 'Detener' : 'Enviar'; };
// lo adjunto, sobre el mensaje o en la caja
function tarjetaAdjunto(a, quitar) { const d = nodo('div', 'adjunto' + (a.tipo === 'imagen' ? ' con-foto' : '')); if (PROPIA.test(a.mini || '')) { const g = nodo('img'); g.src = a.mini; g.alt = a.nombre; d.append(g); } else d.append(icono(a.tipo === 'imagen' ? 'foto' : 'guias')); d.append(nodo('span', '', a.nombre)); if (quitar) d.append(botonIcono('x', 'Quitar ' + a.nombre, quitar)); return d; }
Adjuntos.alCambiar = () => { $('caja').querySelector('.adjunto')?.remove(); const a = Adjuntos.cola; if (a) $('caja').prepend(tarjetaAdjunto(a, () => Adjuntos.quitar())); $('texto').placeholder = a ? a.tipo === 'imagen' ? '¿Qué quieres saber de la imagen? (puedes dejarlo vacío)' : '¿Qué quieres saber del archivo? (puedes dejarlo vacío)' : 'Pregúntale a Atlas'; };
// el temporizador: vive en esta pagina y suena aunque estes leyendo otra conversacion
const Reloj = {
  t: null, fin: 0, audio: null,
  poner(s) { this.quitar(); this.fin = Date.now() + Math.min(Math.max(1, +s || 0), 86400) * 1000; try { this.audio ||= new AudioContext(); this.audio.resume(); } catch (e) { /* sin sonido */ }
    const b = nodo('div', 'reloj'), n = nodo('b'); b.id = 'reloj'; b.setAttribute('role', 'timer'); b.append(icono('campana'), n, botonIcono('x', 'Quitar el temporizador', () => this.quitar())); document.querySelector('.barra').append(b);
    const ver = () => { const q = Math.ceil((this.fin - Date.now()) / 1000); if (q <= 0) return this.sonar(b, n); const h = Math.floor(q / 3600), d = x => String(x).padStart(2, '0'); n.textContent = (h ? h + ':' + d(Math.floor(q / 60) % 60) : Math.floor(q / 60)) + ':' + d(q % 60); }; ver(); this.t = setInterval(ver, 250); },
  sonar(b, n) { clearInterval(this.t); this.t = null; n.textContent = '¡Tiempo!'; b.classList.add('ya'); avisar('Se acabó el tiempo'); let k = 0; const pita = () => { if (!b.isConnected || ++k > 12) return; try { const a = this.audio, o = a.createOscillator(), g = a.createGain(); o.frequency.value = k % 2 ? 880 : 660; g.gain.setValueAtTime(.25, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .5); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .5); } catch (e) { return; } setTimeout(pita, 700); }; pita(); },
  quitar() { clearInterval(this.t); this.t = null; $('reloj')?.remove(); },
};
async function mandar(t) {
  t = (t ?? $('texto').value).trim(); if (corte) { corte.abort(); return; } const hablada = Voz.porVoz; Voz.porVoz = false; Voz.parar(); const adjunto = Adjuntos.cola; if (!t && !adjunto) return; if (t === 'Copia sin ubicación' && !adjunto) return Adjuntos.copiaLimpia(Chats.abrir(id).mensajes.findLast(m => m.archivo)?.archivo); t = expandir(t); if (t == null) return; if (adjunto) Adjuntos.quitar(); if (t === 'Activar la IA') { $('texto').value = ''; return ir('cerebro'); }
  if (vistaActual !== 'chat') ir('chat');
  const cajaAntes = $('caja').getBoundingClientRect(), estabaEnInicio = document.body.classList.contains('en-inicio');
  if (!id) hoja.replaceChildren(); portada(false);
  if (estabaEnInicio) { const r = $('caja').getBoundingClientRect(); anima($('caja'), [{ transform: `translate(${cajaAntes.left - r.left}px,${cajaAntes.top - r.top}px)` }, { transform: 'none' }], 520); $('titulo').textContent = t || adjunto.nombre; }
  hoja.querySelector('.sigue')?.remove(); const mia = ++pagina; $('texto').value = ''; alto();
  const suyo = mio(t, null, adjunto); suyo.classList.add('sale'); hoja.append(suyo); let lugar = null, resp = '', opciones = null, fuentes = [], imagen = null, pend = false, acabo = false, ruta = null;
  const c = nodo('div', 'atlas viva'), cuerpo = nodo('div'), espera = nodo('p', 'espera', 'Leyendo tu mensaje…'), t0 = Date.now();
  cuerpo.append(espera); c.append(sello(), cuerpo); hoja.append(c); bajar(); corte = new AbortController(); enviando(true);
  const reloj = setInterval(() => { if (resp) return clearInterval(reloj); const s = Math.round((Date.now() - t0) / 1000); if (s > 2) espera.textContent = `Preparando la respuesta… ${s} s`; }, 1000);
  const dibujar = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; const a = abajo(); if (resp && !acabo) pintar(cuerpo, resp, true); if (a) bajar(); }); };
  try {
    await conversar({ id, texto: t, red, adjunto }, d => {
      if (d.id && mia === pagina) id = d.id; if (d.lugar != null) lugar = d.lugar; if (d.tapa) t = d.tapa; if (d.opciones) opciones = d.opciones; if (d.fuentes) fuentes = d.fuentes; if (d.imagen) imagen = d.imagen; if (d.reloj) Reloj.poner(d.reloj); const a = abajo();
      if (d.paso) { if (!ruta) { ruta = hacerRuta(); c.insertBefore(ruta.nodo, cuerpo); } ruta.paso(d.paso); if (a) bajar(); }
      if (d.quita) { resp = resp.replace(d.quita, () => d.pon); dibujar(); } if (d.texto) { resp += d.texto; dibujar(); }
    }, corte.signal); acabo = 1;
  } catch (e) { const p = nodo('p', e.name === 'AbortError' ? 'espera' : 'error', e.name === 'AbortError' ? 'Detenido. Esta respuesta no se guardó.' : e.message); if (!resp) cuerpo.replaceChildren(); c.append(p); }
  acabo ||= 2; const cerca = abajo(); c.classList.remove('viva'); ruta?.cerrar(Math.max(1, Math.round((Date.now() - t0) / 1000)));
  if (resp) { pintar(cuerpo, resp); const f = foto(imagen); if (f) cuerpo.prepend(f); if (!tablero(cuerpo, opciones?.length && /^\d$/.test(opciones[0][1])) && opciones) c.append(teclas(opciones)); c.append(pie(t, resp, fuentes, lugar)); suyo.replaceWith(mio(t, lugar, adjunto)); }
  clearInterval(reloj); corte = null; enviando(false); if (mia === pagina && cerca) bajar(); refrescar();
  if (hablada && Voz.contesta && acabo === 1 && mia === pagina && !Chats.abrir(id).delicado) Voz.decir(resp, c.querySelector('.pie .oir'));      // en un momento difícil no se dice en voz alta: puede haber alguien cerca
}
// respuestas de un toque: las letras de un quiz, o lo que sigue
function tablero(k, viva) { const x = [...k.querySelectorAll('td,th')]; if (x.length !== 9 || !x.every(c => /^[1-9XO]$/.test(c.textContent))) return false; k.querySelector('table').classList.add('triqui'); for (const c of x) { const n = c.textContent; if (/\d/.test(n)) { if (viva) { const b = boton('', () => mandar(n)); b.setAttribute('aria-label', 'Casilla ' + n); c.replaceChildren(b); } else c.replaceChildren(); } else c.dataset.ficha = n; } return viva; }
function teclas(l) { const d = nodo('div', 'ideas sigue teclas'); l.forEach(([k, x]) => { const b = boton(k || x, () => mandar(k || x)); if (k) { b.className = 'letra'; b.title = x; b.setAttribute('aria-label', `${k}: ${x}`); } d.append(b); }); return d; }
async function abrir(c) {
  if (corte) corte.abort(); Voz.parar(); const d = await pedir('chat', { id: c }); pagina++; id = c; ir('chat'); portada(false); hoja.replaceChildren(); let q = '';
  for (const [i, m] of d.mensajes.entries()) { if (m.de === 'tu') { q = m.texto; hoja.append(mio(q, i, m.adjunto)); } else { const n = nodo('div', 'atlas'), k = nodo('div'); pintar(k, m.texto); const g = foto(m.imagen); if (g) k.prepend(g); n.append(sello(), k, pie(q, m.texto, m.fuentes, i - 1)); const u = i === d.mensajes.length - 1; if (!tablero(k, u && m.opciones && /^\d$/.test(m.opciones[0][1])) && m.opciones && u) k.after(teclas(m.opciones)); hoja.append(n); } }
  bajar(); lateral(); anima(hoja, [{ opacity: 0 }, { opacity: 1 }], 180);
}

// ---------- portada ----------
const carta = Relieve.portada($('relieve'), '.inicio h2, .inicio p, #caja, #sugiere button');
function portada(si) { document.body.classList.toggle('en-inicio', si); if (si !== carta.vivo) si ? carta.mostrar() : carta.ocultar(); $('sugiere')?.remove(); }
const IDEAS = [
  ['¿Qué pasaría si la Luna desapareciera?', '¿Qué pasaría si dejáramos de dormir?', '¿Por qué el cielo es azul?', '¿Cómo se forman los huracanes?', '¿Qué es un agujero negro?', '¿Por qué bostezamos?'],
  ['Ponme ejercicios de álgebra', 'Grafica x^3 - 3x', 'Resuelve x^2 - 5x + 6 = 0', 'Deriva x^2 * sen(x)', 'Balancea C3H8 + O2 -> CO2 + H2O', 'Se deja caer una piedra desde 45 m, ¿cuánto tarda?', 'Tabla de verdad de p y q -> r'],
  ['Crea una contraseña segura', '¿Cómo protejo mi WhatsApp?', '¿Qué es el phishing?', '¿Cómo empezar en ciberseguridad?'],
  ['Juguemos triqui', 'Juguemos a adivinar el número', 'Juguemos a adivinar la palabra', '¿Cuándo es luna llena?', 'Dime un dato curioso', '2026 en números romanos'],
  ['¿Cómo funciona Internet?', '¿Cómo hago una tutela?', 'Mi celular está lento', '¿Qué cocino hoy?', 'Tips para estudiar', '¿Qué es un eclipse?'],
  ['Crea un QR de https://es.wikipedia.org', 'Crea un QR que diga feliz cumpleaños'],
  ['Compara Colombia y Perú', 'Línea de tiempo de la Revolución francesa', 'Quiz de los delfines', 'Conjuga el verbo caber', 'Lista de mercado para 3 personas', '200.000 con 20% de descuento', '¿Cuánto pago por 5 millones a 12 meses al 2% mensual?', 'Investiga sobre los volcanes y hazme un quiz', 'Pon un temporizador de 10 minutos', 'Palabras que rimen con corazón'],
  ['Hazme una entrevista técnica', 'Entrevista en inglés', 'Quiz de cultura general', 'Quiz de ciencias', '¿Cuándo uso in, on y at?', 'Ponme un acertijo de lógica', 'Escríbeme una carta de renuncia'],
  ['¿Qué clima hace en Bogotá?', '100 dólares a pesos', '¿Qué significa «efímero»?', 'Cuéntame un chiste', 'Receta de arepas'],
  ['¿Quién fue Gabriel García Márquez?', '¿Cuál es la capital de Mongolia?', '¿Cuándo cayó el Imperio romano?', '¿Qué es la Vía Láctea?']];
const alAzar = l => l[Math.floor(Math.random() * l.length)];
function inicio() {
  hoja.replaceChildren(); portada(true); $('titulo').textContent = ''; const d = nodo('div', 'inicio'); d.append(nodo('h2', '', saludo()), nodo('p', '', 'Pregunta, o pásame una foto, un PDF o una tabla. Gratis, sin anuncios y sin rastrearte: corre en tu navegador.')); hoja.append(d);
  const i = nodo('div', 'ideas'); i.id = 'sugiere'; IDEAS.map(alAzar).sort(() => Math.random() - .5).slice(0, 6).forEach(x => i.append(boton(x, () => mandar(x)))); $('caja').after(i); carta.repintar();
}
const saludo = () => { const h = new Date().getHours(); return h < 5 ? '¿Seguimos despiertos?' : h < 12 ? 'Buenos días. ¿Por dónde empezamos?' : h < 19 ? 'Buenas tardes. ¿Qué hacemos?' : 'Buenas noches. ¿Qué hacemos?'; };

// ---------- paginas ----------
const TITULOS = { aprender: 'Aprender', herramientas: 'Herramientas', habilidades: 'Habilidades y plugins', seguridad: 'Seguridad', cerebro: 'Inteligencia artificial', personalidad: 'Privacidad y ajustes', guias: 'Acerca de Atlas' };
function ir(v) {
  const cambia = v !== vistaActual; vistaActual = v; hoja.classList.remove('ancho'); document.body.classList.toggle('chateando', v === 'chat'); $('redactar').hidden = v !== 'chat'; $('alFinal').hidden = true; $('lado').classList.remove('ver'); aguja(v); $('cuenta').setAttribute('aria-current', v === 'cuenta');
  if (v !== 'chat') { portada(false); pagina++; id = null; if (corte) corte.abort(); $('titulo').textContent = TITULOS[v]; hoja.replaceChildren(PAG[v]()); vista.scrollTop = 0; lateral(); if (cambia) anima(hoja, [{ opacity: 0 }, { opacity: 1 }], 180); }
}
function aguja(v) { let b = null; document.querySelectorAll('[data-v]').forEach(x => { const si = x.dataset.v === v; x.setAttribute('aria-current', si); if (si) b = x; }); const a = $('aguja').style; a.opacity = b ? 1 : 0; if (b) { a.translate = `0 ${b.offsetTop}px`; a.height = b.offsetHeight + 'px'; } }
const base = (t, s) => { const d = nodo('div', 'pag'); d.append(nodo('h2', '', t), nodo('p', '', s)); return d; };
const campo = (ejemplo, nombre) => { const e = nodo('input'); e.type = 'text'; e.placeholder = ejemplo; e.setAttribute('aria-label', nombre || ejemplo); return e; };
const enlace = (t, u) => { const a = nodo('a', '', t); a.href = u; if (/^https:/.test(u)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } return a; };
const PAG = {
  cerebro() {
    const d = base('Inteligencia artificial', 'Con ella Atlas conversa, redacta y escribe código. No la necesitas para usar Atlas: es un extra para computadores con buena tarjeta de video. Se descarga una vez y lo que escribes no se envía a nadie.'), z = nodo('div'); d.append(z);
    const pinta = () => {
      if (!z.isConnected && z.children.length) return; z.replaceChildren(); if (!IA.hay) { z.append(nodo('p', 'vacio', (IA.porque || 'Mirando tu equipo…') + (IA.porque ? ' Lo demás funciona igual: lecciones, matemáticas, quices y Wikipedia.' : ''))); return; }
      const tengo = guardado.leer('ia.tengo', []), gb = n => (n / 1e9).toLocaleString('es-CO', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
      MODELOS.forEach(m => {
        const i = nodo('div', 'item'), f = nodo('div', 'fila'), x = nodo('span'), suya = IA.usa === m; x.append(nodo('b', '', m.nombre), nodo('div', 'trozo', m.para)); f.append(x); i.append(f);
        if (suya && IA.activa) f.append(nodo('b', '', 'Encendida'), boton('Apagar', () => { IA.apagar(); IA.alCambiar(); }));
        else if (suya) { f.append(boton('Cancelar', () => { IA.apagar(); IA.alCambiar(); })); if (IA.de && IA.baja < IA.de) { const p = nodo('progress'); p.max = IA.de; p.value = IA.baja; i.append(p, nodo('div', 'trozo', `${tengo.includes(m.clave) ? 'Cargando' : 'Descargando'}: ${gb(IA.baja)} de ${gb(IA.de)} GB`)); } else i.append(nodo('p', 'espera', IA.estado)); }
        else f.append(boton(tengo.includes(m.clave) ? 'Encender' : `Descargar ${m.mb < 1000 ? m.mb + ' MB' : (m.mb / 1000).toLocaleString('es-CO') + ' GB'}`, () => IA.activar(m.clave).then(() => avisar('La IA está lista')).catch(e => avisar(e.message)), 'lleno', tengo.includes(m.clave) ? 'play' : 'bajar'));
        z.append(i);
      });
      if (!IA.usa && IA.estado) z.append(nodo('p', 'error', IA.estado)); if (tengo.length) z.append(boton('Borrar la descarga', async () => { if (await preguntar({ titulo: '¿Borrar la IA descargada?', texto: 'Libera el espacio. Para volver a usarla hay que descargarla otra vez.', si: 'Borrar', peligro: 1 })) { await IA.borrar(); avisar('Borrada'); } }, '', 'basura'));
      if (IA.lenta) z.append(nodo('p', 'trozo', IA.lenta));
      z.append(nodo('p', 'trozo', 'Es Qwen3.5, de Alibaba (licencia Apache 2.0). La descarga viene de Hugging Face, que ve tu dirección de Internet. Es un modelo pequeño y a veces inventa: por eso los datos los contesto con las lecciones y con Wikipedia, y la IA solo redacta, programa y conversa. Revisa lo que escriba antes de usarlo.'));
    }; PAG.cerebro.pinta = pinta; pinta(); return d;
  },
  personalidad() {
    const d = base('Privacidad y ajustes', Cuenta.hay ? 'Atlas no tiene anuncios ni rastreadores. Lo tuyo se queda en este equipo, salvo que crees una cuenta: entonces viaja cifrado. La IA en la nube recibe lo que escribes solo si la aceptas.' : Nube.hay ? 'Atlas no tiene cuentas, anuncios ni rastreadores, y no guarda tus datos fuera de tu equipo. Solo la IA en la nube recibe lo que escribes, y solo si la aceptas.' : 'Atlas no tiene servidor, cuentas, anuncios ni rastreadores. No hay dónde guardar tus datos fuera de tu equipo.');
    const palanca = (t, nota, si, f) => { const l = nodo('label', 'item fila'), c = nodo('input'), s = nodo('span'); c.type = 'checkbox'; c.checked = si; c.onchange = () => f(c.checked); s.append(nodo('b', '', t), nodo('div', 'trozo', nota)); l.append(s, c); return l; };
    const escogeVoz = () => { const l = nodo('label', 'item fila'), s = nodo('span'), e = nodo('select'); s.append(nodo('b', '', 'Voz para leer'), nodo('div', 'trozo', Propia.puede ? `Cercano y Hondo son las voces de Atlas: artificiales, hechas por computador, y hablan sin enviar el texto. La primera vez cargan ${Propia.MB} MB. Las demás son de tu equipo.` : 'Las voces en español de este equipo que no usan Internet.')); const pon = (v, t, si) => { const o = nodo('option', '', t); o.value = v; o.selected = si; e.append(o); }; if (Propia.puede) Propia.VOCES.forEach(([k, t], i) => pon(k, t, Propia.cual === i)); for (const v of Voz.voces) pon(v.name, v.name, Propia.cual < 0 && v === Voz.suya); e.onchange = () => { guardado.poner('voz.cual', e.value); Voz.decir('Hola. Soy Atlas, a tu servicio.'); }; l.append(s, e); return l; };
    d.append(palanca('Consultar Internet', 'Wikipedia y Wikidata para los temas, el Wikcionario para las palabras, Open-Meteo para el clima y la TRM oficial o ExchangeRate-API para las monedas. Solo sale lo que se busca (un tema, una ciudad, una palabra), nunca la conversación ni frases que parezcan personales. Esos sitios ven tu dirección de Internet, como cualquier página que visitas.', red, x => { red = x; modos(); }),
      ...(Nube.hay ? [palanca('IA en la nube', 'Para conversar, redactar y programar. Envía lo que escribes, con los últimos mensajes de esa conversación, a una IA de Cloudflare, que dice no guardarlo ni entrenar con ello. No recibe tus fotos, tus documentos ni las conversaciones sobre una crisis. Atlas también frena las claves y los datos privados que reconoce, pero mejor no los escribas. Tiene un cupo gratis por día.', Nube.acepta, x => Nube.poner(x))] : []),
      ...(Oido.hay ? [palanca('Micrófono', 'Para hablarle a Atlas. Graba solo mientras el botón está encendido. Si tu navegador sabe pasar la voz a texto, lo hace en tu equipo. Si no, el audio va a una IA de Cloudflare, que dice no guardarlo ni entrenar con él. Atlas no lo guarda.', guardado.leer('voz.nube', '') === 'si', x => guardado.poner('voz.nube', x ? 'si' : 'no'))] : []),
      ...(Voz.voces.length || Propia.puede ? [...(Oido.hay ? [palanca('Contestar en voz alta', 'Cuando le hablas, Atlas también te responde hablando. El texto no se envía a ninguna parte.', Voz.contesta, x => guardado.poner('voz.contesta', x ? 'si' : 'no'))] : []), escogeVoz(), ...(Propia.puede ? [palanca('Efecto de asistente futurista', 'Un eco corto en las voces Cercano y Hondo.', Propia.efecto, x => { guardado.poner('voz.efecto', x ? 'si' : 'no'); if (Propia.lista && Propia.cual >= 0) Voz.decir('Hola. Soy Atlas, a tu servicio.'); })] : [])] : []),
      ...(Cuenta.puedeMejorar ? [palanca('Ayudar a mejorar Atlas', 'Solo para mayores de 18. ' + Cuenta.MEJORA, guardado.leer('mejorar', '') === 'si', x => guardado.poner('mejorar', x ? 'si' : 'no'))] : []),
      palanca('Animaciones', 'Apágalas si te distraen o si tu equipo va lento.', !calma.matches, animar));
    d.append(nodo('h3', '', 'Qué se guarda y dónde')); const l = nodo('ul'); ['Tus conversaciones, tarjetas, habilidades y notas de los quices: ' + (Cuenta.s ? 'en este navegador y, cifradas, en tu cuenta. Las de momentos difíciles, solo aquí.' : 'solo en este navegador.'), 'Las fotos y los archivos que adjuntas se leen en tu equipo y no se guardan: en la conversación queda una miniatura y lo que Atlas respondió.', 'Si usas un computador compartido, otra persona podría abrirlas. Bórralas al terminar o usa una ventana privada.', 'Si borras los datos del navegador, se pierden. Guarda una copia si te importan.', 'El sitio donde está publicada la página (GitHub) registra las visitas, como todos los sitios. Atlas no recibe esos datos.'].forEach(x => l.append(nodo('li', '', x))); d.append(l);
    const f = nodo('div', 'fila'), lee = nodo('input'); lee.type = 'file'; lee.accept = '.json'; lee.hidden = true;
    f.append(boton('Guardar una copia', () => { const x = {}; for (const k of guardado.claves()) x[k] = localStorage.getItem(k); descargar(`atlas_copia_${new Date().toLocaleDateString('en-CA')}.json`, JSON.stringify({ atlas: 1, datos: x }), 'application/json'); }, '', 'bajar'),
      boton('Traer una copia', () => lee.click(), '', 'carpeta'), boton('Borrar todo', async () => { if (await preguntar({ titulo: '¿Borrar todo lo guardado?', texto: 'Se borran tus conversaciones, tarjetas, habilidades y notas de este navegador. No se puede deshacer.' + (Cuenta.s ? ' También se cierra tu sesión. Lo guardado en tu cuenta sigue allá: para borrarlo, entra a «Tu cuenta».' : ''), si: 'Borrar todo', peligro: 1 })) { if (Cuenta.s) { await Cuenta.mio('/salir').catch(() => {}); await Cuenta.olvidar(true); } borrarTodo(); location.reload(); } }, 'peligro', 'basura'), lee);
    lee.onchange = async () => { const a = lee.files[0]; lee.value = ''; if (!a) return; try { if (a.size > 12e6) throw 0; const j = JSON.parse(await a.text()); if (j.atlas !== 1 || typeof j.datos !== 'object') throw 0; const K = Object.entries(j.datos).filter(([k, v]) => /^atlas\.[\w.]{1,60}$/.test(k) && typeof v === 'string'); if (!await preguntar({ titulo: '¿Traer esta copia?', texto: 'Reemplaza lo que tienes guardado ahora en este navegador.', si: 'Traer' })) return; borrarTodo(); for (const [k, v] of K) localStorage.setItem(k, v); location.reload(); } catch (e) { avisar('Ese archivo no es una copia de Atlas.'); } };
    d.append(f, nodo('h3', '', 'Cómo está protegida')); const p = nodo('ul'); ['Todo lo que ejecuta viene de esta misma página: ningún programa de terceros.', 'El navegador tiene orden de conectarse solo a este sitio, a los de consulta que ves arriba' + (Nube.hay ? ', a la IA en la nube si la aceptas' : '') + (Cuenta.hay ? ', al servicio de cuentas si creas una' : '') + ' y, si descargas la IA, a Hugging Face.', 'Los textos se limpian antes de mostrarse, para que nadie meta código en ellos.', 'El código que pruebas corre en un cuarto aislado, sin Internet y sin ver tus conversaciones.', 'El programa entero es público: cualquiera puede revisarlo.'].forEach(x => p.append(nodo('li', '', x)));
    d.append(p, nodo('p', 'trozo', 'Ninguna página puede protegerte de un virus que ya esté en tu equipo ni de una extensión maliciosa del navegador. Mantén ambos al día.')); if (Cuenta.hay) { const x = nodo('p'); x.append(enlace('Política de datos de las cuentas', 'privacidad.html')); d.append(x); } return d;
  },
  guias() {
    const d = base('Acerca de Atlas', 'Un profesor gratuito para cualquiera que quiera aprender. Lo creó Alejandro, en Colombia.'), l = nodo('ul'), f = nodo('div', 'fila'); f.append(boton('Compartir Atlas', compartir, 'lleno', 'compartir')); if (instala) f.append(boton('Instalar en este equipo', async () => { const x = instala; instala = null; await x.prompt(); ir('guias'); }, '', 'bajar')); d.append(f);
    ['Puede equivocarse. Confirma lo importante con otra fuente.', 'Lo que dice de salud, leyes o dinero es para orientarte; no reemplaza a un profesional.', 'En una emergencia en Colombia, llama al 123.'].forEach(x => l.append(nodo('li', '', x))); d.append(l, nodo('h3', '', 'Hecho con'));
    const c = nodo('ul'); [['SymPy y mpmath', 'cálculo exacto (BSD)'], ['Pyodide', 'Python dentro del navegador (MPL 2.0)'], ['bge-m3, de BAAI', 'de ahí se aprendió el significado de las palabras (MIT)'], ['Wikipedia, Wikcionario y Wikimedia Commons', 'artículos, palabras e imágenes (CC BY-SA 4.0 y otras licencias libres)'], ['Wikidata', 'los datos sueltos: quién gobierna, poblaciones, equipos (CC0)'], ['Open-Meteo', 'el clima (CC BY 4.0)'], ['ExchangeRate-API y datos.gov.co', 'las monedas y la TRM'], ['Qwen3.5, de Alibaba', 'la IA opcional (Apache 2.0)'], ['Transformers.js y ONNX Runtime', 'para correrla en el navegador (Apache 2.0 y MIT)'], ['Supertonic 3, de Supertone', 'las voces Cercano y Hondo, que son artificiales (OpenRAIL-M)'], ['Whisper, de OpenAI', 'pasar la voz a texto, en la nube (MIT)'], ['Tesseract', 'leer las letras de una imagen (Apache 2.0)'], ['PDF.js, de Mozilla', 'leer PDF (Apache 2.0)'], ['jsQR y qrcode-generator', 'leer y crear códigos QR (Apache 2.0 y MIT)'], ['Archivo, de Omnibus-Type', 'la letra (OFL)']].forEach(([a, b]) => { const x = nodo('li'); x.append(nodo('b', '', a), ': ' + b); c.append(x); });
    const p = nodo('p'); p.append(enlace('Licencias completas', 'licencias.txt')); if (Cuenta.hay) p.append(' · ', enlace('Política de datos', 'privacidad.html')); d.append(c, p); return d;
  }
};

// ---------- compartir, instalar y actualizar ----------
let instala = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); instala = e; });
async function compartir() { const d = { title: 'Atlas', text: 'Atlas: un profesor gratis en el navegador. Sin anuncios y sin tener que crear una cuenta.', url: SITIO }; if (navigator.share) try { return await navigator.share(d); } catch (e) { if (e.name === 'AbortError') return; } await copiar(d.url); avisar('Enlace copiado. Pégalo donde quieras.'); }
function hayNueva() { if ($('nueva')) return; const b = boton('Hay una versión nueva. Actualizar', () => location.reload(), 'lleno', 'repetir'); b.id = 'nueva'; document.querySelector('.barra').append(b); }

// ---------- lado ----------
const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function lateral() {
  const l = [], dia = 864e5, hoy = new Date().setHours(0, 0, 0, 0); let grupo = '';
  E.chats.forEach(c => { const t = c.fecha * 1000, g = t >= hoy ? 'Hoy' : t >= hoy - dia ? 'Ayer' : t >= hoy - 7 * dia ? 'Esta semana' : 'Antes'; if (g !== grupo) l.push(nodo('h3', '', grupo = g));
    const f = nodo('div', 'chat' + (c.id === id ? ' actual' : '')), b = boton(c.titulo, () => abrir(c.id), 'abrir'); b.title = c.titulo; if (c.id === id && vistaActual === 'chat') $('titulo').textContent = c.titulo; f.append(b, botonIcono('x', 'Borrar ' + c.titulo, async () => { if (!await preguntar({ titulo: '¿Borrar esta conversación?', texto: `«${c.titulo}» se borra para siempre.`, si: 'Borrar', peligro: 1 })) return; await pedir('borrar', { id: c.id }); if (c.id === id) nuevo(); refrescar(); }, 'x')); l.push(f); });
  $('chats').replaceChildren(...(l.length ? l : [nodo('div', 'trozo', 'Aquí quedan tus conversaciones.')]));
}
const verEstado = () => { $('vel').textContent = Cerebro.estado !== 'Listo' ? Cerebro.estado : IA.activa ? 'IA encendida' : IA.usa ? 'Preparando la IA…' : 'Listo, en tu navegador'; };
Cerebro.alCambiar = verEstado; IA.alCambiar = () => { verEstado(); document.querySelector('[data-v=cerebro]').hidden = !IA.hay; if (vistaActual === 'cerebro') PAG.cerebro.pinta?.(); };
async function refrescar() { E = await pedir('estado'); lateral(); }
function nuevo() { if (corte) corte.abort(); Voz.parar(); pagina++; id = null; ir('chat'); inicio(); $('buscar').value = ''; lateral(); $('texto').focus(); }
function modos() { $('red').setAttribute('aria-pressed', red); cofre.poner('red', red ? null : '0'); }

// ---------- paleta: Ctrl+K ----------
async function paleta() {
  const d = $('paleta'); if (d.open) return d.close(); const q = campo('Escribe para buscar una sección o un chat', 'Buscar o ir a'), z = nodo('div'); let k = 0;
  const cosas = () => [['Ir a', [['Inicio', 'chat', nuevo], ...Object.entries(TITULOS).filter(([v]) => v !== 'cuenta' || Cuenta.hay).map(([v, t]) => [t, v === 'cuenta' ? 'personalidad' : v, async () => { await refrescar(); ir(v); }])]], ['Hacer', [['Cambiar entre claro y oscuro', 'luna', () => ponerTema(Relieve.oscuro() ? 'claro' : 'oscuro')], [red ? 'Dejar de consultar Internet' : 'Consultar Internet', 'red', () => $('red').click()], [calma.matches ? 'Encender las animaciones' : 'Apagar las animaciones', 'ojo', () => animar(calma.matches)], ['Compartir Atlas', 'compartir', compartir], ['Jugar', 'examen', () => { nuevo(); mandar('juguemos'); }], ['Hacer un quiz', 'examen', () => { nuevo(); mandar('quiz'); }], ['Ensayar una entrevista', 'chat', () => { nuevo(); mandar('quiero practicar una entrevista'); }], ['Repasar mis tarjetas', 'repetir', () => { nuevo(); mandar('repasemos'); }], ['Crear una contraseña segura', 'seguridad', () => { nuevo(); mandar('crea una contraseña segura'); }]]], ['Conversaciones', E.chats.map(c => [c.titulo, 'chat', () => abrir(c.id)])]];
  const llenar = () => { const t = llano(q.value); z.replaceChildren(); for (const [g, l] of cosas()) { const x = l.filter(c => llano(c[0]).includes(t)).slice(0, t ? 8 : g === 'Ir a' || g === 'Hacer' ? 14 : 4); if (x.length) { z.append(nodo('h3', '', g)); x.forEach(c => { const b = boton('', () => { d.close(); c[2](); }); b.append(icono(c[1]), nodo('span', '', c[0])); b.onpointermove = () => marca([...z.querySelectorAll('button')].indexOf(b)); z.append(b); }); } } if (!z.children.length) z.append(nodo('p', '', 'No encontré nada con ese nombre.')); marca(0); };
  const marca = n => { const b = [...z.querySelectorAll('button')]; if (!b.length) return; k = (n + b.length) % b.length; b.forEach((x, i) => x.setAttribute('aria-selected', i === k)); b[k].scrollIntoView({ block: 'nearest' }); };
  q.oninput = llenar; q.onkeydown = e => { if (e.key === 'ArrowDown') { e.preventDefault(); marca(k + 1); } if (e.key === 'ArrowUp') { e.preventDefault(); marca(k - 1); } if (e.key === 'Enter') { e.preventDefault(); z.querySelectorAll('button')[k]?.click(); } };
  d.onclick = e => { if (e.target === d) d.close(); }; d.replaceChildren(q, z); llenar(); d.showModal(); q.focus();
}

// ---------- tema ----------
const TEMAS = ['', 'claro', 'oscuro'];
function ponerTema(t) { if (t) raiz.dataset.tema = t; else delete raiz.dataset.tema; cofre.poner('tema', t || null); verTema(); carta.repintar(); }
function verTema() { const t = raiz.dataset.tema || '', b = $('tema'), n = { '': 'Tema: como tu equipo', claro: 'Tema: claro', oscuro: 'Tema: oscuro' }[t]; b.replaceChildren(icono({ '': 'auto', claro: 'sol', oscuro: 'luna' }[t])); b.title = n; b.setAttribute('aria-label', n); }
$('tema').onclick = () => ponerTema(TEMAS[(TEMAS.indexOf(raiz.dataset.tema || '') + 1) % 3]);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => ponerTema(raiz.dataset.tema || ''));

function alto() { const t = $('texto'); t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; t.style.overflowY = t.scrollHeight > 220 ? 'auto' : 'hidden'; }

// ---------- enchufes ----------
document.querySelectorAll('[data-v]').forEach(b => { b.prepend(icono(b.dataset.v)); b.title = TITULOS[b.dataset.v]; b.onclick = () => ir(b.dataset.v); });
for (const [k, i] of Object.entries({ nuevo: 'mas', irA: 'lupa', menu: 'menu', plegar: 'plegar', red: 'red', alFinal: 'baja', adjuntar: 'clip', mic: 'mic' })) $(k).prepend(icono(i));
$('enviar').append(icono('sube', 'sube'), icono('alto', 'alto'));
$('nuevo').onclick = $('casa').onclick = nuevo; $('nuevo').title = 'Nueva conversación'; $('irA').onclick = paleta; $('menu').onclick = () => $('lado').classList.toggle('ver'); $('velo').onclick = () => $('lado').classList.remove('ver');
const verPlegar = () => { const p = raiz.classList.contains('plegado'), n = p ? 'Abrir el menú' : 'Recoger el menú'; $('plegar').title = n; $('plegar').setAttribute('aria-label', n); }; $('plegar').onclick = () => { raiz.classList.toggle('plegado'); cofre.poner('plegado', raiz.classList.contains('plegado') ? '1' : '0'); verPlegar(); aguja(vistaActual); };
$('cuenta').onclick = () => ir('cuenta'); $('enviar').onclick = () => mandar();
$('elegir').accept = Adjuntos.ACEPTA; $('adjuntar').onclick = () => $('elegir').click(); $('elegir').onchange = e => { Adjuntos.poner(e.target.files[0]); e.target.value = ''; $('texto').focus(); };
$('texto').addEventListener('paste', e => { const f = [...e.clipboardData.files][0]; if (f) { e.preventDefault(); Adjuntos.poner(f); } });
{ const m = document.querySelector('main'); let n = 0; const trae = e => [...e.dataTransfer?.types || []].includes('Files'); m.addEventListener('dragenter', e => { if (trae(e)) { n++; m.classList.add('soltar'); } }); m.addEventListener('dragleave', e => { if (trae(e) && --n < 1) { n = 0; m.classList.remove('soltar'); } }); addEventListener('dragover', e => { if (trae(e)) e.preventDefault(); }); addEventListener('drop', e => { if (!trae(e)) return; e.preventDefault(); n = 0; m.classList.remove('soltar'); if (vistaActual !== 'chat') nuevo(); Adjuntos.poner(e.dataTransfer.files[0]); }); }
$('texto').oninput = () => { alto(); barra(); }; $('texto').onkeydown = e => { if (teclaBarra(e)) return; if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!corte) mandar(); } };
$('red').onclick = () => { red = !red; modos(); avisar(red ? 'Internet encendida: solo sale lo que se busca' : 'Internet apagada: nada sale de tu equipo'); };
let tb; $('buscar').oninput = e => { clearTimeout(tb); tb = setTimeout(async () => { const q = e.target.value.trim(); if (q.length < 2) { lateral(); return; } const x = (await pedir('buscar', { texto: q })).resultados; if (e.target.value.trim() !== q) return; $('chats').replaceChildren(...(x.length ? x.map(c => { const f = nodo('div'), h = nodo('div', 'chat'); h.append(boton(c.titulo, () => abrir(c.id), 'abrir')); f.append(h, nodo('div', 'trozo', c.trozo)); return f; }) : [nodo('div', 'trozo', 'Sin resultados')])); }, 250); };
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); paleta(); } else if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !document.querySelector('dialog[open]') && vistaActual === 'chat') { e.preventDefault(); $('texto').focus(); } else if (e.key === 'Escape') $('lado').classList.remove('ver'); });
addEventListener('resize', () => aguja(vistaActual));
document.fonts?.ready.then(() => { aguja(vistaActual); carta.repintar(); });
verTema(); verPlegar(); modos(); enviando(false); E = ACCIONES.estado(); portada(true); inicio(); lateral(); Cerebro.alCambiar();
IA.mirar().catch(() => {});
Cerebro.listo.catch(e => { if (vistaActual === 'chat' && !id) { const p = hoja.querySelector('.inicio p'); if (p) { p.className = 'error'; p.textContent = e.message; } } });
if ('serviceWorker' in navigator && isSecureContext) { if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', hayNueva); navigator.serviceWorker.register(politica.createScriptURL(SITIO + 'sw.js'), { updateViaCache: 'none' }).catch(() => {}); }
