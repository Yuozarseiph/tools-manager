"use client";

import { useMemo, useState } from "react";
import Link from "@/components/common/LocalizedLink";
import { ArrowLeft, ArrowLeftRight, Check, Copy, Download, Trash2, Upload } from "@/components/icons";
import { useThemeColors } from "@/hooks/useThemeColors";
import { saveFile } from "@/lib/files/file-export";
import { useLanguage } from "@/providers/LanguageContext";

type Format = "json" | "yaml" | "xml" | "csv" | "toml";
const FORMATS: Format[] = ["json", "yaml", "xml", "csv", "toml"];

const SAMPLE_JSON = JSON.stringify(
  [
    { name: "QodeForge", version: "27.2.0", offline: true, tools: 59 },
    { name: "Forge Send", version: "2.0.0", offline: false, tools: 1 },
  ],
  null,
  2,
);

function parseScalar(raw: string): unknown {
  const s = raw.trim();
  if (s === "true") return true;
  if (s === "false") return false;
  if (s === "null" || s === "~") return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

function parseCsv(text: string): Record<string, unknown>[] {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) return [];
  const splitRow = (line: string) => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        out.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  };
  const headers = splitRow(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = splitRow(line);
    const obj: Record<string, unknown> = {};
    headers.forEach((h, i) => {
      obj[h || `col_${i + 1}`] = parseScalar(cols[i] ?? "");
    });
    return obj;
  });
}

function toCsv(data: unknown): string {
  const rows: Record<string, unknown>[] = Array.isArray(data)
    ? data.map((r) => (r && typeof r === "object" ? (r as Record<string, unknown>) : { value: r }))
    : data && typeof data === "object"
      ? [data as Record<string, unknown>]
      : [{ value: data }];
  if (rows.length === 0) return "";
  const headers = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.map(esc).join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
}

function toYaml(data: unknown, indent = 0): string {
  const pad = "  ".repeat(indent);
  if (data === null || data === undefined) return "null";
  if (typeof data !== "object") {
    if (typeof data === "string") {
      return /[:#\n"']|^\s|\s$/.test(data) || data === "" ? JSON.stringify(data) : data;
    }
    return String(data);
  }
  if (Array.isArray(data)) {
    if (data.length === 0) return "[]";
    return data
      .map((item) => {
        if (item && typeof item === "object") {
          const nested = toYaml(item, indent + 1);
          const first = nested.split("\n")[0].trimStart();
          const rest = nested.split("\n").slice(1).join("\n");
          return `${pad}- ${first}${rest ? `\n${rest}` : ""}`;
        }
        return `${pad}- ${toYaml(item, indent + 1)}`;
      })
      .join("\n");
  }
  const entries = Object.entries(data as Record<string, unknown>);
  if (entries.length === 0) return "{}";
  return entries
    .map(([k, v]) => {
      if (v && typeof v === "object") {
        return `${pad}${k}:\n${toYaml(v, indent + 1)}`;
      }
      return `${pad}${k}: ${toYaml(v, indent + 1)}`;
    })
    .join("\n");
}

function parseSimpleYaml(text: string): unknown {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("#"));
  if (lines.length === 0) return {};
  if (lines[0].trim().startsWith("- ")) {
    const items: Record<string, unknown>[] = [];
    let current: Record<string, unknown> | null = null;
    for (const line of lines) {
      const t = line.trim();
      if (t.startsWith("- ")) {
        current = {};
        items.push(current);
        const rest = t.slice(2);
        const idx = rest.indexOf(":");
        if (idx > 0) current[rest.slice(0, idx).trim()] = parseScalar(rest.slice(idx + 1));
      } else if (current) {
        const idx = t.indexOf(":");
        if (idx > 0) current[t.slice(0, idx).trim()] = parseScalar(t.slice(idx + 1));
      }
    }
    return items;
  }
  const obj: Record<string, unknown> = {};
  for (const line of lines) {
    const idx = line.indexOf(":");
    if (idx > 0) obj[line.slice(0, idx).trim()] = parseScalar(line.slice(idx + 1));
  }
  return obj;
}

