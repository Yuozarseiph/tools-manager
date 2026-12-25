"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock, Trash2 } from "@/components/icons";

import Link from "@/components/common/LocalizedLink";
import { TOOLS } from "@/config/tools";
import { toolsContent } from "@/content/tools.content";
import { useThemeColors } from "@/hooks/useThemeColors";
import {
  RECENT_TOOLS_EVENT,
  clearRecentTools,
  getRecentToolIds,
} from "@/lib/utils/recent-tools";
import { getUiPrefs, UI_PREFS_EVENT } from "@/lib/utils/ui-prefs";
import { useLanguage } from "@/providers/LanguageContext";

const toolsById = new Map(TOOLS.map((tool) => [tool.id, tool]));

export default function RecentSection() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const isFa = locale === "fa";

  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const sync = () => {
      setRecentIds(getRecentToolIds());
      setVisible(getUiPrefs().showRecent);
    };
    sync();
    window.addEventListener(RECENT_TOOLS_EVENT, sync);
    window.addEventListener(UI_PREFS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(RECENT_TOOLS_EVENT, sync);
      window.removeEventListener(UI_PREFS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const recentTools = useMemo(() => {
    const items = toolsContent[locale].items as Record<string, { title: string }>;
    return recentIds
      .map((id) => {
        const tool = toolsById.get(id);
        if (!tool) return null;
        return {
          ...tool,
          title: items[id]?.title ?? id,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [recentIds, locale]);

  if (!visible || recentTools.length === 0) return null;

  return (
    <section
      aria-labelledby="recent-tools-title"
      className={`rounded-xl border p-3 sm:p-3.5 ${theme.card} ${theme.border}`}
    >
      <div
        className={`mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 ${theme.border}`}
      >
        <div className="flex items-center gap-2">
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-md ${theme.secondary}`}
          >
            <Clock size={14} className={theme.accent} aria-hidden="true" />
          </div>
          <h2
            id="recent-tools-title"
            className={`text-xs font-extrabold sm:text-[13px] ${theme.text}`}
          >
            {isFa ? "ابزارهای اخیر" : "Recent tools"}
          </h2>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${theme.secondary} ${theme.accent}`}
          >
            {recentTools.length}
          </span>
        </div>

        <button
          type="button"
          onClick={clearRecentTools}
          className={`ui-control inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors ${theme.card} ${theme.textMuted} hover:text-[var(--app-error-text)]`}
        >
          <Trash2 size={13} aria-hidden="true" />
          <span>{isFa ? "پاک کردن" : "Clear"}</span>
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto scrollbar-hide pb-0.5 sm:grid sm:grid-cols-3 sm:gap-2 sm:overflow-visible md:grid-cols-4 lg:grid-cols-5">
        {recentTools.map((tool) => (
          <Link
            key={tool.id}
            href={tool.href}
            className={`group flex h-9 shrink-0 items-center gap-2 rounded-lg border px-2.5 transition-colors hover:border-[var(--app-accent)] hover:bg-[var(--app-secondary-bg)] focus-visible:outline-none sm:min-h-[42px] sm:px-3 ${theme.bg} ${theme.border}`}
          >
            <div
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md sm:h-7 sm:w-7 ${theme.secondary}`}
            >
              <tool.Icon size={14} className={theme.accent} aria-hidden="true" />
            </div>
            <span
              className={`max-w-[140px] truncate text-xs font-bold transition-colors group-hover:text-[var(--app-accent)] sm:max-w-none sm:flex-1 sm:text-[13px] ${theme.text}`}
            >
              {tool.title}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
