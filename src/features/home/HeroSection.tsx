"use client";

import { useEffect, useState } from "react";
import { ArrowUpLeft, ArrowUpRight, FolderUp, Send, ShieldCheck } from "@/components/icons";

import { useLanguage } from "@/providers/LanguageContext";
import { TOOLS } from "@/config/tools";
import { homeContent } from "@/content/home.content";
import { useThemeColors } from "@/hooks/useThemeColors";
import { getUiPrefs, UI_PREFS_EVENT } from "@/lib/utils/ui-prefs";
import UniversalDrop from "./UniversalDrop";

const forgeSend = TOOLS.find(({ id }) => id === "send-forge");

export default function HeroSection() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const content = homeContent[locale];
  const [showDropzone, setShowDropzone] = useState(true);

  useEffect(() => {
    const sync = () => setShowDropzone(getUiPrefs().showDropzone);
    sync();
    window.addEventListener(UI_PREFS_EVENT, sync);
    return () => window.removeEventListener(UI_PREFS_EVENT, sync);
  }, []);
  const ExternalArrow = locale === "fa" ? ArrowUpLeft : ArrowUpRight;
  const shortcutClass = `ui-control group inline-flex h-7 items-center justify-center gap-1.5 rounded-md border px-2.5 text-[11px] font-semibold transition-colors ${theme.card} ${theme.text}`;

  return (
    <section
      className={`home-hero relative flex w-full items-center justify-center overflow-hidden border-b px-4 pb-4 pt-[calc(var(--home-header-space)+0.9rem)] text-center sm:px-8 sm:pb-5 sm:pt-[calc(var(--home-header-space)+1.15rem)] ${theme.card} ${theme.border}`}
      style={{
        backgroundImage:
          "radial-gradient(ellipse 75% 60% at 50% 0%, color-mix(in srgb, var(--app-accent) 10%, transparent), transparent 70%)",
      }}
    >
      <div className="relative mx-auto w-full max-w-3xl">
        <h1
          className={`text-xl font-black tracking-tight leading-[1.35] sm:text-2xl lg:text-3xl ${theme.text}`}
        >
          {content.hero.titleLine1}{" "}
          <span className={theme.accent}>{content.hero.titleHighlight}</span>
        </h1>

        <p
          className={`mx-auto mt-1.5 max-w-2xl text-xs leading-5 sm:text-[13px] sm:leading-6 ${theme.textMuted}`}
        >
          {content.hero.subtitle}
        </p>

        <div className="mx-auto mt-3 flex flex-wrap items-center justify-center gap-1.5">
          <span
            className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-[11px] font-bold ${theme.secondary} ${theme.border} ${theme.accent}`}
          >
            <ShieldCheck size={13} className="shrink-0" aria-hidden="true" />
            <span>{content.hero.privacyNote}</span>
          </span>

          <a
            href="https://t.me/QodeForgeBot"
            target="_blank"
            rel="noopener noreferrer"
            className={shortcutClass}
          >
            <Send size={13} className={`shrink-0 ${theme.accent}`} aria-hidden="true" />
            {content.hero.telegramAction}
            <ExternalArrow size={11} className={`shrink-0 ${theme.textMuted}`} aria-hidden="true" />
          </a>

          {forgeSend && (
            <a href={forgeSend.href} className={shortcutClass}>
              <FolderUp size={13} className={`shrink-0 ${theme.accent}`} aria-hidden="true" />
              <bdi>Forge Send</bdi>
              <ExternalArrow size={11} className={`shrink-0 ${theme.textMuted}`} aria-hidden="true" />
            </a>
          )}
        </div>

        {showDropzone && <UniversalDrop />}
      </div>
    </section>
  );
}