function toXml(data: unknown, rootName = "root", indent = 0): string {
  const pad = "  ".repeat(indent);
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  if (data === null || data === undefined) return `${pad}<${rootName} />`;
  if (typeof data !== "object") return `${pad}<${rootName}>${esc(String(data))}</${rootName}>`;
  if (Array.isArray(data)) {
    const inner = data.map((item) => toXml(item, "item", indent + 1)).join("\n");
    return `${pad}<${rootName}>\n${inner}\n${pad}</${rootName}>`;
  }
  const inner = Object.entries(data as Record<string, unknown>)
    .map(([k, v]) => toXml(v, k.replace(/[^a-zA-Z0-9_-]/g, "_"), indent + 1))
    .join("\n");
  return `${pad}<${rootName}>\n${inner}\n${pad}</${rootName}>`;
}

function parseXml(text: string): unknown {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  const err = doc.querySelector("parsererror");
  if (err) throw new Error(err.textContent || "Invalid XML");
  const walk = (el: Element): unknown => {
    const children = Array.from(el.children);
    if (children.length === 0) return parseScalar(el.textContent ?? "");
    const obj: Record<string, unknown> = {};
    for (const child of children) {
      const val = walk(child);
      if (child.tagName in obj) {
        const prev = obj[child.tagName];
        obj[child.tagName] = Array.isArray(prev) ? [...prev, val] : [prev, val];
      } else {
        obj[child.tagName] = val;
      }
    }
    return obj;
  };
  return walk(doc.documentElement);
}

function toToml(data: unknown): string {
  const fmt = (v: unknown): string => {
    if (typeof v === "string") return JSON.stringify(v);
    if (typeof v === "number" || typeof v === "boolean") return String(v);
    if (Array.isArray(v)) return `[${v.map(fmt).join(", ")}]`;
    return JSON.stringify(v ?? "");
  };
  if (Array.isArray(data)) {
    return data
      .map((item) => {
        if (item && typeof item === "object") {
          return `[[items]]\n${Object.entries(item as Record<string, unknown>)
            .map(([k, v]) => `${k} = ${fmt(v)}`)
            .join("\n")}`;
        }
        return `item = ${fmt(item)}`;
      })
      .join("\n\n");
  }
  if (data && typeof data === "object") {
    return Object.entries(data as Record<string, unknown>)
      .map(([k, v]) => `${k} = ${fmt(v)}`)
      .join("\n");
  }
  return `value = ${fmt(data)}`;
}

function parseToml(text: string): unknown {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  const root: Record<string, unknown> = {};
  let current: Record<string, unknown> = root;
  for (const line of lines) {
    if (line.startsWith("[[") && line.endsWith("]]")) {
      const key = line.slice(2, -2).trim();
      const arr = (root[key] as Record<string, unknown>[]) ?? [];
      const item: Record<string, unknown> = {};
      arr.push(item);
      root[key] = arr;
      current = item;
    } else if (line.startsWith("[") && line.endsWith("]")) {
      const key = line.slice(1, -1).trim();
      const obj: Record<string, unknown> = {};
      root[key] = obj;
      current = obj;
    } else {
      const eq = line.indexOf("=");
      if (eq > 0) current[line.slice(0, eq).trim()] = parseScalar(line.slice(eq + 1));
    }
  }
  return root;
}

