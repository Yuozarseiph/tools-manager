"use client";

import { useState, useRef, useEffect } from "react";
import { usePanelPresence } from "@/hooks/usePanelPresence";

import { Palette, Check, Moon, Sun, MoonStar } from "@/components/icons";

import { useTheme, ThemeName } from "@/providers/ThemeContext";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useLanguage } from "@/providers/LanguageContext";
import { themeContent } from "@/content/theme.content";

type ThemeOption = {
  id: ThemeName;
  icon: typeof Sun;
  label: {
    fa: string;
    en: string;
  };
};

export default function ThemeSwitcher({ buttonClassName = "h-11 w-11" }: { buttonClassName?: string }) {
  const { changeTheme, themeName } = useTheme();
  const theme = useThemeColors();
  const { locale } = useLanguage();

  //  انتخاب محتوا بر اساس زبان
  const content = themeContent[locale];

  const [isOpen, setIsOpen] = useState(false);
  const presence = usePanelPresence(isOpen);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  //  تعریف گزینه‌ها با لیبل دو زبانه
  const options: ThemeOption[] = [
    {
      id: "royal-blue-light",
      icon: Sun,
      label: {
        fa: themeContent.fa.light,
        en: themeContent.en.light,
      },
    },
    {
      id: "royal-blue-dark",
      icon: Moon,
      label: {
        fa: themeContent.fa.dark,
        en: themeContent.en.dark,
      },
    },
    {
      id: "royal-blue-oled",
      icon: MoonStar,
      label: {
        fa: "اولد (مشکی)",
        en: "OLED (black)",
      },
    },
  ];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [isOpen]);

  // برای تعیین جهت منو (RTL / LTR)
  const isRTL = locale === "fa";
  const ActiveThemeIcon = (options.find((o) => o.id === themeName) ?? options[0]).icon;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* دکمه اصلی */}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className={`
          ${buttonClassName} ui-control rounded-lg p-0 flex items-center justify-center
          border
          duration-150 transition-colors
          cursor-pointer
        `}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={content.switchTitle}
        title={content.switchTitle}
      >
        <ActiveThemeIcon
          size={16}
          className={isOpen ? theme.accent : theme.text}
        />
      </button>

      {/* منوی انتخاب تم */}
      <>
        {presence.present && (
          <div
            {...presence.attributes}
            className={`
              absolute top-full mt-2
              ${isRTL ? "left-0 origin-top-left" : "right-0 origin-top-right"}
              w-[152px] max-w-[calc(100vw-2rem)] rounded-2xl border ${theme.border} bg-[var(--app-menu)]
              shadow-xl shadow-black/15 dark:shadow-black/40
              p-1 z-50 flex flex-col gap-0.5
            `}
            role="menu"
          >
            {options.map((opt) => {
              const Icon = opt.icon;
              const active = themeName === opt.id;
              const label = opt.label[locale];

              return (
                <button
                  key={opt.id}
                  onClick={() => {
                    changeTheme(opt.id);
                    setIsOpen(false);
                    buttonRef.current?.focus();
                  }}
                  role="menuitemradio"
                  aria-checked={active}
                  className={`
                    min-h-[34px] w-full flex items-center gap-2.5 px-2.5 py-1.5
                    rounded-xl text-xs font-semibold
                    transition-colors
                    ${
                      active
                        ? `${theme.secondary} ${theme.accent}`
                        : `${theme.text} hover:bg-black/5 dark:hover:bg-white/5`
                    }
                  `}
                >
                  <Icon
                    size={15}
                    className={active ? theme.accent : theme.textMuted}
                  />
                  <span>{label}</span>

                  {active && (
                    <Check size={13} className={`ms-auto ${theme.accent}`} />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </>
    </div>
  );
}
