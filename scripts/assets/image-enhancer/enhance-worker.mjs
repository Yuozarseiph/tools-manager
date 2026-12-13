// Isolated runtime: never mutate the ONNX environment used by Background Remover.
import * as ort from './ort.webgpu.bundle.min.mjs';
ort.env.wasm.wasmPaths = new URL('./', import.meta.url).href;
ort.env.wasm.numThreads = 1; // Works without cross-origin isolation (static hosting and Electron).
ort.env.wasm.proxy = false;
const CORE = 64, HALO = 16, SIDE = CORE + 2 * HALO, N = SIDE * SIDE;
const clamp = (n, max) => Math.min(max - 1, Math.max(0, n));
function canvas(w, h, readFrequently = false) {
  try {
    const c = new OffscreenCanvas(w, h);
    const ctx = c.getContext('2d', { willReadFrequently: readFrequently });
    if (!ctx || c.width !== w || c.height !== h) throw Error('CANVAS_UNAVAILABLE');
    // Chromium can create a canvas object even when its backing store is unavailable.
    ctx.fillRect(0, 0, 1, 1);
    if (ctx.getImageData(0, 0, 1, 1).data[3] !== 255) throw Error('CANVAS_UNAVAILABLE');
    ctx.clearRect(0, 0, 1, 1);
    return [c, ctx];
  } catch { throw Error('CANVAS_UNAVAILABLE'); }
}
function send(type, data = {}) { self.postMessage({ type, ...data }); }
async function process(bitmap, model, scale, provider, mime, quality) {
  const w = bitmap.width, h = bitmap.height, ow = w * scale, oh = h * scale;
  if (![1,2,3,4].includes(scale) || !Number.isSafeInteger(ow) || !Number.isSafeInteger(oh) || ow <= 0 || oh <= 0) throw Error('INVALID_IMAGE_DIMENSIONS');
  const [out, dst] = canvas(ow,oh);
  const [, sample] = canvas(SIDE,SIDE,true);
  const [tileCanvas, tileCtx] = canvas(CORE*4, CORE*4);
  dst.imageSmoothingEnabled = true; dst.imageSmoothingQuality = 'high';
  const total = Math.ceil(w/CORE)*Math.ceil(h/CORE);
  send('stage',{stage:'init',provider});
  const session = await ort.InferenceSession.create(model, { executionProviders: [provider], graphOptimizationLevel:'all' });
  try {
    let done = 0;
    for (let y=0;y<h;y+=CORE) for(let x=0;x<w;x+=CORE) {
      const tw=Math.min(CORE,w-x), th=Math.min(CORE,h-y);
      // Read only the current tile and its halo, not a second full-resolution RGBA buffer.
      const sx=Math.max(0,x-HALO), sy=Math.max(0,y-HALO);
      const sw=Math.min(w,x-HALO+SIDE)-sx, sh=Math.min(h,y-HALO+SIDE)-sy;
      sample.clearRect(0,0,SIDE,SIDE);
      sample.drawImage(bitmap,sx,sy,sw,sh,0,0,sw,sh);
      const rgba=sample.getImageData(0,0,sw,sh).data;
      const data=new Float32Array(3*N);
      for(let j=0;j<SIDE;j++) for(let i=0;i<SIDE;i++) {
        const p=((clamp(y+j-HALO,h)-sy)*sw+clamp(x+i-HALO,w)-sx)*4, q=j*SIDE+i;
        data[q]=rgba[p]/255; data[N+q]=rgba[p+1]/255; data[2*N+q]=rgba[p+2]/255;
      }
      const input=new ort.Tensor('float32',data,[1,3,SIDE,SIDE]);
      let results;
      try {
        results=await session.run({[session.inputNames[0]]:input});
        const result=results[session.outputNames[0]], d=result.dims, values=result.data;
        if(d.length!==4 || d[0]!==1 || d[1]!==3 || d[2]!==SIDE*4 || d[3]!==SIDE*4 || !(values instanceof Float32Array)) throw Error('MODEL_OUTPUT_INVALID');
        const plane=d[2]*d[3], image=tileCtx.createImageData(tw*4,th*4);
        for(let j=0;j<th*4;j++) for(let i=0;i<tw*4;i++) {
          const q=(j+HALO*4)*d[3]+i+HALO*4, p=(j*tw*4+i)*4;
          image.data[p]=values[q]*255; image.data[p+1]=values[plane+q]*255; image.data[p+2]=values[2*plane+q]*255; image.data[p+3]=255;
        }
        tileCtx.putImageData(image,0,0);
        dst.drawImage(tileCanvas,0,0,tw*4,th*4,x*scale,y*scale,tw*scale,th*scale);
      } finally { input.dispose(); if(results) for(const result of Object.values(results)) result.dispose(); }
      send('progress',{done:++done,total,provider});
    }
    // Preserve original alpha for PNG/WebP; JPEG is explicitly flattened onto white.
    dst.globalCompositeOperation='destination-in'; dst.drawImage(bitmap,0,0,ow,oh); dst.globalCompositeOperation='source-over';
    if(mime==='image/jpeg'){dst.globalCompositeOperation='destination-over';dst.fillStyle='#fff';dst.fillRect(0,0,ow,oh);dst.globalCompositeOperation='source-over';}
    send('stage',{stage:'encode',provider});
    let blob;
    try { blob=await out.convertToBlob({type:mime,quality}); } catch { throw Error('OUTPUT_ENCODE_FAILED'); }
    if(blob.type!==mime) throw Error('FORMAT_UNAVAILABLE');
    return {blob,width:ow,height:oh,provider};
  } finally { await session.release(); }
}
self.onmessage = async ({data}) => {
  const {bitmap, model, scale, device, mime, quality} = data;
  try {
    if (device==='gpu' && !navigator.gpu) throw Error('WEBGPU_UNAVAILABLE');
    let result;
    if(device==='cpu' || (device==='auto' && !navigator.gpu)) result=await process(bitmap,model,scale,'wasm',mime,quality);
    else {
      try { result=await process(bitmap,model,scale,'webgpu',mime,quality); }
      catch(error) { if(device!=='auto' || ['CANVAS_UNAVAILABLE','OUTPUT_ENCODE_FAILED','FORMAT_UNAVAILABLE','INVALID_IMAGE_DIMENSIONS'].includes(error?.message)) throw error; send('stage',{stage:'fallback',provider:'wasm'}); result=await process(bitmap,model,scale,'wasm',mime,quality); }
    }
    send('result',result);
  } catch(error) { send('error',{message:error instanceof Error?error.message:String(error)}); }
  finally { bitmap?.close(); }
};
