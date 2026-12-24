const WINDOWS_RELEASE_VERSION = "27.1.3";
const ANDROID_RELEASE_VERSION = "27.1.3";

export const downloadContent = {
  fa: {
    back: "بازگشت به خانه",
    hero: {
      title: "دانلود QodeForge",
      lead: "نسخه مناسب دستگاه خود را انتخاب کنید. نسخه وب بدون نصب در دسترس است و نسخه‌های Windows و Android نیز برای دانلود آماده هستند.",
      badge: "نسخه وب: 27.1.3",
    },

    cards: {
      pwa: {
        title: "نسخه وب و PWA",
        desc: "مستقیماً در مرورگر اجرا می‌شود و در مرورگرهای پشتیبانی‌شده می‌توانید آن را مانند یک برنامه روی دستگاه نصب کنید.",
        cta: "باز کردن QodeForge",
        hint: "برای نصب PWA از گزینه Install یا Add to Home Screen مرورگر استفاده کنید.",
        version: "27.1.3",
      },

      windows: {
        title: "Windows",
        desc: "نسخه Setup برای نصب معمولی و نسخه Portable برای اجرا بدون نصب در دسترس است.",
        setupCta: "دانلود Setup",
        portableCta: "دانلود Portable",
        hint: "لینک‌های فعلی Windows مربوط به آخرین بیلد منتشرشده دسکتاپ هستند.",
        version: WINDOWS_RELEASE_VERSION,
      },

      android: {
        title: "Android",
        desc: "فایل APK را مستقیماً از گیت‌هاب دانلود کنید؛ نسخه مایکت نیز به‌زودی در دسترس خواهد بود.",
        githubCta: "دانلود از گیت‌هاب (APK)",
        myketCta: "مایکت (به‌زودی)",
        hint: "نسخه Android فعلاً به‌صورت فایل مستقیم APK در گیت‌هاب منتشر شده و نسخه مایکت به‌زودی اضافه می‌شود.",
        version: ANDROID_RELEASE_VERSION,
      },

      linux: {
        title: "Linux",
        desc: "نسخه اختصاصی Linux در نسخه‌های آینده منتشر خواهد شد.",
        cta: "به‌زودی",
        version: "در راه",
      },
    },

    notes: {
      title: "قبل از دانلود",
      items: {
        verify: "فایل‌های برنامه را فقط از منابع رسمی QodeForge دریافت کنید.",
        windows:
          "نسخه Windows فعلی ممکن است از نسخه وب جدیدتر یا قدیمی‌تر باشد؛ شماره نسخه هر کارت را بررسی کنید.",
        pwa: "نسخه وب برای استفاده روزمره نیازی به دانلود فایل اجرایی ندارد.",
      },
    },
  } as const,

  en: {
    back: "Back to home",
    hero: {
      title: "Download QodeForge",
      lead: "Choose the version that fits your device. The web app works without installation, and dedicated builds are available for Windows and Android.",
      badge: "Web version: 27.1.3",
    },

    cards: {
      pwa: {
        title: "Web app & PWA",
        desc: "Runs directly in your browser and can be installed like an app on supported browsers and devices.",
        cta: "Open QodeForge",
        hint: "Use your browser's Install or Add to Home Screen option to install the PWA.",
        version: "27.1.3",
      },

      windows: {
        title: "Windows",
        desc: "Use Setup for a regular installation or Portable to run QodeForge without installing it.",
        setupCta: "Download Setup",
        portableCta: "Download Portable",
        hint: "The current Windows links point to the latest published desktop build.",
        version: WINDOWS_RELEASE_VERSION,
      },

      android: {
        title: "Android",
        desc: "Download the APK directly from GitHub. The Myket release is coming soon.",
        githubCta: "Download APK (GitHub)",
        myketCta: "Myket (Coming soon)",
        hint: "The Android release is currently available as a direct APK on GitHub, and the Myket listing is coming soon.",
        version: ANDROID_RELEASE_VERSION,
      },

      linux: {
        title: "Linux",
        desc: "A dedicated Linux build is planned for a future release.",
        cta: "Coming soon",
        version: "Planned",
      },
    },

    notes: {
      title: "Before downloading",
      items: {
        verify:
          "Only download application files from official QodeForge sources.",
        windows:
          "The Windows build may not always match the web version; check the version shown on each card.",
        pwa: "The web version does not require an executable download for everyday use.",
      },
    },
  } as const,
};

export type DownloadContent = typeof downloadContent.fa;
