// Aprender y Seguridad. Usa las piezas de atlas.js.
const lectura = t => { const d = nodo('div', 'lectura prosa-libre'), k = nodo('div'); pintar(k, t); d.append(k); return d; };
const volverA = (texto, f) => { const b = boton(texto, f, 'vuelve', 'atras'); return b; };
const listo = p => p.catch(e => { console.log(e); });

// ---------- aprender ----------
PAG.herramientas = paginaHerramientas;
PAG.aprender = () => {
  const d = base('Aprender', 'Lecciones cortas y preguntas comprobadas. Tu avance queda en este navegador.'), z = nodo('div'); d.append(z);
  const inicioA = () => listo(pedir('escuela').then(s => {
    d.classList.remove('sub'); z.replaceChildren(); const m = nodo('div', 'medidas'), una = (n, t) => { const x = nodo('div', 'medida'); x.append(nodo('b', '', n), nodo('span', '', t)); m.append(x); };
    una(plural(s.racha, 'día', 'días'), 'Seguidos estudiando'); una(String(s.hoy), 'Tarjetas para hoy'); const T = Object.values(Object.fromEntries(s.quices.map(q => [q.clave, q.notas || [0, 0]]))), bien = T.reduce((a, x) => a + x[0], 0), todas = T.reduce((a, x) => a + x[1], 0); una(todas ? Math.round(100 * bien / todas) + ' %' : '–', 'De acierto en los quices'); z.append(m);
    const f = nodo('div', 'fila'); f.append(boton(s.hoy ? `Repasar ${plural(s.hoy, 'tarjeta', 'tarjetas')}` : 'Repasar', () => preguntarle('repasemos'), s.hoy ? 'lleno' : '', 'repetir'), boton('Nueva tarjeta', async () => { const p = await preguntar({ titulo: 'La pregunta', texto: 'Por ejemplo: ¿Capital de Perú?', campo: '', si: 'Seguir' }); if (!p) return; const r = await preguntar({ titulo: p, texto: 'La respuesta, corta.', campo: '', si: 'Guardar' }); if (r) preguntarle(`guarda tarjeta: ${p.replace(/=/g, ' ')} = ${r}`); }, '', 'mas')); if (s.tarjetas) f.append(boton(`Ver las ${s.tarjetas}`, () => mazo(s.mazo), '', 'guias')); z.append(f);
    z.append(nodo('h3', '', 'Materias')); const c = nodo('div', 'materias'); s.materias.forEach(x => {
      const b = nodo('button', 'materia'), n = x.notas; b.append(nodo('b', '', x.nombre), nodo('span', 'trozo', plural(x.temas, 'lección', 'lecciones') + (x.preguntas ? ` y ${x.preguntas} preguntas` : x.ejercicios ? ' y ejercicios sin fin' : ''))); if (n) { const t = nodo('div', 'tira'), i = nodo('i'); t.append(i); t.title = `${n[0]} de ${n[1]} bien`; b.append(t); requestAnimationFrame(() => requestAnimationFrame(() => { i.style.width = 100 * n[0] / n[1] + '%'; })); } b.onclick = () => materia(x); c.append(b);
    }); z.append(c);
    z.append(nodo('h3', '', 'Ponte a prueba')); const q = nodo('div', 'ideas'); s.quices.forEach(x => q.append(boton(x.nombre, () => preguntarle(`quiz de ${x.nombre.toLowerCase()}`), '', 'examen'))); z.append(q);
    const pide = { tecnica: 'entrevista técnica', humana: 'entrevista con recursos humanos', ingles: 'entrevista en inglés', ciberseguridad: 'entrevista de ciberseguridad' }, en = nodo('div', 'ideas'); (s.entrevistas || []).forEach(x => en.append(boton(x.nombre, () => preguntarle(pide[x.clave] || `hazme una entrevista de ${x.clave}`), '', 'chat'))); if (en.children.length) z.append(nodo('h3', '', 'Ensaya una entrevista'), nodo('p', 'trozo', 'Atlas pregunta, tú respondes y compara lo que dijiste con los puntos que busca un entrevistador.'), en);
  }));
  const materia = x => listo(pedir('escuela', { libro: x.clave }).then(r => {
    d.classList.add('sub');    z.replaceChildren(volverA('Aprender', inicioA), nodo('h3', 'grande', r.nombre)); const f = nodo('div', 'fila'); if (x.preguntas) f.append(boton('Hacer un quiz', () => preguntarle(`quiz de ${x.nombre.toLowerCase()}`), 'lleno', 'examen')); if (x.ejercicios) f.append(boton('Hacer ejercicios', () => preguntarle('ponme ejercicios de matemáticas'), 'lleno', 'examen'));
    const b = nodo('input'), l = nodo('div', 'temas'); b.type = 'search'; b.placeholder = 'Buscar un tema'; b.setAttribute('aria-label', 'Buscar un tema'); f.append(b); z.append(f, l);
    const ver = () => { const q = llana(b.value); l.replaceChildren(...r.temas.filter(t => llana(t[1]).includes(q)).map(t => boton(mayus(t[1]), () => leccion(x, r, r.temas.indexOf(t))))); }; b.oninput = ver; ver(); vista.scrollTop = 0;
  }));
  const leccion = (x, r, i) => listo(pedir('escuela', { libro: x.clave, n: r.temas[i][0] }).then(t => {
    z.replaceChildren(volverA(r.nombre, () => materia(x)), nodo('h3', 'grande', mayus(t.titulo)), lectura(t.texto)); const f = nodo('div', 'fila pasa'); if (i) f.append(boton(mayus(r.temas[i - 1][1]), () => leccion(x, r, i - 1), '', 'atras')); f.append(nodo('span')); if (i < r.temas.length - 1) { const s = boton(mayus(r.temas[i + 1][1]), () => leccion(x, r, i + 1), 'lleno'); s.append(icono('sigue')); f.append(s); } const g = nodo('div', 'ideas'); g.append(...(IA.lista ? [boton('Explícamelo con un ejemplo', () => preguntarle(`Explícame ${t.titulo} con un ejemplo de la vida diaria`))] : []), boton('Crea tarjetas de esto', () => preguntarle(`crea tarjetas de ${t.titulo}`))); z.append(g, f); vista.scrollTop = 0;
  }));
  const mazo = l => { d.classList.add('sub'); z.replaceChildren(volverA('Aprender', inicioA), nodo('h3', 'grande', 'Tus tarjetas')); l.forEach(c => { const f = nodo('div', 'item sin fila'), s = nodo('span'), falta = Math.ceil((c.toca * 1000 - Date.now()) / 864e5); s.append(nodo('b', '', c.p), nodo('div', '', c.r), nodo('div', 'trozo', `${c.mazo}. ${falta <= 0 ? 'Toca hoy' : `Vuelve en ${plural(falta, 'día', 'días')}`}`)); f.append(s, botonIcono('x', 'Quitar tarjeta', async () => { await pedir('escuela', { tarjeta: c.id }); f.remove(); })); z.append(f); }); vista.scrollTop = 0; };
  inicioA(); return d;
};
const llana = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), mayus = t => t[0].toUpperCase() + t.slice(1);
function preguntarle(t) { nuevo(); mandar(t); }

