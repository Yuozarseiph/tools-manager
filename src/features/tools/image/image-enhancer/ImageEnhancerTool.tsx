"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Sparkles, UploadCloud, Trash2, X } from "@/components/icons";
import { useTransferDropzone } from "@/hooks/useTransferDropzone";
import { useLanguage } from "@/providers/LanguageContext";
import { useThemeColors } from "@/hooks/useThemeColors";
import { AccessibleInput, AccessiblePreview, AccessibleSelect } from "@/components/ui/AccessibleControls";
import { byteSize, downloadBlob, startActivity } from "@/lib/files/transfer";
import { saveFile } from "@/lib/files/file-export";
import { outputFilename } from "@/lib/files/output-name";

const ROOT = "/runtime/image-enhancer-v1/";
const CACHE = "qodeforge-image-enhancer-models-v1";
const models = { fast: "realesr-general-x4v3.onnx", quality: "RealESRGAN_x4plus.onnx", anime: "RealESRGAN_x4plus_anime_6B.onnx" } as const;
type Model = keyof typeof models;
type Device = "auto" | "gpu" | "cpu";
type Format = "image/png" | "image/jpeg" | "image/webp";
type Result = { blob: Blob; width: number; height: number; provider: string };
type WorkerReply = ({type: "result"} & Result) | {type:"progress";done:number;total:number;provider:string} | {type:"stage";stage:string;provider:string} | {type:"error";message:string};
const cancelled = () => new DOMException("Cancelled", "AbortError");
async function modelBytes(model: Model, signal: AbortSignal) {
  const url = ROOT + models[model];
  let cache: Cache | undefined;
  try { if (typeof caches !== "undefined") cache = await caches.open(CACHE); } catch { /* private browsing */ }
  signal.throwIfAborted();
  const hit = await cache?.match(url).catch(() => undefined);
  if (hit) {
    const bytes = await hit.arrayBuffer(); signal.throwIfAborted();
    const task = startActivity(models[model], "download", bytes.byteLength, undefined, undefined, true); task.progress(bytes.byteLength); task.finish();
    return bytes;
  }
  const manifestResponse = await fetch(ROOT+"models.json", {signal, cache:"no-cache"});
  if(!manifestResponse.ok) throw new Error("MODEL_UNAVAILABLE");
  const manifest = await manifestResponse.json() as {models?: Record<string, {size:number;sha256:string}>};
  const entry = manifest.models?.[models[model]];
  if(!entry || !Number.isSafeInteger(entry.size) || entry.size < 100_000 || entry.size > 100*1024*1024 || !/^[a-f0-9]{64}$/i.test(entry.sha256)) throw new Error("MODEL_UNAVAILABLE");
  const blob = await downloadBlob(url, models[model], signal, entry.size);
  signal.throwIfAborted();
  if(blob.size !== entry.size) throw new Error("MODEL_UNAVAILABLE");
  const bytes = await blob.arrayBuffer();
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), byte=>byte.toString(16).padStart(2,"0")).join("");
  if(digest !== entry.sha256.toLowerCase()) throw new Error("MODEL_CHECKSUM_FAILED");
  signal.throwIfAborted();
  try { await cache?.put(url, new Response(blob, {headers:{"Content-Type":"application/octet-stream"}})); } catch { /* usable without persistent storage */ }
  signal.throwIfAborted();
  return bytes;
}
function runWorker(bitmap: ImageBitmap, bytes: ArrayBuffer, options: {scale:number;device:Device;mime:Format;quality:number}, signal:AbortSignal, onUpdate:(reply:WorkerReply)=>void) {
  return new Promise<Result>((resolve,reject) => {
    if(signal.aborted){bitmap.close();reject(cancelled());return;}
    let worker: Worker;
    try {worker=new Worker(ROOT+"enhance-worker.mjs?v=2",{type:"module"});} catch(error){bitmap.close();reject(error);return;}
    const cleanup=()=>{worker.terminate();signal.removeEventListener("abort",abort);};
    const abort=()=>{cleanup();reject(cancelled());};
    signal.addEventListener("abort",abort,{once:true});
    worker.onerror=event=>{cleanup();reject(new Error(event.message || "WORKER_LOAD_FAILED"));};
    worker.onmessageerror=()=>{cleanup();reject(new Error("WORKER_MESSAGE_FAILED"));};
    worker.onmessage=({data}:MessageEvent<WorkerReply>)=>{
      if(data.type==="result"){cleanup();resolve(data);}
      else if(data.type==="error"){cleanup();reject(new Error(data.message));}
      else onUpdate(data);
    };
    try {worker.postMessage({bitmap,model:bytes,...options},[bitmap,bytes]);} catch(error){cleanup();bitmap.close();reject(error);}
  });
}
export default function ImageEnhancerTool(){
  const {locale}=useLanguage(), fa=locale==="fa", t=(a:string,b:string)=>fa?a:b, theme=useThemeColors();
  const [file,setFile]=useState<File|null>(null), [preview,setPreview]=useState(""), [result,setResult]=useState<Result|null>(null), [output,setOutput]=useState("");
  const [scale,setScale]=useState(2), [model,setModel]=useState<Model>("fast"), [device,setDevice]=useState<Device>("auto"), [format,setFormat]=useState<Format>("image/png"), [quality,setQuality]=useState(92);
  const [busy,setBusy]=useState(false), [clearing,setClearing]=useState(false), [stage,setStage]=useState(""), [progress,setProgress]=useState<number|null>(null), [error,setError]=useState(""), [split,setSplit]=useState(50);
  const [cacheInfo,setCacheInfo]=useState<Model[]>([]);
  const controller=useRef<AbortController|null>(null), mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;controller.current?.abort();};},[]);
  useEffect(()=>{if(!file){setPreview("");return;}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url);},[file]);
  useEffect(()=>{if(!result){setOutput("");return;}const url=URL.createObjectURL(result.blob);setOutput(url);return()=>URL.revokeObjectURL(url);},[result]);
  async function refreshCache(){try{const cache=await caches.open(CACHE);const keys=await cache.keys();if(mounted.current)setCacheInfo((Object.keys(models) as Model[]).filter(key=>keys.some(req=>new URL(req.url).pathname===ROOT+models[key])));}catch{/* cache unsupported */}}
  useEffect(()=>{void refreshCache();},[]);
  const {getRootProps,getInputProps,isDragActive,fileQueue}=useTransferDropzone({accept:{"image/png":[".png"],"image/jpeg":[".jpg",".jpeg"],"image/webp":[".webp"]},maxFiles:1,multiple:false,disabled:busy||clearing,onDropAccepted:files=>{setFile(files[0]);setResult(null);setError("");setStage("");},onDropRejected:()=>setError(t("یک تصویر PNG، JPG یا WebP انتخاب کنید.","Choose one PNG, JPG or WebP image."))});
  const btn=`px-4 py-2 rounded-xl text-sm font-medium border ${theme.border} ${theme.secondary} ${theme.accent} disabled:opacity-50 disabled:cursor-not-allowed`;
  const select=`w-full rounded-xl border p-2 text-sm ${theme.border} ${theme.card} ${theme.text}`;
  function invalidate(){setResult(null);setStage("");setProgress(null);setError("");}
  async function run(){
    if(!file||controller.current||clearing)return;
    const abort=new AbortController();controller.current=abort;setBusy(true);invalidate();setStage("prepare");
    const task=startActivity(t("افزایش کیفیت تصویر","Image enhancement"),"process",undefined,()=>abort.abort());
    let bitmap:ImageBitmap|undefined;
    try{
      if(typeof Worker==="undefined"||typeof OffscreenCanvas==="undefined"||typeof createImageBitmap==="undefined")throw new Error("BROWSER_UNSUPPORTED");
      bitmap=await createImageBitmap(file);abort.signal.throwIfAborted();
      const bytes=await modelBytes(model,abort.signal);abort.signal.throwIfAborted();void refreshCache();
      const final=await runWorker(bitmap,bytes,{scale,device,mime:format,quality:quality/100},abort.signal,reply=>{
        if(!mounted.current)return;
        if(reply.type==="progress"){setStage(reply.provider);setProgress(Math.round(reply.done/reply.total*100));task.progress(reply.done,reply.total,reply.provider.toUpperCase());}
        else if(reply.type==="stage"){setStage(reply.stage);if(reply.stage!=="encode")setProgress(null);}
      });
      abort.signal.throwIfAborted();task.finish();if(mounted.current){setResult(final);setProgress(100);setStage("done");}
    }catch(cause){task.fail(cause);if(mounted.current){setProgress(null);if(abort.signal.aborted || (cause instanceof Error && cause.name === "AbortError")){setStage("cancelled");}else{setStage("");const message=cause instanceof Error?cause.message:String(cause);setError(message);}}}
    finally{try{bitmap?.close();}catch{/* transferred */}if(controller.current===abort)controller.current=null;if(mounted.current)setBusy(false);}
  }
  async function clearModels(){if(controller.current||clearing)return;setClearing(true);setError("");try{await caches.delete(CACHE);setCacheInfo([]);setStage("cleared");}catch{setError("CACHE_CLEAR_FAILED");}finally{setClearing(false);}}
  const errorText:Record<string,string>={CANVAS_UNAVAILABLE:t("ساخت تصویر با این ابعاد در دستگاه یا مرورگر ممکن نیست. ضریب بزرگ‌نمایی را کاهش دهید یا حافظه آزاد کنید.","The device or browser cannot allocate a canvas of this size. Reduce the scale or free memory."),OUTPUT_ENCODE_FAILED:t("ساخت فایل خروجی ناموفق بود. حافظه، ابعاد تصویر و محدودیت فرمت را بررسی کنید یا فرمت دیگری انتخاب کنید.","Output encoding failed. Check available memory, image dimensions and format limits, or try another format."),MODEL_UNAVAILABLE:t("مدل آماده نیست؛ فایل‌های Runtime را بررسی کنید.","Model unavailable; check the deployed runtime files."),MODEL_CHECKSUM_FAILED:t("فایل مدل ناقص یا تغییر یافته است؛ Runtime را دوباره آماده کنید.","Model integrity check failed; prepare the runtime again."),BROWSER_UNSUPPORTED:t("مرورگر از موتور پردازش محلی پشتیبانی نمی‌کند.","This browser lacks the required local processing APIs."),WEBGPU_UNAVAILABLE:t("WebGPU در دستگاه فعال نیست؛ CPU یا Auto را انتخاب کنید.","WebGPU is unavailable. Select CPU or Auto.")};
  const stages:Record<string,string>={prepare:t("آماده‌سازی و دریافت مدل…","Preparing / loading model…"),init:t("راه‌اندازی موتور…","Initializing engine…"),fallback:t("GPU ناموفق بود؛ تلاش مجدد با CPU…","GPU failed; retrying on CPU…"),webgpu:t("پردازش GPU","GPU processing"),wasm:t("پردازش CPU","CPU processing"),encode:t("ساخت خروجی…","Encoding output…"),done:t("پردازش کامل شد","Enhancement complete"),cancelled:t("پردازش لغو شد","Cancelled"),cleared:t("مدل‌های ذخیره‌شده حذف شدند","Saved models cleared")};
  const modelLabels={fast:t("سریع — تصاویر واقعی","Fast — photos"),quality:t("کیفیت بالا — تصاویر واقعی","High quality — photos"),anime:t("انیمه و تصویرسازی","Anime & illustration")};
  return <div className="space-y-5">
    <div {...getRootProps({className:`rounded-2xl border-2 border-dashed p-6 text-center ${theme.border} ${isDragActive?theme.secondary:theme.bg} ${busy?"opacity-60":"cursor-pointer"}`,"data-file-control":"drop","data-activity-area":"upload"})}>
      <AccessibleInput {...getInputProps()} fieldLabel={t("انتخاب تصویر","Select image")} />
      <UploadCloud className={`mx-auto mb-2 ${theme.accent}`} size={30}/><p className={`font-semibold ${theme.text}`}>{t("تصویر را اینجا رها کنید یا انتخاب کنید","Drop an image here or click to select")}</p><p className={`mt-1 text-xs ${theme.textMuted}`}>PNG / JPG / WebP</p>
    </div>
    {fileQueue}
    <p className={`text-xs ${theme.textMuted}`}>{t("تصویر هرگز آپلود نمی‌شود. مدل در اولین استفاده از هاست QodeForge دریافت می‌شود. محدودیت ثابت حجم یا ابعاد وجود ندارد؛ ظرفیت دستگاه، مرورگر و فرمت خروجی تعیین‌کننده است.","Your image is never uploaded. The model loads from the QodeForge host on first use. No fixed file size or image dimension limits; device, browser and output format capabilities apply.")}</p>
    {file&&<div className="flex items-center justify-between gap-2"><p className={`text-sm break-all ${theme.text}`}>{file.name} · {byteSize(file.size)}</p><button className={btn} disabled={busy} aria-label={t("حذف تصویر","Remove image")} onClick={()=>{setFile(null);invalidate();}}><Trash2 size={17}/></button></div>}
    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="space-y-1"><label htmlFor="enhance-model" className={`text-xs ${theme.textMuted}`}>{t("مدل هوش مصنوعی","AI model")}</label><AccessibleSelect id="enhance-model" hasVisibleLabel fieldLabel={t("مدل هوش مصنوعی","AI model")} className={select} disabled={busy} value={model} onChange={e=>{setModel(e.target.value as Model);invalidate();}}>{(Object.keys(models) as Model[]).map(key=><option key={key} value={key}>{modelLabels[key]}{cacheInfo.includes(key)?" ✓":""}</option>)}</AccessibleSelect></div>
      <div className="space-y-1"><label htmlFor="enhance-scale" className={`text-xs ${theme.textMuted}`}>{t("ضریب بزرگ‌نمایی","Scale")}</label><AccessibleSelect id="enhance-scale" hasVisibleLabel fieldLabel={t("ضریب بزرگ‌نمایی","Scale")} className={select} disabled={busy} value={scale} onChange={e=>{setScale(Number(e.target.value));invalidate();}}>{[1,2,3,4].map(n=><option key={n} value={n}>{n}×</option>)}</AccessibleSelect></div>
      <div className="space-y-1"><label htmlFor="enhance-device" className={`text-xs ${theme.textMuted}`}>{t("موتور پردازش","Processing device")}</label><AccessibleSelect id="enhance-device" hasVisibleLabel fieldLabel={t("موتور پردازش","Processing device")} className={select} disabled={busy} value={device} onChange={e=>{setDevice(e.target.value as Device);invalidate();}}><option value="auto">Auto</option><option value="gpu">GPU (WebGPU)</option><option value="cpu">CPU (WASM)</option></AccessibleSelect></div>
      <div className="space-y-1"><label htmlFor="enhance-format" className={`text-xs ${theme.textMuted}`}>{t("فرمت خروجی","Output format")}</label><AccessibleSelect id="enhance-format" hasVisibleLabel fieldLabel={t("فرمت خروجی","Output format")} className={select} disabled={busy} value={format} onChange={e=>{setFormat(e.target.value as Format);invalidate();}}><option value="image/png">PNG</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></AccessibleSelect></div>
    </div>
    <p className={`text-xs ${theme.textMuted}`}>{t("مدل ۴× واقعی اجرا می‌شود؛ برای ۱×، ۲× یا ۳× خروجی به اندازه انتخابی کاهش می‌یابد. CPU ممکن است بسیار کند باشد.","The native 4× AI result is downsampled for 1×, 2× and 3×. CPU may be very slow.")}</p>
    {format!=="image/png"&&<div><label htmlFor="enhance-quality" className={`text-xs ${theme.textMuted}`}>{t("کیفیت خروجی","Output quality")}: {quality}%</label><AccessibleInput id="enhance-quality" fieldLabel={t("کیفیت خروجی","Output quality")} hasVisibleLabel type="range" min={50} max={100} value={quality} disabled={busy} onChange={e=>{setQuality(Number(e.target.value));invalidate();}} className="w-full"/></div>}
    <div className="flex flex-wrap gap-2"><button className={`${btn} flex items-center gap-2`} disabled={!file||busy||clearing} onClick={()=>void run()}><Sparkles size={17}/>{t("افزایش کیفیت تصویر","Enhance image")}</button>{busy&&<button className={`${btn} flex items-center gap-2`} onClick={()=>controller.current?.abort()}><X size={17}/>{t("لغو","Cancel")}</button>}<button className={btn} disabled={busy||clearing||!cacheInfo.length} onClick={()=>void clearModels()}>{t("حذف مدل‌های ذخیره‌شده","Clear saved models")} ({cacheInfo.length})</button></div>
    {stage&&<div role="status" className={`text-sm ${theme.textMuted}`}>{stages[stage]}{progress!==null&&` · ${progress}%`}{busy&&<progress className="block w-full mt-2" max={100} value={progress??undefined}/>}</div>}
    {error&&<p role="alert" className="rounded-xl p-3 text-sm text-[var(--app-warning-text)] bg-[var(--app-warning-bg)]">{errorText[error]??`${t("خطا در پردازش","Processing failed")}: ${error}`}</p>}
    {preview&&<div className="grid lg:grid-cols-2 gap-4">
      <div className={`rounded-2xl border p-3 ${theme.card} ${theme.border}`}><p className={`mb-2 text-xs ${theme.textMuted}`}>{t("قبل","Before")}</p><AccessiblePreview purpose="input" src={preview} alt="Input" className="w-full max-h-[360px] object-contain rounded-xl"/></div>
      <div className={`rounded-2xl border p-3 ${theme.card} ${theme.border}`}><p className={`mb-2 text-xs ${theme.textMuted}`}>{t("بعد","After")}</p>{output&&result?<><AccessiblePreview purpose="output" src={output} alt="Output" className="w-full max-h-[360px] object-contain rounded-xl"/><p className={`text-xs mt-2 ${theme.textMuted}`}>{result.width} × {result.height} · {byteSize(result.blob.size)} · {result.provider.toUpperCase()}</p><button data-file-control="download" data-testid="download-result" className={`${btn} mt-2 flex items-center gap-2`} onClick={()=>void saveFile(result.blob,outputFilename(`${file?.name.replace(/\.[^.]+$/,"")||"image"}-enhanced.${result.blob.type==="image/jpeg"?"jpg":result.blob.type.split("/")[1]}`))}><Download size={17}/>{t("دانلود خروجی","Download result")}</button></>:<p className={`min-h-[160px] grid place-items-center text-sm ${theme.textMuted}`}>{t("خروجی بعد از پردازش نمایش داده می‌شود.","The result will appear here.")}</p>}</div>
    </div>}
    {preview&&output&&result&&<div className={`rounded-2xl border p-3 ${theme.card} ${theme.border}`}><p className={`text-xs mb-2 ${theme.textMuted}`}>{t("مقایسه قبل و بعد","Before / after comparison")}</p><div dir="ltr" className="relative w-full mx-auto overflow-hidden rounded-xl" style={{aspectRatio:`${result.width}/${result.height}`,maxWidth:`min(100%, ${Math.round(420*result.width/result.height)}px)`}}><AccessiblePreview purpose="input" src={preview} alt="Input" className="absolute inset-0 w-full h-full object-contain"/><AccessiblePreview purpose="output" src={output} alt="Output" className="absolute inset-0 w-full h-full object-contain" style={{clipPath:`inset(0 ${100-split}% 0 0)`}}/><div aria-hidden className="absolute inset-y-0 w-0.5 bg-white shadow" style={{left:`${split}%`}}/></div><AccessibleInput type="range" min={0} max={100} value={split} fieldLabel={t("مقایسه قبل و بعد","Before / after comparison")} onChange={e=>setSplit(Number(e.target.value))} className="w-full mt-3"/></div>}
  </div>;
}
