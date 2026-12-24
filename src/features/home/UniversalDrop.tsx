"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ClipboardPaste, FileText, FileUp, Plus, Trash2, X } from "@/components/icons";

import Link from "@/components/common/LocalizedLink";
import { TOOLS } from "@/config/tools";
import { toolsContent } from "@/content/tools.content";
import { useThemeColors } from "@/hooks/useThemeColors";
import { byteSize } from "@/lib/files/transfer";
import {
  type DropMatchKind,
  matchToolsForFiles,
  matchToolsForText,
  setPendingHandoff,
} from "@/lib/utils/recent-tools";
import { useLanguage } from "@/providers/LanguageContext";

const KIND_LABELS: Record<DropMatchKind, { fa: string; en: string }> = {
  image: { fa: "تصویر", en: "Image" },
  pdf: { fa: "PDF", en: "PDF" },
  word: { fa: "سند Word", en: "Word document" },
  excel: { fa: "اکسل / CSV", en: "Excel / CSV" },
  audio: { fa: "فایل صوتی", en: "Audio" },
  video: { fa: "ویدیو", en: "Video" },
  html: { fa: "HTML", en: "HTML" },
  json: { fa: "JSON", en: "JSON" },
  markdown: { fa: "Markdown", en: "Markdown" },
  code: { fa: "کد", en: "Code" },
  text: { fa: "متن", en: "Text" },
  other: { fa: "فایل", en: "File" },
};

const toolsById = new Map(TOOLS.map((tool) => [tool.id, tool]));

