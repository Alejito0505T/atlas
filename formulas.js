// Formulas: convierte LaTeX en MathML, que el navegador dibuja solo. Sin librerias.
'use strict';
const Formula = (() => {
  const S = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const GRIEGAS = 'alpha:α beta:β gamma:γ delta:δ epsilon:ε varepsilon:ε zeta:ζ eta:η theta:θ vartheta:ϑ iota:ι kappa:κ lambda:λ mu:μ nu:ν xi:ξ pi:π rho:ρ sigma:σ tau:τ upsilon:υ phi:φ varphi:φ chi:χ psi:ψ omega:ω Gamma:Γ Delta:Δ Theta:Θ Lambda:Λ Xi:Ξ Pi:Π Sigma:Σ Phi:Φ Psi:Ψ Omega:Ω infty:∞ partial:∂ nabla:∇ ell:ℓ hbar:ℏ varnothing:∅ emptyset:∅ aleph:ℵ Re:ℜ Im:ℑ angle:∠ ldots:… dots:… cdots:⋯ vdots:⋮ ddots:⋱ degree:° prime:′ square:□ blacksquare:■ checkmark:✓ triangle:△';
  const SIGNOS = 'cdot:· times:× div:÷ pm:± mp:∓ leq:≤ le:≤ geq:≥ ge:≥ neq:≠ ne:≠ approx:≈ equiv:≡ sim:∼ simeq:≃ cong:≅ propto:∝ to:→ rightarrow:→ leftarrow:← longrightarrow:⟶ Rightarrow:⇒ implies:⇒ Leftarrow:⇐ leftrightarrow:↔ Leftrightarrow:⇔ iff:⇔ mapsto:↦ in:∈ notin:∉ ni:∋ subset:⊂ subseteq:⊆ supset:⊃ supseteq:⊇ cup:∪ cap:∩ setminus:∖ land:∧ wedge:∧ lor:∨ vee:∨ neg:¬ lnot:¬ forall:∀ exists:∃ nexists:∄ mid:| parallel:∥ perp:⊥ circ:∘ bullet:• star:⋆ ast:∗ oplus:⊕ otimes:⊗ therefore:∴ because:∵ ll:≪ gg:≫ uparrow:↑ downarrow:↓ lbrace:{ rbrace:} langle:⟨ rangle:⟩ lfloor:⌊ rfloor:⌋ lceil:⌈ rceil:⌉ vert:| Vert:‖ colon::';
  const mapa = t => Object.fromEntries(t.split(' ').map(x => { const i = x.indexOf(':'); return [x.slice(0, i), x.slice(i + 1)]; }));
  const G = mapa(GRIEGAS), O = mapa(SIGNOS), GRANDES = { sum: '∑', prod: '∏', int: '∫', iint: '∬', iiint: '∭', oint: '∮', bigcup: '⋃', bigcap: '⋂' };
  const NOMBRES = /^(sin|cos|tan|cot|sec|csc|sinh|cosh|tanh|coth|arcsin|arccos|arctan|ln|log|exp|det|dim|ker|arg|deg|gcd|lim|max|min|sup|inf|limsup|liminf|Pr)$/, ES = { sin: 'sen', sinh: 'senh', arcsin: 'arcsen', lim: 'lím', max: 'máx', min: 'mín' };
  const DOBLES = { R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ', P: 'ℙ', E: '𝔼' }, ESPACIOS = { ',': '.17em', ':': '.22em', ';': '.28em', ' ': '.28em', quad: '1em', qquad: '2em', '!': '-.17em', enspace: '.5em' }, ACENTOS = { vec: '→', hat: '^', bar: '¯', overline: '¯', tilde: '~', dot: '˙', ddot: '¨', widehat: '^', widetilde: '~' };
  const mo = (x, a = '') => `<mo${a}>${S(x)}</mo>`, fila = x => `<mrow>${x}</mrow>`;
  function leer(tex, grande) {
    const T = tex.match(/\\[a-zA-Z]+|\\[^]|\d+(?:(?:\{,\}|\.(?=\d))\d+|,\d+(?![\d,]*\)))*|\s+|[^]/g) || []; let i = 0, hondo = 0, antes = false;
    const saltar = () => { while (i < T.length && /^\s+$/.test(T[i])) i++; };
    const crudo = () => { saltar(); if (T[i] !== '{') return T[i++] || ''; let s = '', n = 1; i++; while (i < T.length) { const c = T[i++]; if (c === '{') n++; if (c === '}' && !--n) break; s += c; } return s; };
    const bloque = () => { saltar(); if (T[i] === '{') { i++; const r = hasta(t => t === '}'); i++; return fila(r); } return atomo() || '<mrow></mrow>'; };
    function hasta(fin) {
      if (++hondo > 60) throw Error('muy hondo'); let s = ''; antes = false;
      while (i < T.length && !fin(T[i])) { if (/^\s+$/.test(T[i])) { i++; continue; } const t = T[i]; s += conIndices(); antes = !/^([-+=<>/*,;:({[]|\\(cdot|times|div|pm|mp|leq?|geq?|neq?|approx|to|,|;|:|quad|qquad|left|int|sum|Rightarrow|rightarrow|in))$/.test(t); }
      hondo--; return s;
    }
    function conIndices() {
      const t = T[i]; let base = t === '^' || t === '_' ? '<mrow></mrow>' : atomo(), sub = '', sup = '', primas = '';
      for (;;) { saltar(); if (T[i] === '_' && !sub) { i++; sub = bloque(); } else if (T[i] === '^' && !sup) { i++; sup = bloque(); } else if (T[i] === "'") { i++; primas += '′'; } else break; }
      if (primas) base = fila(base + mo(primas, ' lspace="0" rspace=".08em"'));
      if (!sub && !sup) return base;
      const alto = grande && /^\\(sum|prod|lim|max|min|bigcup|bigcap|sup|inf)$/.test(t) || /^\\lim$/.test(t), k = alto ? ['munder', 'mover', 'munderover'] : ['msub', 'msup', 'msubsup'];
      return sub && sup ? `<${k[2]}>${base}${sub}${sup}</${k[2]}>` : sub ? `<${k[0]}>${base}${sub}</${k[0]}>` : `<${k[1]}>${base}${sup}</${k[1]}>`;
    }
    const delim = () => { saltar(); let d = T[i++] || '.'; if (d[0] === '\\') d = d === '\\{' ? '{' : d === '\\}' ? '}' : d === '\\|' ? '‖' : O[d.slice(1)] || ''; return d === '.' ? '' : d; };
    function entorno() {
      const n = crudo().replace('*', ''); if (n === 'array') crudo(); const filas = [[]]; let c = '';
      while (i < T.length && T[i] !== '\\end') { if (T[i] === '&') { i++; filas.at(-1).push(c); c = ''; } else if (T[i] === '\\\\') { i++; filas.at(-1).push(c); c = ''; filas.push([]); } else if (/^\s+$/.test(T[i]) || T[i] === '\\hline') i++; else c += conIndices(); }
      if (c || filas.at(-1).length) filas.at(-1).push(c); if (!filas.at(-1).length) filas.pop(); i++; crudo();
      const [a, b] = { pmatrix: '()', bmatrix: '[]', vmatrix: '||', Bmatrix: '{}', cases: '{ ' }[n] || '  ', izq = n === 'cases' || n === 'aligned' || n === 'align';
      return fila((a !== ' ' ? mo(a, ' stretchy="true"') : '') + `<mtable${izq ? ' class="izq"' : ''}>` + filas.map(f => '<mtr>' + f.map(x => `<mtd>${x}</mtd>`).join('') + '</mtr>').join('') + '</mtable>' + (b !== ' ' ? mo(b, ' stretchy="true"') : ''));
    }
    function atomo() {
      saltar(); const t = T[i++]; if (t == null) return '';
      if (/^\d/.test(t)) return `<mn>${t.replace('{,}', ',')}</mn>`;
      if (t === '{') { const r = hasta(x => x === '}'); i++; return fila(r); }
      if (t === '}') return '';
      if (/^[a-zA-Z]$/.test(t)) return `<mi>${t}</mi>`;
      if (t[0] !== '\\') return t === '-' ? mo('−', antes ? '' : ' form="prefix" lspace="0" rspace="0"') : t === '*' ? mo('·') : t === '|' ? mo('|', ' stretchy="false"') : /[()[\]]/.test(t) ? mo(t, ' stretchy="false"') : /[+=<>/!,;:]/.test(t) ? mo(t) : `<mi mathvariant="normal">${S(t)}</mi>`;
      const n = t.slice(1);
      if (/^[dt]?frac$/.test(n)) { const a = bloque(), b = bloque(); return `<mfrac>${a}${b}</mfrac>`; }
      if (n === 'binom') { const a = bloque(), b = bloque(); return fila(mo('(') + `<mfrac linethickness="0">${a}${b}</mfrac>` + mo(')')); }
      if (n === 'sqrt') { saltar(); let r = ''; if (T[i] === '[') { i++; r = fila(hasta(x => x === ']')); i++; } const x = bloque(); return r ? `<mroot>${x}${r}</mroot>` : `<msqrt>${x}</msqrt>`; }
      if (n === 'left') { const a = delim(), x = hasta(k => k === '\\right'); i++; const b = delim(); const e = ` stretchy="${/<m(frac|table|sqrt|root|under)/.test(x)}" lspace="0" rspace="0"`; return fila((a ? mo(a, e) : '') + x + (b ? mo(b, e) : '')); }
      if (n === 'begin') return entorno();
      if (/^(text|textbf|textit|mbox|mathrm|textrm)$/.test(n)) return `<mtext>${S(crudo().replace(/^ | $/g, '\u00a0'))}</mtext>`;
      if (n === 'operatorname') return nombre(crudo().replace('*', ''));
      if (n === 'mathbb') { const x = crudo(); return `<mi>${DOBLES[x] || S(x)}</mi>`; }
      if (/^math(bf|cal|sf|it|frak)$/.test(n) || n === 'boldsymbol') return bloque();
      if (ACENTOS[n]) return `<mover accent="true">${bloque()}${mo(ACENTOS[n], ` stretchy="${/over|wide/.test(n)}"`)}</mover>`;
      if (n === 'underline') return `<munder>${bloque()}${mo('_', ' stretchy="true"')}</munder>`;
      if (n === 'boxed') return `<mrow class="cuadro">${bloque()}</mrow>`;
      if (/^(underbrace|overbrace)$/.test(n)) return bloque();
      if (n === 'pmod') return fila('<mspace width=".5em"/>' + mo('(') + '<mtext>mód\u00a0</mtext>' + bloque() + mo(')'));
      if (n === 'bmod') return '<mtext>\u00a0mód\u00a0</mtext>';
      if (GRANDES[n]) return mo(GRANDES[n], /int/.test(n) ? ' stretchy="false" class="integral"' : ' largeop="true"');
      if (G[n]) return `<mi>${G[n]}</mi>`; if (O[n]) return mo(O[n]);
      if (NOMBRES.test(n)) return nombre(ES[n] || n);
      if (ESPACIOS[n]) return `<mspace width="${ESPACIOS[n]}"/>`;
      if (/^[{}%$#&_]$/.test(n)) return mo(n); if (n === '|') return mo('‖');
      if (/^(displaystyle|textstyle|limits|nolimits|big|Big|bigg|Bigg|bigl|bigr|Bigl|Bigr|middle|\\|nonumber|label)$/.test(n)) return '';
      return `<mtext>${S(n)}</mtext>`;
    }
    const nombre = x => { let k = i; while (/^\s+$/.test(T[k] || '')) k++; const junto = !T[k] || /^[(^_})\]&|]|^\\(left|right|\\)/.test(T[k]); return fila((antes ? '<mspace width=".17em"/>' : '') + `<mi mathvariant="normal">${S(x)}</mi>` + (junto ? '' : '<mspace width=".17em"/>')); };
    return hasta(() => false);
  }
  const memoria = new Map();
  function pintar(tex, grande) {
    const k = (grande ? 1 : 0) + tex; if (memoria.has(k)) return memoria.get(k); let r;
    try { r = `<math${grande ? ' display="block"' : ''}>${fila(leer(tex.trim(), grande))}</math>`; } catch (e) { r = `<code>${S(tex)}</code>`; }
    if (memoria.size > 400) memoria.clear(); memoria.set(k, r); return r;
  }
  // cuando $…$ es una formula y no dinero: «$50.000 y $20.000»
  const esFormula = s => /[\\^_{}=<>]/.test(s) || /^\s*[a-zA-Z]('|\s*\([a-z]\))?\s*$/.test(s) || /^[-+]?[\da-zA-Z().,\s]*[-+*/][\da-zA-Z().,\s+*/-]*$/.test(s) && !/[a-záéíóúñ]{3}/i.test(s) || /^[-+]?\d+([.,]\d+)?$/.test(s) && s.length < 5;
  // saca las formulas del texto, deja marcas, y devuelve una funcion que las pone de vuelta ya dibujadas
  function apartar(t) {
    const L = [], pon = (x, g) => { L.push(pintar(x, g)); return `\uE000${L.length - 1}\uE001`; };
    t = t.split(/(`[^`\n]+`)/).map(p => p[0] === '`' ? p : p.replace(/\$\$([^$]{1,1500}?)\$\$/g, (_, x) => `\n${pon(x.replace(/\n/g, ' '), true)}\n`).replace(/\\\[([^]{1,1500}?)\\\]/g, (_, x) => `\n${pon(x.replace(/\n/g, ' '), true)}\n`).replace(/\\\(([^\n]{1,400}?)\\\)/g, (_, x) => pon(x)).replace(/\$(?!\s)([^$\n]{1,400}?)(?<!\s)\$(?!\d)/g, (m, x) => esFormula(x) ? pon(x) : m)).join('');
    return [t, h => h.replace(/\uE000(\d+)\uE001/g, (_, i) => L[i])];
  }
  // para leer en voz alta
  const hablar = t => t.replace(/\$\$?([^$]+)\$\$?/g, (m, x) => esFormula(x) ? ' ' + x.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, ' $1 sobre $2 ').replace(/\\sqrt\{([^{}]*)\}/g, ' raíz de $1 ').replace(/\^\{?2\}?(?!\d)/g, ' al cuadrado ').replace(/\^\{?3\}?(?!\d)/g, ' al cubo ').replace(/\^\{([^{}]*)\}|\^(\w)/g, ' a la $1$2 ').replace(/\\int/g, ' integral de ').replace(/\\lim/g, ' límite ').replace(/\\(to|rightarrow)/g, ' tiende a ').replace(/\\infty/g, ' infinito ').replace(/\\cdot|\\times/g, ' por ').replace(/\\neq/g, ' distinto de ').replace(/\\approx/g, ' aproximadamente ').replace(/=/g, ' igual a ').replace(/-/g, ' menos ').replace(/\+/g, ' más ').replace(/\\operatorname\{sen\}/g, ' seno de ').replace(/\\cos/g, ' coseno de ').replace(/\\pi/g, ' pi ').replace(/\\[a-zA-Z]+|[{}\\_]/g, ' ') + ' ' : m);
  return { pintar, apartar, hablar };
})();
