QodeForge 27.1.1 — local AI Image Enhancer integration

1. Extract the matching ZIP into the project root (where package.json lives).
2. If not installed already: npm i @imgly/background-removal@1.7.0 onnxruntime-web@1.21.0 --save-exact
3. Prepare the model files and the ONNX runtime, from the project root:
   node scripts/prepare-image-enhancer.mjs
   The first invocation needs access to Hugging Face and pins the upstream repository revision and LFS SHA-256 values in public/runtime/image-enhancer-v1/models.json. Subsequent invocations reuse files with verified checksums. Copy the complete generated public/runtime/image-enhancer-v1/ directory to the other project to avoid a second download. Do not copy only the manifest.
4. Optional mocked test (no real model or GPU required):
   node scripts/verify-image-enhancer.mjs
5. For Web: npm run build — deploy the full out/ folder, including runtime/.
   For Desktop: npm run dist:win (or npm run dist:win:setup / npm run dist:win:portable).
   For development: npm run dev; desktop: npm run electron:dev.
6. Open /fa/tools/image-enhancer or /en/tools/image-enhancer. Test a small PNG/JPG/WebP first, on CPU, GPU and Auto. Inspect the network tab to confirm no image upload. Test cancellation, export, model cache deletion and a second run. Test offline in the installed Web PWA after the page, model and engine assets have been cached, or in the packaged Desktop app.

Notes:
- Shared Next/React source files are based on the single readable src.zip. The Web configuration and Apache MIME additions are Web-only. Existing Electron files and Desktop-specific build scripts are deliberately not overwritten. If your Desktop source differs, review the shared registry/docs replacements before extraction. No package.json or package-lock.json is overwritten.
- This patch contains source code and a model preparation script, not the large ONNX binaries or npm dependencies. The runtime preparation step is required before building; the existing build scripts are unchanged except for the Web documentation count test. Repeat preparation after a clean checkout or deleting generated assets.
- Models: Real-ESRGAN general x4v3 (fast), x4plus (quality), x4plus anime 6B. All are native 4x models; 1x, 2x and 3x downsample the AI result. No separate adjustable denoising model. Inputs: one PNG/JPEG/WebP. No application-defined input file size, megapixel or side-length caps. Device memory, browser canvas and encoder limits still apply. The input is sampled in bounded tiles; the decoded input bitmap and final output canvas still require memory. Tile padding reduces but cannot eliminate every seam. CPU can be slow. AI can synthesize plausible details, not recover original information reliably.
- Web requires HTTPS (localhost also works) and browser support for dedicated workers, OffscreenCanvas, WebAssembly and Web Crypto. WebGPU availability depends on hardware, drivers and Chromium/browser configuration. Auto retries CPU if GPU inference fails. A full real model/browser/Electron build was not run in the delivery environment: no node_modules, no direct model download network, and only one of the same-name source/scripts archives was available. Syntax and mocked tile/scale/fallback tests passed. This is an integration patch requiring end-to-end testing before release.
- Models are stored in the dedicated application Cache Storage. Clear saved models removes that cache; it does not uninstall bundled Desktop resources or clear the HTTP/browser cache. Offline Web operation depends on service worker and cache retention; Desktop has local assets after packaging.
- Third-party model notices: public/runtime/image-enhancer-v1/MODEL-LICENSE.txt.
