import Client from "./Client";
import TrustDetails from "@/features/seo/TrustDetails";
import { parseLocale } from "@/lib/i18n/localized-path";
import { pageMetadata, jsonLd, SITE_URL } from "@/lib/seo/page-metadata";
type Props = { params: Promise<{ locale: string }> };
const copy = {"fa": {"title": "درباره QodeForge — مجموعه‌ابزار آنلاین رایگان", "description": "با QodeForge، مجموعه‌ابزار آنلاین رایگان XenonQode برای پردازش فایل، PDF، تصویر، صدا و کد در مرورگر، و شرایط مجوز آن آشنا شوید."}, "en": {"title": "About QodeForge — Free Online Toolbox", "description": "Learn about QodeForge, XenonQode’s free online toolbox for PDF, images, audio, and code running directly in your browser, and its license."}};
export async function generateMetadata({ params }: Props) {
 const locale = parseLocale((await params).locale);
 return pageMetadata(locale, "/about", copy[locale].title, copy[locale].description);
}
export default async function Page({ params }: Props) {
 const locale = parseLocale((await params).locale);
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({
 "@context": "https://schema.org", "@type": "WebPage", name: copy[locale].title,
 description: copy[locale].description, url: `${SITE_URL}/${locale}/about`, inLanguage: locale,
 isPartOf: { "@id": `${SITE_URL}/#website` },
 }) }} /><Client /><TrustDetails locale={locale} /></>;
}
