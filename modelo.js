// El modelo de IA, en su propio hilo. Los pesos vienen de Hugging Face (siempre la misma version) y quedan guardados en este navegador. Lo que escribes no sale: se calcula en tu tarjeta de video.
import { AutoTokenizer, AutoProcessor, AutoModelForCausalLM, AutoModelForImageTextToText, RawImage, TextStreamer, InterruptableStoppingCriteria, env } from './ia/transformers.min.js';
const AQUI = new URL('./ia/', import.meta.url).href;
env.allowLocalModels = false; env.useWasmCache = false; env.useBrowserCache = true; env.cacheKey = 'ia-de-atlas';
env.backends.onnx.wasm.wasmPaths = { mjs: AQUI + 'ort-wasm-simd-threaded.asyncify.mjs' }; env.backends.onnx.wasm.numThreads = 1;
let letras, red, ojos, leido = null; const para = new InterruptableStoppingCriteria();
// Las instrucciones son las mismas en cada pregunta: se leen una vez y se guarda en la tarjeta lo que el modelo entendio. Lo comun llega hasta la ultima linea, que cambia segun lo que pidan.
async function recordar(sistema, ids) {
  const i = sistema.lastIndexOf('\n- Ahora'), base = i > 200 ? sistema.slice(0, i) : ''; if (!base) return null;
  if (leido?.base !== base) {
    const viejo = leido; leido = null; if (viejo) for (const t of viejo.suelta) t();
    const b = letras('<|im_start|>system\n' + base, { add_special_tokens: false }).input_ids, n = b.dims[1], r = await red.generate({ input_ids: b, attention_mask: letras('<|im_start|>system\n' + base, { add_special_tokens: false }).attention_mask, max_new_tokens: 1, do_sample: false, return_dict_in_generate: true }), c = r.past_key_values, suelta = [];
    for (const k of Object.keys(c)) { const t = c[k], f = t.dispose.bind(t); suelta.push(f); t.dispose = () => {}; }      // generate() las bota al terminar: estas se quedan
    leido = { base, n, ids: b.tolist()[0], capas: { ...c }, Clase: c.constructor, suelta };
  }
  const a = ids.tolist()[0]; return a.length > leido.n && leido.ids.every((x, j) => x === a[j]) ? new leido.Clase(leido.capas) : null;      // si no calza palabra por palabra, se lee todo
}
let fila = Promise.resolve(); onmessage = ({ data: d }) => { if (d.parar) return para.interrupt(); fila = fila.then(() => atender(d)); };      // de a uno: la tarjeta no puede con dos a la vez
async function atender(d) {
  try {
    if (d.abrir) {
      const z = await fetch(AQUI + 'ort.wasm.gz'); if (!z.ok) throw Error('network'); env.backends.onnx.wasm.wasmBinary = await new Response(z.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const o = { revision: d.version, progress_callback: p => { if (p.status === 'progress_total') postMessage({ baja: p.loaded, de: p.total }); } };
      letras = await AutoTokenizer.from_pretrained(d.abrir, o);
      if (d.ojos) ojos = await AutoProcessor.from_pretrained(d.abrir, o);      // la misma IA con la pieza que ve
      red = await (d.ojos ? AutoModelForImageTextToText : AutoModelForCausalLM).from_pretrained(d.abrir, { ...o, device: 'webgpu', dtype: 'q4f16' }); postMessage({ calienta: 1 });
      const arma = red.prepare_inputs_for_generation.bind(red); red.prepare_inputs_for_generation = (...x) => { const r = arma(...x); if (r.pixel_values === null) delete r.pixel_values; return r; };      // al continuar una lectura, la libreria buscaba una imagen que no hay
      await red.generate({ ...letras('Hola'), max_new_tokens: 1 });                       // la primera vez la tarjeta prepara sus programas
      return postMessage({ listo: 1 });
    }
    if (d.leer) return void await recordar(d.leer, letras('').input_ids).catch(() => {});
    para.reset(); let e;
    if (d.imagen) { const M = d.mensajes.map((m, i) => i === d.mensajes.length - 1 ? { role: 'user', content: [{ type: 'image' }, { type: 'text', text: m.content }] } : { role: m.role, content: [{ type: 'text', text: m.content }] }); e = await ojos(ojos.apply_chat_template(M, { add_generation_prompt: true, enable_thinking: false }), await RawImage.fromBlob(d.imagen), null, { add_special_tokens: false }); }
    else e = letras.apply_chat_template(d.mensajes, { add_generation_prompt: true, return_dict: true, enable_thinking: false });
    const t0 = performance.now(); let n = 0, t1 = 0, antes = null; if (!d.imagen && !d.sin_recuerdo) try { antes = await recordar(d.mensajes[0].content, e.input_ids); } catch (x) { leido = null; }
    await red.generate({ ...e, ...(antes && { past_key_values: antes }), max_new_tokens: d.tope || 700, ...(d.fiel ? { do_sample: false } : { do_sample: true, temperature: d.calor ?? .4, top_p: .9, top_k: 20, repetition_penalty: 1.05 }), stopping_criteria: para,
      streamer: new TextStreamer(letras, { skip_prompt: true, skip_special_tokens: true, callback_function: t => postMessage({ t }), token_callback_function: () => { n++; t1 ||= performance.now(); } }) });
    postMessage({ fin: 1, n, leyo: Math.round(t1 - t0), ritmo: +(1000 * (n - 1) / (performance.now() - t1)).toFixed(1), entrada: e.input_ids.dims[1], sabia: antes ? leido.n : 0 }); if (antes) for (const k of Object.keys(antes)) if (antes[k] !== leido?.capas[k]) antes[k].dispose();
  } catch (x) { postMessage({ error: String(x?.message || x).slice(0, 500) }); }
}
