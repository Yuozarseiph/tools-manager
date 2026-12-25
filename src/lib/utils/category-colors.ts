export const CATEGORY_COLORS: Record<string, string> = {
  ai: "#8b5cf6",
  pdf: "#f43f5e",
  image: "#0ea5e9",
  developer: "#10b981",
  security: "#14b8a6",
  utility: "#ec4899",
  excel: "#22c55e",
  audio: "#f59e0b",
  powerpoint: "#f97316",
  calculator: "#6366f1",
  banking: "#eab308",
  graphics: "#d946ef",
  game: "#06b6d4",
};

export const getCatColor = (cat: string) => CATEGORY_COLORS[cat] ?? "var(--app-accent)";
export const getCatBg = (cat: string) => `color-mix(in srgb, ${getCatColor(cat)} 14%, transparent)`;
