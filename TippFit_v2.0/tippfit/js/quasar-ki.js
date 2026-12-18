// =====================================================================
// 🤖 QUASAR 5.2 KI – Spuren-Trennung mit einem neuronalen Netz (v2.6)
//
// Was passiert hier?
//  • Das Netz „Spleeter 4 Spuren“ (Deezer Research, MIT-Lizenz) hat beim
//    Hersteller an sehr vielen Liedern gelernt, wie Gesang, Schlagzeug, Bass
//    und der Rest im Spektrogramm aussehen. Wir benutzen das fertig gelernte
//    Netz – es lernt hier nichts dazu und schickt nichts weg.
//  • Die Rechnung läuft mit „ONNX Runtime Web“ (Microsoft, MIT-Lizenz) als
//    WebAssembly in einem Hintergrund-Prozess (Web Worker) – komplett auf dem
//    eigenen Gerät, ohne Internet, auch direkt aus dem Ordner (file://).
//  • Die Dateien liegen im Ordner ki/ (nur im KI-Paket, ca. 75 MB). Sie werden
//    erst geladen, wenn ein Lied mit Quasar 5.2 erkannt wird.
//
// Ablauf: Lied → 44,1 kHz Stereo → Spektrogramm (4096er-Fenster, 1024 Schritt)
// → je 512 Bilder (≈ 12 s) durch das Netz → für jede Spur eine Maske je
// Halbton-Band (Anteil der Spur an der Lautstärke) → js/quasar.js sucht in
// jeder Spur die Anschläge.
// =====================================================================

