// v2.6: KI-Paket bauen – schreibt die Dateien für den Ordner ki/ (nicht im Repository, ca. 75 MB)
// Aufruf: node tools/ki/pack-ki.js <onnxruntime-web/dist> <quasar_mix.onnx> <Zielordner ki/>
// Die Dateien werden als JavaScript (Base64) abgelegt, damit sie auch direkt aus dem Ordner (file://) laden.
const fs = require('fs'), path = require('path');
const [dist, onnx, out] = process.argv.slice(2);
if (!dist || !onnx || !out) { console.log('node pack-ki.js <ort/dist> <model.onnx> <ki-Ordner>'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const w = (f, name, val) => fs.writeFileSync(path.join(out, f), `window.${name}=${JSON.stringify(val)};\n`);
w('ort.js', 'QK_ORT', fs.readFileSync(path.join(dist, 'ort.min.js'), 'utf8'));
w('glue.js', 'QK_GLUE', fs.readFileSync(path.join(dist, 'ort-wasm-simd-threaded.mjs'), 'utf8'));
w('wasm.js', 'QK_WASM', fs.readFileSync(path.join(dist, 'ort-wasm-simd-threaded.wasm')).toString('base64'));
w('model.js', 'QK_MODEL', fs.readFileSync(onnx).toString('base64'));
fs.writeFileSync(path.join(out, 'ki-info.js'), '// v2.6: KI-Paket – 🤖 Quasar 5.2 KI ist dabei\nwindow.QK_INFO = { present: true, model: "Spleeter 4 Spuren (Deezer, MIT)", runtime: "ONNX Runtime Web (Microsoft, MIT)" };\n');
for (const f of fs.readdirSync(out)) console.log(f, (fs.statSync(path.join(out, f)).size / 1e6).toFixed(1) + ' MB');
