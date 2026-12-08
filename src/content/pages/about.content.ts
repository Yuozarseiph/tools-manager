// data/pages/about.content.ts

export const aboutContent = {
  fa: {
    back: "بازگشت به خانه",
    hero: {
      badge: "محصولی از XenonQode",
      titlePrefix: "درباره",
      description:
        "QodeForge مجموعه‌ابزار آنلاین XenonQode برای کار با فایل، تصویر، PDF، متن و کد است. برای تبدیل یک سند، آماده‌سازی یک تصویر یا بررسی یک قطعه کد، ابزار را باز کنید و همان‌جا کار را انجام دهید.",
    },
    features: {
      free: {
        title: "دسترسی آسان",
        desc: "ابزارها بدون نیاز به ثبت‌نام یا مراحل پیچیده قابل استفاده هستند تا کاربر بتواند سریع وارد کار شود.",
      },
      privacy: {
        title: "پردازش محلی",
        desc: "بسیاری از ابزارها فایل‌ها را مستقیماً در مرورگر پردازش می‌کنند. راهنمای هر ابزار نحوهٔ پردازش را توضیح می‌دهد.",
      },
      fast: {
        title: "سریع و قابل فهم",
        desc: "طراحی ساده و شفاف باعث می‌شود هر ابزار بدون آموزش خاص قابل استفاده باشد.",
      },
      product: {
        title: "برای کارهای روزمره",
        desc: "از ادغام PDF و تغییر اندازهٔ تصویر تا بررسی JSON، هر ابزار کار مشخصی انجام می‌دهد.",
      },
    },
    story: {
      title: "رویکرد XenonQode",
      p1: "XenonQode، QodeForge را برای کارهای مشخصی می‌سازد که هر روز به آن‌ها برمی‌گردید. هر ابزار مسیر روشنی از ورودی تا نتیجه دارد.",
      p2: "ابزارها بدون حساب کاربری در دسترس‌اند. بسیاری از آن‌ها پردازش را روی دستگاه شما انجام می‌دهند و راهنمای هر ابزار، ورودی‌ها و محدودیت‌های آن را توضیح می‌دهد.",
      support: {
        title: "حمایت از ادامه توسعه",
        description:
          "اگر این پروژه برای شما مفید بوده و تمایل دارید از ادامه توسعه آن حمایت کنید، می‌توانید به‌صورت داوطلبانه مشارکت داشته باشید.",
        button: "حمایت از پروژه",
      },
    },
    license: {
      title: "مجوز استفاده از QodeForge",
      summary: "QodeForge با مجوز اختصاصی منتشر می‌شود. مجوز، استفادهٔ شخصی و آموزشی را مجاز می‌داند. استفادهٔ تجاری، بازنشر، توزیع و ساخت نسخهٔ مشتق خارج از حدود این مجوز هستند. متن کامل مجوز، شرایط دقیق استفاده را تعیین می‌کند.",
      action: "متن کامل مجوز",
      brandAction: "وب‌سایت رسمی XenonQode",
    },
    faq: {
      title: "سوالات متداول",
      subtitle: "پاسخ به سوالات رایج درباره این پروژه",
      items: {
        noSignup: {
          q: "آیا برای استفاده از ابزارها نیاز به ثبت‌نام است؟",
          a: "خیر. ابزارها بدون ثبت‌نام قابل استفاده هستند.",
        },
        dataStored: {
          q: "آیا داده‌ها ذخیره می‌شوند؟",
          a: "بسیاری از ابزارها فایل‌ها را روی دستگاه شما پردازش می‌کنند. نحوهٔ پردازش و ذخیره‌سازی را در راهنمای هر ابزار و صفحهٔ حریم خصوصی بخوانید.",
        },
        sizeLimit: {
          q: "آیا محدودیت حجمی وجود دارد؟",
          a: "محدودیت سروری وجود ندارد و میزان پردازش به توان دستگاه بستگی دارد.",
        },
        ads: {
          q: "آیا پروژه تبلیغات دارد؟",
          a: "خیر. محیط پروژه بدون تبلیغات طراحی شده است.",
        },
        offline: {
          q: "آیا امکان استفاده آفلاین وجود دارد؟",
          a: "پس از بارگذاری اولیه، برخی ابزارها به‌صورت آفلاین نیز قابل استفاده هستند.",
        },
        original: {
          q: "این پروژه توسط چه کسی ساخته شده است؟",
          a: "طراحی و توسعهٔ QodeForge بر عهدهٔ تیم XenonQode است.",
        },
        whyFree: {
          q: "QodeForge برای چه کارهایی ساخته شده است؟",
          a: "برای کارهای روزمره‌ای مثل تبدیل و ادغام سند، ویرایش تصویر و بررسی متن و کد در مرورگر.",
        },
      },
    },
  } as const,

  en: {
    back: "Back to home",
    hero: {
      badge: "A XenonQode product",
      titlePrefix: "About",
      description:
        "QodeForge is XenonQode’s online toolbox for files, images, PDFs, text, and code. Open a tool to convert a document, prepare an image, or inspect a piece of code directly in your browser.",
    },
    features: {
      free: {
        title: "Easy access",
        desc: "The tools are available without sign‑up or extra steps, allowing users to get started immediately.",
      },
      privacy: {
        title: "Local processing",
        desc: "Many tools process files directly in your browser. Each tool’s guide explains how it handles data.",
      },
      fast: {
        title: "Fast and intuitive",
        desc: "A clean and straightforward design makes each tool easy to use.",
      },
      product: {
        title: "Built for everyday tasks",
        desc: "Each tool handles a specific task, from merging PDFs and resizing images to checking JSON.",
      },
    },
    story: {
      title: "The XenonQode approach",
      p1: "XenonQode builds QodeForge around tasks you return to often. Each tool gives you a clear path from input to result.",
      p2: "The tools work without an account. Many process files on your device, and each tool’s guide explains its supported inputs and limits.",
      support: {
        title: "Support further development",
        description:
          "If you find this project useful and would like to support its continued development, you can do so voluntarily.",
        button: "Support the project",
      },
    },
    license: {
      title: "QodeForge software license",
      summary: "QodeForge is distributed under a proprietary license for personal and educational use. Commercial use, republication, redistribution, and derivative works fall outside the grant. The full license defines the terms of use.",
      action: "Read the full license",
      brandAction: "Official XenonQode website",
    },
    faq: {
      title: "Frequently asked questions",
      subtitle: "Common questions about this project",
      items: {
        noSignup: {
          q: "Do I need an account to use the tools?",
          a: "No. The tools work without registration.",
        },
        dataStored: {
          q: "Is any data stored?",
          a: "Many tools process files on your device. Check each tool’s guide and the privacy page for processing and storage details.",
        },
        sizeLimit: {
          q: "Are there file size limits?",
          a: "There are no server‑side limits. Processing depends on your device.",
        },
        ads: {
          q: "Are there ads?",
          a: "No. The project is designed without advertisements.",
        },
        offline: {
          q: "Can I use it offline?",
          a: "Some tools work offline after the initial load.",
        },
        original: {
          q: "Who built this project?",
          a: "QodeForge is designed and developed by XenonQode.",
        },
        whyFree: {
          q: "What is the goal of this project?",
          a: "The goal of this project is to provide a set of practical tools that help users complete specific tasks quickly and easily.",
        },
      },
    },
  } as const,
};

export type AboutContent = typeof aboutContent.fa;
