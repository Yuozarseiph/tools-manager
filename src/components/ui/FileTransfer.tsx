"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { File as FileIcon, FileUp, Trash2 } from "@/components/icons";
import { useLanguage } from "@/providers/LanguageContext";
import { byteSize } from "@/lib/files/transfer";

const clipboardInputs = new Map<HTMLInputElement, { surface: HTMLElement; priority: number }>();

export function matchesFileAccept(file: File, accept?: string) {
  if (!accept) return true;
  const filename = file.name.toLowerCase();
  const mime = file.type.toLowerCase();
  return accept.split(",").some(part => {
    const token = part.trim().toLowerCase();
    if (!token) return false;
    if (token.startsWith(".")) return filename.endsWith(token);
    if (!mime) return true;
    return token.endsWith("/*") ? mime.startsWith(token.slice(0, -1)) : mime === token;
  });
}

function pasteFiles(event: ClipboardEvent) {
  if (event.defaultPrevented || !event.clipboardData) return;
  const target = event.target instanceof Element ? event.target : document.activeElement;
  const textField = target?.closest(
    "textarea, [contenteditable]:not([contenteditable=false]), [role=textbox], input:not([type=file])"
  );
  if (textField && event.clipboardData.types.some(type => type.startsWith("text/"))) return;
  const { files, items } = event.clipboardData;
  const pasted = files.length ? Array.from(files) : Array.from(items ?? [], item => item.getAsFile()).filter(file => file !== null);
  if (!pasted.length) return;

  const scopeSelector = '[role="dialog"], [data-image-editor-workspace], .ai-workspace, .tool-layout-shell, main';
  const scope = target?.closest('[role="dialog"]') ?? target?.closest(scopeSelector);
  const candidates = Array.from(clipboardInputs).filter(([input, { surface }]) =>
    input.isConnected && !input.disabled && !input.hasAttribute("webkitdirectory") &&
    !surface.closest("[hidden], [inert], [aria-hidden=true]") &&
    (surface.getClientRects().length > 0 || surface.dataset.fileTransferPicker === "replaced") &&
    (!scope || scope.contains(input)));
  const focused = candidates.filter(([input, { surface }]) => target && (surface.contains(target) || input === target));
  const eligible = focused.length ? focused : candidates;
  eligible.sort((a, b) => b[1].priority - a[1].priority ||
    (a[0].compareDocumentPosition(b[0]) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  const matching = eligible.find(([input]) => pasted.some(file => matchesFileAccept(file, input.accept)));
  const input = (matching ?? eligible[0])?.[0];
  if (!input) return;

  event.preventDefault();
  const transfer = new DataTransfer();
  const selected = input.multiple ? pasted : [pasted.find(file => matchesFileAccept(file, input.accept)) ?? pasted[0]];
  for (const file of selected) transfer.items.add(file);
  input.files = transfer.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
  input.value = "";
}

export function registerFilePaste(input: HTMLInputElement, surface: HTMLElement, priority = 0) {
  clipboardInputs.set(input, { surface, priority });
  if (clipboardInputs.size === 1) window.addEventListener("paste", pasteFiles);
  return () => {
    clipboardInputs.delete(input);
    if (!clipboardInputs.size) window.removeEventListener("paste", pasteFiles);
  };
}

export type ReadyFile = { file: File };
type Row = {
  id: number; file: File; loaded: number; status: "queued" | "reading" | "ready" | "cancelled" | "failed" | "invalid" | "skipped";
};
const MAX_FILES = 300;

export function useFileTransfer({ multiple = false, validate, skipRead, disabled = false, onReady }: {
  multiple?: boolean; validate?: (file: File) => boolean; skipRead?: (file: File) => boolean;
  disabled?: boolean; onReady: (files: ReadyFile[]) => void;
}) {
  const [rows, setRows] = useState<Row[]>([]);
  // The owner, not the animated/conditional queue view, owns delivery.
  // Update this ref synchronously so stale renders cannot claim a file twice.
  const currentRows = useRef<Row[]>([]);
  const replaceRows = useCallback((transform: (current: Row[]) => Row[]) => {
    currentRows.current = transform(currentRows.current);
    setRows(currentRows.current);
  }, []);
  const nextId = useRef(0);
  const pending = useRef(new Map<number, Row>());
  const readers = useRef(new Map<number, ReadableStreamDefaultReader<Uint8Array>>());
  useEffect(() => {
    const active = readers.current;
    const waiting = pending.current;
    return () => {
      for (const reader of active.values()) void reader.cancel().catch(() => {});
      active.clear();
      waiting.clear();
    };
  }, []);

  function update(id: number, changes: Partial<Row>) {
    replaceRows(current => current.map(row => row.id === id ? { ...row, ...changes } : row));
  }

  function cancel(id: number) {
    const reader = readers.current.get(id);
    const wasQueued = pending.current.delete(id);
    if (reader) {
      readers.current.delete(id);
      void reader.cancel().catch(() => {});
    }
    if (reader || wasQueued) update(id, { status: "cancelled" });
    pump();
  }

  async function read(row: Row) {
    update(row.id, { status: "reading", loaded: 0 });
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    try {
      reader = row.file.stream().getReader();
      readers.current.set(row.id, reader);
      let loaded = 0;
      let lastUpdate = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (readers.current.get(row.id) !== reader) return;
        if (done) break;
        loaded += value.byteLength;
        const now = Date.now();
        if (now - lastUpdate >= 100) {
          update(row.id, { loaded });
          lastUpdate = now;
        }
      }
      update(row.id, { loaded, status: "ready" });
    } catch {
      if (!reader || readers.current.get(row.id) === reader) update(row.id, { status: "failed" });
    } finally {
      if (reader && readers.current.get(row.id) === reader) readers.current.delete(row.id);
      reader?.releaseLock();
      pump();
    }
  }

  function pump() {
    while (readers.current.size < 3 && pending.current.size) {
      const row = pending.current.values().next().value!;
      pending.current.delete(row.id);
      void read(row);
    }
  }

  function enqueue(row: Row) {
    pending.current.set(row.id, row);
    update(row.id, { status: "queued", loaded: 0 });
    pump();
  }

  function clear() {
    pending.current.clear();
    const active = [...readers.current.values()];
    readers.current.clear();
    for (const reader of active) void reader.cancel().catch(() => {});
    replaceRows(() => []);
  }

  function stage(files: FileList | File[], invalid: File[] = []) {
    if (disabled || (!files.length && !invalid.length)) return;
    if (!multiple) clear();
    const remaining = multiple ? Math.max(0, MAX_FILES - currentRows.current.length) : 1;
    const added = [...Array.from(files, file => ({
      file, valid: validate?.(file) ?? true,
    })), ...invalid.map(file => ({ file, valid: false }))].slice(0, remaining)
      .map(({file, valid}): Row => ({ id: ++nextId.current, file, loaded: 0, status: !valid ? "invalid" : skipRead?.(file) ? "skipped" : "queued" }));
    replaceRows(current => [...current, ...added]);
    added.filter(row => row.status === "queued").forEach(enqueue);
  }

  // Claim completed files before notifying the tool. A queue view may be
  // retained by AnimatePresence, remounted, or rendered more than once;
  // none of those view lifecycles can replay this selection.
  useEffect(() => {
    if (disabled || rows !== currentRows.current) return;
    const current = currentRows.current;
    if (current.some(row => row.status === "reading" || row.status === "queued")) return;
    const ready = current.filter(row => row.status === "ready" || row.status === "skipped");
    if (!ready.length) return;
    const ids = new Set(ready.map(row => row.id));
    replaceRows(previous => previous.filter(row => !ids.has(row.id)));
    onReady(ready.map(row => ({ file: row.file })));
  }, [rows, disabled, onReady, replaceRows]);

  return {
    rows, stage, clear,
    cancel,
    remove: (id: number) => {
      cancel(id);
      replaceRows(current => current.filter(row => row.id !== id));
    },
    retry: (row: Row) => {
      if (disabled) return;
      const current = currentRows.current.find(item => item.id === row.id);
      if (current && (current.status === "failed" || current.status === "cancelled")) enqueue(current);
    },
  };
}

export function FileTransferRows({ transfer }: {
  transfer: ReturnType<typeof useFileTransfer>;
}) {
  const { locale } = useLanguage();
  const t = (fa: string, en: string) => locale === "fa" ? fa : en;
  const { rows } = transfer;
  const visibleRows = rows.filter(row => row.status !== "skipped");
  if (!visibleRows.length) return null;
  return <div className="file-transfer-list">
    <ul className="space-y-2">
      {visibleRows.map(row => <li key={row.id} className="inline-transfer m-0"
        data-status={row.status === "failed" || row.status === "invalid" ? "error" : row.status}>
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <bdi className="min-w-0 break-all font-semibold">{row.file.name}</bdi>
          <span dir="ltr">{byteSize(row.loaded)} / {byteSize(row.file.size)}</span>
        </div>
        <progress className="task-progress mt-2" max={Math.max(1, row.file.size)}
          value={row.status === "ready" ? Math.max(1, row.file.size) : row.loaded} aria-label={row.file.name} />
        <p className="mt-1 text-xs" role="status">{{
          queued: t("در صف", "Queued"),
          reading: t("در حال خواندن", "Reading"), ready: t("آماده", "Ready"),
          cancelled: t("لغو شد", "Cancelled"), failed: t("خواندن ناموفق بود", "Could not read the file"),
          skipped: "",
          invalid: t("نوع یا اندازهٔ فایل مجاز نیست", "File type or size is not supported"),
        }[row.status]}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {(row.status === "reading" || row.status === "queued") && <button type="button" className="ai-button" onClick={() => transfer.cancel(row.id)}>{t("لغو", "Cancel")}</button>}
          {(row.status === "failed" || row.status === "cancelled") && <button type="button" className="ai-button"
            onClick={() => transfer.retry(row)}>{t("تلاش دوباره", "Retry")}</button>}
          {(row.status === "failed" || row.status === "cancelled" || row.status === "invalid") && (
            <button type="button" className="ai-button" onClick={() => transfer.remove(row.id)}>{t("حذف", "Remove")}</button>
          )}
        </div>
      </li>)}
    </ul>
  </div>;
}

export default function FileTransfer({ accept, multiple, directory, disabled, validate, onReady, children, compact = false, keepPicker = false, pickerLabel, heading, selection }: {
  accept?: string;
  multiple?: boolean;
  directory?: boolean;
  disabled?: boolean;
  validate?: (file: File) => boolean;
  onReady: (files: ReadyFile[]) => void;
  children?: ReactNode;
  compact?: boolean;
  keepPicker?: boolean;
  pickerLabel?: string;
  heading?: string;
  selection?: { file: File; removeLabel: string; onRemove: () => void };
}) {
  const id = useId();
  const { locale } = useLanguage();
  const t = (fa: string, en: string) => locale === "fa" ? fa : en;
  const transfer = useFileTransfer({
    multiple: multiple || directory,
    validate: file => matchesFileAccept(file, accept) && (validate?.(file) ?? true),
    disabled, onReady,
  });
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (input.current && surface.current) return registerFilePaste(input.current, surface.current);
  }, []);
  return <div ref={surface} className="space-y-3" data-activity-area="upload">
    <div data-file-transfer-picker={!keepPicker && transfer.rows.some(row => row.status !== "skipped") ? "replaced" : undefined} data-file-control="drop" data-compact={compact || undefined} data-dragging={dragging || undefined} data-disabled={disabled || undefined}
      onDragOver={event => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? "none" : "copy";
        setDragging(!disabled);
      }}
      onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
      onDrop={event => {
        if (!event.dataTransfer.files.length) return;
        event.preventDefault();
        event.stopPropagation();
        setDragging(false);
        if (!disabled) transfer.stage(event.dataTransfer.files);
      }}>
      {heading && !selection && <div className="mb-3 grid justify-items-center gap-3">
        <span className="grid size-12 place-items-center rounded-lg bg-[var(--app-secondary-bg)] text-[var(--app-accent)]">
          <FileUp size={23} aria-hidden="true" />
        </span>
        <p className="font-semibold">{heading}</p>
      </div>}
      {selection && <div className="mx-auto mb-3 flex max-w-lg items-center gap-3 rounded-lg border border-[var(--app-border)] bg-[var(--app-card)] p-3 text-start">
        <FileIcon size={20} className="shrink-0 text-[var(--app-accent)]" aria-hidden="true" />
        <div className="min-w-0">
          <p className="break-all text-sm font-semibold"><bdi>{selection.file.name}</bdi></p>
          <p className="text-xs text-[var(--app-text-muted)]"><bdi>{byteSize(selection.file.size)}</bdi></p>
        </div>
      </div>}
      {!compact && <p className="mb-4 text-sm text-[var(--app-text-muted)]">{children ?? t("فایل را اینجا رها کنید، بچسبانید یا انتخاب کنید.", "Drop, paste, or choose a file.")}</p>}
      <div className={selection ? "flex flex-wrap justify-center gap-2" : undefined}>
        <button ref={picker} type="button" className={heading ? "ai-button ai-primary min-h-11" : "ai-button"} data-file-control="pick" disabled={disabled} onClick={() => input.current?.click()}>
          <FileUp size={17} aria-hidden="true" />
          {pickerLabel ?? (directory ? t("انتخاب پوشه", "Choose folder") : multiple ? t("انتخاب فایل‌ها", "Choose files") : t("انتخاب فایل", "Choose file"))}
        </button>
        {selection && <button type="button" className="ai-button min-h-11 text-[var(--app-error-text)]" onClick={() => {
          transfer.clear();
          selection.onRemove();
          picker.current?.focus();
        }}>
          <Trash2 size={17} aria-hidden="true" />{selection.removeLabel}
        </button>}
      </div>
      <input ref={input} id={id} type="file" className="hidden" data-testid="file-upload" accept={accept}
        multiple={directory || multiple} {...(directory ? { webkitdirectory: "" } : {})} disabled={disabled}
        onChange={event => { if (event.currentTarget.files) transfer.stage(event.currentTarget.files); event.currentTarget.value = ""; }} />
    </div>
    <FileTransferRows transfer={transfer} />
  </div>;
}
