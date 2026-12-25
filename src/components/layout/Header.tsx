"use client";

import { useState, useRef, useEffect } from "react";
import Link from "@/components/common/LocalizedLink";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n/localized-path";
import {
  Heart,
  Book,
  Mail,
  FileQuestion,
  LogsIcon,
  Home,
  Download,
  MoreHorizontal,
  Search,
  X,
} from "@/components/icons";
import ThemeSwitcher from "@/components/common/ThemeSwitcher";
import PersonalizationMenu from "@/components/common/PersonalizationMenu";
import { openCommandPalette } from "@/lib/utils/recent-tools";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useLanguage } from "@/providers/LanguageContext";
import { HeaderContent } from "@/content/layout/header.content";

const desktopNavItems = [
  { href: "/docs", icon: Book, key: "docs" as const },
  { href: "/contact", icon: Mail, key: "contact" as const },
  { href: "/about", icon: FileQuestion, key: "about" as const },
  { href: "/changelog", icon: LogsIcon, key: "changelog" as const },
  { href: "/download", icon: Download, key: "download" as const },
];

// ۳ آیتم ثابت پایین موبایل
const mobileMainTabs = [
  { href: "/", icon: Home, key: "home" as const },
  { href: "/docs", icon: Book, key: "docs" as const },
  { href: "/download", icon: Download, key: "download" as const },
];

// آیتم‌های داخل منوی "بیشتر"
const mobileMoreItems = [
  { href: "/contact", icon: Mail, key: "contact" as const, external: false },
  {
    href: "/about",
    icon: FileQuestion,
    key: "about" as const,
    external: false,
  },
  {
    href: "/changelog",
    icon: LogsIcon,
    key: "changelog" as const,
    external: false,
  },
  {
    href: "https://reymit.ir/yuozarseiph",
    icon: Heart,
    key: "donate" as const,
    external: true,
  },
];