export default function UniversalDrop() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const isFa = locale === "fa";

  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [pastedText, setPastedText] = useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((incoming: FileList | File[]) => {
    const list = Array.from(incoming);
    if (list.length === 0) return;
    setPastedText("");
    setFiles((prev) => [...prev, ...list]);
  }, []);

  const handleText = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setFiles([]);
    setPastedText(trimmed);
  }, []);

  // Support Ctrl+V anywhere on the homepage when not typing in an input/textarea.
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const clipboardFiles = event.clipboardData?.files;
      if (clipboardFiles && clipboardFiles.length > 0) {
        event.preventDefault();
        addFiles(clipboardFiles);
        return;
      }

      const text = event.clipboardData?.getData("text/plain");
      if (text && text.trim()) {
        event.preventDefault();
        handleText(text);
      }
    };

    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [addFiles, handleText]);

  const match = useMemo(() => {
    if (files.length > 0) return matchToolsForFiles(files);
    if (pastedText) return matchToolsForText(pastedText);
    return null;
  }, [files, pastedText]);

  const totalBytes = useMemo(() => files.reduce((sum, f) => sum + f.size, 0), [files]);

  const suggestedTools = useMemo(() => {
    if (!match) return [];
    const items = toolsContent[locale].items as Record<string, { title: string }>;
    return match.toolIds
      .map((id) => {
        const tool = toolsById.get(id);
        if (!tool) return null;
        return { ...tool, title: items[id]?.title ?? id };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [match, locale]);

  const hasContent = files.length > 0 || Boolean(pastedText);

  return (
    <div className="mx-auto mt-4 max-w-2xl text-start">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files?.length) {
            addFiles(e.dataTransfer.files);
            return;
          }
          const text = e.dataTransfer.getData("text/plain");
          if (text) handleText(text);
        }}
        className={`rounded-2xl border border-dashed px-4 py-3 transition-all duration-150 ${theme.bg} ${
          dragging
            ? "border-[var(--app-accent)] bg-[var(--app-secondary-bg)] scale-[0.995]"
            : `${theme.border} hover:border-[var(--app-accent)]`
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          className="sr-only"
          aria-label={isFa ? "انتخاب یک یا چند فایل" : "Choose one or more files"}
          onChange={(e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = "";
          }}
        />

        {!hasContent ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            className="flex cursor-pointer flex-wrap items-center justify-between gap-3 focus-visible:outline-none"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${theme.secondary}`}>
                <FileUp size={18} className={theme.accent} aria-hidden="true" />
              </div>
              <div className="min-w-0 text-start">
                <p className={`text-xs font-bold sm:text-[13px] ${theme.text}`}>
                  {isFa ? "رها کردن هوشمند فایل یا متن" : "Smart file & text drop"}
                </p>
                <p className={`truncate text-[11px] ${theme.textMuted}`}>
                  {isFa
                    ? "کلیک کنید، بکشید یا Ctrl+V بزنید تا ابزار مناسب پیشنهاد شود"
                    : "Click, drag files, or press Ctrl+V for instant tool suggestions"}
                </p>
              </div>
            </div>
            <div
              className={`hidden sm:inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold ${theme.card} ${theme.border} ${theme.textMuted}`}
            >
              <ClipboardPaste size={12} aria-hidden="true" />
              <span>Ctrl+V</span>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Header bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span className={`rounded-md px-2 py-0.5 font-bold ${theme.secondary} ${theme.accent}`}>
                  {match ? KIND_LABELS[match.kind][locale] : ""}
                </span>
                {files.length > 0 ? (
                  <span className={`font-semibold ${theme.textMuted}`}>
                    {isFa
                      ? `${files.length} فایل · ${byteSize(totalBytes)}`
                      : `${files.length} ${files.length === 1 ? "file" : "files"} · ${byteSize(totalBytes)}`}
                  </span>
                ) : (
                  <span className={`font-semibold ${theme.textMuted}`}>
                    {isFa ? `${pastedText.length} کاراکتر` : `${pastedText.length} chars`}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {files.length > 0 && (
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-opacity hover:opacity-85 ${theme.card} ${theme.border} ${theme.text}`}
                  >
                    <Plus size={13} className={theme.accent} aria-hidden="true" />
                    {isFa ? "افزودن فایل" : "Add files"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setFiles([]);
                    setPastedText("");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--app-error-text)] hover:underline"
                >
                  <Trash2 size={13} aria-hidden="true" />
                  {isFa ? "پاک کردن" : "Clear"}
                </button>
              </div>
            </div>

            {/* File list or text preview */}
            {files.length > 0 ? (
              <div className="max-h-36 space-y-1.5 overflow-y-auto">
                {files.map((file, idx) => (
                  <div
                    key={`${file.name}-${file.size}-${idx}`}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${theme.card} ${theme.border}`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText size={14} className={`shrink-0 ${theme.accent}`} aria-hidden="true" />
                      <span className={`truncate font-semibold ${theme.text}`}>{file.name}</span>
                      <span className={`shrink-0 text-[11px] ${theme.textMuted}`}>{byteSize(file.size)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={isFa ? `حذف ${file.name}` : `Remove ${file.name}`}
                      className={`shrink-0 rounded-md p-1 ${theme.textMuted} hover:text-[var(--app-error-text)]`}
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className={`truncate rounded-xl border px-3 py-2 text-xs font-mono ${theme.card} ${theme.border} ${theme.text}`}>
                {pastedText.length > 90 ? `${pastedText.slice(0, 90)}…` : pastedText}
              </div>
            )}

            {/* Suggested tools */}
            <div className={`border-t pt-3 ${theme.border}`}>
              <div className={`mb-2 text-[11px] font-bold ${theme.textMuted}`}>
                {isFa ? "ابزارهای پیشنهادی (با انتقال خودکار):" : "Suggested tools (auto-handoff):"}
              </div>
              <div className="flex flex-wrap gap-2">
                {suggestedTools.map((tool) => (
                  <Link
                    key={tool.id}
                    href={tool.href}
                    onClick={() => {
                      setPendingHandoff({
                        targetToolId: tool.id,
                        files: files.length > 0 ? files : undefined,
                        text: pastedText || undefined,
                      });
                    }}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all hover:border-[var(--app-accent)] hover:shadow-sm ${theme.card} ${theme.border} ${theme.text}`}
                  >
                    <tool.Icon size={14} className={theme.accent} aria-hidden="true" />
                    <span>{tool.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
