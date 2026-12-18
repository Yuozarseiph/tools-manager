import Client from "./Client";
import { parseLocale } from "@/lib/i18n/localized-path";
import { pageMetadata, jsonLd, SITE_URL } from "@/lib/seo/page-metadata";
type Props = { params: Promise<{ locale: string }> };
const copy = {"fa": {"title": "سیاست حریم خصوصی QodeForge و پردازش محلی", "description": "سیاست حریم خصوصی QodeForge و توضیح نحوه پردازش محلی فایل‌ها و داده‌ها در مرورگر شما بدون ارسال به سرور خارجی."}, "en": {"title": "QodeForge Privacy Policy & Local Processing", "description": "Read the QodeForge privacy policy and learn how your files and text are processed locally in your browser without server uploads."}};
export async function generateMetadata({ params }: Props) {
 const locale = parseLocale((await params).locale);
 return pageMetadata(locale, "/privacy", copy[locale].title, copy[locale].description);
}
export default async function Page({ params }: Props) {
 const locale = parseLocale((await params).locale);
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
 "@context": "https://schema.org", "@type": "WebPage", name: copy[locale].title,
 description: copy[locale].description, url: `${SITE_URL}/${locale}/privacy`, inLanguage: locale,
 isPartOf: { "@id": `${SITE_URL}/#website` },
 }) }} /><Client /></>;
}
