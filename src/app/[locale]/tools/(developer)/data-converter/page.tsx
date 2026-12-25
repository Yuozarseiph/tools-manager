import DataConverter from "./DataConverter";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { parseLocale } from "@/lib/i18n/localized-path";
import ToolGuide, { ToolBreadcrumb } from "@/features/seo/ToolGuide";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = parseLocale((await params).locale);
  const isFa = locale === "fa";
  return pageMetadata(
    locale,
    "/tools/data-converter",
    isFa ? "مبدل فرمت‌های داده (JSON / YAML / XML / CSV / TOML)" : "Data Format Converter (JSON / YAML / XML / CSV / TOML)",
    isFa
      ? "تبدیل دوطرفه بین JSON، YAML، XML، CSV و TOML به‌صورت آفلاین در مرورگر."
      : "Convert seamlessly between JSON, YAML, XML, CSV, and TOML locally in your browser.",
    true,
  );
}

export default async function Page({ params }: Props) {
  const locale = parseLocale((await params).locale);
  return (
    <>
      <ToolBreadcrumb slug="data-converter" locale={locale} />
      <DataConverter />
      <ToolGuide slug="data-converter" locale={locale} />
    </>
  );
}
