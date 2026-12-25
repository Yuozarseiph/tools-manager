"use client";

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "@/components/common/LocalizedLink";
import {
  Clock,
  Download,
  HelpCircle,
  Pin,
  PinOff,
  Trash2,
  Upload,
  X,
} from "@/components/icons";
import PanelDropdown from "@/components/ui/PanelDropdown";
import { TOOLS } from "@/config/tools";
import { toolsContent } from "@/content/tools.content";
import { getCatBg, getCatColor } from "@/lib/utils/category-colors";
import { clearRecentTools, getRecentToolIds, RECENT_TOOLS_EVENT } from "@/lib/utils/recent-tools";
import { getUiPrefs, UI_PREFS_EVENT } from "@/lib/utils/ui-prefs";

import HelpModal from "./HelpModal";
import { PinnedLayoutMode, ToolWithText } from "./types";

const toolsById = new Map(TOOLS.map((t) => [t.id, t]));
type QuickTab = "pinned" | "recent";
type QuickSort = "default" | "name" | "category";

interface PinnedSectionProps {
  pinnedTools: ToolWithText[];
  onRemove: (id: string, e: React.MouseEvent) => void;
  onExport: () => void;
  onImport: () => void;
  layout: PinnedLayoutMode;
  theme: any;
  uiText: any;
  locale: string;
  layoutControls?: ReactNode;
}

const getContainerClass = (layout: PinnedLayoutMode): string => {
  switch (layout) {
    case "horizontal-scroll":
      return "flex overflow-x-auto scrollbar-hide gap-2 py-0.5";
    case "grid-small":
      return "grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2";
    case "grid-medium":
      return "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2";
    case "grid-large":
      return "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5";
    case "minimal":
      return "flex flex-wrap gap-1.5";
    default:
      return "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2";
  }
};

