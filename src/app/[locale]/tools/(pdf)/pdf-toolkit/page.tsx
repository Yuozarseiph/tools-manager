import PdfToolkit from "./PdfToolkit";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { parseLocale } from "@/lib/i18n/localized-path";
import ToolGuide, { ToolBreadcrumb } from "@/features/seo/ToolGuide";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = parseLocale((await params).locale);
  const isFa = locale === "fa";
  return pageMetadata(
    locale,
    "/tools/pdf-toolkit",
    isFa ? "جعبه ابزار PDF (تقسیم، واترمارک، فشرده‌سازی)" : "PDF Toolkit (Split, Watermark & Optimize)",
    isFa
      ? "استخراج و تقسیم صفحات، چرخش، افزودن واترمارک و شماره صفحه و بهینه‌سازی PDF به‌صورت محلی."
      : "Split/extract pages, rotate, add watermarks and page numbers, and optimize PDF files locally.",
    true,
  );
}

export default async function Page({ params }: Props) {
  const locale = parseLocale((await params).locale);
  return (
    <>
      <ToolBreadcrumb slug="pdf-toolkit" locale={locale} />
      <PdfToolkit />
      <ToolGuide slug="pdf-toolkit" locale={locale} />
    </>
  );
}
