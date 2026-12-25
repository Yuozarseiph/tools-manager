"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Clock, Pin, Search, X } from "@/components/icons";

import { TOOLS } from "@/config/tools";
import { toolsContent } from "@/content/tools.content";
import { useThemeColors } from "@/hooks/useThemeColors";
import { usePanelPresence } from "@/hooks/usePanelPresence";
import { localizedPath, stripLocale } from "@/lib/i18n/localized-path";
import {
  COMMAND_PALETTE_EVENT,
  RECENT_TOOLS_EVENT,
  consumePendingHandoff,
  getPinnedToolIds,
  getRecentToolIds,
  getToolIdFromPath,
  recordRecentTool,
} from "@/lib/utils/recent-tools";
import { buildToolSearchIndex, searchToolIds } from "@/lib/utils/tool-search";
import { useLanguage } from "@/providers/LanguageContext";

const activeTools = TOOLS.filter((tool) => tool.status === "active");
const ACTIVE_TOOL_SEARCH_INDEX = buildToolSearchIndex(activeTools);

export default function CommandPalette() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const router = useRouter();
  const rawPathname = usePathname();
  const pathname = stripLocale(rawPathname);

  const [open, setOpen] = useState(false);
  const presence = usePanelPresence(open, "modal");
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const isFa = locale === "fa";

  // Automatically track visited tools and deliver any pending Universal Drop handoff.
  useEffect(() => {
    const toolId = getToolIdFromPath(pathname);
    if (!toolId) return;
    setRecentIds(recordRecentTool(toolId));

    const handoff = consumePendingHandoff(toolId);
    if (!handoff) return;

    let cancelled = false;
    let attempts = 0;
    const maxAttempts = 25;

    const injectTextarea = (textarea: HTMLTextAreaElement, value: string) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
      setter?.call(textarea, value);
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      textarea.focus();
    };

    const isTextLikeFile = (file: File) => {
      if (file.size > 2 * 1024 * 1024) return false;
      if (file.type.startsWith("text/") || file.type === "application/json" || file.type === "application/xml") return true;
      return /\.(txt|md|markdown|json|html|htm|css|scss|js|jsx|ts|tsx|py|sql|xml|yaml|yml|csv|tsv|php|java|c|cpp|h|rs|go|sh|toml)$/i.test(file.name);
    };

    const tryDeliver = async () => {
      if (cancelled) return;
      const root = document.getElementById("main-content") ?? document.body;

      if (handoff.files && handoff.files.length > 0) {
        const input = root.querySelector<HTMLInputElement>('input[type="file"]:not([disabled])');
        if (input) {
          const dt = new DataTransfer();
          const toDeliver = input.multiple ? handoff.files : [handoff.files[0]];
          toDeliver.forEach((file) => dt.items.add(file));
          input.files = dt.files;
          input.dispatchEvent(new Event("change", { bubbles: true }));
          return;
        }
        // Fallback for text-only tools (markdown-preview, code-visualizer, word-counter, text-to-pdf, etc.)
        const firstFile = handoff.files[0];
        if (attempts >= 4 && firstFile && isTextLikeFile(firstFile)) {
          const textarea = root.querySelector<HTMLTextAreaElement>("textarea:not([disabled]):not([readonly])");
          if (textarea) {
            const text = await firstFile.text();
            if (!cancelled) injectTextarea(textarea, text);
            return;
          }
        }
      } else if (handoff.text) {
        const textarea = root.querySelector<HTMLTextAreaElement>("textarea:not([disabled]):not([readonly])");
        if (textarea) {
          injectTextarea(textarea, handoff.text);
          return;
        }
      }

      attempts += 1;
      if (attempts < maxAttempts) {
        window.setTimeout(tryDeliver, 100);
      }
    };

    const timer = window.setTimeout(tryDeliver, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pathname]);

  // Listen for Ctrl+K / Cmd+K and external open events.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      } else if (event.key === "Escape") {
        setOpen(false);
      }
    };

    const onOpenEvent = () => setOpen(true);
    const onRecentUpdate = () => setRecentIds(getRecentToolIds());

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(COMMAND_PALETTE_EVENT, onOpenEvent);
    window.addEventListener(RECENT_TOOLS_EVENT, onRecentUpdate);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(COMMAND_PALETTE_EVENT, onOpenEvent);
      window.removeEventListener(RECENT_TOOLS_EVENT, onRecentUpdate);
    };
  }, []);

  // Refresh recent/pinned and focus input when opened.
  useEffect(() => {
    if (!open) return;
    setRecentIds(getRecentToolIds());
    setPinnedIds(getPinnedToolIds());
    setQuery("");
    setActiveIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [open]);

  const itemsMap = useMemo(() => {
    const faItems = toolsContent.fa.items as Record<string, { title: string; description: string }>;
    const enItems = toolsContent.en.items as Record<string, { title: string; description: string }>;
    const faCats = toolsContent.fa.categories as Record<string, string>;
    const enCats = toolsContent.en.categories as Record<string, string>;

    return activeTools.map((tool) => {
      const current = locale === "fa" ? faItems[tool.id] : enItems[tool.id];
      const fallback = enItems[tool.id] ?? faItems[tool.id];
      const title = current?.title ?? fallback?.title ?? tool.id;
      const description = current?.description ?? fallback?.description ?? "";
      const categoryLabel =
        (locale === "fa" ? faCats[tool.category] : enCats[tool.category]) ?? tool.category;

      const haystack = [
        tool.id,
        tool.category,
        faItems[tool.id]?.title ?? "",
        enItems[tool.id]?.title ?? "",
        faItems[tool.id]?.description ?? "",
        enItems[tool.id]?.description ?? "",
        faCats[tool.category] ?? "",
        enCats[tool.category] ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return { ...tool, title, description, categoryLabel, haystack };
    });
  }, [locale]);

  const results = useMemo(() => {
    const byId = new Map(itemsMap.map((item) => [item.id, item]));
    const q = query.trim();
    if (q) {
      return searchToolIds(ACTIVE_TOOL_SEARCH_INDEX, q)
        .slice(0, 14)
        .map((id) => byId.get(id))
        .filter((item): item is NonNullable<typeof item> => item !== undefined);
    }

    const ordered: typeof itemsMap = [];
    const seen = new Set<string>();

    for (const id of [...recentIds, ...pinnedIds]) {
      const match = byId.get(id);
      if (match && !seen.has(id)) {
        seen.add(id);
        ordered.push(match);
      }
    }

    for (const item of itemsMap) {
      if (ordered.length >= 12) break;
      if (!seen.has(item.id)) {
        seen.add(item.id);
        ordered.push(item);
      }
    }
    return ordered;
  }, [itemsMap, query, recentIds, pinnedIds]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const recentSet = useMemo(() => new Set(recentIds), [recentIds]);
  const pinnedSet = useMemo(() => new Set(pinnedIds), [pinnedIds]);

  const navigateTo = (href: string, id: string) => {
    recordRecentTool(id);
    setOpen(false);
    router.push(localizedPath(href, locale));
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0));
    } else if (event.key === "Enter" && results[activeIndex]) {
      event.preventDefault();
      navigateTo(results[activeIndex].href, results[activeIndex].id);
    }
  };

  if (!presence.present) return null;

  return (
    <div
      {...presence.attributes}
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/55 px-4 pt-[12vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isFa ? "جستجوی سریع ابزارها" : "Quick tool search"}
      onClick={() => setOpen(false)}
    >
      <div
        {...presence.attributes}
        className={`w-full max-w-xl overflow-hidden rounded-lg border shadow-2xl ${theme.card} ${theme.border}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className={`flex items-center gap-2.5 border-b px-3.5 py-2.5 ${theme.border}`}>
          <Search size={16} className={`shrink-0 ${theme.accent}`} aria-hidden="true" />
          <input
            ref={inputRef}
            data-bare-input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={
              isFa
                ? "جستجوی سریع ابزارها (فارسی یا انگلیسی)..."
                : "Quick search tools (English or Persian)..."
            }
            className={`w-full bg-transparent py-1 text-sm font-medium outline-none placeholder:opacity-60 ${theme.text}`}
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={isFa ? "بستن" : "Close"}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${theme.textMuted} hover:bg-black/5 dark:hover:bg-white/10`}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[55vh] overflow-y-auto p-1.5">
          {!query.trim() && (recentIds.length > 0 || pinnedIds.length > 0) && (
            <div className={`px-2.5 py-1 text-[11px] font-bold ${theme.textMuted}`}>
              {isFa ? "اخیر و پین‌شده‌ها" : "Recent & Pinned"}
            </div>
          )}

          {results.length === 0 ? (
            <div className={`px-4 py-8 text-center text-sm ${theme.textMuted}`}>
              {isFa ? "ابزاری با این عبارت پیدا نشد." : "No matching tools found."}
            </div>
          ) : (
            <ul role="listbox" className="space-y-0.5">
              {results.map((tool, index) => {
                const isSelected = index === activeIndex;
                const isRecent = recentSet.has(tool.id);
                const isPinned = pinnedSet.has(tool.id);

                return (
                  <li key={tool.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => navigateTo(tool.href, tool.id)}
                      className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-start transition-colors ${
                        isSelected ? theme.secondary : "hover:bg-black/5 dark:hover:bg-white/5"
                      }`}
                    >
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${theme.secondary}`}
                      >
                        <tool.Icon size={16} className={theme.accent} aria-hidden="true" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className={`truncate text-[13px] font-bold ${theme.text}`}>
                            {tool.title}
                          </span>
                          <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold leading-none ${theme.secondary} ${theme.textMuted}`}>
                            {tool.categoryLabel}
                          </span>
                        </div>
                        <p className={`mt-0.5 truncate text-xs ${theme.textMuted}`}>
                          {tool.description}
                        </p>
                      </div>

                      <div className={`flex shrink-0 items-center gap-1.5 ${theme.textMuted}`}>
                        {isPinned && <Pin size={13} className={theme.accent} aria-label={isFa ? "پین‌شده" : "Pinned"} />}
                        {isRecent && <Clock size={13} aria-label={isFa ? "اخیر" : "Recent"} />}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer hints */}
        <div className={`flex items-center justify-between border-t px-4 py-2 text-[11px] ${theme.border} ${theme.textMuted}`}>
          <span>{isFa ? "↑↓ انتخاب · Enter باز کردن · Esc بستن" : "↑↓ Navigate · Enter Open · Esc Close"}</span>
          <kbd className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${theme.border}`}>Ctrl+K</kbd>
        </div>
      </div>
    </div>
  );
}
