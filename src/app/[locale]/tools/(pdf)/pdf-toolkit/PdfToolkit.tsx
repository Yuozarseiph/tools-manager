"use client";

import { useState } from "react";
import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import Link from "@/components/common/LocalizedLink";
import { ArrowLeft, ArrowRight, Download, FileUp, GripHorizontal, Loader2, Trash2 } from "@/components/icons";
import PanelDropdown from "@/components/ui/PanelDropdown";
import PanelSpecialInput from "@/components/ui/PanelSpecialInput";
import ToggleSwitch from "@/components/ui/ToggleSwitch";
import { useThemeColors } from "@/hooks/useThemeColors";
import { saveFile } from "@/lib/files/file-export";
import { useLanguage } from "@/providers/LanguageContext";

type PdfAction = "organize" | "split" | "rotate" | "watermark" | "metadata" | "optimize";

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255 || 0;
  const g = parseInt(clean.slice(2, 4), 16) / 255 || 0;
  const b = parseInt(clean.slice(4, 6), 16) / 255 || 0;
  return rgb(r, g, b);
}

function parsePageRange(spec: string, total: number): number[] {
  const indices = new Set<number>();
  for (const part of spec.split(",")) {
    const t = part.trim();
    if (!t) continue;
    if (t.includes("-")) {
      const [a, b] = t.split("-").map((n) => Number(n.trim()));
      if (Number.isInteger(a) && Number.isInteger(b)) {
        const start = Math.max(1, Math.min(a, b));
        const end = Math.min(total, Math.max(a, b));
        for (let i = start; i <= end; i++) indices.add(i - 1);
      }
    } else {
      const n = Number(t);
      if (Number.isInteger(n) && n >= 1 && n <= total) indices.add(n - 1);
    }
  }
  return Array.from(indices).sort((a, b) => a - b);
}

