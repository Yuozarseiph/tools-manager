"use client";

import { ArrowUpLeft, ArrowUpRight, FolderUp, Search, Send, ShieldCheck } from "@/components/icons";

import { useLanguage } from "@/providers/LanguageContext";
import { TOOLS } from "@/config/tools";
import { homeContent } from "@/content/home.content";
import { useThemeColors } from "@/hooks/useThemeColors";
import { openCommandPalette } from "@/lib/utils/recent-tools";
import UniversalDrop from "./UniversalDrop";

const forgeSend = TOOLS.find(({ id }) => id === "send-forge");

export default function HeroSection() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const content = homeContent[locale];
  const ExternalArrow = locale === "fa" ? ArrowUpLeft : ArrowUpRight;
  const shortcutClass = `ui-control group inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${theme.card} ${theme.text}`;

  return (
    <section
      className={`home-hero relative flex w-full items-center justify-center overflow-hidden border-b px-4 pb-6 pt-[calc(var(--home-header-space)+1.25rem)] text-center sm:px-8 sm:pb-7 sm:pt-[calc(var(--home-header-space)+1.75rem)] ${theme.card} ${theme.border}`}
      style={{
        backgroundImage:
          "radial-gradient(ellipse 75% 60% at 50% 0%, color-mix(in srgb, var(--app-accent) 10%, transparent), transparent 70%)",
      }}
    >
      <div className="relative mx-auto w-full max-w-3xl">
        <div
          className={`mx-auto mb-3 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-bold ${theme.secondary} ${theme.border} ${theme.accent}`}
        >
          <ShieldCheck size={14} className="shrink-0" aria-hidden="true" />
          <span>{content.hero.privacyNote}</span>
        </div>

        <h1
          className={`text-2xl font-black tracking-tight leading-[1.45] sm:text-3xl lg:text-4xl ${theme.text}`}
        >
          {content.hero.titleLine1}{" "}
          <span className={theme.accent}>{content.hero.titleHighlight}</span>
        </h1>

        <p
          className={`mx-auto mt-2.5 max-w-2xl text-xs leading-6 sm:text-sm sm:leading-7 ${theme.textMuted}`}
        >
          {content.hero.subtitle}
        </p>

        <div className="mx-auto mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={openCommandPalette}
            className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-bold text-white shadow-sm transition-all hover:opacity-95 ${theme.primary}`}
          >
            <Search size={14} aria-hidden="true" />
            <span>{locale === "fa" ? "جستجوی سریع ابزار" : "Quick tool search"}</span>
            <kbd className="hidden sm:inline rounded bg-white/20 px-1.5 py-0.5 font-mono text-[10px] leading-none">
              Ctrl+K
            </kbd>
          </button>

          <a
            href="https://t.me/QodeForgeBot"
            target="_blank"
            rel="noopener noreferrer"
            className={shortcutClass}
          >
            <Send size={14} className={`shrink-0 ${theme.accent}`} aria-hidden="true" />
            {content.hero.telegramAction}
            <ExternalArrow size={12} className={`shrink-0 ${theme.textMuted}`} aria-hidden="true" />
          </a>

          {forgeSend && (
            <a href={forgeSend.href} className={shortcutClass}>
              <FolderUp size={14} className={`shrink-0 ${theme.accent}`} aria-hidden="true" />
              <bdi>Forge Send</bdi>
              <ExternalArrow size={12} className={`shrink-0 ${theme.textMuted}`} aria-hidden="true" />
            </a>
          )}
        </div>

        <UniversalDrop />
      </div>
    </section>
  );
}
