"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Download, FileCheck2, X } from "@/components/icons";
import { AnimatePresence } from "framer-motion";
import { AnimatedDialog } from "@/components/ui/PanelMotion";
import { TOOLS } from "@/config/tools";
import { toolsContent } from "@/content/tools.content";
import { localizedPath, stripLocale } from "@/lib/i18n/localized-path";
import { useLanguage } from "@/providers/LanguageContext";
import { downloadExport, onFileExport, type ExportRequest } from "@/lib/files/file-export";
import { normaliseOutputName } from "@/lib/files/output-name";
import { byteSize, startActivity } from "@/lib/files/transfer";
import { getToolIdFromPath, matchToolsForFile, setPendingHandoff } from "@/lib/utils/recent-tools";

const toolsById = new Map(TOOLS.map((t) => [t.id, t]));

export default function ExportDialog() {
  const { locale } = useLanguage(), fa = locale === "fa", pathname = usePathname(), router = useRouter();
  const [queue, setQueue] = useState<ExportRequest[]>([]), [name, setName] = useState("");
  const requests = useRef(queue), id = useId();
  requests.current = queue;
  const request = queue[0];
  useEffect(() => onFileExport(item => {
    if (item.origin.path !== window.location.pathname) { item.resolve(false); return; }
    setQueue(previous => [...previous, item]);
  }), []);
  useEffect(() => {
    setQueue(previous => {
      return previous.filter(item => {
        const current = item.origin.path === window.location.pathname;
        if (!current) item.resolve(false);
        return current;
      });
    });
  }, [pathname]);
  useEffect(() => () => requests.current.forEach(item => item.resolve(false)), []);
  useLayoutEffect(() => {
    if (!request) return;
    setName(request.suggestedName.replace(/\.[a-z\d]{1,12}$/i, ""));
  }, [request]);
  useEffect(() => {
    if (!request) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [!!request]);
  const close = (saved = false) => {
    request?.resolve(saved);
    setQueue(previous => previous.slice(1));
  };
  const extension = request?.suggestedName.match(/\.[a-z\d]{1,12}$/i)?.[0] ?? "";
  const filename = request ? normaliseOutputName(name, request.suggestedName) : "";

  const chainTargets = useMemo(() => {
    if (!request?.blob || !filename) return [];
    const currentId = getToolIdFromPath(stripLocale(pathname));
    const items = toolsContent[locale].items as Record<string, { title: string }>;
    return matchToolsForFile({ name: filename, type: request.blob.type })
      .toolIds.filter((tid) => tid !== currentId)
      .slice(0, 4)
      .map((tid) => {
        const tool = toolsById.get(tid);
        if (!tool || tool.href.startsWith("http")) return null;
        return { ...tool, title: items[tid]?.title ?? tid };
      })
      .filter((t): t is NonNullable<typeof t> => t !== null);
  }, [request, filename, pathname, locale]);

  const handoffToTool = (toolId: string, href: string) => {
    if (!request?.blob) return;
    const file = new File([request.blob], filename, { type: request.blob.type || "application/octet-stream" });
    setPendingHandoff({ targetToolId: toolId, files: [file] });
    close(true);
    router.push(localizedPath(href, locale));
  };
  return <AnimatePresence>
    {request && <AnimatedDialog key="export-dialog" className="export-overlay" onMouseDown={event => { if (event.target === event.currentTarget) close(); }}>
      <section className="export-dialog" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3"><span className="export-file-icon"><FileCheck2 size={22} aria-hidden="true" /></span><div><h2 id={`${id}-title`} className="text-lg font-bold">{fa ? "ذخیره خروجی" : "Save your file"}</h2><p id={`${id}-description`} className="mt-1 text-sm text-[var(--app-text-muted)]">{request.error ? (fa ? "فایل آماده نشد؛ دوباره از ابزار تلاش کنید." : "The file could not be prepared. Try again from the tool.") : (fa ? "فایل آماده است. نام آن را انتخاب کنید." : "Your file is ready. Choose its name.")}</p></div></div>
          <button type="button" className="export-close" aria-label={fa ? "بستن" : "Close"} onClick={() => close()}><X size={18} aria-hidden="true" /></button>
        </div>
        {!request.error && <form className="mt-7" onSubmit={event => {
          event.preventDefault();
          const saved = downloadExport(request, name);
          if (!saved) return;
          const task = startActivity(saved, "save", request.blob?.size, undefined, request.origin);
          task.progress(request.blob?.size ?? 0, request.blob?.size); task.finish();
          close(true);
        }}>
          <label htmlFor={id} className="mb-2 block text-sm font-semibold">{fa ? "نام فایل" : "Filename"}</label>
          <div className="export-filename"><input data-autofocus id={id} value={name} onFocus={event => event.currentTarget.select()} onChange={event => setName(event.target.value)} autoComplete="off" maxLength={160} dir="auto" aria-describedby={`${id}-preview`} /><span dir="ltr">{extension}</span></div>
          <p id={`${id}-preview`} className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--app-text-muted)]"><bdi className="break-all">{filename}</bdi><span dir="ltr">{byteSize(request.blob?.size ?? 0)}</span></p>
          {chainTargets.length > 0 && (
            <div className="mt-4 rounded-md border border-[var(--app-border)] bg-[var(--app-bg)] p-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-[var(--app-text-muted)]">
                <ArrowRight size={12} className={fa ? "rotate-180" : ""} aria-hidden="true" />
                <span>{fa ? "ادامه در ابزار بعدی (بدون دانلود مجدد):" : "Continue in another tool:"}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {chainTargets.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => handoffToTool(tool.id, tool.href)}
                    className="ui-control inline-flex items-center gap-1.5 rounded-md border border-[var(--app-border)] bg-[var(--app-card)] px-2.5 py-1.5 text-xs font-bold text-[var(--app-text)]"
                  >
                    <tool.Icon size={13} className="text-[var(--app-accent)]" aria-hidden="true" />
                    <span>{tool.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="mt-5 flex justify-end gap-2"><button type="button" className="ai-button" onClick={() => close()}>{fa ? "انصراف" : "Cancel"}</button><button data-file-control="download" type="submit" className="ai-button ai-primary"><Download size={17} aria-hidden="true" />{fa ? "ذخیره فایل" : "Save file"}</button></div>
        </form>}
      </section>
    </AnimatedDialog>}
  </AnimatePresence>;
}