const PinnedCard = memo(function PinnedCard({
  tool,
  onRemove,
  theme,
  layout,
  locale,
  deleteMode,
}: {
  tool: ToolWithText;
  onRemove: (id: string, e: React.MouseEvent) => void;
  theme: any;
  layout: PinnedLayoutMode;
  locale: string;
  deleteMode: boolean;
}) {
  const horizontal = layout === "horizontal-scroll";
  const minimal = layout === "minimal";
  const small = layout === "grid-small";
  const large = layout === "grid-large";
  const disabledClass =
    tool.status === "coming-soon" ? "pointer-events-none opacity-50 grayscale" : "";
  const catColor = getCatColor(tool.category);
  const catBg = getCatBg(tool.category);

  return (
    <div
      data-flip-id={tool.id}
      style={{ "--card-accent": catColor } as React.CSSProperties}
      className={`tool-card pinned-card-enter group relative rounded-lg border ${theme.bg} ${theme.border} ${
        horizontal ? "min-w-[168px] max-w-[220px] shrink-0" : ""
      }`}
    >
      <Link
        href={tool.href}
        className={`flex h-full rounded-lg focus-visible:outline-none ${
          minimal
            ? "h-8 items-center gap-1.5 px-2.5"
            : large
              ? "flex-col justify-center gap-1.5 p-3"
              : small
                ? "min-h-[40px] items-center gap-2 px-2.5 py-1.5"
                : "min-h-[46px] items-center gap-2.5 px-3 py-2"
        } ${deleteMode ? "pe-7" : ""} ${disabledClass}`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {minimal ? (
            <tool.Icon className="h-3.5 w-3.5 shrink-0" style={{ color: catColor }} aria-hidden="true" />
          ) : (
            <div
              className={`flex shrink-0 items-center justify-center rounded-md transition-transform duration-150 group-hover:scale-105 ${
                small ? "h-6.5 w-6.5" : "h-7.5 w-7.5"
              }`}
              style={{ backgroundColor: catBg }}
            >
              <tool.Icon
                className={small ? "h-3.5 w-3.5" : "h-4 w-4"}
                style={{ color: catColor }}
                aria-hidden="true"
              />
            </div>
          )}

          <span
            className={`tool-card-title min-w-0 flex-1 truncate font-bold transition-colors ${theme.text} ${
              minimal || small ? "text-xs" : "text-[13px]"
            }`}
          >
            {tool.title}
          </span>
        </div>

        {large && tool.description && (
          <p className={`line-clamp-1 text-[11.5px] leading-5 ${theme.textMuted}`}>
            {tool.description}
          </p>
        )}
      </Link>

      {deleteMode && (
        <button
          type="button"
          onClick={(event) => onRemove(tool.id, event)}
          className="pinned-remove-btn absolute end-1.5 top-1.5 z-20 flex h-5 w-5 items-center justify-center rounded border border-white/20 bg-red-500 text-white transition-transform hover:scale-105 hover:bg-red-600 focus-visible:outline-none"
          aria-label={
            locale === "fa"
              ? `حذف ${tool.title} از پین‌ها`
              : `Remove ${tool.title} from pins`
          }
        >
          <X size={11} strokeWidth={2.5} aria-hidden="true" />
        </button>
      )}
    </div>
  );
});

PinnedCard.displayName = "PinnedCard";

export const PinnedSection = memo(function PinnedSection({
  pinnedTools,
  onRemove,
  onExport,
  onImport,
  layout,
  theme,
  uiText,
  locale,
  layoutControls,
}: PinnedSectionProps) {
  const [deleteMode, setDeleteMode] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [tab, setTab] = useState<QuickTab>("pinned");
  const [quickSort, setQuickSort] = useState<QuickSort>("default");
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [showRecent, setShowRecent] = useState(true);
  const gridRef = useRef<HTMLDivElement>(null);
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());

  const isFa = locale === "fa";

  useEffect(() => {
    const sync = () => {
      setRecentIds(getRecentToolIds());
      setShowRecent(getUiPrefs().showRecent);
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

  const recentTools = useMemo<ToolWithText[]>(() => {
    if (!showRecent) return [];
    const loc = locale === "fa" ? "fa" : "en";
    const items = toolsContent[loc].items as Record<string, { title: string; description?: string; badge?: string }>;
    const out: ToolWithText[] = [];
    for (const id of recentIds) {
      const base = toolsById.get(id);
      if (!base) continue;
      out.push({
        ...base,
        title: items[id]?.title ?? id,
        description: items[id]?.description ?? "",
        badge: items[id]?.badge,
      });
    }
    return out;
  }, [recentIds, showRecent, locale]);

  // Keep Pinned as default; fall back to Recent if Pinned is empty
  const effectiveTab: QuickTab =
    tab === "recent" && showRecent
      ? "recent"
      : pinnedTools.length > 0
        ? "pinned"
        : recentTools.length > 0
          ? "recent"
          : "pinned";

  const activeList = useMemo(() => {
    const source = effectiveTab === "pinned" ? pinnedTools : recentTools;
    if (quickSort === "default") return source;
    const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    return [...source].sort((a, b) =>
      quickSort === "category"
        ? a.category.localeCompare(b.category) || collator.compare(a.title, b.title)
        : collator.compare(a.title, b.title),
    );
  }, [effectiveTab, pinnedTools, recentTools, quickSort, locale]);

  // Smooth FLIP layout animation when cards are added, removed, sorted, or reflowed
  useLayoutEffect(() => {
    const container = gridRef.current;
    if (!container) return;
    const reduce =
      document.documentElement.getAttribute("data-reduce-motion") === "true" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nextRects = new Map<string, DOMRect>();
    const nodes = container.querySelectorAll<HTMLElement>("[data-flip-id]");
    nodes.forEach((el) => {
      const id = el.dataset.flipId;
      if (!id) return;
      const rect = el.getBoundingClientRect();
      nextRects.set(id, rect);
      if (reduce) return;
      const prev = prevRectsRef.current.get(id);
      if (!prev) return;
      const dx = prev.left - rect.left;
      const dy = prev.top - rect.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        el.animate(
          [
            { transform: `translate(${dx}px, ${dy}px)` },
            { transform: "translate(0, 0)" },
          ],
          { duration: 240, easing: "cubic-bezier(0.2, 0, 0, 1)" },
        );
      }
    });
    prevRectsRef.current = nextRects;
  }, [activeList, layout, effectiveTab]);

  if (pinnedTools.length === 0 && recentTools.length === 0) {
    return (
      <>
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2 ${theme.card} ${theme.border}`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${theme.secondary}`}
            >
              <PinOff size={14} className={theme.accent} aria-hidden="true" />
            </div>
            <span className={`text-xs font-bold ${theme.text}`}>
              {uiText.noPinned}
            </span>
            <span className={`hidden md:inline text-xs ${theme.textMuted}`}>
              ·{" "}
              {isFa
                ? "ابزارهای پرکاربرد را پین کن تا سریع‌تر به آن‌ها برسی."
                : "Pin frequently used tools for quicker access."}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <IconButton
              label={isFa ? "راهنمای پین‌ها" : "Pinned tools help"}
              onClick={() => setShowHelp(true)}
              icon={HelpCircle}
              theme={theme}
            />
            <IconButton
              label={uiText.importTitle}
              onClick={onImport}
              icon={Download}
              theme={theme}
            />
          </div>
        </div>

        <HelpModal
          isOpen={showHelp}
          onClose={() => setShowHelp(false)}
          theme={theme}
          locale={locale}
          type="pinned"
        />
      </>
    );
  }

  return (
    <>
      <section
        aria-labelledby="pinned-tools-title"
        className={`rounded-lg border p-3 sm:p-3.5 ${theme.card} ${theme.border}`}
      >
        <div className={`mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 ${theme.border}`}>
          <div role="tablist" className="flex items-center gap-1.5">
            <button
              id="pinned-tools-title"
              type="button"
              role="tab"
              aria-selected={effectiveTab === "pinned"}
              onClick={() => setTab("pinned")}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-extrabold transition-colors ${
                effectiveTab === "pinned"
                  ? `${theme.secondary} border-[var(--app-accent)]/40 ${theme.accent}`
                  : `border-transparent ${theme.textMuted} hover:text-[var(--app-text)]`
              }`}
            >
              <Pin size={14} aria-hidden="true" />
              <span>{uiText.pinnedTitle}</span>
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${theme.bg} ${theme.textMuted}`}>
                {pinnedTools.length}
              </span>
            </button>

            {showRecent && (
              <button
                type="button"
                role="tab"
                aria-selected={effectiveTab === "recent"}
                onClick={() => {
                  setTab("recent");
                  setDeleteMode(false);
                }}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-extrabold transition-colors ${
                  effectiveTab === "recent"
                    ? `${theme.secondary} border-[var(--app-accent)]/40 ${theme.accent}`
                    : `border-transparent ${theme.textMuted} hover:text-[var(--app-text)]`
                }`}
              >
                <Clock size={14} aria-hidden="true" />
                <span>{isFa ? "ابزارهای اخیر" : "Recent tools"}</span>
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${theme.bg} ${theme.textMuted}`}>
                  {recentTools.length}
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <PanelDropdown
              label={isFa ? "مرتب‌سازی" : "Sort"}
              value={quickSort}
              onChange={(v) => setQuickSort(v as QuickSort)}
              options={[
                { value: "default", label: isFa ? "پیش‌فرض" : "Default" },
                { value: "name", label: isFa ? "نام (الف-ی)" : "Name (A–Z)" },
                { value: "category", label: isFa ? "دسته‌بندی" : "Category" },
              ]}
              className="h-8 min-w-[115px] text-xs"
            />
            {layoutControls}

            {effectiveTab === "pinned" ? (
              <>
                <IconButton
                  label={isFa ? "راهنما" : "Help"}
                  onClick={() => setShowHelp(true)}
                  icon={HelpCircle}
                  theme={theme}
                />
                <IconButton
                  label={isFa ? "حالت حذف" : "Delete mode"}
                  onClick={() => setDeleteMode((value) => !value)}
                  icon={Trash2}
                  theme={theme}
                  active={deleteMode}
                  danger
                />
                <IconButton
                  label={uiText.exportTitle}
                  onClick={onExport}
                  icon={Upload}
                  theme={theme}
                />
                <IconButton
                  label={uiText.importTitle}
                  onClick={onImport}
                  icon={Download}
                  theme={theme}
                />
              </>
            ) : (
              recentTools.length > 0 && (
                <button
                  type="button"
                  onClick={clearRecentTools}
                  className={`ui-control inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold ${theme.bg} ${theme.textMuted} hover:text-[var(--app-error-text)]`}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  <span>{isFa ? "پاک کردن" : "Clear"}</span>
                </button>
              )
            )}
          </div>
        </div>

        {activeList.length > 0 ? (
          <div ref={gridRef} className={getContainerClass(layout)}>
            {activeList.map((tool) => (
              <PinnedCard
                key={tool.id}
                tool={tool}
                onRemove={onRemove}
                theme={theme}
                layout={layout}
                locale={locale}
                deleteMode={effectiveTab === "pinned" && deleteMode}
              />
            ))}
          </div>
        ) : (
          <p className={`py-2 text-xs font-semibold ${theme.textMuted}`}>
            {effectiveTab === "pinned"
              ? uiText.noPinned
              : isFa
                ? "هنوز ابزاری باز نشده است."
                : "No recent tools yet."}
          </p>
        )}
      </section>

      <HelpModal
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
        theme={theme}
        locale={locale}
        type="pinned"
      />
    </>
  );
});

PinnedSection.displayName = "PinnedSection";

function IconButton({
  label,
  onClick,
  icon: Icon,
  theme,
  active = false,
  danger = false,
}: {
  label: string;
  onClick: () => void;
  icon: any;
  theme: any;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active || undefined}
      className={`ui-control flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
        active && danger
          ? "border-red-500 bg-red-500 text-white"
          : `${theme.card} ${theme.textMuted}`
      }`}
    >
      <Icon size={15} aria-hidden="true" />
    </button>
  );
}
