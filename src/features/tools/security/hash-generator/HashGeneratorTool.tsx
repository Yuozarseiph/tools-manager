"use client";
import { AccessibleTextarea } from "@/components/ui/AccessibleControls";
import QueuedFileInput from "@/components/ui/QueuedFileInput";

import { useState, useEffect, useRef } from "react";
import { Copy, Check, FileUp, X } from "@/components/icons";

import { useThemeColors } from "@/hooks/useThemeColors";
import { byteSize } from "@/lib/files/transfer";
import { useLanguage } from "@/providers/LanguageContext";
import {
  useHashGeneratorContent,
  type HashGeneratorToolContent,
} from "./hash-generator.content";

export default function HashGeneratorTool() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const isFa = locale === "fa";
  const content: HashGeneratorToolContent = useHashGeneratorContent();

  const [input, setInput] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [hashes, setHashes] = useState({
    sha1: "",
    sha256: "",
    sha384: "",
    sha512: "",
  });
  const [copied, setCopied] = useState<string | null>(null);

  const digestBuffer = async (data: BufferSource, algorithm: string) => {
    const hashBuffer = await crypto.subtle.digest(algorithm, data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  };

  useEffect(() => {
    let cancelled = false;

    if (!selectedFile && !input) {
      setHashes({ sha1: "", sha256: "", sha384: "", sha512: "" });
      return;
    }

    const updateHashes = async () => {
      const data: BufferSource = selectedFile
        ? await selectedFile.arrayBuffer()
        : new TextEncoder().encode(input);
      if (cancelled) return;
      const [sha1, sha256, sha384, sha512] = await Promise.all([
        digestBuffer(data, "SHA-1"),
        digestBuffer(data, "SHA-256"),
        digestBuffer(data, "SHA-384"),
        digestBuffer(data, "SHA-512"),
      ]);
      if (!cancelled) setHashes({ sha1, sha256, sha384, sha512 });
    };

    updateHashes();
    return () => {
      cancelled = true;
    };
  }, [input, selectedFile]);

  const copyToClipboard = (text: string, type: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="grid gap-8">
      <div
        className={`p-6 rounded-3xl border shadow-sm space-y-4 ${theme.card} ${theme.border}`}
      >
        <label className={`block text-sm font-bold ${theme.textMuted}`}>
          {content.ui.input.label}
        </label>

        <div
          data-file-drop-area="true"
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-5 text-center transition-all duration-200 hover:border-[var(--app-accent)] ${theme.bg} ${theme.border}`}
        >
          <QueuedFileInput
            ref={fileInputRef}
            tabIndex={-1}
            fieldLabel={isFa ? "انتخاب فایل برای محاسبه هش" : "Choose file to hash"}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setSelectedFile(file);
                setInput("");
              }
            }}
          />
          <div className={`flex h-10 w-10 items-center justify-center rounded-full ${theme.secondary}`}>
            <FileUp size={18} className={theme.accent} aria-hidden="true" />
          </div>
          <div className={`text-xs font-bold ${theme.text}`}>
            {isFa ? "فایل را اینجا رها کنید یا برای انتخاب کلیک کنید" : "Drop a file here or click to browse"}
          </div>
        </div>

        {selectedFile && (
          <div className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${theme.secondary} ${theme.border}`}>
            <span className={`truncate font-bold ${theme.text}`}>
              {selectedFile.name} <span className={`font-normal ${theme.textMuted}`}>({byteSize(selectedFile.size)})</span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedFile(null)}
              aria-label={isFa ? "حذف فایل" : "Clear file"}
              className={`rounded-lg p-1 ${theme.textMuted} hover:text-[var(--app-error-text)]`}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        <AccessibleTextarea fieldLabel={content.ui.input.label}
          value={input}
          onChange={(e) => {
            setSelectedFile(null);
            setInput(e.target.value);
          }}
          placeholder={content.ui.input.placeholder}
          className={`w-full p-4 h-32 rounded-2xl resize-none outline-none border focus:ring-2 ring-[var(--app-accent)]/20 transition-all ${theme.bg} ${theme.border} ${theme.text}`}
        />
      </div>

      <div className="grid gap-4">
        <HashRow
          label={content.ui.algorithms.sha1}
          value={hashes.sha1}
          onCopy={() => copyToClipboard(hashes.sha1, "sha1")}
          isCopied={copied === "sha1"}
          theme={theme}
          emptyText={content.ui.hashRow.empty}
        />
        <HashRow
          label={content.ui.algorithms.sha256}
          value={hashes.sha256}
          onCopy={() => copyToClipboard(hashes.sha256, "sha256")}
          isCopied={copied === "sha256"}
          theme={theme}
          emptyText={content.ui.hashRow.empty}
        />
        <HashRow
          label={content.ui.algorithms.sha384}
          value={hashes.sha384}
          onCopy={() => copyToClipboard(hashes.sha384, "sha384")}
          isCopied={copied === "sha384"}
          theme={theme}
          emptyText={content.ui.hashRow.empty}
        />
        <HashRow
          label={content.ui.algorithms.sha512}
          value={hashes.sha512}
          onCopy={() => copyToClipboard(hashes.sha512, "sha512")}
          isCopied={copied === "sha512"}
          theme={theme}
          emptyText={content.ui.hashRow.empty}
        />
      </div>
    </div>
  );
}

function HashRow({
  label,
  value,
  onCopy,
  isCopied,
  theme,
  emptyText,
}: {
  label: string;
  value: string;
  onCopy: () => void;
  isCopied: boolean;
  theme: any;
  emptyText: string;
}) {
  return (
    <div
      className={`relative p-4 rounded-2xl border flex flex-col gap-2 group transition-all ${
        value ? theme.bg : "opacity-100"
      } ${theme.border}`}
    >
      <div className="flex items-center justify-between">
        <span
          className={`text-xs font-bold px-2 py-1 rounded-md bg-zinc-100 dark:bg-zinc-800 ${theme.textMuted}`}
        >
          {label}
        </span>
        {value && (
          <button
            onClick={onCopy}
            className={`p-2 rounded-lg transition-colors ${
              isCopied
                ? "text-[var(--app-success-text)] bg-[var(--app-success-bg)] dark:bg-[var(--app-success-bg)]"
                : "text-[var(--app-text-muted)] hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }`}
          >
            {isCopied ? <Check size={16} /> : <Copy size={16} />}
          </button>
        )}
      </div>
      <code className={`font-mono text-sm break-all pr-1 ${theme.text}`}>
        {value || emptyText}
      </code>
    </div>
  );
}
