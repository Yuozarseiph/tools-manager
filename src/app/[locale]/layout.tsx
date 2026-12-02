import type { Metadata } from "next";
import SiteLayout, { viewport } from "@/components/layout/SiteLayout";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { parseLocale } from "@/lib/i18n/localized-path";
export { viewport };
export const dynamicParams = false;
export function generateStaticParams() { return [{ locale: "fa" }, { locale: "en" }]; }
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
 const locale = parseLocale((await params).locale);
 return { ...pageMetadata(locale, "/", locale === "fa" ? "ابزارهای آنلاین رایگان" : "Free online tools",
 locale === "fa" ? "ابزارهای رایگان PDF، تصویر، صدا، اکسل و برنامه‌نویسی را در مرورگر استفاده کنید؛ بدون ثبت‌نام، به فارسی و انگلیسی و با راهنمای کاربرد و حریم خصوصی." : "Free tools for PDF, images, audio, spreadsheets and code. Work in your browser without an account, with Persian and English guides and privacy details."),
 metadataBase: new URL("https://qodeforge.ir"), applicationName: "QodeForge", creator: "XenonQode",
 manifest: `/${locale}/manifest.webmanifest`,
 icons: {
  icon: [
   { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
   { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
   { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
   { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
   { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
  ],
  shortcut: ["/favicon.ico"],
  apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
 },
 robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
 appleWebApp: { capable: true, statusBarStyle: "default", title: "QodeForge" } };
}
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
 return <SiteLayout locale={parseLocale((await params).locale)}>{children}</SiteLayout>;
}
