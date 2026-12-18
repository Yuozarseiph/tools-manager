import Client from "./Client";
import { parseLocale } from "@/lib/i18n/localized-path";
import { pageMetadata, jsonLd, SITE_URL } from "@/lib/seo/page-metadata";
type Props = { params: Promise<{ locale: string }> };
const copy = {"fa": {"title": "دانلود و نصب اپلیکیشن وب QodeForge", "description": "نصب QodeForge به‌عنوان وب‌اپلیکیشن پیش‌رونده (PWA) روی موبایل و دسکتاپ برای دسترسی سریع‌تر و آفلاین به ابزارهای آنلاین."}, "en": {"title": "Download & Install QodeForge Web App (PWA)", "description": "Install QodeForge as a progressive web app (PWA) on mobile and desktop for faster, offline-ready access to all tools."}};
export async function generateMetadata({ params }: Props) {
 const locale = parseLocale((await params).locale);
 return pageMetadata(locale, "/download", copy[locale].title, copy[locale].description);
}
export default async function Page({ params }: Props) {
 const locale = parseLocale((await params).locale);
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
 "@context": "https://schema.org", "@type": "WebPage", name: copy[locale].title,
 description: copy[locale].description, url: `${SITE_URL}/${locale}/download`, inLanguage: locale,
 isPartOf: { "@id": `${SITE_URL}/#website` },
 }) }} /><Client /></>;
}