export default function DataConverter() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const isFa = locale === "fa";

  const [fromFmt, setFromFmt] = useState<Format>("json");
  const [toFmt, setToFmt] = useState<Format>("yaml");
  const [input, setInput] = useState(SAMPLE_JSON);
  const [copied, setCopied] = useState(false);

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: "", error: "" };
    try {
      let parsed: unknown;
      if (fromFmt === "json") parsed = JSON.parse(input);
      else if (fromFmt === "csv") parsed = parseCsv(input);
      else if (fromFmt === "yaml") parsed = parseSimpleYaml(input);
      else if (fromFmt === "xml") parsed = parseXml(input);
      else parsed = parseToml(input);

      let out = "";
      if (toFmt === "json") out = JSON.stringify(parsed, null, 2);
      else if (toFmt === "csv") out = toCsv(parsed);
      else if (toFmt === "yaml") out = toYaml(parsed);
      else if (toFmt === "xml") out = toXml(parsed);
      else out = toToml(parsed);
      return { output: out, error: "" };
    } catch (e) {
      return { output: "", error: e instanceof Error ? e.message : String(e) };
    }
  }, [input, fromFmt, toFmt]);

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownload = async () => {
    if (!output) return;
    const mimeMap: Record<Format, string> = {
      json: "application/json",
      yaml: "text/yaml",
      xml: "application/xml",
      csv: "text/csv",
      toml: "text/plain",
    };
    await saveFile(output, `converted.${toFmt}`, mimeMap[toFmt]);
  };

  return (
    <div className={`min-h-screen py-6 px-4 sm:px-6 ${theme.bg}`}>
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/" className={`inline-flex items-center gap-1.5 text-xs font-bold ${theme.textMuted}`}>
              <ArrowLeft size={14} className={isFa ? "rotate-180" : ""} />
              {isFa ? "بازگشت به ابزارها" : "Back to tools"}
            </Link>
            <h1 className={`mt-1 text-xl font-black sm:text-2xl ${theme.text}`}>
              {isFa ? "مبدل فرمت‌های داده (JSON / YAML / XML / CSV / TOML)" : "Data Format Converter"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className={`ui-control inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-xs font-bold ${theme.card} ${theme.text}`}>
              <Upload size={14} className={theme.accent} />
              <span>{isFa ? "بارگذاری فایل" : "Upload file"}</span>
              <input
                type="file"
                accept=".json,.yaml,.yml,.xml,.csv,.toml,.txt"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const ext = file.name.split(".").pop()?.toLowerCase();
                  if (ext === "yml") setFromFmt("yaml");
                  else if (FORMATS.includes(ext as Format)) setFromFmt(ext as Format);
                  setInput(await file.text());
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setFromFmt(toFmt);
                setToFmt(fromFmt);
                if (output) setInput(output);
              }}
              className={`ui-control inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-bold ${theme.card} ${theme.text}`}
            >
              <ArrowLeftRight size={14} className={theme.accent} />
              <span>{isFa ? "جابجایی" : "Swap"}</span>
            </button>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className={`rounded-lg border p-3.5 ${theme.card} ${theme.border}`}>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {FORMATS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFromFmt(f)}
                    className={`rounded-md px-2.5 py-1 text-xs font-bold uppercase ${
                      fromFmt === f ? `${theme.primary}` : `${theme.secondary} ${theme.textMuted}`
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setInput("")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${theme.textMuted}`}
              >
                <Trash2 size={13} />
                {isFa ? "پاک کردن" : "Clear"}
              </button>
            </div>
            <textarea
              dir="ltr"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isFa ? "داده ورودی را اینجا وارد کنید..." : "Paste your data here..."}
              className="h-96 w-full resize-y rounded-md p-3 font-mono text-xs"
            />
          </div>

          <div className={`rounded-lg border p-3.5 ${theme.card} ${theme.border}`}>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {FORMATS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setToFmt(f)}
                    className={`rounded-md px-2.5 py-1 text-xs font-bold uppercase ${
                      toFmt === f ? `${theme.primary}` : `${theme.secondary} ${theme.textMuted}`
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!output}
                  className={`ui-control inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-bold disabled:opacity-40 ${theme.card} ${theme.text}`}
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  {copied ? (isFa ? "کپی شد" : "Copied") : isFa ? "کپی" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!output}
                  className={`inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-bold disabled:opacity-40 ${theme.primary}`}
                >
                  <Download size={13} />
                  {isFa ? "دانلود" : "Download"}
                </button>
              </div>
            </div>
            {error ? (
              <div className="h-96 overflow-auto rounded-md border border-[var(--app-error-border)] bg-[var(--app-error-bg)] p-3 font-mono text-xs text-[var(--app-error-text)]" dir="ltr">
                {error}
              </div>
            ) : (
              <textarea
                dir="ltr"
                readOnly
                value={output}
                className="h-96 w-full resize-y rounded-md p-3 font-mono text-xs"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