// ---------- seguridad ----------
PAG.seguridad = () => {
  const d = base('Seguridad', 'Revisa un mensaje, una contraseña o tu código. Lo que escribas aquí no se guarda ni sale de tu equipo.'), p = nodo('div', 'pest'), z = nodo('div'); d.append(p, z); let cual = 'mensaje';
  const area = (ejemplo, filas, texto, hacer) => { const t = nodo('textarea'), r = nodo('div'), b = boton(texto, async () => { if (!t.value.trim()) return t.focus(); b.disabled = true; try { r.replaceChildren(lectura((await hacer(t.value)).texto)); } finally { b.disabled = false; } }, 'lleno', 'lupa'); t.rows = filas; t.placeholder = ejemplo; t.setAttribute('aria-label', texto); z.replaceChildren(t, b, r); t.focus(); };
  const V = {
    mensaje: ['Un mensaje', () => area('Pega el SMS, correo o enlace que te parece raro', 6, 'Buscar señales de estafa', t => pedir('proteger', { mensaje: t }))],
    clave: ['Contraseñas', () => {
      const e = nodo('input'), r = nodo('div', 'mide'), g = nodo('div', 'item'), ver = nodo('label', 'trozo'), o = nodo('input'); e.type = 'password'; e.autocomplete = 'off'; e.placeholder = 'Escribe una contraseña para medirla'; e.setAttribute('aria-label', 'Contraseña para medir'); o.type = 'checkbox'; ver.append(o, 'Mostrar'); o.onchange = () => { e.type = o.checked ? 'text' : 'password'; }; let n = 0;
      const mide = async () => { const v = e.value, yo = ++n; if (!v) return r.replaceChildren(); const x = await pedir('proteger', { clave: v }); if (yo !== n) return; const t = nodo('div', 'tira'), i = nodo('i'), c = nodo('p'); i.style.width = Math.min(100, x.bits / .9) + '%'; i.style.background = ['var(--alerta)', 'var(--alerta)', '#b98a12', 'var(--bien)', 'var(--bien)'][x.nota]; t.append(i); const seg = x.mal === 'al instante'; c.append(nodo('b', '', x.dice), x.bien === 'al instante' ? '. La adivinan al instante.' : `. Si el sitio la guarda bien, tardarían ${x.bien} en adivinarla; si la guarda mal, ${seg ? 'nada' : x.mal}.`); r.replaceChildren(t, c); if (x.razones.length) r.append(nodo('p', 'trozo', 'La debilita: ' + x.razones.join(', ') + '.')); };
      e.oninput = () => mide(); const sale = nodo('div'), crear = async () => { const x = await pedir('proteger', { crear: 18 }); sale.replaceChildren(...[[x.clave, 'Para un gestor de contraseñas'], [x.frase, 'Para recordar de memoria']].map(([c, t]) => { const f = nodo('div', 'fila'), s = nodo('span'); s.append(nodo('code', '', c), nodo('div', 'trozo', t)); f.append(s, boton('Copiar', ev => copiar(c, ev.currentTarget), '', 'copiar')); return f; })); }; g.append(nodo('b', '', 'Crear una nueva'), sale, boton('Crear otra', crear, '', 'repetir')); z.replaceChildren(e, ver, r, g); listo(crear()); e.focus();
    }],
    codigo: ['Mi código', () => area('Pega aquí un archivo o una función', 12, 'Buscar fallas de seguridad', t => pedir('proteger', { codigo: t }))],
    aprende: ['Aprender', () => { z.replaceChildren(nodo('p', '', 'Desde qué es una contraseña segura hasta cómo empezar en ciberseguridad.')); const i = nodo('div', 'ideas'); [['Quiz de ciberseguridad', 'quiz de ciberseguridad'], ['Cómo empezar en ciberseguridad', '¿Cómo empezar en ciberseguridad?'], ['Reconocer una estafa', 'estafas comunes'], ['OWASP Top 10', 'OWASP Top 10'], ['Programar seguro', 'desarrollo seguro'], ['Me hackearon la cuenta', 'me hackearon la cuenta']].forEach(([t, q]) => i.append(boton(t, () => preguntarle(q)))); z.append(i); }],
  };
  const pon = k => { cual = k; [...p.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); V[k][1](); }; Object.entries(V).forEach(([k, [t]]) => { const b = boton(t, () => pon(k)); b.dataset.k = k; p.append(b); }); pon(cual); return d;
};
