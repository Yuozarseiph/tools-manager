export const homeContent = {
  fa: {
    hero: {
      titleLine1: "ابزارهای کاربردی، ساده و سریع",
      titleHighlight: "همه در یک جا",
      subtitle:
        "ابزارهای روزمره برای فایل‌ها، تصویر، PDF، توسعه و بیشتر؛ با تمرکز روی سرعت، سادگی و حریم خصوصی.",
      primaryAction: "مشاهده ابزارها",
      privacyNote: "پردازش بسیاری از ابزارها مستقیماً در مرورگر انجام می‌شود.",
    },
    telegramBot: {
      badge: "جدید",
      title: "ربات تلگرام QodeForge راه‌اندازی شد!",
      description:
        "به ابزارهای سریع متنی، هوش مصنوعی، برنامه‌نویسی، QR Code و بازی گردالی (با جایزه) مستقیم در تلگرام دسترسی داشته باشید.",
      cta: "شروع در تلگرام",
      handle: "@QodeForgeBot",
    },
  } as const,

  en: {
    hero: {
      titleLine1: "Useful tools, simple and fast",
      titleHighlight: "all in one place",
      subtitle:
        "Everyday tools for files, images, PDFs, development and more, focused on speed, simplicity and privacy.",
      primaryAction: "Browse tools",
      privacyNote: "Many tools process your data directly in the browser.",
    },
    telegramBot: {
      badge: "New",
      title: "QodeForge Telegram Bot is Live!",
      description:
        "Access fast AI & text utilities, developer tools, QR generator, and play Gerdali right inside Telegram.",
      cta: "Open in Telegram",
      handle: "@QodeForgeBot",
    },
  } as const,
};

export type HomeContent = typeof homeContent.fa;
