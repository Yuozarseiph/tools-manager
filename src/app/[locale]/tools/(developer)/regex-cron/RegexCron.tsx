"use client";

import { useMemo, useState } from "react";
import Link from "@/components/common/LocalizedLink";
import { ArrowLeft, Check, Copy } from "@/components/icons";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useLanguage } from "@/providers/LanguageContext";

const REGEX_PRESETS = [
  { label: "Email", pattern: "[\\w.-]+@[\\w.-]+\\.[a-zA-Z]{2,}", sample: "Contact support@qodeforge.ir or dev@example.com today." },
  { label: "Iran Mobile", pattern: "09\\d{9}", sample: "شماره‌ها: 09123456789 و 09351112233" },
  { label: "URL", pattern: "https?:\\/\\/[^\\s]+", sample: "Visit https://qodeforge.ir and https://github.com/Yuozarseiph" },
  { label: "Hex Color", pattern: "#(?:[0-9a-fA-F]{3}){1,2}\\b", sample: "Colors: #0062d6, #fff, #171d27" },
];

const CRON_PRESETS = [
  { expr: "*/5 * * * *", fa: "هر ۵ دقیقه", en: "Every 5 minutes" },
  { expr: "0 * * * *", fa: "هر ساعت سرِ ساعت", en: "Every hour on the hour" },
  { expr: "0 9 * * *", fa: "هر روز ساعت ۹ صبح", en: "Every day at 9:00 AM" },
  { expr: "0 0 * * 1", fa: "هر دوشنبه نیمه‌شب", en: "Every Monday at midnight" },
  { expr: "0 0 1 * *", fa: "روز اول هر ماه", en: "First day of every month" },
];

function matchesCronField(field: string, value: number): boolean {
  return field.split(",").some((part) => {
    const p = part.trim();
    if (p === "*") return true;
    if (p.startsWith("*/")) {
      const step = Number(p.slice(2));
      return Number.isInteger(step) && step > 0 && value % step === 0;
    }
    if (p.includes("-")) {
      const [a, b] = p.split("-").map(Number);
      return Number.isInteger(a) && Number.isInteger(b) && value >= a && value <= b;
    }
    return Number(p) === value;
  });
}

function getNextCronRuns(expr: string, count = 5): Date[] {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return [];
  const [minF, hourF, domF, monthF, dowF] = parts;
  const runs: Date[] = [];
  const cursor = new Date();
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);
  // Scan up to 1 year (525600 minutes) with fast-forwarding on non-matching months/days/hours
  const limit = Date.now() + 366 * 24 * 60 * 60 * 1000;
  while (runs.length < count && cursor.getTime() < limit) {
    if (!matchesCronField(monthF, cursor.getMonth() + 1)) {
      cursor.setMonth(cursor.getMonth() + 1, 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }
    if (!matchesCronField(domF, cursor.getDate()) || !matchesCronField(dowF, cursor.getDay())) {
      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(0, 0, 0, 0);
      continue;
    }
    if (!matchesCronField(hourF, cursor.getHours())) {
      cursor.setHours(cursor.getHours() + 1, 0, 0, 0);
      continue;
    }
    if (matchesCronField(minF, cursor.getMinutes())) {
      runs.push(new Date(cursor.getTime()));
    }
    cursor.setMinutes(cursor.getMinutes() + 1);
  }
  return runs;
}

function explainCron(expr: string, isFa: boolean): string {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    return isFa ? "عبارت Cron باید دقیقاً ۵ بخش داشته باشد (دقیقه ساعت روز ماه روزِهفته)." : "Cron expression must have exactly 5 fields (min hour dom month dow).";
  }
  const [min, hour, dom, month, dow] = parts;
  const field = (val: string, unitFa: string, unitEn: string) => {
    if (val === "*") return isFa ? `هر ${unitFa}` : `every ${unitEn}`;
    if (val.startsWith("*/")) return isFa ? `هر ${val.slice(2)} ${unitFa}` : `every ${val.slice(2)} ${unitEn}s`;
    return isFa ? `${unitFa} ${val}` : `${unitEn} ${val}`;
  };
  return isFa
    ? `اجرا در ${field(min, "دقیقه", "minute")}، ${field(hour, "ساعت", "hour")}، ${field(dom, "روز ماه", "day")}، ${field(month, "ماه", "month")}، ${field(dow, "روز هفته", "weekday")}.`
    : `Runs at ${field(min, "دقیقه", "minute")}, ${field(hour, "ساعت", "hour")}, ${field(dom, "روز", "day of month")}, ${field(month, "ماه", "month")}, ${field(dow, "روز هفته", "day of week")}.`;
}

