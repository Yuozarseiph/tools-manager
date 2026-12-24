"use client";

import { memo, useState } from "react";
import type { ReactNode } from "react";
import Link from "@/components/common/LocalizedLink";
import {
  Download,
  HelpCircle,
  Pin,
  PinOff,
  Trash2,
  Upload,
  X,
} from "@/components/icons";

import HelpModal from "./HelpModal";
import { PinnedLayoutMode, ToolWithText } from "./types";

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

  return (
    <div
      className={`group relative rounded-lg border transition-colors hover:border-[var(--app-accent)] ${theme.bg} ${theme.border} ${
        horizontal ? "min-w-[168px] max-w-[220px] shrink-0" : ""
      }`}
    >
      <Link
        href={tool.href}
        className={`flex h-full rounded-lg transition-colors hover:bg-[var(--app-secondary-bg)] focus-visible:outline-none ${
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
            <tool.Icon className={`h-3.5 w-3.5 shrink-0 ${theme.accent}`} aria-hidden="true" />
          ) : (
            <div
              className={`flex shrink-0 items-center justify-center rounded-md ${theme.secondary} ${
                small ? "h-6.5 w-6.5" : "h-7.5 w-7.5"
              }`}
            >
              <tool.Icon
                className={`${small ? "h-3.5 w-3.5" : "h-4 w-4"} ${theme.accent}`}
                aria-hidden="true"
              />
            </div>
          )}

          <span
            className={`min-w-0 flex-1 truncate font-bold transition-colors group-hover:text-[var(--app-accent)] ${theme.text} ${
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
          className="pinned-remove-btn absolute -end-1.5 -top-1.5 z-10 flex items-center justify-center rounded border border-white/20 bg-red-500 text-white transition-transform hover:scale-105 hover:bg-red-600 focus-visible:outline-none"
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

  const isFa = locale === "fa";

  if (pinnedTools.length === 0) {
    return (
      <>
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 ${theme.card} ${theme.border}`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${theme.secondary}`}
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
        className={`rounded-xl border p-3 sm:p-3.5 ${theme.card} ${theme.border}`}
      >
        <div className={`mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 ${theme.border}`}>
          <div className="flex items-center gap-2">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-md ${theme.secondary}`}
            >
              <Pin size={14} className={theme.accent} aria-hidden="true" />
            </div>
            <h2
              id="pinned-tools-title"
              className={`text-xs font-extrabold sm:text-[13px] ${theme.text}`}
            >
              {uiText.pinnedTitle}
            </h2>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${theme.secondary} ${theme.accent}`}
            >
              {pinnedTools.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {layoutControls}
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
          </div>
        </div>

        <div className={getContainerClass(layout)}>
          {pinnedTools.map((tool) => (
            <PinnedCard
              key={tool.id}
              tool={tool}
              onRemove={onRemove}
              theme={theme}
              layout={layout}
              locale={locale}
              deleteMode={deleteMode}
            />
          ))}
        </div>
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
