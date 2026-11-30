"use client";

import { ArrowUpLeft, ArrowUpRight, Send } from "lucide-react";

import HeroSection from "@/features/home/HeroSection";
import ToolsGrid from "@/features/home/ToolsGrid";
import { homeContent } from "@/content/home.content";
import { useLanguage } from "@/providers/LanguageContext";
import { useThemeColors } from "@/hooks/useThemeColors";

const TELEGRAM_BOT_URL = "https://t.me/QodeForgeBot";

export default function Home() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const bot = homeContent[locale].telegramBot;
  const isFa = locale === "fa";

  return (
    <div className={`min-h-screen font-sans ${theme.bg}`}>
      <div className="flow-root w-full pb-16 sm:block">
        <HeroSection />

        {/* Telegram Bot Announcement Banner */}
        <section
          aria-label={bot.title}
          className="mx-auto mt-8 mb-8 w-full max-w-7xl px-5 sm:mt-10 sm:px-6 lg:px-8"
        >
          <a
            href={TELEGRAM_BOT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`group relative flex flex-col gap-4 overflow-hidden rounded-[24px] border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:flex-row sm:items-center sm:justify-between sm:p-6 ${theme.card} ${theme.border}`}
            style={{
              background:
                "color-mix(in srgb, var(--app-accent) 6%, transparent)",
            }}
          >
            <div className="flex items-start gap-4 sm:items-center">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] ${theme.secondary}`}
              >
                <Send size={22} className={theme.accent} />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-black ${theme.secondary} ${theme.accent}`}
                  >
                    {bot.badge}
                  </span>
                  <h2 className={`text-base font-black sm:text-lg ${theme.text}`}>
                    {bot.title}
                  </h2>
                  <span
                    dir="ltr"
                    className={`text-xs font-bold ${theme.accent}`}
                  >
                    {bot.handle}
                  </span>
                </div>

                <p className={`mt-1.5 text-xs leading-6 sm:text-sm ${theme.textMuted}`}>
                  {bot.description}
                </p>
              </div>
            </div>

            <span
              className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[14px] border px-4 text-xs font-black transition-all duration-200 sm:text-sm ${theme.border} ${theme.card} ${theme.text}`}
            >
              <span>{bot.cta}</span>
              {isFa ? (
                <ArrowUpLeft
                  size={16}
                  className={`transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 ${theme.accent}`}
                />
              ) : (
                <ArrowUpRight
                  size={16}
                  className={`transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${theme.accent}`}
                />
              )}
            </span>
          </a>
        </section>

        <ToolsGrid />
      </div>
    </div>
  );
}