"use client";

import { useEffect } from "react";
import InitialSkeleton, { type SkeletonVariant } from "@/components/ui/InitialSkeleton";
import { getSavedLocale } from "@/lib/i18n/locale-detection";
import { localizedPath } from "@/lib/i18n/localized-path";

function resolveSkeletonVariant(path: string): SkeletonVariant {
  if (path === "/") return "home";
  if (path.startsWith("/tools/")) return "tool";
  return "page";
}

export default function LegacyRedirect({ path }: { path: string }) {
  useEffect(() => {
    const url = new URL(window.location.href);
    const queryLocale = url.searchParams.get("lang");
    const savedLocale = getSavedLocale();
    const locale =
      queryLocale === "en" || queryLocale === "fa"
        ? queryLocale
        : savedLocale ?? "fa";
    url.pathname = localizedPath(path, locale);
    url.searchParams.delete("lang");
    window.location.replace(url);
  }, [path]);

  return (
    <>
      <InitialSkeleton variant={resolveSkeletonVariant(path)} />
      <noscript>
        <div className="sr-only">
          <a href={localizedPath(path, "fa")} lang="fa">
            نسخه فارسی
          </a>
          <a href={localizedPath(path, "en")} lang="en">
            English version
          </a>
        </div>
      </noscript>
    </>
  );
}
