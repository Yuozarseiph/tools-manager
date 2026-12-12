"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { FileTransferRows, useFileTransfer } from "./FileTransfer";

type FileInputProps = Omit<ComponentProps<"input">, "type"> & {
  webkitdirectory?: string;
  fieldLabel?: string;
  hasVisibleLabel?: boolean;
  "data-file-target"?: string;
  skipRead?: (file: File) => boolean;
};

function matchesAccept(file: File, accept?: string) {
  if (!accept) return true;
  const filename = file.name.toLowerCase();
  const mime = file.type.toLowerCase();
  return accept.split(",").some(part => {
    const token = part.trim().toLowerCase();
    if (!token) return false;
    if (token.startsWith(".")) return filename.endsWith(token);
    if (!mime) return true; // The tool can validate formats when the browser supplies no MIME.
    return token.endsWith("/*") ? mime.startsWith(token.slice(0, -1)) : mime === token;
  });
}

/** Keep the existing input and its change contract while staging each file independently. */
export default function QueuedFileInput({ ref, onChange, multiple, accept, disabled,
  fieldLabel, hasVisibleLabel, skipRead, ...props }: FileInputProps) {
  const input = useRef<HTMLInputElement | null>(null);
  const forwarding = useRef(false);
  const [placement, setPlacement] = useState<{ host: HTMLElement; picker: HTMLElement } | null>(null);
  const transfer = useFileTransfer({
    multiple: multiple || props.webkitdirectory !== undefined,
    validate: file => matchesAccept(file, accept),
    skipRead,
    disabled,
    onReady(files) {
      const element = input.current;
      if (!element || element.disabled) return;
      const list = new DataTransfer();
      files.forEach(({ file }) => list.items.add(file));
      forwarding.current = true;
      try {
        element.files = list.files;
        element.dispatchEvent(new Event("change", { bubbles: true }));
      } finally {
        element.value = "";
        forwarding.current = false;
      }
    },
  });
  useEffect(() => {
    const element = input.current;
    if (!element) return;
    const target = element.dataset.fileTarget;
    const scope = element.closest("[role=dialog], .ai-workspace, .tool-layout-shell, main");
    const configured = target && scope ? Array.from(scope.querySelectorAll<HTMLElement>("[data-file-target]"))
      .find(item => item !== element && item.dataset.fileTarget === target && !item.matches("input")) : undefined;
    const anchor = element.labels?.[0] ?? configured ?? element;
    const dropSurface = element.closest<HTMLElement>("[data-file-drop-area]") ?? anchor;
    // Existing drop surfaces already forward their drops through this input.
    const attachDrop = dropSurface.dataset.fileControl !== "drop";
    function clearDrag() {
      delete dropSurface.dataset.dragging;
    }
    function allowDrop(event: DragEvent) {
      if (element?.disabled || !event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      dropSurface.dataset.dragging = "true";
    }
    function leaveDrop(event: DragEvent) {
      if (!dropSurface.contains(event.relatedTarget as Node | null)) clearDrag();
    }
    function drop(event: DragEvent) {
      clearDrag();
      if (!event.dataTransfer?.files.length || !element || element.disabled) return;
      event.preventDefault();
      event.stopPropagation();
      stageDroppedFiles(element, event.dataTransfer.files);
    }
    dropSurface.addEventListener("dragover", allowDrop);
    dropSurface.addEventListener("dragleave", leaveDrop);
    window.addEventListener("drop", clearDrag, true);
    window.addEventListener("dragend", clearDrag);
    if (attachDrop) dropSurface.addEventListener("drop", drop);
    const container = document.createElement("div");
    container.className = "file-transfer-host";
    const area = element.closest<HTMLElement>("[data-file-drop-area]");
    // Marked areas and explicit dropzones can be replaced as a unit.
    // Keep an ordinary inline picker in its original layout.
    const picker = area ?? (anchor.dataset.fileControl === "drop" ? anchor : undefined);
    const surface = picker ?? anchor;
    surface.after(container);
    // The host lives outside a containing label, so row controls do not reopen the picker.
    const timer = setTimeout(() => setPlacement({ host: container, picker: surface }), 0);
    return () => {
      clearTimeout(timer);
      dropSurface.removeEventListener("dragover", allowDrop);
      dropSurface.removeEventListener("dragleave", leaveDrop);
      dropSurface.removeEventListener("drop", drop);
      window.removeEventListener("drop", clearDrag, true);
      window.removeEventListener("dragend", clearDrag);
      clearDrag();
      container.remove();
    };
  }, []);

  const hasRows = transfer.rows.some(row => row.status !== "skipped");
  useEffect(() => {
    if (!placement || !hasRows) return;
    placement.picker.dataset.fileTransferPicker = "replaced";
    return () => { delete placement.picker.dataset.fileTransferPicker; };
  }, [hasRows, placement]);

  return <>
    <input {...props} ref={node => {
      input.current = node;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    }} type="file" style={props.tabIndex === -1 ? { ...props.style, display: "none" } : props.style} accept={accept} multiple={multiple} disabled={disabled} data-file-control="input"
      data-testid="file-upload"
      aria-label={props["aria-label"] ?? (hasVisibleLabel ? undefined : fieldLabel)}
      onChange={event => {
        if (forwarding.current) { onChange?.(event); return; }
        if (event.currentTarget.files?.length) transfer.stage(event.currentTarget.files);
        event.currentTarget.value = "";
      }} />
    {placement && createPortal(<div onClick={event => event.stopPropagation()}>
      <FileTransferRows transfer={transfer} />
    </div>, placement.host)}
  </>;
}

export function stageDroppedFiles(input: HTMLInputElement | null, files: FileList) {
  if (!input || input.disabled || !files.length) return;
  input.files = files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
}
