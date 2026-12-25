// La IA que conversa: es opcional. Se descarga una vez, solo si la persona lo pide.
// Se midio en un portatil: el de 0,8B inventaba datos y redactaba sin sentido, y se descarto. El de 2B redacta y programa bien cosas cortas.
const MODELOS = [{ clave: 'capaz', nombre: 'Qwen3.5 2B', id: 'onnx-community/Qwen3.5-2B-ONNX-OPT', version: 'ed446636739bf426e73c5a00714fd8e010d36c21', mb: 1580, para: 'Redacta, conversa y escribe código corto. Pide un computador con 8 GB de RAM y Chrome o Edge al día.' }];
// corregir, traducir, resumir y programar piden exactitud: sin azar y sin castigar palabras repetidas
const FIEL = /^\W*(?:por favor,? )?(?:corr[ií][gj]\w*|trad[uú][cz]\w*|res[uú]m\w*|c[oó]mo se dice)|\b(?:funci[oó]n|c[oó]digo|programa|script|html|css|python|javascript|java|sql)\b/i;
const IA = {
  hay: false, porque: '', activa: false, estado: '', usa: null, w: null, baja: 0, de: 0, dato: null, alCambiar: () => {}, _oye: null,
  async mirar() {
    if (navigator.userAgentData?.mobile || /Android|iPhone|iPad/i.test(navigator.userAgent)) { this.porque = 'La IA pesa 1,6 GB y no cabe bien en un celular. Ábreme en un computador para usarla.'; return this.alCambiar(); }
    if ((navigator.deviceMemory || 8) < 6) { this.porque = 'Tu equipo tiene poca memoria para la IA.'; return this.alCambiar(); }
    if (!navigator.gpu) { this.porque = 'Este navegador no permite usar la tarjeta de video (WebGPU). Prueba con Chrome o Edge al día, en un computador.'; return this.alCambiar(); }
    const a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
    if (!a) this.porque = 'No encontré una tarjeta de video que el navegador pueda usar.'; else if (!a.features.has('shader-f16')) this.porque = 'Tu tarjeta de video es de un modelo anterior al que necesita la IA.'; else { this.hay = true; this.tarjeta = a.info?.vendor || ''; } this.alCambiar();
  },
  ojos: false, mira: false,                         // ¿sabe ver imagenes? ¿esta encendida con esa pieza?
  activar(clave, ojos = false) {
    const m = MODELOS.find(x => x.clave === clave); this.apagar(); this.mira = ojos; this.usa = m; this.estado = 'Preparando la descarga…'; this.baja = this.de = 0; this.alCambiar(); const w = this.w = hilo('modelo.js');
    return new Promise((ok, mal) => {
      const falla = t => { if (this.w === w) { this.apagar(); this.estado = t; this.alCambiar(); } mal(Error(t)); };
      w.onerror = e => { e.preventDefault?.(); falla('El navegador no dejó arrancar la IA.'); };
      w.onmessage = ({ data: d }) => {
        if (d.baja != null) { this.baja = d.baja; this.de = d.de; this.estado = d.baja >= d.de ? 'Subiéndola a la tarjeta de video…' : 'Descargando'; return this.alCambiar(); }
        if (d.calienta) { this.estado = 'Últimos ajustes…'; return this.alCambiar(); }
        if (d.listo) { w.suelta(); this.activa = true; this.estado = ''; const y = new Set(guardado.leer('ia.tengo', [])); y.add(clave); guardado.poner('ia.tengo', [...y]); guardado.poner('ia.usa', clave); navigator.storage?.persist?.(); this.alCambiar(); if (!ojos) Cerebro.pedir('pensar', 'escribe un poema corto', { mensajes: [], delicado: 0 }).then(r => { if (this.w === w && r.sistema) w.postMessage({ leer: r.sistema }); }).catch(() => {}); return ok(); }
        if (d.error && !this.activa) { console.error(d.error); return falla(/memory|alloc|buffer|device|lost/i.test(d.error) ? 'No cupo en la memoria de tu equipo. Cierra otros programas y prueba otra vez.' : /fetch|network|load/i.test(d.error) ? 'Se cortó la descarga. Revisa Internet y vuelve a intentarlo: sigue donde quedó cada archivo terminado.' : 'No pude encender la IA en este equipo.'); }
        this._oye?.(d);
      };
      w.postMessage({ abrir: m.id, version: m.version, ojos });
    });
  },
  // Chrome en Windows escoge la tarjeta que menos gasta, y una pagina no puede cambiarlo. Solo se avisa si de verdad fue lento.
  get lenta() { return this.dato?.ritmo < 12 && this.tarjeta !== 'nvidia' && /Windows/.test(navigator.userAgent) ? 'La IA va lenta porque el navegador usa la tarjeta de video básica. Si tu computador tiene otra más potente: Configuración de Windows, Sistema, Pantalla, Gráficos, agrega tu navegador y elige «Alto rendimiento». Después ciérralo y ábrelo otra vez.' : ''; },
  // si ya la descargaste, se enciende sola cuando hace falta
  get lista() { return this.activa || this.hay && guardado.leer('ia.tengo', []).length > 0; },
  apagar() { this.w?.terminate(); this.w = null; this.activa = this.mira = false; this.usa = null; this._oye = null; this.estado = ''; },
  async borrar() { this.apagar(); await caches.delete('ia-de-atlas'); guardado.quitar('ia.tengo'); guardado.quitar('ia.usa'); this.alCambiar(); },
  // escribe la respuesta y la va entregando
  escribir(mensajes, recibir, senal, { tope = 700, calor = .4, imagen, fiel = FIEL.test(mensajes.at(-1).content), sin_recuerdo } = {}) {
    return new Promise((ok, mal) => {
      const corta = () => this.w?.postMessage({ parar: 1 }); senal?.addEventListener('abort', corta, { once: true });
      this._oye = d => { if (d.t) recibir(d.t); if (d.fin || d.error) { this._oye = null; senal?.removeEventListener('abort', corta); if (d.fin) { this.dato = d; ok(d); } else { console.error(d.error); if (/lost|device/i.test(d.error)) { this.apagar(); this.alCambiar(); } mal(Error('La IA se detuvo. Prueba de nuevo o vuelve a encenderla en Cerebro.')); } } };
      this.w.postMessage({ mensajes, tope, calor: Math.min(calor, .35), imagen, fiel, sin_recuerdo });      // con mas azar el modelo pequeño desvaria
    });
  },
};
