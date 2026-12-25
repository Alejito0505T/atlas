// Habilidades y plugins. Un plugin es un grupo de habilidades que se enciende o se apaga.
// Las tuyas son texto: cuando se activan y que pasos hacen. No ejecutan codigo ni abren sitios, por eso se pueden compartir.
const EJEMPLOS = [
  { nombre: 'Repaso antes de clase', cuando: ['repasemos {texto}'], pasos: ['Háblame de {texto}', 'Crea tarjetas de {texto}', 'Quiz de {texto}'], estilo: '' },
  { nombre: 'Buenos días', cuando: ['mi resumen del día'], pasos: ['¿Qué clima hace en Bogotá?', '1 dólar a pesos', 'Dime un dato curioso'], estilo: '' },
  { nombre: 'Cuentas del mes', cuando: ['cuentas del mes con {texto}'], pasos: ['Hazme un presupuesto con {texto}', 'Lista de mercado para 3 personas'], estilo: '' },
];
PAG.habilidades = (abrirla) => {
  const d = base('Habilidades y plugins', 'Atlas escoge sola la habilidad que sirve para cada pregunta. Aquí decides cuáles puede usar, y le enseñas las tuyas.'), z = nodo('div', 'plugins'), mias = nodo('div'), taller = nodo('div'); hoja.classList.add('ancho');
  const prueba = t => boton(t, () => { nuevo(); mandar(t); }, 'ejemplo'), falla = p => p.catch(e => avisar(e.message)), guardar = H => { if (!guardado.poner('mias', H)) avisar('Este navegador no me deja guardar. Funcionará hasta que cierres la página.'); };
  const palanca = (nombre, si, f, fijo) => { const l = nodo('label', 'palanca'), c = nodo('input'); c.type = 'checkbox'; c.checked = si; c.disabled = !!fijo; c.setAttribute('role', 'switch'); c.setAttribute('aria-label', nombre); c.onchange = () => f(c.checked); l.append(c, nodo('i')); return l; };

  z.append(nodo('p', 'espera', 'Mirando qué sabe hacer…'));
  falla(Cerebro.pedir('plugins', {}).then(({ plugins: P }) => {
    const fuera = new Set([].concat(guardado.leer('apagados', [])));
    z.replaceChildren(...P.map(p => {
      const a = nodo('article', 'plugin'), h = nodo('div', 'cabeza'), t = nodo('h3', '', p.nombre), e = nodo('div', 'ejemplos'); t.prepend(icono(p.icono)); const ver = si => a.classList.toggle('apagado', !si);
      h.append(t, palanca(p.nombre, p.fijo || !fuera.has(p.id), si => { si ? fuera.delete(p.id) : fuera.add(p.id); guardado.poner('apagados', [...fuera]); ver(si); avisar(`${p.nombre}: ${si ? 'encendido' : 'apagado'}`); }, p.fijo)); e.append(...p.ejemplos.slice(0, 3).map(prueba)); a.append(h, nodo('p', '', p.que), e); ver(p.fijo || !fuera.has(p.id)); return a;
    }));
  }));

  // ---------- las de la persona ----------
  const pinta = () => {
    const H = misHabilidades(); mias.replaceChildren();
    if (!H.length) { const c = nodo('div', 'ejemplos'); c.append(...EJEMPLOS.map(x => boton(x.nombre, () => editar(x, -1), '', 'mas'))); mias.append(nodo('p', 'trozo', 'Todavía no tienes ninguna. Empieza con una de estas y cámbiala a tu gusto:'), c); }
    H.forEach((h, i) => {
      const a = nodo('article', 'plugin mia'), c = nodo('div', 'cabeza'), t = nodo('h3', '', String(h.nombre)), f = nodo('div', 'fila'), l = nodo('ol'); if (h.ajena) t.append(nodo('span', 'marca-ajena', 'de otra persona')); const si = h.activa !== 0; a.classList.toggle('apagado', !si);
      c.append(t, palanca(String(h.nombre), si, x => { const L = misHabilidades(); L[i] = { ...L[i], activa: x ? 1 : 0 }; guardar(L); pinta(); })); for (const p of [].concat(h.pasos || [])) l.append(nodo('li', '', String(p)));
      f.append(boton('Cambiar', () => editar(h, i), '', 'corregir'), boton('Compartir', () => compartirla([h], h.nombre), '', 'compartir'), boton('Borrar', async () => { if (await preguntar({ titulo: `¿Borrar «${h.nombre}»?`, texto: 'No se puede deshacer.', si: 'Borrar', peligro: 1 })) { guardar(misHabilidades().filter((_, k) => k !== i)); pinta(); } }, 'peligro', 'basura'));
      a.append(c, nodo('p', '', 'Se activa con: ' + [].concat(h.cuando || []).map(x => `«${x}»`).join(', ')), l, f); mias.append(a);
    });
  };
  const area = (nombre, ayuda, valor, filas, tope) => { const l = nodo('label', 'dato'), e = nodo(filas ? 'textarea' : 'input'); if (filas) e.rows = filas; else e.type = 'text'; e.value = valor; e.maxLength = tope; l.append(nodo('b', '', nombre), nodo('span', 'trozo', ayuda), e); return [l, e]; };
  function editar(h, i) {
    const f = nodo('form', 'item taller'), [a, n] = area('Nombre', 'Cómo se llama.', h.nombre || '', 0, 40), [b, c] = area('Cuándo se activa', 'Una frase por línea. Donde vaya lo que cambia, escribe {texto}.', [].concat(h.cuando || []).join('\n'), 2, 500), [g, p] = area('Pasos', 'Un pedido por línea, como se lo escribirías a Atlas. Hasta 6.', [].concat(h.pasos || []).join('\n'), 5, 1900), [k, e] = area('Estilo (opcional)', 'Cómo quieres que hable. Solo cuenta cuando responde la IA.', h.estilo || '', 0, 400), mal = nodo('p', 'error'), z = nodo('div', 'fila'), ok = boton('Guardar', null, 'lleno'); ok.type = 'submit'; const no = boton('Cancelar', () => taller.replaceChildren()); no.type = 'button'; mal.hidden = true; mal.setAttribute('role', 'alert'); z.append(ok, no); f.append(nodo('h3', '', i < 0 ? 'Nueva habilidad' : 'Cambiar la habilidad'), a, b, g, k, mal, z);
    f.onsubmit = x => { x.preventDefault(); falla(Cerebro.pedir('plugins', { revisar: { nombre: n.value, cuando: c.value, pasos: p.value, estilo: e.value, ajena: h.ajena ? 1 : 0, activa: 1 } }).then(r => {
      if (r.error) { mal.textContent = r.error; mal.hidden = false; return; } const L = misHabilidades(); if (i < 0) { if (L.length >= 40) { mal.textContent = 'Ya tienes 40. Borra una para guardar esta.'; mal.hidden = false; return; } L.unshift(r.habilidad); } else L[i] = r.habilidad; guardar(L); taller.replaceChildren(); pinta(); const q = r.habilidad.cuando[0]; avisar(`Lista. Escribe «${q.replace('{texto}', '…')}» en el chat.`); })); };
    taller.replaceChildren(f); f.scrollIntoView({ block: 'nearest' }); n.focus();
  }
  const compartirla = (H, nombre) => falla(Cerebro.pedir('plugins', { escribir: H, nombre: H.length > 1 ? 'Mis habilidades' : nombre }).then(({ texto }) => {
    const c = nodo('div', 'item taller'), f = nodo('div', 'fila'), t = nodo('textarea'); t.value = texto; t.rows = 9; t.readOnly = true; t.setAttribute('aria-label', 'Texto para compartir');
    f.append(boton('Copiar', e => copiar(texto, e.currentTarget), 'lleno', 'copiar'), boton('Guardar archivo', () => descargar('plugin_atlas.txt', texto), '', 'bajar'), ...(new TextEncoder().encode(texto).length < 1200 ? [boton('Ver como QR', async e => { const b = e.currentTarget; try { const q = await crearQR(texto), g = nodo('img', 'qr-plugin'); g.src = q.src; g.alt = 'Código QR con el plugin'; c.append(g); b.remove(); } catch (x) { avisar('Es muy largo para un QR. Cópialo o guárdalo.'); } }, '', 'foto')] : []), boton('Cerrar', () => taller.replaceChildren()));
    c.append(nodo('h3', '', 'Pásale esto a otra persona'), nodo('p', 'trozo', 'Es solo texto. La otra persona lo pega en su Atlas y ve los pasos antes de aceptarlo. Revisa que no lleve nada privado tuyo.'), t, f); taller.replaceChildren(c); c.scrollIntoView({ block: 'nearest' });
  }));
  function traer(ya) {
    const c = nodo('div', 'item taller'), t = nodo('textarea'), f = nodo('div', 'fila'), v = nodo('div'), arch = nodo('input'); t.rows = 6; t.maxLength = 20000; t.placeholder = '# Plugin de Atlas: …'; t.value = ya || ''; t.setAttribute('aria-label', 'Plugin que te pasaron'); arch.type = 'file'; arch.accept = '.txt,.md'; arch.hidden = true;
    const mirar = () => falla(Cerebro.pedir('plugins', { leer: t.value }).then(r => {
      if (r.error) return v.replaceChildren(nodo('p', 'error', r.error)); v.replaceChildren(nodo('p', '', r.habilidades.length ? 'Esto es lo que trae. Léelo antes de aceptar:' : 'No trae nada que se pueda usar.'));
      for (const h of r.habilidades) { const a = nodo('article', 'plugin'), l = nodo('ol'); h.pasos.forEach(p => l.append(nodo('li', '', p))); a.append(nodo('h3', '', h.nombre), nodo('p', '', 'Se activa con: ' + h.cuando.map(x => `«${x}»`).join(', ')), l); if (h.estilo) a.append(nodo('p', '', 'Estilo: ' + h.estilo)); v.append(a); }
      for (const m of r.malas) v.append(nodo('p', 'error', `No acepté «${m.nombre}». ${m.motivo}`));
      if (r.habilidades.length) v.append(boton(r.habilidades.length === 1 ? 'Agregar esta habilidad' : `Agregar las ${r.habilidades.length}`, () => { const L = misHabilidades(), libre = 40 - L.length; if (libre < r.habilidades.length) return avisar(`Solo caben ${Math.max(0, libre)} más. Borra alguna primero.`); guardar([...r.habilidades, ...L]); taller.replaceChildren(); pinta(); avisar('Agregada. Puedes apagarla o borrarla cuando quieras.'); }, 'lleno', 'bien'));
    }));
    arch.onchange = async () => { const a = arch.files[0]; arch.value = ''; if (!a) return; if (a.size > 60000) return avisar('Ese archivo es muy grande para ser un plugin.'); t.value = (await a.text()).slice(0, 20000); mirar(); };
    f.append(boton('Revisar', mirar, 'lleno', 'lupa'), boton('Abrir un archivo', () => arch.click(), '', 'carpeta'), boton('Cerrar', () => taller.replaceChildren()), arch); c.append(nodo('h3', '', 'Traer un plugin'), nodo('p', 'trozo', 'Pega el texto que te pasaron. Nada se activa hasta que lo aceptes.'), t, f, v); taller.replaceChildren(c); c.scrollIntoView({ block: 'nearest' }); if (ya) mirar(); else t.focus();
  }
  const barraH = nodo('div', 'fila'); barraH.append(boton('Crear una habilidad', () => editar({ cuando: [], pasos: [] }, -1), 'lleno', 'mas'), boton('Traer un plugin', () => traer(), '', 'carpeta'), boton('Compartir todas', () => { const H = misHabilidades(); H.length ? compartirla(H) : avisar('Primero crea una.'); }, '', 'compartir'));
  d.append(z, nodo('h3', '', 'Tus habilidades'), nodo('p', '', 'Enséñale a Atlas algo que haces seguido: una frase la activa y ella hace los pasos en orden.'), barraH, taller, mias, nodo('p', 'trozo', 'Una habilidad es solo texto. No puede ejecutar programas, abrir enlaces ni leer tus conversaciones, y nunca pasa por encima de las respuestas de emergencia. Lo que busque en Internet sigue las mismas reglas que si lo escribieras tú.'));
  pinta(); if (typeof abrirla === 'string') traer(abrirla); return d;
};
