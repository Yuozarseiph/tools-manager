import VideoToolkit from "./VideoToolkit";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { parseLocale } from "@/lib/i18n/localized-path";
import ToolGuide, { ToolBreadcrumb } from "@/features/seo/ToolGuide";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const locale = parseLocale((await params).locale);
  const isFa = locale === "fa";
  return pageMetadata(
    locale,
    "/tools/video-toolkit",
    isFa
      ? "ویرایشگر ویدیو آنلاین (برش، تغییر سرعت، فشرده‌سازی و تبدیل فرمت)"
      : "Online Video Editor (Trim, Speed, Compress & Format Converter)",
    isFa
      ? "برش ویدیو با تایم‌لاین، تغییر سرعت، حذف صدا، فشرده‌سازی و تبدیل فرمت MP4، WebM، MKV، MOV، GIF و MP3 به‌صورت ۱۰۰٪ محلی در مرورگر."
      : "Trim clips on a visual timeline, adjust speed, mute audio, compress, and convert between MP4, WebM, MKV, MOV, GIF, and MP3 100% locally in your browser.",
    true,
  );
}

export default async function Page({ params }: Props) {
  const locale = parseLocale((await params).locale);
  return (
    <>
      <ToolBreadcrumb slug="video-toolkit" locale={locale} />
      <VideoToolkit />
      <ToolGuide slug="video-toolkit" locale={locale} />
    </>
  );
}
