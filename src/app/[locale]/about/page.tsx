import Client from "./Client";
import TrustDetails from "@/features/seo/TrustDetails";
import { parseLocale } from "@/lib/i18n/localized-path";
import { pageMetadata, jsonLd, SITE_URL } from "@/lib/seo/page-metadata";
type Props = { params: Promise<{ locale: string }> };
const copy = {"fa": {"title": "درباره QodeForge", "description": "با QodeForge، مجموعه‌ابزار آنلاین XenonQode برای فایل، تصویر و کد، و شرایط مجوز آن آشنا شوید."}, "en": {"title": "About QodeForge", "description": "Learn about QodeForge, XenonQode’s online toolbox for files, images, and code, and its software license."}};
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