const QuasarKI = (() => {
  const FILES = [['QK_ORT', 'ki/ort.js'], ['QK_GLUE', 'ki/glue.js'], ['QK_WASM', 'ki/wasm.js'], ['QK_MODEL', 'ki/model.js']];
  let loading = null;
  function load() {
    if (loading) return loading;
    loading = Promise.all(FILES.map(([g, src]) => new Promise((resolve, reject) => {
      if (window[g]) { resolve(); return; }
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = () => window[g] ? resolve() : reject(new Error('KI-Datei unvollständig: ' + src));
      s.onerror = () => reject(new Error('KI-Datei fehlt: ' + src));
      document.head.appendChild(s);
    }))).catch(e => { loading = null; throw e; });
    return loading;
  }
  const b64 = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };

  // ---------- Hintergrund-Prozess ----------
  const KIW = function () {
    let sess = null;
    const NF = 4096, HOP = 1024, K = 1024, TC = 512;
    const rev = new Uint32Array(NF), cs = new Float32Array(NF / 2), sn = new Float32Array(NF / 2);
    for (let i = 0; i < NF; i++) { let r = 0; for (let b = 0; b < 12; b++) r = (r << 1) | ((i >> b) & 1); rev[i] = r; }
    for (let i = 0; i < NF / 2; i++) { cs[i] = Math.cos(2 * Math.PI * i / NF); sn[i] = -Math.sin(2 * Math.PI * i / NF); }
    const win = new Float32Array(NF); for (let i = 0; i < NF; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / NF);   // Hann, periodisch
    const re = new Float32Array(NF), im = new Float32Array(NF);
    function spec(x, st, out, off) {
      for (let i = 0; i < NF; i++) { re[i] = (x[st + i] || 0) * win[i]; im[i] = 0; }
      for (let i = 0; i < NF; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (let size = 2; size <= NF; size <<= 1) {
        const half = size >> 1, step = NF / size;
        for (let i = 0; i < NF; i += size) for (let j = 0, k = 0; j < half; j++, k += step) {
          const a = i + j, b = a + half, tr = re[b] * cs[k] - im[b] * sn[k], ti = re[b] * sn[k] + im[b] * cs[k];
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
      for (let k = 0; k < K; k++) out[off + k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
    }
    onmessage = async e => {
      const d = e.data;
      try {
        if (d.init) {
          ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false;
          ort.env.wasm.wasmBinary = d.wasm;
          ort.env.wasm.wasmPaths = { mjs: URL.createObjectURL(new Blob([d.glue], { type: 'text/javascript' })) };
          sess = await ort.InferenceSession.create(new Uint8Array(d.model), { executionProviders: ['wasm'] });
          postMessage({ ready: 1 });
          return;
        }
        const L = d.L, R = d.R, edges = d.edges, nb = edges.length;
        const T = Math.max(1, Math.floor((L.length - NF) / HOP) + 1);
        const bandOf = new Int16Array(K).fill(-1);
        for (let k = 0; k < K; k++) { const f = k * 44100 / NF; for (let b = 0; b < nb; b++) if (f >= edges[b][0] && f < edges[b][1]) { bandOf[k] = b; break; } }
        const out = new Uint8Array(4 * T * nb);
        const inp = new Float32Array(2 * TC * K), mix = new Float32Array(TC * K);
        const acc = new Float32Array(4 * nb), accW = new Float32Array(nb);
        for (let c = 0; c < T; c += TC) {
          const n = Math.min(TC, T - c);
          inp.fill(0);
          for (let j = 0; j < n; j++) { spec(L, (c + j) * HOP, inp, j * K); spec(R, (c + j) * HOP, inp, TC * K + j * K); }
          for (let i = 0; i < TC * K; i++) mix[i] = 0.5 * (inp[i] + inp[TC * K + i]);
          const r = await sess.run({ mix: new ort.Tensor('float32', inp, [1, 2, TC, K]) });
          const y = r.stems.data;   // [1, 4, 512, 1024]: geschätzte Stärke je Spur
          for (let j = 0; j < n; j++) {
            acc.fill(0); accW.fill(0);
            for (let k = 0; k < K; k++) {
              const b = bandOf[k]; if (b < 0) continue;
              const o = j * K + k, v0 = y[o], v1 = y[TC * K + o], v2 = y[2 * TC * K + o], v3 = y[3 * TC * K + o];
              const p0 = v0 * v0, p1 = v1 * v1, p2 = v2 * v2, p3 = v3 * v3, sum = p0 + p1 + p2 + p3 + 1e-10, w = mix[o] * mix[o] + 1e-12;
              acc[b] += w * p0 / sum; acc[nb + b] += w * p1 / sum; acc[2 * nb + b] += w * p2 / sum; acc[3 * nb + b] += w * p3 / sum; accW[b] += w;
            }
            for (let s = 0; s < 4; s++) for (let b = 0; b < nb; b++) out[s * T * nb + (c + j) * nb + b] = accW[b] > 0 ? Math.round(255 * acc[s * nb + b] / accW[b]) : 64;
          }
          postMessage({ p: (c + n) / T });
        }
        postMessage({ done: { fps: 44100 / HOP, t0: NF / 2 / 44100, T, nb, data: out } }, [out.buffer]);
      } catch (err) { postMessage({ err: String(err && err.message || err) }); }
    };
  };

  async function stereo44(buffer) {
    if (buffer.sampleRate === 44100) return buffer;
    const len = Math.ceil(buffer.duration * 44100);
    const oc = new OfflineAudioContext(Math.min(2, buffer.numberOfChannels), len, 44100);
    const src = oc.createBufferSource(); src.buffer = buffer; src.connect(oc.destination); src.start();
    return oc.startRendering();
  }

  // Masken für ein Lied (AudioBuffer). bands: Halbton-Bänder aus js/quasar.js (flo/fhi in Hz)
  async function masks(buffer, bands, progress = () => {}) {
    progress(0.01);
    await load();
    progress(0.05);
    const b44 = await stereo44(buffer);
    const L = Float32Array.from(b44.getChannelData(0)), R = Float32Array.from(b44.numberOfChannels > 1 ? b44.getChannelData(1) : b44.getChannelData(0));
    const wasm = b64(window.QK_WASM).buffer, model = b64(window.QK_MODEL).buffer;
    const w = new Worker(URL.createObjectURL(new Blob([window.QK_ORT + '\n;(' + KIW.toString() + ')();'], { type: 'text/javascript' })));
    try {
      return await new Promise((resolve, reject) => {
        w.onerror = e => { e.preventDefault && e.preventDefault(); reject(new Error('KI-Prozess abgestürzt' + (e.message ? ': ' + e.message : ''))); };
        w.onmessage = e => {
          const d = e.data;
          if (d.err) reject(new Error(d.err));
          else if (d.ready) { progress(0.1); w.postMessage({ L, R, edges: bands.map(b => [b.flo, b.fhi]) }, [L.buffer, R.buffer]); }
          else if (d.p !== undefined) progress(0.1 + 0.9 * d.p);
          else if (d.done) resolve(d.done);
        };
        w.postMessage({ init: 1, glue: window.QK_GLUE, wasm, model }, [wasm, model]);
      });
    } finally { w.terminate(); }
  }
  return { masks, load };
})();
