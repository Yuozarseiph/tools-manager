import CssStudio from "./CssStudio";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { parseLocale } from "@/lib/i18n/localized-path";
import ToolGuide, { ToolBreadcrumb } from "@/features/seo/ToolGuide";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = parseLocale((await params).locale);
  const isFa = locale === "fa";
  return pageMetadata(
    locale,
    "/tools/css-studio",
    isFa ? "استودیوی بصری CSS و Tailwind" : "CSS & Tailwind Visual Studio",
    isFa
      ? "ساخت بصری گرادیانت، سایه، افکت شیشه‌ای و گوشه‌ها با خروجی آماده CSS و Tailwind."
      : "Visually craft CSS gradients, box-shadows, glassmorphism, and border-radius with ready CSS and Tailwind code.",
    true,
  );
}

export default async function Page({ params }: Props) {
  const locale = parseLocale((await params).locale);
  return (
    <>
      <ToolBreadcrumb slug="css-studio" locale={locale} />
      <CssStudio />
      <ToolGuide slug="css-studio" locale={locale} />
    </>
  );
}
