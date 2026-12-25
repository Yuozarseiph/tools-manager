"use client";

import { useMemo, useState } from "react";
import jalaali from "jalaali-js";
import Link from "@/components/common/LocalizedLink";
import { ArrowLeft, Check, Copy, RefreshCw } from "@/components/icons";
import ToggleSwitch from "@/components/ui/ToggleSwitch";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useLanguage } from "@/providers/LanguageContext";

function decodeBase64Url(part: string): string {
  const normalized = part.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  return new TextDecoder().decode(Uint8Array.from(atob(padded), (c) => c.charCodeAt(0)));
}

function generateUuids(count: number): string[] {
  return Array.from({ length: count }, () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
        }),
  );
}

export default function DevInspector() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const isFa = locale === "fa";

  const [tab, setTab] = useState<"jwt" | "time" | "url" | "uuid">("jwt");
  const [jwt, setJwt] = useState(
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJxZjI3MiIsIm5hbWUiOiJRb2RlRm9yZ2UiLCJpYXQiOjE3NjY2NTAwMDB9.signature",
  );
  const [ts, setTs] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [urlInput, setUrlInput] = useState("https://qodeforge.ir/fa/tools/dev-inspector?tab=url&lang=fa");
  const [uuidCount, setUuidCount] = useState(5);
  const [uuidUpper, setUuidUpper] = useState(false);
  const [uuidNoDash, setUuidNoDash] = useState(false);
  const [uuids, setUuids] = useState<string[]>(() => generateUuids(5));
  const [copied, setCopied] = useState(false);

  const formattedUuids = useMemo(
    () =>
      uuids.map((id) => {
        let out = uuidNoDash ? id.replace(/-/g, "") : id;
        if (uuidUpper) out = out.toUpperCase();
        return out;
      }),
    [uuids, uuidUpper, uuidNoDash],
  );

  const jwtParsed = useMemo(() => {
    const parts = jwt.trim().split(".");
    if (parts.length < 2) return { error: isFa ? "فرمت JWT معتبر نیست" : "Invalid JWT format" };
    try {
      const header = JSON.parse(decodeBase64Url(parts[0]));
      const payload = JSON.parse(decodeBase64Url(parts[1]));
      return { header, payload, error: "" };
    } catch {
      return { error: isFa ? "خطا در دیکد کردن Base64URL" : "Failed to decode Base64URL" };
    }
  }, [jwt, isFa]);

  const timeParsed = useMemo(() => {
    const num = Number(ts.trim());
    if (!Number.isFinite(num)) return null;
    const ms = Math.abs(num) > 1e11 ? num : num * 1000;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return null;
    const j = jalaali.toJalaali(d);
    return {
      iso: d.toISOString(),
      local: d.toLocaleString(isFa ? "fa-IR" : "en-US"),
      jalali: `${j.jy}/${String(j.jm).padStart(2, "0")}/${String(j.jd).padStart(2, "0")}`,
    };
  }, [ts, isFa]);

  const urlParsed = useMemo(() => {
    try {
      const u = new URL(urlInput.trim());
      return {
        protocol: u.protocol,
        host: u.host,
        pathname: u.pathname,
        hash: u.hash,
        params: Array.from(u.searchParams.entries()),
        error: "",
      };
    } catch {
      return { error: isFa ? "آدرس URL معتبر نیست" : "Invalid URL" };
    }
  }, [urlInput, isFa]);

  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className={`min-h-screen py-6 px-4 sm:px-6 ${theme.bg}`}>
      <div className="mx-auto max-w-5xl space-y-4">
        <div>
          <Link href="/" className={`inline-flex items-center gap-1.5 text-xs font-bold ${theme.textMuted}`}>
            <ArrowLeft size={14} className={isFa ? "rotate-180" : ""} />
            {isFa ? "بازگشت به ابزارها" : "Back to tools"}
          </Link>
          <h1 className={`mt-1 text-xl font-black sm:text-2xl ${theme.text}`}>
            {isFa ? "ابزارک JWT، زمان، URL و UUID" : "JWT, Timestamp, URL & UUID Inspector"}
          </h1>
        </div>

        <div className={`inline-flex flex-wrap gap-1 rounded-lg border p-1 ${theme.card} ${theme.border}`}>
          {([
            ["jwt", "JWT"],
            ["time", isFa ? "تایم‌استمپ" : "Timestamp"],
            ["url", "URL"],
            ["uuid", "UUID"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-bold ${tab === id ? theme.primary : theme.textMuted}`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "jwt" && (
          <div className={`space-y-3 rounded-lg border p-4 ${theme.card} ${theme.border}`}>
            <textarea
              dir="ltr"
              value={jwt}
              onChange={(e) => setJwt(e.target.value)}
              className="h-24 w-full rounded-md p-3 font-mono text-xs"
            />
            {jwtParsed.error ? (
              <p className="text-xs font-semibold text-[var(--app-error-text)]">{jwtParsed.error}</p>
            ) : (
              <div className="space-y-3">
                {typeof jwtParsed.payload?.exp === "number" && (
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span
                      className={`rounded px-2 py-0.5 ${
                        jwtParsed.payload.exp * 1000 > Date.now()
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-red-500/15 text-red-400"
                      }`}
                    >
                      {jwtParsed.payload.exp * 1000 > Date.now()
                        ? isFa ? "معتبر (منقضی نشده)" : "Valid (Not expired)"
                        : isFa ? "منقضی شده (Expired)" : "Expired"}
                    </span>
                    <span dir="ltr" className={`font-mono ${theme.textMuted}`}>
                      exp: {new Date(jwtParsed.payload.exp * 1000).toLocaleString(isFa ? "fa-IR" : "en-US")}
                    </span>
                  </div>
                )}
                <div className="grid gap-3 md:grid-cols-2">
                  <pre dir="ltr" className={`overflow-auto rounded-md border p-3 font-mono text-xs ${theme.bg} ${theme.border}`}>
                    {JSON.stringify(jwtParsed.header, null, 2)}
                  </pre>
                  <pre dir="ltr" className={`overflow-auto rounded-md border p-3 font-mono text-xs ${theme.bg} ${theme.border}`}>
                    {JSON.stringify(jwtParsed.payload, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "time" && (
          <div className={`space-y-3 rounded-lg border p-4 ${theme.card} ${theme.border}`}>
            <div className="flex gap-2">
              <input
                dir="ltr"
                value={ts}
                onChange={(e) => setTs(e.target.value)}
                className="h-10 flex-1 rounded-md px-3 font-mono text-sm"
              />
              <button
                type="button"
                onClick={() => setTs(String(Math.floor(Date.now() / 1000)))}
                className={`rounded-md px-3.5 text-xs font-bold ${theme.primary}`}
              >
                {isFa ? "زمان الان" : "Now"}
              </button>
            </div>
            {timeParsed && (
              <div className="grid gap-2 sm:grid-cols-3">
                <div className={`rounded-md border p-3 ${theme.bg} ${theme.border}`}>
                  <div className={`text-[11px] font-bold ${theme.textMuted}`}>{isFa ? "شمسی (جلالی)" : "Jalali"}</div>
                  <div dir="ltr" className="mt-1 font-mono text-sm font-bold">{timeParsed.jalali}</div>
                </div>
                <div className={`rounded-md border p-3 ${theme.bg} ${theme.border}`}>
                  <div className={`text-[11px] font-bold ${theme.textMuted}`}>ISO 8601</div>
                  <div dir="ltr" className="mt-1 font-mono text-xs font-bold">{timeParsed.iso}</div>
                </div>
                <div className={`rounded-md border p-3 ${theme.bg} ${theme.border}`}>
                  <div className={`text-[11px] font-bold ${theme.textMuted}`}>{isFa ? "محلی" : "Local"}</div>
                  <div className="mt-1 text-xs font-bold">{timeParsed.local}</div>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "url" && (
          <div className={`space-y-3 rounded-lg border p-4 ${theme.card} ${theme.border}`}>
            <div className="flex flex-wrap gap-2">
              <input
                dir="ltr"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                className="h-10 min-w-[220px] flex-1 rounded-md px-3 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setUrlInput((u) => encodeURI(u))}
                className={`rounded-md px-3 text-xs font-bold ${theme.secondary} ${theme.text}`}
              >
                Encode
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    setUrlInput((u) => decodeURI(u));
                  } catch {
                    // ignore malformed URI sequence
                  }
                }}
                className={`rounded-md px-3 text-xs font-bold ${theme.secondary} ${theme.text}`}
              >
                Decode
              </button>
            </div>
            {urlParsed.error ? (
              <p className="text-xs text-[var(--app-error-text)]">{urlParsed.error}</p>
            ) : (
              <div className="space-y-2 text-xs">
                <div className="grid gap-2 sm:grid-cols-3">
                  <div className={`rounded-md border p-2.5 ${theme.bg} ${theme.border}`}><strong>Host:</strong> <span dir="ltr">{urlParsed.host}</span></div>
                  <div className={`rounded-md border p-2.5 ${theme.bg} ${theme.border}`}><strong>Path:</strong> <span dir="ltr">{urlParsed.pathname}</span></div>
                  <div className={`rounded-md border p-2.5 ${theme.bg} ${theme.border}`}><strong>Protocol:</strong> <span dir="ltr">{urlParsed.protocol}</span></div>
                </div>
                {urlParsed.params && urlParsed.params.length > 0 && (
                  <div className={`rounded-md border p-3 ${theme.bg} ${theme.border}`}>
                    <div className={`mb-2 font-bold ${theme.textMuted}`}>Query Params</div>
                    <div className="space-y-1 font-mono" dir="ltr">
                      {urlParsed.params.map(([k, v], i) => (
                        <div key={i}><span className={theme.accent}>{k}</span> = {v}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === "uuid" && (
          <div className={`space-y-3 rounded-lg border p-4 ${theme.card} ${theme.border}`}>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="number"
                min={1}
                max={50}
                value={uuidCount}
                onChange={(e) => setUuidCount(Math.min(50, Math.max(1, Number(e.target.value) || 1)))}
                className="h-9 w-24 rounded-md px-2.5 font-mono text-sm"
              />
              <button
                type="button"
                onClick={() => setUuids(generateUuids(uuidCount))}
                className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3.5 text-xs font-bold ${theme.primary}`}
              >
                <RefreshCw size={14} />
                {isFa ? "تولید جدید" : "Generate"}
              </button>
              <button
                type="button"
                onClick={() => copy(formattedUuids.join("\n"))}
                className={`ui-control inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-bold ${theme.card} ${theme.text}`}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? (isFa ? "کپی شد" : "Copied") : isFa ? "کپی همه" : "Copy all"}
              </button>
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                <ToggleSwitch checked={uuidUpper} onChange={setUuidUpper} label={isFa ? "حروف بزرگ" : "Uppercase"} />
                <ToggleSwitch checked={uuidNoDash} onChange={setUuidNoDash} label={isFa ? "بدون خط تیره" : "No hyphens"} />
              </div>
            </div>
            <pre dir="ltr" className={`rounded-md border p-3 font-mono text-xs leading-6 ${theme.bg} ${theme.border}`}>
              {formattedUuids.join("\n")}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
