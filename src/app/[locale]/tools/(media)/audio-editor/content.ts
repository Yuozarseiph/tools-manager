// app/tools/(media)/audio-editor/content.ts

import { useLanguage } from "@/providers/LanguageContext";

export type SeoContent = {
  title: string;
  description: string;
  canonical: string;
  ogTitle?: string;
  ogDescription?: string;
  applicationCategory?: string;
  inLanguage?: string;
};

export const audioEditorContent = {
  fa: {
    page: {
      title: "ویرایشگر صوتی در مرورگر",
      description:
        "فایل صوتی را در مرورگر برش دهید، بلندی آن را تنظیم کنید یا آن را به MP3، WAV، OGG، M4A و FLAC تبدیل کنید.",
    },
    seo: {
      title: "ویرایشگر صوتی آنلاین | QodeForge",
      description:
        "صدا را روی دستگاه خود برش دهید، بلندی آن را تنظیم کنید یا فرمت فایل را تغییر دهید.",
      canonical: "https://qodeforge.ir/tools/audio-editor",
      ogTitle: "ویرایش و تبدیل فرمت صوت در مرورگر",
      ogDescription:
        "فایل صوتی را برش دهید یا آن را به MP3، WAV، OGG، M4A و FLAC تبدیل کنید.",
      applicationCategory: "MultimediaApplication",
      inLanguage: "fa-IR",
    } satisfies SeoContent,
  },

  en: {
    page: {
      title: "Browser audio editor",
      description:
        "Trim, adjust or equalize audio in your browser. Convert the original file to MP3, WAV, OGG, M4A or FLAC.",
    },
    seo: {
      title: "Online audio editor | QodeForge",
      description:
        "Trim, normalize or convert audio files on your device. Export MP3, WAV, OGG, M4A or FLAC.",
      canonical: "https://qodeforge.ir/tools/audio-editor",
      ogTitle: "Browser audio editor and format converter",
      ogDescription:
        "Trim audio, apply fades, adjust volume or convert to MP3, WAV, OGG, M4A or FLAC in your browser.",
      applicationCategory: "MultimediaApplication",
      inLanguage: "en-US",
    } satisfies SeoContent,
  },
};

export type AudioEditorContent = typeof audioEditorContent.fa;

export function useAudioEditorContent() {
  const { locale } = useLanguage();
  return audioEditorContent[locale];
}

export function useAudioEditorPageContent() {
  const content = useAudioEditorContent();
  return content.page;
}

export function getAudioEditorSeo(locale: "fa" | "en"): SeoContent {
  return audioEditorContent[locale].seo;
}

