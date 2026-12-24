// El cerebro de Atlas: Python dentro del navegador, en un hilo aparte. No tiene acceso a la pagina ni a tus archivos.
import { loadPyodide } from './py/pyodide.mjs';
const AQUI = new URL('./py/', import.meta.url).href, traer = f => fetch(AQUI + f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error(`No se pudo cargar ${f} (${r.status})`); return r.arrayBuffer(); });
const GUARDA = ['tarjetas.json', 'progreso.json'], copia = {};
let py, llamar, sympy;

async function abrir(archivos) {
  const motor = traer('motor.zip');
  py = await loadPyodide({ indexURL: AQUI, packages: [], jsglobals: {} });
  py.FS.mkdirTree('/atlas'); py.FS.mkdirTree('/sym');
  py.unpackArchive(await motor, 'zip', { extractDir: '/atlas' });
  for (const f of GUARDA) if (archivos?.[f]) { py.FS.writeFile('/atlas/' + f, archivos[f]); copia[f] = archivos[f]; }
  py.runPython("import sys\nsys.path[:0] = ['/atlas']\nimport web, matematicas\nsys.meta_path.append(matematicas.Aviso)");
  llamar = py.globals.get('web').llamar;
  postMessage({ listo: 1 });
  const c = navigator.connection; if (!c || !(c.saveData || c.type === 'cellular' || /2g|3g/.test(c.effectiveType))) calculo();      // con datos moviles espera a que haga falta
}
function calculo() {
  if (sympy) return sympy; sympy = traer('sympy.zip').then(z => { py.unpackArchive(z, 'zip', { extractDir: '/sym' }); py.runPython("sys.path.append('/sym')\nsys.meta_path.remove(matematicas.Aviso)\nimport importlib\nimportlib.invalidate_caches()\nimport sympy\nfrom sympy.integrals import manualintegrate"); postMessage({ matematicas: 1 }); });
  sympy.catch(() => { sympy = null; }); return sympy;
}
const cambios = () => { const s = {}; for (const f of GUARDA) { let t; try { t = py.FS.readFile('/atlas/' + f, { encoding: 'utf8' }); } catch (e) { continue; } if (t !== copia[f]) s[f] = copia[f] = t; } return s; };
let fila = Promise.resolve();
onmessage = ({ data: d }) => { fila = fila.then(() => atender(d)); };
async function atender(d) {
  try {
    if (d.abrir) return await abrir(d.archivos);
    postMessage({ n: d.n, empieza: 1 });
    let r;
    try { r = llamar(d.que, JSON.stringify(d.datos)); } catch (e) {
      if (!/Espera/.test(e.type || e.message)) throw e;
      postMessage({ n: d.n, espera: 1 }); await calculo(); postMessage({ n: d.n, empieza: 1 }); r = llamar(d.que, JSON.stringify(d.datos));   // era una cuenta y SymPy venia en camino
    }
    postMessage({ n: d.n, r: JSON.parse(r), archivos: cambios() });
  } catch (e) { postMessage({ n: d.n, abrir: d.abrir, error: String(e.message || e).slice(-600) }); }
}
