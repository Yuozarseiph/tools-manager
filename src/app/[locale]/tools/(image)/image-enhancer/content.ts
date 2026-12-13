import { useLanguage } from "@/providers/LanguageContext";
const content = {
 fa: {title:"افزایش کیفیت تصویر با هوش مصنوعی",description:"با Real-ESRGAN کیفیت و رزولوشن تصویر را به‌صورت محلی افزایش دهید؛ بدون آپلود فایل."},
 en: {title:"AI Image Enhancer",description:"Enhance image detail and resolution locally with Real-ESRGAN. No image uploads."},
};
export function useImageEnhancerPageContent(){return content[useLanguage().locale];}
export function getImageEnhancerSeo(locale:"fa"|"en"){return {...content[locale],title:content[locale].title+" | QodeForge"};}