export default function PdfToolkit() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const isFa = locale === "fa";

  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [action, setAction] = useState<PdfAction>("organize");

  // Split / Rotate
  const [range, setRange] = useState("1-2");
  const [angle, setAngle] = useState(90);
  const [rotateScope, setRotateScope] = useState<"all" | "range">("all");

  // Watermark & Page Numbers
  const [watermarkText, setWatermarkText] = useState("QodeForge");
  const [wmSize, setWmSize] = useState(38);
  const [wmOpacity, setWmOpacity] = useState(25);
  const [wmAngle, setWmAngle] = useState(35);
  const [wmColor, setWmColor] = useState("#64748b");
  const [addPageNumbers, setAddPageNumbers] = useState(true);
  const [pageNumFormat, setPageNumFormat] = useState<"slash" | "page" | "plain">("slash");
  const [pageNumPos, setPageNumPos] = useState<"bottom-center" | "bottom-right" | "top-right">("bottom-center");

  // Metadata
  const [metaTitle, setMetaTitle] = useState("");
  const [metaAuthor, setMetaAuthor] = useState("");
  const [metaSubject, setMetaSubject] = useState("");
  const [stripMeta, setStripMeta] = useState(true);

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const handleFile = async (incoming: File | null) => {
    setError("");
    setStatus("");
    setFile(incoming);
    if (!incoming) {
      setPageCount(0);
      setPageOrder([]);
      return;
    }
    try {
      const bytes = await incoming.arrayBuffer();
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const count = doc.getPageCount();
      setPageCount(count);
      setPageOrder(Array.from({ length: count }, (_, i) => i));
      setRange(count > 1 ? `1-${Math.min(2, count)}` : "1");
      setMetaTitle(doc.getTitle() ?? "");
      setMetaAuthor(doc.getAuthor() ?? "");
      setMetaSubject(doc.getSubject() ?? "");
    } catch {
      setError(isFa ? "خواندن فایل PDF ناموفق بود." : "Could not read this PDF file.");
      setPageCount(0);
      setPageOrder([]);
    }
  };

  const movePage = (idx: number, dir: -1 | 1) => {
    setPageOrder((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const reorderPage = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0) return;
    setPageOrder((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const removePage = (idx: number) => {
    setPageOrder((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const runAction = async () => {
    if (!file) return;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const bytes = await file.arrayBuffer();
      const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
      let outBytes: Uint8Array;
      let suffix: string = action;

      if (action === "organize") {
        if (pageOrder.length === 0) throw new Error(isFa ? "حداقل یک صفحه باید باقی بماند." : "At least one page is required.");
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, pageOrder);
        copied.forEach((p) => out.addPage(p));
        outBytes = await out.save({ useObjectStreams: true });
        suffix = "organized";
      } else if (action === "split") {
        const picked = parsePageRange(range, src.getPageCount());
        if (picked.length === 0) throw new Error(isFa ? "بازه صفحات معتبر نیست." : "Invalid page range.");
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, picked);
        copied.forEach((p) => out.addPage(p));
        outBytes = await out.save({ useObjectStreams: true });
        suffix = "extracted";
      } else if (action === "rotate") {
        const targets =
          rotateScope === "all"
            ? src.getPageIndices()
            : parsePageRange(range, src.getPageCount());
        if (targets.length === 0) throw new Error(isFa ? "بازه صفحات معتبر نیست." : "Invalid page range.");
        const pages = src.getPages();
        targets.forEach((idx) => {
          const p = pages[idx];
          p.setRotation(degrees((p.getRotation().angle + angle) % 360));
        });
        outBytes = await src.save({ useObjectStreams: true });
        suffix = `rotated-${angle}`;
      } else if (action === "watermark") {
        const font = await src.embedFont(StandardFonts.HelveticaBold);
        const pages = src.getPages();
        const color = hexToRgb(wmColor);
        pages.forEach((p, idx) => {
          const { width, height } = p.getSize();
          if (watermarkText.trim()) {
            const text = watermarkText.trim();
            const tw = font.widthOfTextAtSize(text, wmSize);
            p.drawText(text, {
              x: Math.max(24, (width - tw * Math.cos((wmAngle * Math.PI) / 180)) / 2),
              y: height / 2,
              size: wmSize,
              font,
              color,
              opacity: wmOpacity / 100,
              rotate: degrees(wmAngle),
            });
          }
          if (addPageNumbers) {
            const label =
              pageNumFormat === "slash"
                ? `${idx + 1} / ${pages.length}`
                : pageNumFormat === "page"
                  ? `Page ${idx + 1}`
                  : `${idx + 1}`;
            const lw = font.widthOfTextAtSize(label, 10);
            const x = pageNumPos === "bottom-center" ? (width - lw) / 2 : width - lw - 24;
            const y = pageNumPos === "top-right" ? height - 24 : 18;
            p.drawText(label, { x, y, size: 10, font, color: rgb(0.35, 0.38, 0.45), opacity: 0.9 });
          }
        });
        outBytes = await src.save({ useObjectStreams: true });
        suffix = "watermarked";
      } else if (action === "metadata") {
        src.setTitle(metaTitle);
        src.setAuthor(metaAuthor);
        src.setSubject(metaSubject);
        outBytes = await src.save({ useObjectStreams: true });
        suffix = "metadata";
      } else {
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, src.getPageIndices());
        copied.forEach((p) => out.addPage(p));
        if (!stripMeta) {
          if (metaTitle) out.setTitle(metaTitle);
          if (metaAuthor) out.setAuthor(metaAuthor);
        }
        outBytes = await out.save({ useObjectStreams: true, addDefaultPage: false });
        suffix = "optimized";
      }

      const blob = new Blob([new Uint8Array(outBytes)], { type: "application/pdf" });
      const suggested = `${file.name.replace(/\.pdf$/i, "")}-${suffix}.pdf`;
      const saved = await saveFile(blob, suggested, "application/pdf");

      if (saved) {
        const savedKb = Math.max(0, Math.round((file.size - outBytes.byteLength) / 1024));
        const pct = file.size > 0 ? Math.max(0, Math.round(((file.size - outBytes.byteLength) / file.size) * 100)) : 0;
        setStatus(
          action === "optimize"
            ? isFa
              ? `ذخیره شد! حجم نهایی: ${Math.round(outBytes.byteLength / 1024)} KB (کاهش ${savedKb} KB / ${pct}%)`
              : `Saved! Final size: ${Math.round(outBytes.byteLength / 1024)} KB (saved ${savedKb} KB / ${pct}%)`
            : isFa
              ? "فایل PDF با موفقیت آماده و ذخیره شد."
              : "PDF processed and saved successfully.",
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`min-h-screen py-6 px-4 sm:px-6 ${theme.bg}`}>
      <div className="mx-auto max-w-4xl space-y-4">
        <div>
          <Link href="/" className={`inline-flex items-center gap-1.5 text-xs font-bold ${theme.textMuted}`}>
            <ArrowLeft size={14} className={isFa ? "rotate-180" : ""} />
            {isFa ? "بازگشت به ابزارها" : "Back to tools"}
          </Link>
          <h1 className={`mt-1 text-xl font-black sm:text-2xl ${theme.text}`}>
            {isFa ? "جعبه ابزار PDF (چیدمان، تقسیم، چرخش، واترمارک، متادیتا، بهینه‌سازی)" : "PDF Toolkit"}
          </h1>
        </div>

        <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center ${theme.card} ${theme.border}`}>
          <FileUp size={24} className={theme.accent} />
          <span className="text-sm font-bold">
            {file
              ? `${file.name} (${pageCount} ${isFa ? "صفحه" : "pages"} · ${Math.round(file.size / 1024)} KB)`
              : isFa
                ? "فایل PDF را انتخاب کنید یا اینجا بکشید"
                : "Choose a PDF file or drop it here"}
          </span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
        </label>

        <div className={`space-y-4 rounded-lg border p-4 ${theme.card} ${theme.border}`}>
          <div className="flex flex-wrap gap-1.5">
            {([
              ["organize", isFa ? "چیدمان و حذف صفحات" : "Organize Pages"],
              ["split", isFa ? "استخراج بازه" : "Extract Range"],
              ["rotate", isFa ? "چرخش صفحات" : "Rotate"],
              ["watermark", isFa ? "واترمارک و شماره صفحه" : "Watermark & Numbers"],
              ["metadata", isFa ? "ویرایش متادیتا" : "Metadata"],
              ["optimize", isFa ? "بهینه‌سازی حجم" : "Optimize"],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setAction(id)}
                className={`rounded-md px-3 py-1.5 text-xs font-bold ${action === id ? theme.primary : `${theme.secondary} ${theme.textMuted}`}`}
              >
                {label}
              </button>
            ))}
          </div>

          {action === "organize" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={pageOrder.length < 2}
                  onClick={() => setPageOrder((p) => [...p].reverse())}
                  className={`ui-control rounded-md border px-2.5 py-1 text-xs font-semibold disabled:opacity-40 ${theme.bg} ${theme.text}`}
                >
                  {isFa ? "معکوس کردن ترتیب" : "Reverse order"}
                </button>
                <button
                  type="button"
                  disabled={pageCount === 0}
                  onClick={() => setPageOrder(Array.from({ length: pageCount }, (_, i) => i))}
                  className={`ui-control rounded-md border px-2.5 py-1 text-xs font-semibold disabled:opacity-40 ${theme.bg} ${theme.text}`}
                >
                  {isFa ? "بازنشانی همه صفحات" : "Reset all pages"}
                </button>
              </div>
              {pageOrder.length > 0 ? (
                <>
                  <p className={`text-[11px] ${theme.textMuted}`}>
                    {isFa ? "کارت هر صفحه را بکشید و روی صفحه دیگر رها کنید تا ترتیب عوض شود." : "Drag and drop any page card onto another to reorder."}
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5">
                    {pageOrder.map((pageIdx, pos) => (
                      <div
                        key={`${pageIdx}-${pos}`}
                        draggable
                        onDragStart={() => setDragIdx(pos)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dragOverIdx !== pos) setDragOverIdx(pos);
                        }}
                        onDragLeave={() => setDragOverIdx((cur) => (cur === pos ? null : cur))}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (dragIdx !== null) reorderPage(dragIdx, pos);
                          setDragIdx(null);
                          setDragOverIdx(null);
                        }}
                        onDragEnd={() => {
                          setDragIdx(null);
                          setDragOverIdx(null);
                        }}
                        className={`flex cursor-grab items-center justify-between gap-1 rounded-md border px-2.5 py-2 text-xs font-bold transition-colors active:cursor-grabbing ${theme.bg} ${
                          dragOverIdx === pos
                            ? "border-[var(--app-accent)] bg-[var(--app-secondary-bg)]"
                            : theme.border
                        } ${dragIdx === pos ? "opacity-50" : ""}`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <GripHorizontal size={13} className={theme.textMuted} aria-hidden="true" />
                          <span>{isFa ? `صفحه ${pageIdx + 1}` : `Page ${pageIdx + 1}`}</span>
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button type="button" onClick={() => movePage(pos, -1)} disabled={pos === 0} aria-label="Move back" className="p-0.5 disabled:opacity-30"><ArrowLeft size={12} /></button>
                          <button type="button" onClick={() => movePage(pos, 1)} disabled={pos === pageOrder.length - 1} aria-label="Move forward" className="p-0.5 disabled:opacity-30"><ArrowRight size={12} /></button>
                          <button type="button" onClick={() => removePage(pos)} disabled={pageOrder.length <= 1} aria-label="Remove page" className="p-0.5 text-[var(--app-error-text)] disabled:opacity-30"><Trash2 size={12} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className={`text-xs ${theme.textMuted}`}>{isFa ? "ابتدا یک فایل PDF انتخاب کنید." : "Select a PDF file first."}</p>
              )}
            </div>
          )}

          {action === "split" && (
            <label className="block space-y-1.5 text-xs font-bold">
              <span>{isFa ? "بازه صفحات برای استخراج (مثلاً 1-3, 5, 8-10)" : "Page range to extract (e.g. 1-3, 5, 8-10)"}</span>
              <input dir="ltr" value={range} onChange={(e) => setRange(e.target.value)} className="h-10 w-full rounded-md px-3 font-mono text-sm" />
            </label>
          )}

          {action === "rotate" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {[90, 180, 270].map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => setAngle(deg)}
                    className={`rounded-md px-3.5 py-2 text-xs font-bold ${angle === deg ? theme.primary : `${theme.secondary} ${theme.text}`}`}
                  >
                    {deg}°
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setRotateScope(rotateScope === "all" ? "range" : "all")}
                  className={`ui-control rounded-md border px-3 py-2 text-xs font-semibold ${theme.bg} ${theme.text}`}
                >
                  {rotateScope === "all" ? (isFa ? "اعمال به: همه صفحات" : "Scope: All pages") : isFa ? "اعمال به: بازه دلخواه" : "Scope: Custom range"}
                </button>
              </div>
              {rotateScope === "range" && (
                <input dir="ltr" value={range} onChange={(e) => setRange(e.target.value)} placeholder="1-3, 5" className="h-10 w-full rounded-md px-3 font-mono text-sm" />
              )}
            </div>
          )}

          {action === "watermark" && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-[1fr_150px]">
                <label className="block space-y-1 text-xs font-bold">
                  <span>{isFa ? "متن واترمارک (انگلیسی)" : "Watermark text (ASCII)"}</span>
                  <input dir="ltr" value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} className="h-10 w-full rounded-md px-3 text-sm" />
                </label>
                <label className="block space-y-1 text-xs font-bold">
                  <span>{isFa ? "رنگ" : "Color"}</span>
                  <PanelSpecialInput type="color" value={wmColor} onChange={(e) => setWmColor(e.target.value)} />
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-3 text-xs font-bold">
                <label className="block">{isFa ? `اندازه: ${wmSize}px` : `Size: ${wmSize}px`} <input type="range" min={14} max={72} value={wmSize} onChange={(e) => setWmSize(Number(e.target.value))} className="mt-1 w-full" /></label>
                <label className="block">{isFa ? `شفافیت: ${wmOpacity}%` : `Opacity: ${wmOpacity}%`} <input type="range" min={5} max={80} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="mt-1 w-full" /></label>
                <label className="block">{isFa ? `زاویه: ${wmAngle}°` : `Angle: ${wmAngle}°`} <input type="range" min={-60} max={60} value={wmAngle} onChange={(e) => setWmAngle(Number(e.target.value))} className="mt-1 w-full" /></label>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <ToggleSwitch
                  checked={addPageNumbers}
                  onChange={setAddPageNumbers}
                  label={isFa ? "شماره‌گذاری صفحات" : "Add page numbers"}
                />
                {addPageNumbers && (
                  <div className="flex flex-wrap items-center gap-2">
                    <PanelDropdown
                      label={isFa ? "فرمت شماره صفحه" : "Page number format"}
                      value={pageNumFormat}
                      onChange={(v) => setPageNumFormat(v as typeof pageNumFormat)}
                      options={[
                        { value: "slash", label: "1 / N" },
                        { value: "page", label: "Page 1" },
                        { value: "plain", label: "1" },
                      ]}
                      className="w-28"
                    />
                    <PanelDropdown
                      label={isFa ? "موقعیت شماره صفحه" : "Page number position"}
                      value={pageNumPos}
                      onChange={(v) => setPageNumPos(v as typeof pageNumPos)}
                      options={[
                        { value: "bottom-center", label: isFa ? "پایین وسط" : "Bottom center" },
                        { value: "bottom-right", label: isFa ? "پایین راست" : "Bottom right" },
                        { value: "top-right", label: isFa ? "بالا راست" : "Top right" },
                      ]}
                      className="w-36"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {action === "metadata" && (
            <div className="grid gap-3 sm:grid-cols-3 text-xs font-bold">
              <label className="block space-y-1"><span>{isFa ? "عنوان (Title)" : "Title"}</span><input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} className="h-9 w-full rounded-md px-2.5" /></label>
              <label className="block space-y-1"><span>{isFa ? "نویسنده (Author)" : "Author"}</span><input value={metaAuthor} onChange={(e) => setMetaAuthor(e.target.value)} className="h-9 w-full rounded-md px-2.5" /></label>
              <label className="block space-y-1"><span>{isFa ? "موضوع (Subject)" : "Subject"}</span><input value={metaSubject} onChange={(e) => setMetaSubject(e.target.value)} className="h-9 w-full rounded-md px-2.5" /></label>
            </div>
          )}

          {action === "optimize" && (
            <div className="space-y-2">
              <p className={`text-xs leading-6 ${theme.textMuted}`}>
                {isFa
                  ? "ساختار داخلی PDF را با Object Streams فشرده بازنویسی می‌کند."
                  : "Rebuilds the PDF with compressed object streams to reduce file size."}
              </p>
              <ToggleSwitch
                checked={stripMeta}
                onChange={setStripMeta}
                label={isFa ? "حذف متادیتا (عنوان/نویسنده) برای حریم خصوصی و حجم کمتر" : "Strip metadata (title/author) for privacy & smaller size"}
              />
            </div>
          )}

          {error && <p className="text-xs font-bold text-[var(--app-error-text)]">{error}</p>}
          {status && <p className="text-xs font-bold text-[var(--app-success-text)]">{status}</p>}

          <button
            type="button"
            disabled={!file || busy}
            onClick={runAction}
            className={`inline-flex h-10 items-center gap-2 rounded-md px-5 text-xs font-bold disabled:opacity-45 ${theme.primary}`}
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
            <span>{busy ? (isFa ? "در حال پردازش..." : "Processing...") : isFa ? "پردازش و ذخیره PDF" : "Process & Save PDF"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
