import ImageEnhancerClient from "./ImageEnhancer";
import { getImageEnhancerSeo } from "./content";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { parseLocale } from "@/lib/i18n/localized-path";
import ToolGuide, { ToolBreadcrumb } from "@/features/seo/ToolGuide";
type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
 const locale = parseLocale((await params).locale); const seo = getImageEnhancerSeo(locale);
 return pageMetadata(locale, "/tools/image-enhancer", seo.title, seo.description, true);
}
export default async function Page({ params }: Props) {
 const locale = parseLocale((await params).locale);
 return <><ToolBreadcrumb slug="image-enhancer" locale={locale} /><ImageEnhancerClient /><ToolGuide slug="image-enhancer" locale={locale} /></>;
}
