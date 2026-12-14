import { AI_TOOLS, type AiToolId } from "@/config/ai-tools";
import { TOOLS, type Tool } from "@/config/tools";
import { toolsContent } from "@/content/tools.content";
import docs from "@/content/docs/docs.content.json";
import { supplementalDocs } from "@/content/docs/supplemental.docs";
import type { Locale } from "../i18n/locale-detection";
import constraints from "@/content/tool-constraints.json";
import { hasNamedDownload, interfaceContent } from "@/content/docs/interface.content";

type Doc = { id: string; title: string; description: string; features?: string[]; howItWorks?: string[] };
export function toolInfo(tool: Tool, locale: Locale) {
  const item = toolsContent[locale].items[tool.id as keyof typeof toolsContent.fa.items];
  const slug = tool.href.split("/").pop()!;
  const doc = [...docs[locale] as Doc[], ...supplementalDocs[locale]].find(entry => entry.id === slug || entry.id === tool.id);
  return { name: item?.title ?? doc?.title ?? slug, description: item?.description ?? doc?.description ?? "", doc };
}

export function networkNote(tool: Tool, locale: Locale): string {
  const fa = locale === "fa";
  if (tool.id === "prompt-builder") return fa
    ? "پرامپت در مرورگر ساخته می‌شود. اگر قالبی ذخیره کنید، فقط قالب در همین مرورگر می‌ماند و مقادیر واردشده برای فیلدهای متغیر ذخیره نمی‌شوند."
    : "Prompts are built in your browser. Saved templates stay in this browser, and values entered into variable fields are not saved.";
  if (tool.category === "ai") return fa ? "فایل و متن فقط در مرورگر پردازش می‌شوند. هیچ درخواستی به مدل هوش مصنوعی ارسال نمی‌شود و ورودی در مرورگر ذخیره دائمی نمی‌شود. پیش‌نمایش منابع خارجی را بارگذاری نمی‌کند." : "Files and text are processed locally. No AI model receives input, and input is not saved persistently. Preview does not load external resources.";
  if (tool.href.endsWith("/code-editor")) return fa
    ? "فایل‌های ویرایشگر کد در Local Storage مرورگر ذخیره می‌شوند؛ برای حذف آن‌ها از امکانات پاک‌سازی ویرایشگر یا تنظیمات مرورگر استفاده کنید."
    : "The code editor saves its files in browser local storage. Clear them using the editor controls or browser settings.";
  if (tool.id === "audio-editor") return fa
    ? "ویرایش و تبدیل صوت روی دستگاه شما انجام می‌شود. مرورگر ممکن است در اولین تبدیل موتور FFmpeg را دریافت کند."
    : "Editing and conversion run on your device. The browser may download the FFmpeg engine on the first conversion.";
  const remote = ["background-remover", "image-enhancer", "image-to-text", "audio-extractor"].includes(tool.href.split("/").pop()!);
  return fa
    ? `پردازش ورودی در مرورگر انجام می‌شود.${remote ? " بارگذاری اولیه مدل‌ها، بسته‌های زبان یا موتور پردازش به اینترنت نیاز دارد." : ""} ورود آدرس اینترنتی فایل، دریافت منابع خارجی یا نمایش محتوای دارای لینک خارجی ممکن است درخواست شبکه ایجاد کند.`
    : `Input processing takes place in your browser.${remote ? " Initial model, language pack or processing engine downloads require internet access." : ""} Loading a file URL, external resources or content containing external links can make network requests.`;
}

export function guideData(tool: Tool, locale: Locale) {
  const fa = locale === "fa";
  const info = toolInfo(tool, locale);
  const ai = AI_TOOLS[tool.id as AiToolId];
  const workflow = interfaceContent[locale];
  const hasDownload = hasNamedDownload(tool.href.split("/").pop()!);
  const steps = ai ? [...ai.steps[fa ? 0 : 1]] : tool.id === "audio-editor" && info.doc?.howItWorks ? [...info.doc.howItWorks] : fa ? [
    `ورودی موردنیاز «${info.name}» را در بخش ابزار وارد یا انتخاب کنید.`,
    "تنظیمات موجود را متناسب با نتیجه دلخواه انتخاب کنید.",
    "نتیجه و پیام‌های ابزار را بررسی کنید و در صورت وجود گزینه خروجی، آن را ذخیره کنید.",
  ] : [
    `Enter or select the input required by ${info.name}.`,
    "Choose the available settings for your intended result.",
    "Review the result and any messages, then save it if an export option is available.",
  ];
  if (hasDownload) steps.push(workflow.saveStep);
  const input = (constraints as Record<string, { acceptedFormats: string[]; maxFiles?: number }>)[tool.href.split("/").pop()!];
  const formatNote = input?.acceptedFormats.length ? `${fa ? "فرمت‌های ورودی" : "Accepted input formats"}: ${input.acceptedFormats.join(", ")}. ` : "";
  const countNote = input?.maxFiles ? `${fa ? "حداکثر تعداد فایل در هر انتخاب" : "Maximum files per selection"}: ${input.maxFiles}. ` : "";
  const limit = ai ? ai.limit[fa ? 0 : 1] : formatNote + countNote + (fa
    ? "فرمت‌های پذیرفته‌شده و محدودیت‌های ورودی در کنترل‌های همین ابزار مشخص‌اند. ظرفیت فایل و سرعت پردازش به حافظه و توان دستگاه بستگی دارد؛ خروجی را پیش از استفاده بررسی کنید."
    : "Accepted formats and input constraints are shown in this tool's controls. File capacity and processing speed depend on device memory and performance; review the output before use.");
  const faq = fa ? [
    ["آیا استفاده از این ابزار رایگان است؟", "بله؛ استفاده از ابزارهای فعال QodeForge رایگان است و به حساب کاربری نیاز ندارد."],
    ["پردازش داده کجا انجام می‌شود؟", networkNote(tool, locale)],
    ["محدودیت‌های ورودی و خروجی چیست؟", limit],
    ["اگر نتیجه مورد انتظار را نگرفتم چه کنم؟", "فرمت و تنظیمات ورودی را بررسی کنید؛ برای فایل‌های سنگین ورودی کوچک‌تری امتحان کنید و جزئیات خطا را از صفحه تماس گزارش دهید."],
    ["این ابزار چه قابلیت‌هایی دارد؟", info.doc?.features?.join("؛ ") || info.description],
  ] : [
    ["Is this tool free?", "Yes. Active QodeForge tools are free and do not require an account."],
    ["Where is my data processed?", networkNote(tool, locale)],
    ["What are the input and output limitations?", limit],
    ["What if the result is unexpected?", "Check the input format and settings; try a smaller input for large files and report error details through the contact page."],
    ["What can this tool do?", info.doc?.features?.join("; ") || info.description],
  ];
  if (hasDownload) faq.push([workflow.saveQuestion, workflow.saveAnswer], [workflow.activityQuestion, workflow.activityAnswer]);
  const related = TOOLS.filter(other => other.status === "active" && other.category === tool.category && other.id !== tool.id).slice(0, 3);
  return { ...info, steps, limit, faq, related };
}
