"use client";

import { useEffect, useRef } from "react";
import { useDropzone, type DropEvent, type DropzoneOptions, type DropzoneRootProps, type FileRejection } from "react-dropzone";
import { FileTransferRows, registerFilePaste, useFileTransfer } from "../components/ui/FileTransfer";

export function useTransferDropzone({ onDrop, onDropAccepted, onDropRejected, ...options }: DropzoneOptions) {
  const selection = useRef<{ event: DropEvent; rejected: FileRejection[] } | null>(null);
  const transfer = useFileTransfer({
    multiple: options.multiple !== false && options.maxFiles !== 1,
    disabled: options.disabled,
    onReady(ready) {
      const current = selection.current;
      if (!current) return;
      const files = ready.map(item => item.file);
      onDrop?.(files, current.rejected, current.event);
      onDropAccepted?.(files, current.event);
    },
  });
  const dropzone = useDropzone({
    ...options,
    onDrop(accepted, rejected, event) {
      selection.current = { event, rejected };
      transfer.stage(accepted, rejected.map(item => item.file));
      if (rejected.length) onDropRejected?.(rejected, event);
    },
  });
  useEffect(() => {
    const { inputRef, rootRef } = dropzone;
    if (!options.disabled && inputRef.current && rootRef.current) {
      return registerFilePaste(inputRef.current, rootRef.current);
    }
  });
  const fileQueue = <FileTransferRows transfer={transfer} />;
  function getRootProps(props?: DropzoneRootProps) {
    return {
      ...dropzone.getRootProps(props),
      "data-file-drop-area": true,
      "data-dragging": dropzone.isDragActive && !options.disabled ? "true" : undefined,
      "data-file-transfer-picker": transfer.rows.some(row => row.status !== "skipped") ? "replaced" : undefined,
    };
  }
  return { ...dropzone, getRootProps, fileQueue };
}
