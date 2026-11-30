// data/layout/footer.content.ts

export const footerContent = {
  fa: {
    text: "توسعه‌یافته توسط تیم XenonQode.",
    year: "(c) {year} QodeForge.",
    madeBy: "ساخته‌شده توسط تیم XenonQode.",
    links: {
      docs: "مستندات",
      contact: "تماس",
      privacy: "حریم خصوصی",
      telegramBot: "ربات تلگرام (@QodeForgeBot)",
      team: "XenonQode",
    },
    description:
      "کد فورج (QodeForge) مجموعه‌ای از ابزارهای تحت وب است که برای انجام سریع و ساده‌ی کارهای روزمره طراحی شده‌اند و مستقیماً در مرورگر اجرا می‌شوند.",
  } as const,

  en: {
    text: "Developed by the XenonQode team.",
    year: "(c) {year} QodeForge.",
    madeBy: "Built by the XenonQode team.",
    links: {
      docs: "Docs",
      contact: "Contact",
      privacy: "Privacy",
      telegramBot: "Telegram Bot (@QodeForgeBot)",
      team: "XenonQode",
    },
    description:
      "QodeForge is a collection of browser‑based tools designed to handle everyday tasks quickly and efficiently.",
  } as const,
};

export type FooterContent = typeof footerContent.fa;
