// El modelo de IA, en su propio hilo. Los pesos vienen de Hugging Face (siempre la misma version) y quedan guardados en este navegador. Lo que escribes no sale: se calcula en tu tarjeta de video.
import { AutoTokenizer, AutoProcessor, AutoModelForCausalLM, AutoModelForImageTextToText, RawImage, TextStreamer, InterruptableStoppingCriteria, env } from './ia/transformers.min.js';
const AQUI = new URL('./ia/', import.meta.url).href;
env.allowLocalModels = false; env.useWasmCache = false; env.useBrowserCache = true; env.cacheKey = 'ia-de-atlas';
env.backends.onnx.wasm.wasmPaths = { mjs: AQUI + 'ort-wasm-simd-threaded.asyncify.mjs' }; env.backends.onnx.wasm.numThreads = 1;
let letras, red, ojos; const para = new InterruptableStoppingCriteria();
onmessage = async ({ data: d }) => {
  try {
    if (d.parar) return para.interrupt();
    if (d.abrir) {
      const z = await fetch(AQUI + 'ort.wasm.gz'); if (!z.ok) throw Error('network'); env.backends.onnx.wasm.wasmBinary = await new Response(z.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const o = { revision: d.version, progress_callback: p => { if (p.status === 'progress_total') postMessage({ baja: p.loaded, de: p.total }); } };
      letras = await AutoTokenizer.from_pretrained(d.abrir, o);
      if (d.ojos) ojos = await AutoProcessor.from_pretrained(d.abrir, o);      // la misma IA con la pieza que ve
      red = await (d.ojos ? AutoModelForImageTextToText : AutoModelForCausalLM).from_pretrained(d.abrir, { ...o, device: 'webgpu', dtype: 'q4f16' }); postMessage({ calienta: 1 });
      await red.generate({ ...letras('Hola'), max_new_tokens: 1 });                       // la primera vez la tarjeta prepara sus programas
      return postMessage({ listo: 1 });
    }
    para.reset(); let e;
    if (d.imagen) { const M = d.mensajes.map((m, i) => i === d.mensajes.length - 1 ? { role: 'user', content: [{ type: 'image' }, { type: 'text', text: m.content }] } : { role: m.role, content: [{ type: 'text', text: m.content }] }); e = await ojos(ojos.apply_chat_template(M, { add_generation_prompt: true, enable_thinking: false }), await RawImage.fromBlob(d.imagen), null, { add_special_tokens: false }); }
    else e = letras.apply_chat_template(d.mensajes, { add_generation_prompt: true, return_dict: true, enable_thinking: false });
    const t0 = performance.now(); let n = 0, t1 = 0;
    await red.generate({ ...e, max_new_tokens: d.tope || 700, do_sample: true, temperature: d.calor ?? .4, top_p: .9, top_k: 20, repetition_penalty: 1.05, stopping_criteria: para,
      streamer: new TextStreamer(letras, { skip_prompt: true, skip_special_tokens: true, callback_function: t => postMessage({ t }), token_callback_function: () => { n++; t1 ||= performance.now(); } }) });
    postMessage({ fin: 1, n, leyo: Math.round(t1 - t0), ritmo: +(1000 * (n - 1) / (performance.now() - t1)).toFixed(1), entrada: e.input_ids.dims[1] });
  } catch (x) { postMessage({ error: String(x?.message || x).slice(0, 500) }); }
};
