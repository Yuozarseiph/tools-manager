import DevInspector from "./DevInspector";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { parseLocale } from "@/lib/i18n/localized-path";
import ToolGuide, { ToolBreadcrumb } from "@/features/seo/ToolGuide";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = parseLocale((await params).locale);
  const isFa = locale === "fa";
  return pageMetadata(
    locale,
    "/tools/dev-inspector",
    isFa ? "ابزارک JWT، زمان، URL و UUID" : "JWT, Timestamp, URL & UUID Inspector",
    isFa
      ? "دیکودر آفلاین JWT، تبدیل Unix Timestamp به تاریخ شمسی و میلادی، تجزیه URL و ساخت UUID."
      : "Decode JWTs offline, convert Unix timestamps to Jalali & Gregorian dates, inspect URLs, and generate UUIDs.",
    true,
  );
}

export default async function Page({ params }: Props) {
  const locale = parseLocale((await params).locale);
  return (
    <>
      <ToolBreadcrumb slug="dev-inspector" locale={locale} />
      <DevInspector />
      <ToolGuide slug="dev-inspector" locale={locale} />
    </>
  );
}
