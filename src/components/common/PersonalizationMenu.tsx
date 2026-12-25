"use client";

import { useEffect, useRef, useState } from "react";
import { Settings } from "@/components/icons";
import ToggleSwitch from "@/components/ui/ToggleSwitch";
import { usePanelPresence } from "@/hooks/usePanelPresence";
import { useThemeColors } from "@/hooks/useThemeColors";
import {
  applyReduceMotionAttr,
  DEFAULT_UI_PREFS,
  getUiPrefs,
  resetUiPrefs,
  UI_PREFS_EVENT,
  UiPrefs,
  updateUiPrefs,
} from "@/lib/utils/ui-prefs";
import { useLanguage } from "@/providers/LanguageContext";

export default function PersonalizationMenu() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const isFa = locale === "fa";

  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<UiPrefs>(DEFAULT_UI_PREFS);
  const containerRef = useRef<HTMLDivElement>(null);
  const panelPresence = usePanelPresence(open, "popover");

  useEffect(() => {
    const sync = () => {
      const next = getUiPrefs();
      setPrefs(next);
      applyReduceMotionAttr(next.reduceMotion);
    };
    sync();
    window.addEventListener(UI_PREFS_EVENT, sync);
    return () => window.removeEventListener(UI_PREFS_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const setPref = <K extends keyof UiPrefs>(key: K, value: UiPrefs[K]) => {
    setPrefs(updateUiPrefs({ [key]: value }));
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={isFa ? "تنظیمات شخصی‌سازی" : "Personalization settings"}
        title={isFa ? "شخصی‌سازی" : "Personalize"}
        className={`header-action ui-control flex items-center justify-center rounded-lg border transition-colors ${theme.text}`}
      >
        <Settings size={15} aria-hidden="true" />
      </button>

      {panelPresence.present && (
        <div
          role="dialog"
          {...panelPresence.attributes}
          aria-label={isFa ? "تنظیمات شخصی‌سازی" : "Personalization settings"}
          className={`absolute top-full z-50 mt-2 w-68 rounded-lg border p-3 shadow-xl bg-[var(--app-menu)] ${
            isFa ? "left-0" : "right-0"
          } ${theme.border}`}
        >
          <div className={`mb-2.5 flex items-center justify-between border-b pb-2 ${theme.border}`}>
            <span className={`text-xs font-extrabold ${theme.text}`}>
              {isFa ? "شخصی‌سازی ظاهر" : "Personalization"}
            </span>
            <button
              type="button"
              onClick={() => setPrefs(resetUiPrefs())}
              className="text-[11px] font-bold text-[var(--app-accent)] hover:underline"
            >
              {isFa ? "پیش‌فرض" : "Reset"}
            </button>
          </div>

          <div className="space-y-3 text-xs font-semibold">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className={theme.text}>{isFa ? "افکت‌های فصلی" : "Seasonal effects"}</div>
                <div className={`text-[10.5px] font-normal ${theme.textMuted}`}>
                  {isFa ? "گلبرگ‌ها و چمن بهاری" : "Spring petals & grass"}
                </div>
              </div>
              <ToggleSwitch
                checked={prefs.seasonalEffects}
                onChange={(v) => setPref("seasonalEffects", v)}
                label=""
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <div className={theme.text}>{isFa ? "کاهش انیمیشن‌ها" : "Reduce motion"}</div>
                <div className={`text-[10.5px] font-normal ${theme.textMuted}`}>
                  {isFa ? "سبک‌تر برای دستگاه‌های ضعیف" : "Faster, minimal animations"}
                </div>
              </div>
              <ToggleSwitch
                checked={prefs.reduceMotion}
                onChange={(v) => setPref("reduceMotion", v)}
                label=""
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <div className={theme.text}>{isFa ? "باکس رها کردن فایل" : "File dropzone"}</div>
                <div className={`text-[10.5px] font-normal ${theme.textMuted}`}>
                  {isFa ? "نمایش در بالای صفحه اصلی" : "Show in homepage hero"}
                </div>
              </div>
              <ToggleSwitch
                checked={prefs.showDropzone}
                onChange={(v) => setPref("showDropzone", v)}
                label=""
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <div className={theme.text}>{isFa ? "ابزارهای اخیر" : "Recent tools"}</div>
                <div className={`text-[10.5px] font-normal ${theme.textMuted}`}>
                  {isFa ? "نمایش در صفحه اصلی" : "Show on homepage"}
                </div>
              </div>
              <ToggleSwitch
                checked={prefs.showRecent}
                onChange={(v) => setPref("showRecent", v)}
                label=""
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
