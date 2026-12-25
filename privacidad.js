// La página pública de la política. Solo le pide al servicio de cuentas los datos de quien responde: no envía nada de la persona.
(async () => {
  const caja = document.getElementById('politica'), pon = (e, t) => { const x = document.createElement(e); x.textContent = t; return x; };
  const pinta = q => caja.replaceChildren(...POLITICA_DE_DATOS(q).flatMap(([t, l]) => [pon('h2', t), ...[].concat(l).map(p => pon('p', p))]));
  try { const r = await fetch(document.documentElement.dataset.cuentas + '/responde', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: AbortSignal.timeout(20000) }), q = await r.json(); pinta(r.ok && q.nombre ? q : null); } catch (e) { pinta(null); }
})();
