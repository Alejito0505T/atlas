// Los ojos livianos: reconocen objetos, animales y comida sin tarjeta de video y sin enviar la foto. Vienen incluidos en la pagina (MediaPipe, de Google, licencia Apache 2.0).
import { ObjectDetector, ImageClassifier } from './ojos/vision.mjs';
import fabrica from './ojos/cargador.mjs';
const AQUI = new URL('./ojos/', import.meta.url).href, trae = globalThis.fetch;
// el programa va comprimido: se abre al pedirlo
globalThis.fetch = async (u, o) => { if (!String(u?.url || u).endsWith('vision.wasm')) return trae(u, o); const r = await trae(AQUI + 'vision.wasm.gz'); if (!r.ok) throw Error('network'); return new Response(r.body.pipeThrough(new DecompressionStream('gzip')), { headers: { 'Content-Type': 'application/wasm' } }); };
const programa = { wasmLoaderPath: AQUI + 'cargador.mjs', wasmBinaryPath: AQUI + 'vision.wasm' }, pesos = async n => { const r = await trae(AQUI + n); if (!r.ok) throw Error('network'); return new Uint8Array(await r.arrayBuffer()); };
let arma; const ojos = () => arma ||= (async () => {
  const [o, c] = await Promise.all([pesos('objetos.tflite'), pesos('cosas.tflite')]);
  globalThis.ModuleFactory = fabrica; const objetos = await ObjectDetector.createFromOptions(programa, { baseOptions: { modelAssetBuffer: o, delegate: 'CPU' }, scoreThreshold: .3, maxResults: 25, runningMode: 'IMAGE' });
  globalThis.ModuleFactory = fabrica; const cosas = await ImageClassifier.createFromOptions(programa, { baseOptions: { modelAssetBuffer: c, delegate: 'CPU' }, maxResults: 5, scoreThreshold: .05, runningMode: 'IMAGE' }); return { objetos, cosas };
})();
onmessage = async ({ data: f }) => {
  try {
    const { objetos, cosas } = await ojos(), b = f, W = b.width, H = b.height;
    const hay = objetos.detect(b).detections.map(d => ({ que: d.categories[0].categoryName, seguro: d.categories[0].score, x: d.boundingBox.originX / W, y: d.boundingBox.originY / H, w: d.boundingBox.width / W, h: d.boundingBox.height / H }));
    const tipo = cosas.classify(b).classifications[0].categories.map(c => ({ que: c.categoryName, seguro: c.score })); postMessage({ fin: { hay, tipo } });
  } catch (e) { console.error(e); postMessage({ error: /network|fetch|import/i.test(e.message) ? 'red' : 'no' }); }
};
