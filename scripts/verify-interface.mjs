import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
const storage = new Map();
const window = { localStorage: { getItem: key => storage.get(key) ?? null }, location: { search: "" } };
function load(file, require = () => { throw new Error("Unexpected dependency"); }) {
 const exports = {};
 vm.runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText, { exports, require, window, navigator: { language: "en-US", languages: ["en-US"] }, URL, URLSearchParams }); return exports;
}
const detection = load("src/lib/i18n/locale-detection.ts"), paths = load("src/lib/i18n/localized-path.ts");
const navigation = load("src/lib/i18n/locale-preference.ts", name => { assert.equal(name, "./localized-path"); return paths; });
assert.equal(detection.getSavedLocale(), null);
storage.set("qodeforge_locale", "fa"); window.location.search = "?lang=en";
assert.equal(detection.detectInitialLocale(), "fa");
storage.set("qodeforge_locale", "invalid"); storage.set("tm_locale", "en");
assert.equal(detection.getSavedLocale(), "en");
assert.equal(navigation.preferredLocaleTarget("https://qodeforge.ir/en/tools/bank?tab=expenses&lang=en#results", "fa"), "https://qodeforge.ir/fa/tools/bank?tab=expenses#results");
assert.equal(navigation.preferredLocaleTarget("https://qodeforge.ir/fa/tools/bank", "en"), "https://qodeforge.ir/en/tools/bank");
assert.equal(navigation.preferredLocaleTarget("https://qodeforge.ir/fa/tools/bank", "fa"), null);
const fa = JSON.parse(readFileSync("src/content/changelog/falog.json", "utf8")), en = JSON.parse(readFileSync("src/content/changelog/enlog.json", "utf8"));
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
assert.equal(fa[0].version, version); assert.equal(en[0].version, version);
assert.equal(fa[0].status, undefined); assert.equal(en[0].status, undefined);
const releaseDate = new Date(en[0].date + " 12:00:00 UTC");
assert.equal(fa[0].date, new Intl.DateTimeFormat("fa-IR", { calendar: "persian", year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Tehran" }).format(releaseDate));
assert.equal(fa[0].changes.reduce((total, group) => total + group.items.length, 0), en[0].changes.reduce((total, group) => total + group.items.length, 0));
const css = readFileSync("src/app/globals.css", "utf8");
for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
 const maximum = rule[1].includes(".site-header") ? 20 : 8;
 for (const radius of rule[2].matchAll(/border-radius:\s*([\d.]+)(px|rem|%)\s*;/g)) assert(radius[2] !== "%" && Number(radius[1]) * (radius[2] === "rem" ? 16 : 1) <= maximum, `Oversized corner in ${rule[1].trim()}: ${radius[0]}`);
}
function tokens(dark) {
 const result = {};
 for (const match of css.matchAll(dark ? /:root\.dark\s*\{([^}]+)\}/g : /:root\s*\{([^}]+)\}/g)) for (const token of match[1].matchAll(/(--[\w-]+):\s*(#[a-f\d]{6})\s*;/gi)) result[token[1]] = token[2];
 return result;
}
function luminance(hex) { const rgb = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722; }
function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
for (const dark of [false, true]) {
 const colors = tokens(dark);
 for (const foreground of ["--app-text", "--app-text-muted", "--app-accent"]) for (const background of ["--app-bg", "--app-card", "--app-input-bg"]) assert(contrast(colors[foreground], colors[background]) >= 4.5, `${foreground}/${background} contrast in ${dark ? "dark" : "light"}`);
 for (const button of ["--app-primary-bg", "--app-primary-hover"]) assert(contrast("#ffffff", colors[button]) >= 4.5, `${button} text contrast`);
}
assert(!readFileSync("src/components/layout/SiteLayout.tsx", "utf8").includes("LanguageSuggestion"));

// Verify initial skeleton loading and legacy redirect behavior (both Persian & English).
import { createRequire } from "node:module";
import { JSDOM } from "jsdom";
const nodeRequire = createRequire(import.meta.url);
const React = nodeRequire("react"), { createRoot } = nodeRequire("react-dom/client"), { act } = React, h = React.createElement;
function loadJsx(file, require = () => { throw new Error("Unexpected JSX dependency"); }, env = {}) {
 const exports = {};
 vm.runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, { exports, require, URL, URLSearchParams, ...env });
 return exports;
}
{
 const dom = new JSDOM('<div id="skeleton-root"></div>', { url: "https://qodeforge.ir/" });
 Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
 let replacedUrl = null;
 const legacyStorage = new Map();
 const legacyWindow = {
  location: { href: "https://qodeforge.ir/", search: "", replace: target => { replacedUrl = String(target); } },
  localStorage: { getItem: key => legacyStorage.get(key) ?? null },
 };
 const skeletonMod = loadJsx("src/components/ui/InitialSkeleton.tsx", name => {
  if (name === "react" || name === "react/jsx-runtime") return nodeRequire(name);
  throw new Error(`Unexpected skeleton dependency: ${name}`);
 });
 const redirectDeps = name => {
  if (name === "react" || name === "react/jsx-runtime") return nodeRequire(name);
  if (name === "@/components/ui/InitialSkeleton") return skeletonMod;
  if (name === "@/lib/i18n/localized-path") return paths;
  if (name === "@/lib/i18n/locale-detection") return load("src/lib/i18n/locale-detection.ts");
  throw new Error(`Unexpected redirect dependency: ${name}`);
 };
 // Override window for locale-detection inside redirect tests
 const redirectDetection = { getSavedLocale: () => {
  const v = legacyStorage.get("qodeforge_locale") ?? legacyStorage.get("tm_locale") ?? null;
  return v === "fa" || v === "en" ? v : null;
 } };
 const LegacyRedirect = loadJsx("src/components/common/LegacyRedirect.tsx", name => name === "@/lib/i18n/locale-detection" ? redirectDetection : redirectDeps(name), { window: legacyWindow }).default;
 const RouteLoading = loadJsx("src/app/[locale]/loading.tsx", redirectDeps).default;
 const ToolsLoading = loadJsx("src/app/[locale]/tools/loading.tsx", redirectDeps).default;

 const root = createRoot(dom.window.document.getElementById("skeleton-root"));
 const prevWindow = globalThis.window, prevDoc = globalThis.document;
 globalThis.window = dom.window; globalThis.document = dom.window.document;
 try {
  // 1. Default legacy root -> redirects to /fa and renders skeleton (no visible "QodeForge / English version" flash)
  await act(async () => root.render(h(LegacyRedirect, { path: "/" })));
  assert.equal(replacedUrl, "https://qodeforge.ir/fa");
  const statusEl = dom.window.document.querySelector('[role="status"][aria-busy="true"]');
  assert(statusEl, "Expected accessible status skeleton on initial load");
  assert(dom.window.document.querySelectorAll(".skeleton-shimmer").length >= 15, "Expected rich home skeleton blocks");
  assert(!statusEl.textContent.includes("English version"), "Skeleton must not render raw text fallback links visibly");

  // 2. Saved English preference -> redirects to /en/tools/base64 and renders tool skeleton
  legacyStorage.set("qodeforge_locale", "en");
  legacyWindow.location.href = "https://qodeforge.ir/tools/base64";
  await act(async () => root.render(h(LegacyRedirect, { path: "/tools/base64" })));
  assert.equal(replacedUrl, "https://qodeforge.ir/en/tools/base64");
  assert(dom.window.document.querySelectorAll(".skeleton-shimmer").length >= 10, "Expected tool skeleton blocks");

  // 3. Explicit ?lang=fa overrides saved English preference
  legacyWindow.location.href = "https://qodeforge.ir/about?lang=fa&ref=1";
  await act(async () => root.render(h(LegacyRedirect, { path: "/about" })));
  assert.equal(replacedUrl, "https://qodeforge.ir/fa/about?ref=1");

  // 4. Localized route & tool loading boundaries render identical language-neutral skeletons
  await act(async () => root.render(h(RouteLoading)));
  const routeHtml = dom.window.document.getElementById("skeleton-root").innerHTML;
  assert(dom.window.document.querySelector('[role="status"][aria-busy="true"]'));
  await act(async () => root.render(h(ToolsLoading)));
  assert(dom.window.document.querySelector('[role="status"][aria-busy="true"]'));
  assert.notEqual(routeHtml, dom.window.document.getElementById("skeleton-root").innerHTML);
  await act(async () => root.unmount());
 } finally {
  globalThis.window = prevWindow; globalThis.document = prevDoc;
 }
 assert(css.includes(".skeleton-shimmer"), "Expected .skeleton-shimmer in globals.css");
 assert(readFileSync("src/app/(legacy)/layout.tsx", "utf8").includes("qodeforge-legacy-init"), "Expected theme/dir init script in legacy layout");

 // 5. Pinned card delete-mode button must override global button[aria-label] 44px min-size so it stays compact (22px).
 const pinnedCssRule = css.match(/button\.pinned-remove-btn\s*\{([^}]+)\}/)?.[1] ?? "";
 assert(/width:\s*22px/.test(pinnedCssRule) && /min-width:\s*22px/.test(pinnedCssRule) && /min-height:\s*22px/.test(pinnedCssRule), "Expected compact 22px sizing on button.pinned-remove-btn");
 assert(readFileSync("src/features/home/PinnedSection.tsx", "utf8").includes("pinned-remove-btn"), "Expected PinnedSection delete button to use pinned-remove-btn class");
}

console.log("Interface passed: saved language preference, redirects/query/hash/no loop, initial & route skeleton loading (fa/en), compact pinned remove badges, bilingual release notes, compact panels/floating header and readable light/dark text/button contrast.");
