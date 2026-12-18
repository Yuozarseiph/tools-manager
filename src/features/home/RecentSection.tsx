"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock, Trash2 } from "lucide-react";

import Link from "@/components/common/LocalizedLink";
import { TOOLS } from "@/config/tools";
import { toolsContent } from "@/content/tools.content";
import { useThemeColors } from "@/hooks/useThemeColors";
import {
  RECENT_TOOLS_EVENT,
  clearRecentTools,
  getRecentToolIds,
} from "@/lib/utils/recent-tools";
import { useLanguage } from "@/providers/LanguageContext";

const toolsById = new Map(TOOLS.map((tool) => [tool.id, tool]));

export default function RecentSection() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const isFa = locale === "fa";

  const [recentIds, setRecentIds] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setRecentIds(getRecentToolIds());
    sync();
    window.addEventListener(RECENT_TOOLS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(RECENT_TOOLS_EVENT, sync);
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

  if (recentTools.length === 0) return null;

  return (
    <section
      aria-labelledby="recent-tools-title"
      className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8"
    >
      <div className={`rounded-[20px] border px-4 py-3.5 sm:px-5 ${theme.card} ${theme.border}`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock size={16} className={theme.accent} aria-hidden="true" />
            <h2 id="recent-tools-title" className={`text-sm font-black ${theme.text}`}>
              {isFa ? "ابزارهای اخیر" : "Recent tools"}
            </h2>
          </div>

          <button
            type="button"
            onClick={clearRecentTools}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition-opacity hover:opacity-80 ${theme.textMuted}`}
          >
            <Trash2 size={13} aria-hidden="true" />
            {isFa ? "پاک کردن" : "Clear"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {recentTools.map((tool) => (
            <Link
              key={tool.id}
              href={tool.href}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-shadow hover:shadow-sm ${theme.secondary} ${theme.border} ${theme.text}`}
            >
              <tool.Icon size={14} className={theme.accent} aria-hidden="true" />
              <span>{tool.title}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
