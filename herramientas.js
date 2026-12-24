// Lo que Atlas sabe usar, y los atajos: escribe «/» en la caja para verlos. Un atajo propio es un texto con huecos; no ejecuta codigo de nadie.
const ATAJOS = [
  ['clima', '¿Qué clima hace en {texto}?', 'El clima de una ciudad'], ['dolar', '{texto} dólares a pesos', 'Pasa dólares a pesos'], ['define', '¿Qué significa {texto}?', 'Busca una palabra en el diccionario'],
  ['resuelve', 'resuelve {texto}', 'Resuelve paso a paso'], ['grafica', 'grafica {texto}', 'Dibuja una función'], ['quiz', 'quiz de {texto}', 'Te pregunto sobre un tema'],
  ['qr', 'crea un QR de {texto}', 'Hace un código QR'], ['carta', 'hazme una carta de {texto}', 'Una carta lista para copiar'], ['receta', 'receta de {texto}', 'Una receta con sus pasos'], ['ingles', '¿cómo se dice {texto} en inglés?', 'Una palabra en inglés'], ['clave', 'crea una contraseña segura', 'Una contraseña al azar'], ['juego', 'juguemos', 'Jugar un rato'],
];
const misAtajos = () => guardado.leer('atajos', []).filter(a => Array.isArray(a) && /^[a-zñ0-9_-]{2,20}$/.test(a[0]) && typeof a[1] === 'string').slice(0, 40).map(([n, t]) => [n, t.slice(0, 600), 'Atajo tuyo']);
const todosAtajos = () => { const m = misAtajos(), s = new Set(m.map(a => a[0])); return [...m, ...ATAJOS.filter(a => !s.has(a[0]))]; };
// «/clima Cali» → «¿Qué clima hace en Cali?». null si falta algo
function expandir(t) {
  const m = /^\/([a-zñ0-9_-]+)(?:\s+([\s\S]+))?$/i.exec(t); if (!m) return t; const a = todosAtajos().find(x => x[0] === m[1].toLowerCase()); if (!a) { avisar(`No hay un atajo /${m[1]}. Escribe / para verlos.`); return null; }
  if (/\{texto\}/.test(a[1]) && !m[2]) { $('texto').value = `/${a[0]} `; $('texto').focus(); avisar(`Escribe algo después de /${a[0]}`); return null; } return /\{texto\}/.test(a[1]) ? a[1].replaceAll('{texto}', () => m[2]) : a[1] + (m[2] ? '\n\n' + m[2] : '');
}
let marcada = 0;
function barra() {
  const z = $('barra'), m = /^\/([a-zñ0-9_-]*)$/i.exec($('texto').value), L = m ? todosAtajos().filter(a => a[0].startsWith(m[1].toLowerCase())) : []; z.hidden = !L.length; marcada = 0; z.replaceChildren(...L.map((a, i) => { const b = boton('', () => elegirAtajo(a)); b.append(nodo('b', '', '/' + a[0]), nodo('span', '', a[2])); b.setAttribute('role', 'option'); b.setAttribute('aria-selected', i === 0); b.tabIndex = -1; return b; }));
}
function elegirAtajo(a) { $('barra').hidden = true; if (/\{texto\}/.test(a[1])) { $('texto').value = `/${a[0]} `; $('texto').focus(); } else { $('texto').value = ''; mandar('/' + a[0]); } }
function teclaBarra(e) {
  const z = $('barra'); if (z.hidden) return false; const B = [...z.children]; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); marcada = (marcada + (e.key === 'ArrowDown' ? 1 : -1) + B.length) % B.length; B.forEach((b, i) => b.setAttribute('aria-selected', i === marcada)); B[marcada].scrollIntoView({ block: 'nearest' }); return true; }
  if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); B[marcada].click(); return true; } if (e.key === 'Escape') { z.hidden = true; return true; } return false;
}
const paginaHerramientas = () => {
  const d = base('Herramientas', 'Lo que Atlas sabe usar para responderte. No hay que elegirlas: las usa cuando hacen falta.'), z = nodo('div', 'cajon'); hoja.classList.add('ancho');
  const di = t => () => { nuevo(); mandar(t); }, adj = () => { nuevo(); $('elegir').click(); }, ojos = IA.ojos && IA.hay;
  for (const [ico, t, n, b, f] of [
    ['foto', 'Leer fotos y capturas', 'Saca el texto de una foto, resuelve los ejercicios que encuentre y revisa si una captura es una estafa.', 'Elegir una foto', adj],
    ...(IA.ojos ? [['ojo', 'Ver qué hay en una foto', IA.hay ? 'Con la IA encendida, Atlas mira la imagen y te cuenta qué ve. Todo en tu equipo.' : 'Necesita la IA, que no puede correr en este equipo.', ojos ? 'Ver la IA' : '', () => ir('cerebro')]] : []),
    ['guias', 'Leer documentos', 'PDF, Word, PowerPoint y texto. Pide un resumen o pregunta algo: te muestra la frase y la página.', 'Elegir un archivo', adj],
    ['examen', 'Hacer cuentas con tablas', 'Excel y CSV. Totales, promedios, el mayor, por ciudad o por mes, y con gráfica.', 'Elegir una tabla', adj],
    ['matraz', 'Matemáticas exactas', 'Ecuaciones, derivadas, integrales y gráficas, con los pasos y la comprobación.', 'Probar', di('resuelve x^2 - 5x + 6 = 0')],
    ['red', 'Consultar Internet', red ? 'Encendida. Wikipedia, Wikidata, clima, dólar y diccionario. Solo sale lo que se busca.' : 'Apagada. Atlas responde solo con lo que ya sabe.', red ? 'Apagar' : 'Encender', () => { red = !red; modos(); ir('herramientas'); }],
    ['play', 'Ejecutar Python', 'Corre un programa en un cuarto aislado, sin Internet y sin ver tus conversaciones.', 'Probar', di('ejecuta este código:\n```python\nfor i in range(1, 6):\n    print(i, "al cuadrado es", i ** 2)\n```')],
    ['seguridad', 'Revisar mensajes y enlaces', 'Busca señales de estafa sin abrir nada. También mide y crea contraseñas.', 'Abrir', () => ir('seguridad')],
    ['construir', 'Crear códigos QR', 'De un enlace o de un texto. No caducan y no pasan por ningún sitio.', 'Probar', () => { nuevo(); $('texto').value = '/qr '; $('texto').focus(); }],
  ]) { const c = nodo('article', 'util'), h = nodo('h3', '', t); h.prepend(icono(ico)); c.append(h, nodo('p', '', n)); if (b) c.append(boton(b, f)); z.append(c); }
  d.append(z, nodo('h3', '', 'Tus atajos'), nodo('p', '', 'Guarda un pedido que repites y llámalo con la barra. Donde vaya lo que cambia, escribe {texto}. Por ejemplo, «lista» con el texto «Explícame {texto} con un ejemplo».'));
  const l = nodo('div'), form = nodo('form', 'nuevo-atajo'), n = campo('nombre', 'Nombre del atajo'), t = campo('Lo que quieres que haga, con {texto}', 'Qué hace el atajo'), g = boton('Guardar', null, 'lleno'); n.maxLength = 20; t.maxLength = 600; g.type = 'submit'; form.append(n, t, g); d.append(form, l);
  const pinta = () => l.replaceChildren(...misAtajos().map(([k, x]) => { const f = nodo('div', 'item fila'), s = nodo('span'); s.append(nodo('b', '', '/' + k), nodo('div', 'trozo', x)); f.append(s, botonIcono('x', 'Borrar /' + k, () => { guardado.poner('atajos', guardado.leer('atajos', []).filter(a => a[0] !== k)); pinta(); })); return f; }));
  form.onsubmit = e => { e.preventDefault(); const k = llano(n.value).replace(/^\//, '').replace(/\s+/g, '-'), x = t.value.trim(); if (!/^[a-z0-9_-]{2,20}$/.test(k)) return avisar('El nombre va en una palabra, con letras o números.'); if (x.length < 3) return avisar('Escribe qué debe hacer.'); guardado.poner('atajos', [[k, x], ...guardado.leer('atajos', []).filter(a => a[0] !== k)].slice(0, 40)); n.value = t.value = ''; pinta(); avisar(`Listo. Escribe /${k} en el chat.`); };
  pinta(); d.append(nodo('p', 'trozo', 'Un atajo es solo texto: no puede ejecutar programas ni conectarse a otros sitios. Por eso es seguro pasarle el tuyo a otra persona.')); return d;
};