export default function RegexCron() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const isFa = locale === "fa";

  const [tab, setTab] = useState<"regex" | "cron">("regex");
  const [pattern, setPattern] = useState(REGEX_PRESETS[0].pattern);
  const [flags, setFlags] = useState("g");
  const [replaceWith, setReplaceWith] = useState("");
  const [sample, setSample] = useState(REGEX_PRESETS[0].sample);
  const [cron, setCron] = useState("0 9 * * *");
  const [copied, setCopied] = useState(false);

  const regexResult = useMemo(() => {
    if (!pattern) return { matches: [] as RegExpMatchArray[], replaced: sample, error: "" };
    try {
      const safeFlags = flags.includes("g") ? flags : `${flags}g`;
      const re = new RegExp(pattern, safeFlags);
      const matches = Array.from(sample.matchAll(re));
      const replaced = replaceWith ? sample.replace(re, replaceWith) : "";
      return { matches, replaced, error: "" };
    } catch (e) {
      return { matches: [] as RegExpMatchArray[], replaced: "", error: e instanceof Error ? e.message : String(e) };
    }
  }, [pattern, flags, sample, replaceWith]);

  const highlighted = useMemo(() => {
    if (regexResult.error || regexResult.matches.length === 0) return [{ text: sample, hit: false }];
    const chunks: { text: string; hit: boolean }[] = [];
    let cursor = 0;
    for (const m of regexResult.matches) {
      const idx = m.index ?? 0;
      if (idx > cursor) chunks.push({ text: sample.slice(cursor, idx), hit: false });
      const val = m[0];
      if (val.length > 0) chunks.push({ text: val, hit: true });
      cursor = idx + val.length;
    }
    if (cursor < sample.length) chunks.push({ text: sample.slice(cursor), hit: false });
    return chunks;
  }, [sample, regexResult]);

  const nextCronRuns = useMemo(() => (tab === "cron" ? getNextCronRuns(cron, 5) : []), [tab, cron]);

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.replace(f, "") : `${prev}${f}`));
  };

  const copyText = async (val: string) => {
    await navigator.clipboard.writeText(val);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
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
            {isFa ? "آزمایشگاه Regex و Cron" : "Regex & Cron Playground"}
          </h1>
        </div>

        <div className={`inline-flex gap-1 rounded-lg border p-1 ${theme.card} ${theme.border}`}>
          {(["regex", "cron"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-bold ${
                tab === t ? theme.primary : theme.textMuted
              }`}
            >
              {t === "regex" ? (isFa ? "تستر Regex" : "Regex Tester") : isFa ? "سازنده Cron" : "Cron Builder"}
            </button>
          ))}
        </div>

        {tab === "regex" ? (
          <div className={`space-y-4 rounded-lg border p-4 ${theme.card} ${theme.border}`}>
            <div className="flex flex-wrap gap-1.5">
              {REGEX_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setPattern(p.pattern);
                    setSample(p.sample);
                  }}
                  className={`ui-control rounded-md border px-2.5 py-1 text-xs font-semibold ${theme.bg} ${theme.text}`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="grid gap-2 sm:grid-cols-[1fr_auto_1fr]">
              <input
                dir="ltr"
                value={pattern}
                onChange={(e) => setPattern(e.target.value)}
                placeholder="Pattern..."
                className="h-10 w-full rounded-md px-3 font-mono text-sm"
              />
              <div dir="ltr" className="flex items-center gap-1">
                {(["g", "i", "m", "s"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => toggleFlag(f)}
                    className={`h-10 w-9 rounded-md font-mono text-xs font-bold ${
                      flags.includes(f) ? theme.primary : `${theme.secondary} ${theme.textMuted}`
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <input
                dir="ltr"
                value={replaceWith}
                onChange={(e) => setReplaceWith(e.target.value)}
                placeholder={isFa ? "جایگزینی اختیاری ($1)..." : "Optional replace ($1)..."}
                className="h-10 w-full rounded-md px-3 font-mono text-sm"
              />
            </div>

            {regexResult.error && (
              <p className="rounded-md border border-[var(--app-error-border)] bg-[var(--app-error-bg)] p-2.5 font-mono text-xs text-[var(--app-error-text)]" dir="ltr">
                {regexResult.error}
              </p>
            )}

            <textarea
              dir="auto"
              value={sample}
              onChange={(e) => setSample(e.target.value)}
              className="h-36 w-full rounded-md p-3 font-mono text-sm"
            />

            <div className={`rounded-md border p-3.5 ${theme.bg} ${theme.border}`}>
              <div className={`mb-2 text-xs font-bold ${theme.textMuted}`}>
                {isFa ? `نتایج تطابق (${regexResult.matches.length})` : `Matches (${regexResult.matches.length})`}
              </div>
              <div dir="auto" className="whitespace-pre-wrap break-words font-mono text-sm leading-7">
                {highlighted.map((c, idx) =>
                  c.hit ? (
                    <mark key={idx} className="rounded bg-[var(--app-secondary-bg)] px-1 text-[var(--app-accent)] font-bold">
                      {c.text}
                    </mark>
                  ) : (
                    <span key={idx}>{c.text}</span>
                  ),
                )}
              </div>
            </div>

            {replaceWith && !regexResult.error && (
              <div className={`rounded-md border p-3.5 ${theme.bg} ${theme.border}`}>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className={`text-xs font-bold ${theme.textMuted}`}>{isFa ? "خروجی جایگزینی" : "Replaced Output"}</span>
                  <button type="button" onClick={() => copyText(regexResult.replaced)} className="text-xs font-bold text-[var(--app-accent)]">
                    {copied ? (isFa ? "کپی شد" : "Copied") : isFa ? "کپی" : "Copy"}
                  </button>
                </div>
                <pre dir="auto" className="whitespace-pre-wrap break-words font-mono text-xs leading-6">{regexResult.replaced}</pre>
              </div>
            )}
          </div>
        ) : (
          <div className={`space-y-4 rounded-lg border p-4 ${theme.card} ${theme.border}`}>
            <div className="flex flex-wrap gap-1.5">
              {CRON_PRESETS.map((p) => (
                <button
                  key={p.expr}
                  type="button"
                  onClick={() => setCron(p.expr)}
                  className={`ui-control rounded-md border px-2.5 py-1 text-xs font-semibold ${theme.bg} ${theme.text}`}
                >
                  {isFa ? p.fa : p.en}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                dir="ltr"
                value={cron}
                onChange={(e) => setCron(e.target.value)}
                className="h-11 flex-1 rounded-md px-3 font-mono text-base font-bold tracking-widest"
              />
              <button
                type="button"
                onClick={() => copyText(cron)}
                className={`inline-flex h-11 items-center gap-1.5 rounded-md px-4 text-xs font-bold ${theme.primary}`}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? (isFa ? "کپی شد" : "Copied") : isFa ? "کپی" : "Copy"}
              </button>
            </div>

            <div className={`rounded-md border p-3.5 text-sm font-semibold ${theme.secondary} ${theme.border} ${theme.text}`}>
              {explainCron(cron, isFa)}
            </div>

            {nextCronRuns.length > 0 && (
              <div className={`rounded-md border p-3.5 ${theme.bg} ${theme.border}`}>
                <div className={`mb-2 text-xs font-bold ${theme.textMuted}`}>
                  {isFa ? "۵ اجرای بعدی" : "Next 5 scheduled runs"}
                </div>
                <ul dir="ltr" className="space-y-1 font-mono text-xs">
                  {nextCronRuns.map((d, idx) => (
                    <li key={idx} className="flex items-center justify-between">
                      <span>{d.toLocaleString(isFa ? "fa-IR" : "en-US")}</span>
                      <span className={theme.textMuted}>{d.toISOString().replace("T", " ").slice(0, 16)} UTC</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
