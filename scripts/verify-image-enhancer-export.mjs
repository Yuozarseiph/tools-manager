// Validate the real exported runtime, not only the source public/ folder.
import { readFile, readdir, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const source = 'public/runtime/image-enhancer-v1';
const target = 'out/runtime/image-enhancer-v1';
const models = ['realesr-general-x4v3.onnx', 'RealESRGAN_x4plus.onnx', 'RealESRGAN_x4plus_anime_6B.onnx'];
const required = ['models.json', 'enhance-worker.mjs', 'MODEL-LICENSE.txt', 'ort.webgpu.bundle.min.mjs', 'ort-wasm-simd-threaded.jsep.mjs', 'ort-wasm-simd-threaded.jsep.wasm'];
async function hash(file) {
  const h = createHash('sha256');
  for await (const chunk of createReadStream(file)) h.update(chunk);
  return h.digest('hex');
}
try {
  const lock = JSON.parse(await readFile(path.join(target, 'models.json'), 'utf8'));
  const extras = (await readdir(source)).filter(n => /^ort-wasm.*\.(wasm|mjs)$/.test(n));
  for (const name of new Set([...required, ...extras])) {
    const src = path.join(source, name), dst = path.join(target, name);
    const info = await stat(dst);
    if (!info.isFile() || !info.size || await hash(src) !== await hash(dst)) throw Error(`Missing or mismatched exported asset: ${name}`);
  }
  for (const name of models) {
    const entry = lock.models?.[name];
    const file = path.join(target, name);
    if (!entry || !Number.isSafeInteger(entry.size) || entry.size <= 0 || !/^[a-f0-9]{64}$/i.test(entry.sha256 ?? '')) throw Error(`Invalid model manifest entry: ${name}`);
    const info = await stat(file);
    if (!info.isFile() || info.size !== entry.size || await hash(file) !== entry.sha256.toLowerCase()) throw Error(`Incomplete or corrupt exported model: ${name}`);
    console.log(`[enhancer-export] verified ${name} (${(info.size / 1048576).toFixed(1)} MiB)`);
  }
  console.log('[enhancer-export] all runtime files and model checksums are ready for deployment.');
} catch (error) {
  throw new Error(`[enhancer-export] ${error.message}. Run node scripts/prepare-image-enhancer.mjs, rebuild, and deploy the entire out/runtime/image-enhancer-v1 directory.`, { cause: error });
}
