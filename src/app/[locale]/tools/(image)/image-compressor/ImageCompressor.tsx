// app/tools/(image)/image-compressor/ImageCompressor.tsx
"use client";
import dynamic from "next/dynamic";

import Link from "@/components/common/LocalizedLink";
import { ArrowRight, Minimize2 } from "@/components/icons";

import { useThemeColors } from "@/hooks/useThemeColors";
const ImageCompressorTool = dynamic(() => import("@/features/tools/image/image-compressor/ImageCompressorTool"));
import { useImageCompressorPageContent } from "./content";
import { HeaderContent } from "@/content/layout/header.content";
import { useLanguage } from "@/providers/LanguageContext";

export default function ImageCompressorClient() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const page = useImageCompressorPageContent();

  //  استفاده از HeaderContent
  const nav = HeaderContent[locale];

  return (
    <div className={`min-h-screen flex flex-col ${theme.bg}`}>
      <div className="max-w-5xl mx-auto px-6 pt-10 w-full">
        <Link
          href="/"
          className={`inline-flex items-center text-sm font-medium mb-6 hover:opacity-70 transition-opacity ${theme.textMuted}`}
        >
          <ArrowRight size={16} className="ml-1" />
          {locale === "fa" ? "بازگشت به خانه" : "Back to home"}
        </Link>

        <div className="flex items-center gap-4 mb-2">
          <div className={`p-3 rounded-xl ${theme.primary}`}>
            <Minimize2 size={24} className="text-white" />
          </div>
          <h1 className={`text-3xl font-bold ${theme.text}`}>{page.title}</h1>
        </div>

        <p className={`max-w-2xl leading-relaxed mb-8 ${theme.textMuted}`}>
          {page.description}
        </p>
      </div>

      <div className="max-w-5xl mx-auto px-6 pb-20 w-full flex-1">
        <ImageCompressorTool />
      </div>
    </div>
  );
}
