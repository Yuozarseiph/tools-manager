// components/tools/developer/base64/Base64Tool.tsx
"use client";
import { AccessibleButton } from "@/components/ui/AccessibleControls";
import { AccessibleTextarea } from "@/components/ui/AccessibleControls";
import QueuedFileInput from "@/components/ui/QueuedFileInput";

import { useState, useEffect, useRef } from "react";
import { ArrowLeftRight, Copy, Trash2, Check, AlertCircle, FileUp } from "@/components/icons";

import { useThemeColors } from "@/hooks/useThemeColors";
import { useLanguage } from "@/providers/LanguageContext";
import { useBase64Content, type Base64ToolContent } from "./base64.content";
export default function Base64Tool() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const isFa = locale === "fa";
  const content: Base64ToolContent = useBase64Content();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [encodedFileName, setEncodedFileName] = useState<string | null>(null);
  const utf8_to_b64 = (str: string) => {
    try {
      return window.btoa(unescape(encodeURIComponent(str)));
    } catch {
      return "";
    }
  };

  const b64_to_utf8 = (str: string) => {
    try {
      return decodeURIComponent(escape(window.atob(str)));
    } catch {
      throw new Error("INVALID_BASE64");
    }
  };

  useEffect(() => {
    if (encodedFileName) return;
    if (!input.trim()) {
      setOutput("");
      setError(null);
      return;
    }

    try {
      if (mode === "encode") {
        const result = utf8_to_b64(input);
        setOutput(result);
        setError(null);
      } else {
        const result = b64_to_utf8(input);
        setOutput(result);
        setError(null);
      }
    } catch {
      setError(content.ui.errors.invalid);
      setOutput("");
    }
    }, [input, mode, encodedFileName, content.ui.errors.invalid]);

  const handleSwap = () => {
    setEncodedFileName(null);
    setMode(mode === "encode" ? "decode" : "encode");
    setInput(output);
    setOutput("");
    setError(null);
  };

  const handleCopy = () => {
    if (!output) return;
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const inputLabel =
    mode === "encode"
      ? content.ui.input.labelPlain
      : content.ui.input.labelBase64;

  const inputPlaceholder =
    mode === "encode"
      ? content.ui.input.placeholderPlain
      : content.ui.input.placeholderBase64;

  const outputLabel =
    mode === "encode"
      ? content.ui.output.labelBase64
      : content.ui.output.labelPlain;

  return (
    <div className="relative grid lg:grid-cols-2 gap-6 h-[600px]">
      {/* دکمه جابجایی دسکتاپ */}
      <button
        type="button"
        aria-label={content.ui.buttons.swapTitle}
        onClick={handleSwap}
        className={`hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 p-3.5 rounded-full shadow-xl transition-transform hover:scale-110 active:scale-95 ${theme.primary}`}
        title={content.ui.buttons.swapTitle}
      >
        <ArrowLeftRight size={20} />
      </button>

      <div
        className={`flex flex-col rounded-3xl border overflow-hidden shadow-sm ${theme.card} ${theme.border}`}
      >
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${theme.border} ${theme.bg}`}
        >
          <div className="flex items-center gap-4">
            <span className={`font-bold ${theme.text}`}>{inputLabel}</span>
            <div className="px-3 py-1 rounded-lg text-xs font-bold bg-[var(--app-secondary-bg)] text-[var(--app-accent)]">
              {content.ui.input.badge}
            </div>
          </div>
          <AccessibleButton purpose="delete"
            onClick={() => {
              setEncodedFileName(null);
              setInput("");
              setOutput("");
              setError(null);
            }}
            className="text-[var(--app-error-text)] hover:bg-[var(--app-error-bg)] p-2 rounded-lg transition-colors"
          >
            <Trash2 size={18} />
          </AccessibleButton>
        </div>

        <div className="shrink-0 px-4 pt-4">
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
            className={`flex cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed px-4 py-3 text-xs font-bold transition-all duration-200 hover:border-[var(--app-accent)] ${theme.bg} ${theme.border} ${theme.text}`}
          >
            <QueuedFileInput
              ref={fileInputRef}
              tabIndex={-1}
              fieldLabel={isFa ? "تبدیل فایل به Base64" : "Encode file to Base64"}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  const result = String(reader.result ?? "");
                  const base64Part = result.includes(",") ? result.split(",")[1] ?? "" : result;
                  setMode("encode");
                  setEncodedFileName(file.name);
                  setInput(`[${file.name}]`);
                  setOutput(base64Part);
                  setError(null);
                };
                reader.readAsDataURL(file);
              }}
            />
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${theme.secondary}`}>
              <FileUp size={15} className={theme.accent} aria-hidden="true" />
            </div>
            <span>
              {isFa ? "فایل را اینجا رها کنید یا برای تبدیل به Base64 کلیک کنید" : "Drop a file here or click to encode to Base64"}
            </span>
          </div>
        </div>
        <div className="flex-1 min-h-0 p-6">
          <AccessibleTextarea fieldLabel={inputLabel}
            value={input}
            onChange={(e) => {
              setEncodedFileName(null);
              setInput(e.target.value);
            }}
            placeholder={inputPlaceholder}
            className={`w-full h-full resize-none focus:outline-none bg-transparent text-lg leading-relaxed font-mono ${theme.text}`}
          />
        </div>
      </div>

      {/* دکمه جابجایی موبایل */}
      <div className="flex lg:hidden justify-center -my-3 z-10">
        <button aria-label={content.ui.buttons.swapTitle}
          onClick={handleSwap}
          className={`p-3 rounded-full shadow-xl ${theme.primary}`}
          title={content.ui.buttons.swapTitle}
        >
          <ArrowLeftRight size={24} />
        </button>
      </div>

      {/* بخش خروجی */}
      <div
        className={`flex flex-col rounded-3xl border overflow-hidden shadow-sm relative ${theme.card} ${theme.border}`}
      >

        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${theme.border} ${theme.bg}`}
        >
          <div className="flex items-center gap-4">
            <span className={`font-bold ${theme.text}`}>{outputLabel}</span>
            <div className="px-3 py-1 rounded-lg text-xs font-bold bg-[var(--app-success-bg)] text-[var(--app-success-text)]">
              {content.ui.output.badge}
            </div>
          </div>
          <button
            onClick={handleCopy}
            disabled={!output}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              copied
                ? "bg-green-500 text-white"
                : output
                ? theme.secondary
                : "opacity-100 cursor-not-allowed"
            }`}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? content.ui.buttons.copied : content.ui.buttons.copy}
          </button>
        </div>

        <div
          className={`flex-1 p-6 relative ${theme.bg}`}
        >
          {error ? (
            <div role="alert" className="flex flex-col items-center justify-center h-full text-[var(--app-error-text)]">
              <AlertCircle size={48} className="mb-4" />
              <p className="font-bold text-lg">{error}</p>
            </div>
          ) : (
            <AccessibleTextarea fieldLabel={outputLabel}
              readOnly
              value={output}
              className={`w-full h-full resize-none bg-transparent focus:outline-none font-mono text-lg leading-relaxed ${
                theme.text
              } ${!output && "opacity-100"}`}
              placeholder={content.ui.output.placeholder}
            />
          )}
        </div>
      </div>
    </div>
  );
}
