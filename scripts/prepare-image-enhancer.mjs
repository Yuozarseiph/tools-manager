// Prepare generated public assets before dev/build, including on clean CI checkouts.
// Commit scripts/assets/image-enhancer/; public/runtime/ may remain gitignored.
import { mkdir, readFile, writeFile, copyFile, rename, rm, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
const dir='public/runtime/image-enhancer-v1', dist='node_modules/onnxruntime-web/dist';
const repo='thisismert/real-esrgan-onnx';
const names=['realesr-general-x4v3.onnx','RealESRGAN_x4plus.onnx','RealESRGAN_x4plus_anime_6B.onnx'];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const fetchOk=async url=>{const r=await fetch(url,{signal:AbortSignal.timeout(300000)});if(!r.ok)throw Error(`${r.status} ${url}`);return r;};
await mkdir(dir,{recursive:true});
// First-party worker and license are versioned source files, not downloaded runtime artifacts.
// Always restore the current source, even if a cached public directory already exists.
for (const name of ['enhance-worker.mjs', 'MODEL-LICENSE.txt']) {
  const source = new URL(`./assets/image-enhancer/${name}`, import.meta.url);
  try { await copyFile(source, path.join(dir,name)); }
  catch (error) { throw new Error(`[enhancer] Cannot copy source asset ${name}; ensure scripts/assets/image-enhancer/ is committed to Git.`, { cause: error }); }
}
console.log('[enhancer] worker and license restored from versioned source');
const pkg=JSON.parse(await readFile('node_modules/onnxruntime-web/package.json','utf8'));
if(pkg.version!=='1.21.0')throw Error('Install onnxruntime-web@1.21.0 --save-exact before preparing.');
const assets=await readdir(dist);
for(const name of ['ort.webgpu.bundle.min.mjs','ort-wasm-simd-threaded.jsep.mjs','ort-wasm-simd-threaded.jsep.wasm']) if(!assets.includes(name))throw Error(`Missing ONNX runtime asset: ${name}`);
for(const name of assets.filter(n=>n==='ort.webgpu.bundle.min.mjs'||/^ort-wasm.*\.(wasm|mjs)$/.test(n))) await copyFile(path.join(dist,name),path.join(dir,name));
for(const name of ['LICENSE','ThirdPartyNotices.txt']) { try { await copyFile(path.join('node_modules/onnxruntime-web',name),path.join(dir,`onnxruntime-${name}`)); } catch(error) { if(error.code!=='ENOENT')throw error; } }
const lockPath=path.join(dir,'models.json');
let lock;
try { lock=JSON.parse(await readFile(lockPath,'utf8')); } catch(error){ if(error.code!=='ENOENT')throw error; }
if(!lock){
  const metadata=await (await fetchOk(`https://huggingface.co/api/models/${repo}/revision/main?blobs=true`)).json();
  if(!/^[a-f0-9]{40}$/i.test(metadata.sha))throw Error('Missing model revision');
  lock={repo,revision:metadata.sha,models:{}};
  for(const name of names){const file=metadata.siblings?.find(f=>f.rfilename===`onnx/${name}`); if(!/^[a-f0-9]{64}$/i.test(file?.lfs?.sha256??'')||!Number.isSafeInteger(file?.size??file?.lfs?.size))throw Error(`Missing SHA-256 or size: ${name}`);lock.models[name]={sha256:file.lfs.sha256,size:file.size??file.lfs.size};}
  await writeFile(lockPath,JSON.stringify(lock,null,2)+'\n');
}
if(lock.repo!==repo||!/^[a-f0-9]{40}$/i.test(lock.revision))throw Error('Invalid model lock');
for(const name of names){
  const entry=lock.models?.[name]; if(!/^[a-f0-9]{64}$/i.test(entry?.sha256??'')||!Number.isSafeInteger(entry?.size)||entry.size<=0||entry.size>100*1024*1024)throw Error(`Invalid model entry: ${name}`);
  const dest=path.join(dir,name); let existing;
  try { existing=await readFile(dest); } catch(error){if(error.code!=='ENOENT')throw error;}
  if(existing?.length===entry.size && sha(existing)===entry.sha256){console.log(`[enhancer] verified ${name}`);continue;}
  console.log(`[enhancer] downloading ${name} (${(entry.size/1048576).toFixed(1)} MiB)`);
  const bytes=Buffer.from(await (await fetchOk(`https://huggingface.co/${repo}/resolve/${lock.revision}/onnx/${name}`)).arrayBuffer());
  if(bytes.length!==entry.size||sha(bytes)!==entry.sha256)throw Error(`Model checksum mismatch: ${name}`);
  try{await writeFile(dest+'.tmp',bytes);await rm(dest,{force:true});await rename(dest+'.tmp',dest);}finally{await rm(dest+'.tmp',{force:true});}
}
console.log('[enhancer] local runtime and all models are ready.');
