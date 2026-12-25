import RegexCron from "./RegexCron";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { parseLocale } from "@/lib/i18n/localized-path";
import ToolGuide, { ToolBreadcrumb } from "@/features/seo/ToolGuide";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = parseLocale((await params).locale);
  const isFa = locale === "fa";
  return pageMetadata(
    locale,
    "/tools/regex-cron",
    isFa ? "آزمایشگاه Regex و Cron" : "Regex & Cron Playground",
    isFa
      ? "تست زنده عبارات باقاعده با هایلایت تطابق‌ها و ساخت و تفسیر عبارات زمان‌بندی Cron."
      : "Test regular expressions with live match highlighting and build or explain Cron schedules.",
    true,
  );
}

export default async function Page({ params }: Props) {
  const locale = parseLocale((await params).locale);
  return (
    <>
      <ToolBreadcrumb slug="regex-cron" locale={locale} />
      <RegexCron />
      <ToolGuide slug="regex-cron" locale={locale} />
    </>
  );
}