export default function Header() {
  const theme = useThemeColors();
  const pathname = stripLocale(usePathname());
  const { locale, setLocale } = useLanguage();
  const content = HeaderContent[locale];

  const [moreOpen, setMoreOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const moreButtonRef = useRef<HTMLButtonElement>(null);

  const toggleLocale = () => setLocale(locale === "fa" ? "en" : "fa");

  // بستن منو با کلیک بیرون
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(e.target as Node)
      ) {
        setMoreOpen(false);
      }
    };

    if (moreOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [moreOpen]);

  // بستن منو با تغییر مسیر
  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMoreOpen(false);
        moreButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [moreOpen]);

  const isActiveRoute = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  // چک کنیم آیا یکی از آیتم‌های "بیشتر" فعاله
  const isMoreActive = mobileMoreItems.some(
    (item) => !item.external && isActiveRoute(item.href),
  );

  const desktopNavLinkClass = (path: string) =>
    `
      text-xs font-semibold
      inline-flex items-center gap-1.5
      h-8 px-2.5
      rounded-lg
      transition-all duration-150
      ${
        isActiveRoute(path)
          ? `${theme.accent} ${theme.secondary}`
          : `${theme.textMuted} hover:text-[var(--app-text)]`
      }
    `;

  return (
    <>
      {/* ═══════════════════════════════════════
          Desktop & Mobile Top Header
      ═══════════════════════════════════════ */}
      <header className="site-header sticky top-0 z-50">
        <div className="mx-auto px-2.5 sm:px-3.5 h-full flex items-center justify-between gap-2">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2 select-none rounded-lg px-1 py-0.5"
          >
            <Image
              src="/icons/qodeforge.png"
              alt=""
              width={32}
              height={32}
              className="brand-logo h-8 w-8 rounded-lg p-1 object-contain"
              priority
            />
            <span className={`text-[13px] font-extrabold tracking-tight ${theme.text}`}>
              {content.brand.nameMain}
              <span className={theme.accent}>{content.brand.nameAccent}</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav
            aria-label={locale === "fa" ? "ناوبری اصلی" : "Main navigation"}
            className="hidden lg:flex items-center gap-0.5"
          >
            {desktopNavItems.map(({ href, icon: Icon, key }) => (
              <Link
                key={href}
                href={href}
                className={desktopNavLinkClass(href)}
                aria-current={isActiveRoute(href) ? "page" : undefined}
              >
                <Icon size={15} aria-hidden="true" />
                {content[key]}
              </Link>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={openCommandPalette}
              aria-label={locale === "fa" ? "جستجوی سریع ابزارها (Ctrl+K)" : "Quick search tools (Ctrl+K)"}
              title={locale === "fa" ? "جستجوی سریع (Ctrl+K)" : "Quick search (Ctrl+K)"}
              className={`
                header-pill ui-control hidden md:inline-flex h-[34px] sm:h-9 items-center justify-center gap-2
                rounded-lg border px-2.5 sm:px-3 text-xs font-semibold
                ${theme.text}
                transition-colors
              `}
            >
              <Search size={14} className={theme.accent} aria-hidden="true" />
              <span className={`hidden md:inline ${theme.textMuted}`}>
                {locale === "fa" ? "جستجوی ابزار..." : "Search tools..."}
              </span>
              <kbd
                className={`hidden sm:inline rounded border px-1.5 py-0.5 font-mono text-[10px] leading-none ${theme.border} ${theme.textMuted}`}
              >
                Ctrl+K
              </kbd>
            </button>

            <button
              aria-label={locale === "fa" ? "Switch to English" : "تغییر به فارسی"}
              onClick={toggleLocale}
              className={`
                header-action ui-control
                rounded-lg text-[11px] font-extrabold
                border
                ${theme.text}
                flex items-center justify-center
                transition-colors
              `}
              title={locale === "fa" ? "Switch to English" : "تغییر به فارسی"}
            >
              {locale === "fa" ? "EN" : "فا"}
            </button>

            <ThemeSwitcher buttonClassName="header-action rounded-lg" />

            <PersonalizationMenu />

            <a
              href="https://reymit.ir/yuozarseiph"
              target="_blank"
              rel="noopener noreferrer"
              className={`
                header-pill ui-control hidden sm:inline-flex h-9 items-center justify-center gap-1.5
                rounded-lg border
                px-2.5 text-xs font-semibold
                transition-colors
              `}
            >
              <Heart size={14} className="text-rose-500" />
              <span className={theme.text}>{content.donate}</span>
            </a>
          </div>
        </div>
      </header>

      {/* ═══════════════════════════════════════
          Mobile Bottom Glass Tab Bar
      ═══════════════════════════════════════ */}
      <div role="navigation" aria-label={locale === "fa" ? "ناوبری موبایل" : "Mobile navigation"} className="lg:hidden fixed bottom-0 left-0 right-0 z-50">
        {/* Overlay when more menu is open */}
        {moreOpen && (
          <div
            className="fixed inset-0 z-40"
            onClick={() => setMoreOpen(false)}
          />
        )}

        <div
          ref={moreMenuRef}
          className="relative z-50"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          {/* ── More Menu Popup ── */}
          <div
            id="mobile-more-menu"
            hidden={!moreOpen}
            className={`
              absolute bottom-full end-3 mb-2
              min-w-[164px] max-w-[calc(100vw-2rem)] bg-[var(--app-menu)]
              rounded-2xl
              border ${theme.border}
              backdrop-blur-md backdrop-saturate-150
              shadow-xl shadow-black/15 dark:shadow-black/40
              overflow-hidden
              transition-all duration-180 ease-[cubic-bezier(.2,.7,.2,1)] origin-bottom-right
              ${
                moreOpen
                  ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
                  : "opacity-0 translate-y-1 pointer-events-none"
              }
            `}
          >
            <div className="p-1.5 space-y-0.5">
              {mobileMoreItems.map((item) => {
                const Icon = item.icon;
                const isActive = !item.external && isActiveRoute(item.href);
                const isDonate = item.key === "donate";

                const itemContent = (
                  <div
                    className={`
                      flex items-center gap-2.5
                      px-2.5 py-2
                      rounded-xl
                      text-xs font-semibold
                      transition-all duration-150
                      active:scale-[0.98]
                      ${
                        isActive
                          ? "bg-[var(--app-secondary-bg)] text-[var(--app-accent)]"
                          : isDonate
                            ? "text-[var(--app-error-text)] hover:bg-[var(--app-error-bg)]"
                            : `${theme.text} hover:bg-black/5 dark:hover:bg-white/5`
                      }
                    `}
                  >
                    <Icon size={16} />
                    <span>{content[item.key]}</span>
                    {isActive && (
                      <div className="ms-auto w-1.5 h-1.5 rounded-full bg-[var(--app-accent)]" />
                    )}
                  </div>
                );

                if (item.external) {
                  return (
                    <a
                      key={item.key}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMoreOpen(false)}
                    >
                      {itemContent}
                    </a>
                  );
                }

                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                  >
                    {itemContent}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* ── Main Tab Bar ── */}
          <div
            className={`
              mobile-tab-bar mx-3 mb-2.5
              rounded-xl
              border ${theme.border}
              shadow-lg shadow-black/10 dark:shadow-black/35
            `}
          >
            <div className="flex items-center justify-around gap-0.5 px-1.5 py-1.5">
              {mobileMainTabs.map(({ href, icon: Icon, key }) => {
                const active = isActiveRoute(href);

                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`
                      flex flex-col items-center justify-center
                      gap-0.5
                      min-w-0 flex-1
                      py-1.5 px-1
                      rounded-lg
                      transition-all duration-150
                      active:scale-95
                      ${active ? "text-[var(--app-accent)]" : "text-[var(--app-text)]/80 hover:text-[var(--app-text)]"}
                    `}
                  >
                    <Icon size={19} />
                    <span className="text-[11px] leading-tight font-bold truncate max-w-full">
                      {content[key]}
                    </span>
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={openCommandPalette}
                className={`
                  flex flex-col items-center justify-center
                  gap-0.5
                  min-w-0 flex-1
                  py-1.5 px-1
                  rounded-lg
                  transition-all duration-150
                  active:scale-95
                  text-[var(--app-text)]/80 hover:text-[var(--app-text)]
                `}
              >
                <Search size={19} />
                <span className="text-[11px] leading-tight font-bold truncate max-w-full">
                  {locale === "fa" ? "جستجو" : "Search"}
                </span>
              </button>

              {/* دکمه بیشتر */}
              <button
                ref={moreButtonRef}
                type="button"
                aria-expanded={moreOpen}
                aria-controls="mobile-more-menu"
                onClick={() => setMoreOpen((prev) => !prev)}
                className={`
                  flex flex-col items-center justify-center
                  gap-0.5
                  min-w-0 flex-1
                  py-1.5 px-1
                  rounded-lg
                  transition-all duration-150
                  active:scale-95
                  ${moreOpen || isMoreActive ? "text-[var(--app-accent)]" : "text-[var(--app-text)]/80 hover:text-[var(--app-text)]"}
                `}
              >
                {moreOpen ? <X size={19} /> : <MoreHorizontal size={19} />}
                <span className="text-[11px] leading-tight font-bold truncate max-w-full">
                  {locale === "fa" ? "بیشتر" : "More"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

    </>
  );
}
