import Client from "./Client";
import { parseLocale } from "@/lib/i18n/localized-path";
import { pageMetadata, jsonLd, SITE_URL } from "@/lib/seo/page-metadata";
type Props = { params: Promise<{ locale: string }> };
const copy = {"fa": {"title": "تاریخچه تغییرات و به‌روزرسانی‌های QodeForge", "description": "آخرین تغییرات، نسخه‌های منتشرشده، ابزارهای جدید و بهبودهای عملکردی و امنیتی مجموعه‌ابزار آنلاین QodeForge."}, "en": {"title": "QodeForge Changelog & Release Notes", "description": "Follow the latest QodeForge releases, new browser-based tools, performance improvements, and bug fixes."}};
export async function generateMetadata({ params }: Props) {
 const locale = parseLocale((await params).locale);
 return pageMetadata(locale, "/changelog", copy[locale].title, copy[locale].description);
}
export default async function Page({ params }: Props) {
 const locale = parseLocale((await params).locale);
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
 "@context": "https://schema.org", "@type": "WebPage", name: copy[locale].title,
 description: copy[locale].description, url: `${SITE_URL}/${locale}/changelog`, inLanguage: locale,
 isPartOf: { "@id": `${SITE_URL}/#website` },
 }) }} /><Client /></>;
}
