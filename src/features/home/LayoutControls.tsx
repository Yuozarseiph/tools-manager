"use client";
import { usePanelPresence } from "@/hooks/usePanelPresence";


import { memo, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useViewportMenu } from "@/hooks/useViewportMenu";
import {
  AlignJustify,
  Check,
  ChevronDown,
  Columns3,
  Columns4,
  GripHorizontal,
  Minimize2,
  X,
} from "lucide-react";

import type { PinnedLayoutMode } from "./types";

interface LayoutControlsProps {
  mobile: boolean;
  pinnedLayout: PinnedLayoutMode;
  onPinnedLayoutChange: (layout: PinnedLayoutMode) => void;
  theme: any;
  locale: string;
}

type LocaleType = "fa" | "en";

const pinnedOptions = [
  { value: "horizontal-scroll" as PinnedLayoutMode, icon: GripHorizontal, label: { fa: "اسکرول افقی", en: "Horizontal scroll" } },
  { value: "grid-small" as PinnedLayoutMode, icon: Minimize2, label: { fa: "نمایش ریز", en: "Small grid" } },
  { value: "grid-medium" as PinnedLayoutMode, icon: Columns3, label: { fa: "نمایش متوسط", en: "Medium grid" } },
  { value: "grid-large" as PinnedLayoutMode, icon: Columns4, label: { fa: "نمایش درشت", en: "Large grid" } },
  { value: "minimal" as PinnedLayoutMode, icon: AlignJustify, label: { fa: "فوق فشرده", en: "Ultra compact" } },
];

function MobileSheet({
  open,
  onClose,
  title,
  options,
  value,
  onChange,
  theme,
  locale,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  options: any[];
  value: string;
  onChange: (value: any) => void;
  theme: any;
  locale: LocaleType;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const presence = usePanelPresence(open, "modal");
  if (!mounted || !presence.present) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end bg-black/45"
      role="dialog"
      {...presence.attributes}
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        className="absolute inset-0"
        aria-label={locale === "fa" ? "بستن" : "Close"}
        onClick={onClose}
      />

      <div
        className={`relative w-full rounded-t-[28px] border-t p-3 shadow-2xl bg-[var(--app-menu)] ${theme.border}`}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-current opacity-15" />

        <div className="mb-2 flex items-center justify-between px-2">
          <h3 className={`text-base font-black ${theme.text}`}>{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className={`flex h-10 w-10 items-center justify-center rounded-full ${theme.secondary} ${theme.text}`}
            aria-label={locale === "fa" ? "بستن" : "Close"}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div
          className="grid gap-1"
          style={{
            paddingBottom: "calc(0.5rem + env(safe-area-inset-bottom, 0px))",
          }}
        >
          {options.map((option) => {
            const Icon = option.icon;
            const active = option.value === value;

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onChange(option.value);
                  onClose();
                }}
                className={`flex min-h-13 items-center gap-3 rounded-[16px] px-3.5 text-sm font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--app-ring)] ${
                  active
                    ? `${theme.secondary} ${theme.accent}`
                    : `${theme.text} hover:bg-black/5 dark:hover:bg-white/5`
                }`}
              >
                <Icon size={17} aria-hidden="true" />
                <span className="flex-1 text-start">{option.label[locale]}</span>
                {active && <Check size={15} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export const LayoutControls = memo(function LayoutControls({
  mobile,
  pinnedLayout,
  onPinnedLayoutChange,
  theme,
  locale,
}: LayoutControlsProps) {
  const localeKey = locale as LocaleType;
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mobile) return;

    const outside = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setPinnedOpen(false);
      }
    };

    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [mobile]);

  const selectedPinned = pinnedOptions.find((item) => item.value === pinnedLayout) ?? pinnedOptions[2];

  return (
    <div ref={rootRef}>
      <div className="hidden items-center gap-2 sm:flex">
        <Dropdown
          label={localeKey === "fa" ? "نمایش پین‌ها" : "Pinned view"}
          selected={selectedPinned}
          options={pinnedOptions}
          value={pinnedLayout}
          open={pinnedOpen}
          onToggle={() => setPinnedOpen((value) => !value)}
          onChange={(value: PinnedLayoutMode) => {
            onPinnedLayoutChange(value);
            setPinnedOpen(false);
          }}
          theme={theme}
          locale={localeKey}
        />
      </div>

      <div className="sm:hidden">
        <MobileTrigger
          label={localeKey === "fa" ? "پین‌ها" : "Pinned"}
          value={selectedPinned.label[localeKey]}
          icon={selectedPinned.icon}
          onClick={() => setPinnedOpen(true)}
          theme={theme}
        />
      </div>

      {mobile && (
        <MobileSheet
            open={pinnedOpen}
            onClose={() => setPinnedOpen(false)}
            title={localeKey === "fa" ? "چیدمان پین‌ها" : "Pinned layout"}
            options={pinnedOptions}
            value={pinnedLayout}
            onChange={onPinnedLayoutChange}
            theme={theme}
            locale={localeKey}
        />
      )}
    </div>
  );
});

LayoutControls.displayName = "LayoutControls";

function Dropdown({
  label,
  selected,
  options,
  value,
  open,
  onToggle,
  onChange,
  theme,
  locale,
}: any) {
  const Icon = selected.icon;
  const presence = usePanelPresence(open);
  const panelRef = useViewportMenu(presence.present);

  return (
    <div className="relative" onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        onToggle();
        event.currentTarget.querySelector("button")?.focus();
      }
    }}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`ui-control flex min-h-12 items-center gap-2 rounded-lg border px-3.5 text-sm font-semibold ${theme.card} ${theme.text}`}
      >
        <Icon size={16} className={theme.accent} aria-hidden="true" />
        <span>{label}</span>
        <ChevronDown
          size={14}
          className={`${theme.textMuted} ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {presence.present && (
        <div
          role="menu"
          {...presence.attributes}
          ref={panelRef}
          className={`absolute end-0 top-full z-50 mt-2 w-52 max-w-[calc(100vw-2rem)] rounded-[20px] border p-2 shadow-xl bg-[var(--app-menu)] ${theme.border}`}
        >
          {options.map((option: any) => {
            const OptionIcon = option.icon;
            const active = value === option.value;

            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => onChange(option.value)}
                className={`flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-ring)] ${
                  active
                    ? `${theme.secondary} ${theme.accent}`
                    : `${theme.text} hover:bg-black/5 dark:hover:bg-white/5`
                }`}
              >
                <OptionIcon size={16} aria-hidden="true" />
                <span className="flex-1 text-start">{option.label[locale]}</span>
                {active && <Check size={14} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MobileTrigger({ label, value, icon: Icon, onClick, theme }: any) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`ui-control flex min-h-12 items-center gap-2 rounded-lg border px-3 text-start ${theme.card}`}
    >
      <Icon size={16} className={theme.accent} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className={`text-xs font-bold ${theme.textMuted}`}>{label}</div>
        <div className={`truncate text-xs font-black ${theme.text}`}>{value}</div>
      </div>
      <ChevronDown size={13} className={theme.textMuted} aria-hidden="true" />
    </button>
  );
}
