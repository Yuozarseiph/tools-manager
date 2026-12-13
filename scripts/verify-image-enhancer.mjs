// Unit smoke test: model contract, tile coverage, output dimensions and Auto fallback.
// This uses a mock ONNX session and canvas; real GPU/CPU inference is a separate integration test.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const source=readFileSync('public/runtime/image-enhancer-v1/enhance-worker.mjs','utf8')
  .replace(/^import \* as ort from .*;$/m,'')
  .replace('import.meta.url','"https://example.test/runtime/image-enhancer-v1/enhance-worker.mjs"');
async function execute({width=65,height=70,scale=2,device='cpu',gpu=true,failGPU=false,stopAtInit=false,failCanvas=false,failEncode=false,mime='image/png'}={}) {
  const messages=[], writes=[], sessions=[], tensors=[], canvases=[], reads=[];
  let released=0, closed=0, runs=0;
  class Canvas {
    constructor(w,h){this.width=w;this.height=h;canvases.push([w,h]);if(failCanvas)throw Error("allocation failed");}
    getContext(){return {drawImage:(...args)=>{if(args.length===9 && args[0] instanceof Canvas)writes.push(args.slice(5));},getImageData:(_x,_y,w,h)=>{reads.push([w,h]);return {data:new Uint8ClampedArray(w*h*4).fill(255)};},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:()=>{},fillRect:()=>{},clearRect:()=>{}};}
    async convertToBlob({type}){if(failEncode)throw Error("encoding failed");return {type,width:this.width,height:this.height};}
  }
  class Tensor {constructor(type,data,dims){assert.equal(type,'float32');assert.deepEqual(Array.from(dims),[1,3,96,96]);assert.equal(data.length,3*96*96);tensors.push(data);this.dispose=()=>{};}}
  const ort={env:{wasm:{}},Tensor,InferenceSession:{create:async(_model,options)=>{
    const provider=options.executionProviders[0];sessions.push(provider);
    if(stopAtInit)throw Error('MOCK_INIT_STOP');
    if(provider==='webgpu'&&failGPU)throw Error('GPU failure');
    return {inputNames:['input'],outputNames:['output'],run:async()=>{runs++;return {output:{dims:[1,3,384,384],data:new Float32Array(3*384*384).fill(.5),dispose(){}}};},release:async()=>{released++;}};
  }}};
  const self={postMessage:message=>messages.push(message)};
  vm.runInNewContext(source,{self,ort,OffscreenCanvas:Canvas,navigator:gpu?{gpu:{}}:{},Float32Array,Uint8ClampedArray,URL});
  await self.onmessage({data:{bitmap:{width,height,close(){closed++;}},model:new ArrayBuffer(16),scale,device,mime,quality:.9}});
  assert.equal(closed,1);
  return {messages,writes,sessions,released,runs,tensors,canvases,reads};
}
for(const scale of [1,2,3,4]){
  const r=await execute({scale});const result=r.messages.at(-1);
  assert.equal(result.type,'result');assert.equal(result.width,65*scale);assert.equal(result.height,70*scale);
  assert.equal(r.runs,4);assert.equal(r.released,1);
  assert.equal(r.writes.length,4);
  assert.deepEqual(r.writes.map(x=>Array.from(x)),[[0,0,64*scale,64*scale],[64*scale,0,scale,64*scale],[0,64*scale,64*scale,6*scale],[64*scale,64*scale,scale,6*scale]]);
  const progress=r.messages.filter(x=>x.type==='progress');assert.equal(progress.length,4);assert.equal(progress.at(-1).done,progress.at(-1).total);
}
const fallback=await execute({device:'auto',failGPU:true});assert.deepEqual(fallback.sessions,['webgpu','wasm']);assert.equal(fallback.messages.at(-1).provider,'wasm');assert(fallback.messages.some(x=>x.stage==='fallback'));
const gpu=await execute({device:'gpu',gpu:false});assert.equal(gpu.messages.at(-1).message,'WEBGPU_UNAVAILABLE');
// Large images reach inference initialization without allocating giant arrays in this mock.
for (const [width,height,scale] of [[4000,3000,4],[2000,2000,4],[9000,1,1]]) {
  const large=await execute({width,height,scale,stopAtInit:true});
  assert.match(large.messages.at(-1).message,/MOCK_INIT_STOP$/);
  assert.deepEqual(large.sessions,['wasm']);
  assert.deepEqual(large.canvases[0],[width*scale,height*scale]);
  assert(large.reads.every(([w,h])=>w<=96&&h<=96));
}
const memory=await execute({device:'auto',failCanvas:true});assert.equal(memory.messages.at(-1).message,'CANVAS_UNAVAILABLE');assert.equal(memory.sessions.length,0);
const encoding=await execute({device:'auto',failEncode:true});assert.equal(encoding.messages.at(-1).message,'OUTPUT_ENCODE_FAILED');assert.deepEqual(encoding.sessions,['webgpu']);
const tiled=await execute();assert(tiled.reads.every(([w,h])=>w<=96&&h<=96));
const jpg=await execute({mime:'image/jpeg'});assert.equal(jpg.messages.at(-1).blob.type,'image/jpeg');
console.log('Image Enhancer mock checks passed: tile coverage, 1x–4x output dimensions, real tile counters, GPU fallback, large-image admission, bounded tile reads, allocation/encoding errors and requested MIME.');
