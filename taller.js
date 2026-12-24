// Prueba un programa de Python escrito en el chat. Hilo desechable: sin red, sin almacenamiento y sin la pagina. Se apaga al terminar.
import { loadPyodide } from './py/pyodide.mjs';
const AQUI = new URL('./py/', import.meta.url).href;
onmessage = async ({ data: { codigo } }) => {
  let n = 0; const di = t => { if (n++ < 400) postMessage({ t: String(t).slice(0, 2000) }); };
  try {
    const py = await loadPyodide({ indexURL: AQUI, packages: [], jsglobals: {}, stdout: di, stderr: di, stdin: () => null });
    for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'WebTransport', 'EventSource', 'indexedDB', 'caches', 'BroadcastChannel', 'importScripts', 'Worker', 'navigator']) {   // antes de leer una sola linea ajena
      for (let o = self; o; o = Object.getPrototypeOf(o)) if (Object.hasOwn(o, k)) { try { delete o[k]; } catch (e) { /* fijo */ } }
      try { Object.defineProperty(self, k, { value: undefined, configurable: false, writable: false }); } catch (e) { /* ya no esta */ }
    }
    postMessage({ empieza: 1 });
    try { py.runPython(codigo, { filename: 'programa.py' }); } catch (e) { di(String(e.message).split('\n').filter(l => !/_pyodide|pyodide\/|coroutine|CodeRunner|^\s+(?:\.|\^|~)*$/.test(l)).join('\n').trim()); }
    postMessage({ fin: 1 });
  } catch (e) { postMessage({ t: 'ERROR: ' + e.message, fin: 1 }); }
};
