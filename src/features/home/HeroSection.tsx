"use client";

import { ArrowDown, ArrowUpLeft, ArrowUpRight, FolderUp, Send, ShieldCheck } from "lucide-react";

import { useLanguage } from "@/providers/LanguageContext";
import { TOOLS } from "@/config/tools";
import { homeContent } from "@/content/home.content";
import { useThemeColors } from "@/hooks/useThemeColors";
import UniversalDrop from "./UniversalDrop";

const forgeSend = TOOLS.find(({ id }) => id === "send-forge");

export default function HeroSection() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const content = homeContent[locale];
  const ExternalArrow = locale === "fa" ? ArrowUpLeft : ArrowUpRight;
  const shortcutClass = `ui-control group inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold sm:px-4 sm:text-sm ${theme.card} ${theme.text}`;

  const scrollToTools = () => {
    document
      .getElementById("tools-workspace")
      ?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  };

  return (
    <section className={`home-hero relative flex w-full items-center justify-center border-b px-5 pb-10 pt-[calc(var(--home-header-space)+2.5rem)] text-center sm:px-10 sm:pb-12 sm:pt-[calc(var(--home-header-space)+3rem)] ${theme.card} ${theme.border}`}>
      <div className="relative mx-auto max-w-3xl">
        <h1
          className={`text-3xl font-extrabold leading-[1.6] sm:text-4xl lg:text-5xl ${theme.text}`}
        >
          {content.hero.titleLine1}
          <span className={`block ${theme.accent}`}>
            {content.hero.titleHighlight}
          </span>
        </h1>

        <p
          className={`mx-auto mt-4 max-w-2xl text-sm leading-7 sm:text-base sm:leading-8 ${theme.textMuted}`}
        >
          {content.hero.subtitle}
        </p>

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={scrollToTools}
            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-black text-white shadow-sm transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--app-ring)] motion-reduce:transition-none ${theme.primary}`}
          >
            {content.hero.primaryAction}
            <ArrowDown size={17} aria-hidden="true" />
          </button>
        </div>

        <div className="mx-auto mt-3 flex flex-wrap justify-center gap-2">
          <a href="https://t.me/QodeForgeBot" target="_blank" rel="noopener noreferrer" className={shortcutClass}>
            <Send size={16} className={`shrink-0 ${theme.accent}`} aria-hidden="true" />
            {content.hero.telegramAction}
            <ExternalArrow size={13} className={`shrink-0 ${theme.textMuted}`} aria-hidden="true" />
          </a>
          {forgeSend && (
            <a href={forgeSend.href} className={shortcutClass}>
              <FolderUp size={16} className={`shrink-0 ${theme.accent}`} aria-hidden="true" />
              <bdi>Forge Send</bdi>
              <ExternalArrow size={13} className={`shrink-0 ${theme.textMuted}`} aria-hidden="true" />
            </a>
          )}
        </div>

        <div
          className={`mx-auto mt-4 flex max-w-xl items-center justify-center gap-2 text-xs leading-6 sm:text-sm ${theme.textMuted}`}
        >
          <ShieldCheck size={16} className={`shrink-0 ${theme.accent}`} aria-hidden="true" />
          <span>{content.hero.privacyNote}</span>
        </div>

        <UniversalDrop />
      </div>
    </section>
  );
}
