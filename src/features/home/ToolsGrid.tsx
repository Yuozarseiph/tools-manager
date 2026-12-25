"use client";
import PanelDropdown from "@/components/ui/PanelDropdown";
import QueuedFileInput from "@/components/ui/QueuedFileInput";
import { usePanelPresence } from "@/hooks/usePanelPresence";

import { AccessibleInput, AccessibleTextarea } from "@/components/ui/AccessibleControls";
import { normaliseOutputName } from "@/lib/files/output-name";
import { getToolUsageCounts, RECENT_TOOLS_EVENT } from "@/lib/utils/recent-tools";
import { buildToolSearchIndex, searchToolIds } from "@/lib/utils/tool-search";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "@/components/common/LocalizedLink";
import {
  ArrowLeft,
  Calculator,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Download,
  FileJson,
  FileText,
  Gamepad2,
  Grid,
  Grid3X3,
  LayoutGrid,
  LayoutList,
  HelpCircle,
  Image as ImageIcon,
  Landmark,
  Maximize2,
  Minimize2,
  Music,
  Palette,
  Pin,
  PinOff,
  Presentation,
  Search,
  Sparkles,
  ShieldCheck,
  SlidersHorizontal,
  Table,
  Upload,
  Wrench,
  X,
} from "@/components/icons";

import { useLanguage } from "@/providers/LanguageContext";
import { TOOLS } from "@/config/tools";
import { toolsContent } from "@/content/tools.content";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useViewportMenu } from "@/hooks/useViewportMenu";

import HelpModal from "./HelpModal";
import { LayoutControls } from "./LayoutControls";
import { PinnedSection } from "./PinnedSection";
import RecentSection from "./RecentSection";
import {
  DEFAULT_LAYOUT,
  LAYOUT_STORAGE_KEY,
  LayoutSettings,
  PinnedLayoutMode,
  ToolsLayoutMode,
  ToolWithText,
} from "./types";

const CATEGORIES = [
  { id: "all", icon: Grid },
  { id: "ai", icon: Sparkles },
  { id: "pdf", icon: FileText },
  { id: "image", icon: ImageIcon },
  { id: "developer", icon: Code2 },
  { id: "security", icon: ShieldCheck },
  { id: "utility", icon: Wrench },
  { id: "excel", icon: Table },
  { id: "audio", icon: Music },
  { id: "powerpoint", icon: Presentation },
  { id: "calculator", icon: Calculator },
  { id: "banking", icon: Landmark },
  { id: "graphics", icon: Palette },
  { id: "game", icon: Gamepad2 },
] as const;

const CATEGORY_COLORS: Record<string, string> = {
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

const getCatColor = (cat: string) => CATEGORY_COLORS[cat] ?? "var(--app-accent)";
const getCatBg = (cat: string) =>
  `color-mix(in srgb, ${getCatColor(cat)} 14%, transparent)`;

type ExportData = {
  pinnedTools: string[];
  exportDate: string;
  version: string;
};

const availableToolIds = new Set(TOOLS.map(tool => tool.id));
const availablePins = (pins: unknown[]) => [...new Set(pins.filter((id): id is string => typeof id === "string" && availableToolIds.has(id)))];
const TOOL_SEARCH_INDEX = buildToolSearchIndex(TOOLS);

const LAYOUT_GRID_CLASSES: Record<ToolsLayoutMode, string> = {
  grid: "tools-grid-two grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3",
  compact: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5",
  tiles: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2",
  list: "grid-cols-1 lg:grid-cols-2 gap-2.5",
};

const PREVIEW_COUNTS: Record<ToolsLayoutMode, number> = {
  grid: 4,
  compact: 5,
  tiles: 6,
  list: 4,
};

const LAYOUT_MODES: readonly {
  id: ToolsLayoutMode;
  icon: typeof Grid;
  fa: string;
  en: string;
}[] = [
  { id: "grid", icon: Grid, fa: "کارت", en: "Cards" },
  { id: "compact", icon: LayoutGrid, fa: "فشرده", en: "Compact" },
  { id: "tiles", icon: Grid3X3, fa: "کاشی", en: "Tiles" },
  { id: "list", icon: LayoutList, fa: "فهرست", en: "List" },
];

const SORT_OPTIONS = [
  { id: "category", en: "Category", fa: "دسته‌بندی" },
  { id: "most-used", en: "Most used", fa: "پراستفاده‌ترین‌های من" },
  { id: "newest", en: "Newest", fa: "جدیدترین‌ها" },
  { id: "popular", en: "Popular", fa: "محبوب‌ترین‌ها" },
  { id: "pinned", en: "Pinned first", fa: "ابتدا پین‌شده‌ها" },
  { id: "name-asc", en: "Name (A–Z)", fa: "نام (صعودی)" },
  { id: "name-desc", en: "Name (Z–A)", fa: "نام (نزولی)" },
] as const;
type ToolSort = typeof SORT_OPTIONS[number]["id"];

const NEW_TOOL_IDS = new Set([
  "video-toolkit",
  "pdf-toolkit",
  "css-studio",
  "data-converter",
  "regex-cron",
  "dev-inspector",
]);

const POPULAR_TOOL_ORDER = [
  "background-remover",
  "image-compressor",
  "video-toolkit",
  "pdf-toolkit",
  "pdf-merge",
  "image-converter",
  "image-resizer",
  "qr-gen",
  "css-studio",
  "json-formatter",
  "data-converter",
  "audio-extractor",
  "word-to-pdf",
  "pdf-to-word",
  "image-enhancer",
];
const POPULAR_RANK = new Map(POPULAR_TOOL_ORDER.map((id, i) => [id, i]));

const ToolCard = memo(function ToolCard({
  tool,
  isPinned,
  onTogglePin,
  theme,
  locale,
  content,
  layout,
  showCategory,
}: {
  tool: ToolWithText;
  isPinned: boolean;
  onTogglePin: (id: string, event: React.MouseEvent) => void;
  theme: any;
  locale: string;
  content: any;
  layout: ToolsLayoutMode;
  showCategory: boolean;
}) {
  const isRTL = locale === "fa";
  const disabledClass =
    tool.status === "coming-soon" ? "pointer-events-none opacity-50 grayscale" : "";
  const categoryLabel = showCategory ? content.categories[tool.category] : undefined;
  const isNew = NEW_TOOL_IDS.has(tool.id);
  const catColor = getCatColor(tool.category);
  const catBg = getCatBg(tool.category);
  const newBadge = isNew ? (
    <span className="ms-1.5 inline-flex shrink-0 items-center rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-extrabold leading-none text-emerald-400">
      {isRTL ? "جدید" : "NEW"}
    </span>
  ) : null;

  const pinButton = (
    <button
      type="button"
      onClick={(event) => onTogglePin(tool.id, event)}
      aria-pressed={isPinned}
      aria-label={
        isPinned
          ? isRTL
            ? `حذف ${tool.title} از پین‌ها`
            : `Unpin ${tool.title}`
          : isRTL
            ? `پین کردن ${tool.title}`
            : `Pin ${tool.title}`
      }
      className={`tool-pin absolute top-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-md ${
        isRTL ? "left-2.5" : "right-2.5"
      }`}
    >
      {isPinned ? (
        <Pin size={14} aria-hidden="true" />
      ) : (
        <PinOff size={14} aria-hidden="true" />
      )}
    </button>
  );

  const cardStyle = { "--card-accent": catColor } as React.CSSProperties;

  if (layout === "tiles") {
    return (
      <article
        style={cardStyle}
        className={`tool-card group relative h-full min-w-0 rounded-lg border ${theme.card} ${theme.border}`}
      >
        <Link
          href={tool.href}
          className={`flex h-full min-h-[54px] items-center gap-2.5 rounded-lg px-3 py-2.5 pe-9 focus-visible:outline-none ${disabledClass}`}
        >
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-transform duration-150 group-hover:scale-105"
            style={{ backgroundColor: catBg }}
          >
            <tool.Icon className="h-[17px] w-[17px]" style={{ color: catColor }} aria-hidden="true" />
          </div>
          <h3
            className={`min-w-0 flex-1 line-clamp-2 text-xs font-bold leading-5 sm:text-[13px] transition-colors group-hover:text-[var(--app-accent)] ${theme.text}`}
          >
            {tool.title}
            {newBadge}
          </h3>
        </Link>
        {pinButton}
      </article>
    );
  }

  if (layout === "compact") {
    return (
      <article
        style={cardStyle}
        className={`tool-card group relative h-full min-w-0 rounded-lg border ${theme.card} ${theme.border}`}
      >
        <Link
          href={tool.href}
          className={`flex h-full flex-col justify-between rounded-lg p-3 focus-visible:outline-none ${disabledClass}`}
        >
          <div>
            <div className="flex min-w-0 items-center gap-2.5 pe-7">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-transform duration-150 group-hover:scale-105"
                style={{ backgroundColor: catBg }}
              >
                <tool.Icon className="h-[17px] w-[17px]" style={{ color: catColor }} aria-hidden="true" />
              </div>
              <h3
                className={`min-w-0 flex-1 truncate text-[13px] font-extrabold leading-5 transition-colors group-hover:text-[var(--app-accent)] ${theme.text}`}
              >
                {tool.title}
                {newBadge}
              </h3>
            </div>
            <p className={`mt-2 line-clamp-2 text-[11.5px] leading-5 ${theme.textMuted}`}>
              {tool.description}
            </p>
          </div>

          {categoryLabel && (
            <div className="mt-2">
              <span
                className={`inline-block max-w-full truncate rounded px-1.5 py-0.5 text-[10px] font-bold leading-4 ${theme.secondary} ${theme.accent}`}
              >
                {categoryLabel}
              </span>
            </div>
          )}
        </Link>
        {pinButton}
      </article>
    );
  }

  if (layout === "list") {
    return (
      <article
        style={cardStyle}
        className={`tool-card group relative h-full min-w-0 rounded-lg border ${theme.card} ${theme.border}`}
      >
        <Link
          href={tool.href}
          className={`flex h-full items-start gap-3.5 rounded-lg p-3.5 pe-10 focus-visible:outline-none ${disabledClass}`}
        >
          <div
            className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105"
            style={{ backgroundColor: catBg }}
          >
            <tool.Icon className="h-5 w-5" style={{ color: catColor }} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                className={`text-sm font-extrabold leading-6 transition-colors group-hover:text-[var(--app-accent)] ${theme.text}`}
              >
                {tool.title}
                {newBadge}
              </h3>
              {categoryLabel && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold leading-4 ${theme.secondary} ${theme.accent}`}
                >
                  {categoryLabel}
                </span>
              )}
            </div>
            <p className={`mt-1 line-clamp-2 text-xs leading-6 ${theme.textMuted}`}>
              {tool.description}
            </p>
          </div>
        </Link>
        {pinButton}
      </article>
    );
  }

  // Default "grid" (Standard readable cards)
  return (
    <article
      style={cardStyle}
      className={`tool-card group relative h-full min-w-0 rounded-xl border ${theme.card} ${theme.border}`}
    >
      <Link
        href={tool.href}
        className={`flex h-full flex-col rounded-xl p-4 focus-visible:outline-none ${disabledClass}`}
      >
        <div className="flex min-w-0 items-center gap-3 pe-7">
          <div
            className="tool-card-icon flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105"
            style={{ backgroundColor: catBg }}
          >
            <tool.Icon className="h-5 w-5" style={{ color: catColor }} aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1">
            <h3
              className={`min-w-0 break-words text-[14.5px] font-extrabold leading-6 transition-colors group-hover:text-[var(--app-accent)] ${theme.text}`}
            >
              {tool.title}
              {newBadge}
            </h3>

            {categoryLabel && (
              <span
                className={`mt-0.5 inline-block max-w-full truncate rounded px-1.5 py-0.5 text-[10px] font-bold leading-4 ${theme.secondary} ${theme.accent}`}
              >
                {categoryLabel}
              </span>
            )}
          </div>
        </div>

        <p
          className={`tool-card-copy mt-2.5 line-clamp-2 text-[12.5px] leading-6 ${theme.textMuted}`}
        >
          {tool.description}
        </p>
      </Link>

      {pinButton}
    </article>
  );
});

ToolCard.displayName = "ToolCard";

export default function ToolsGrid() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const content = toolsContent[locale];
  const isRTL = locale === "fa";

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [scrollSpyCategory, setScrollSpyCategory] = useState("all");
  const [usageCounts, setUsageCounts] = useState<Record<string, number>>({});
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(() => new Set());
  const [sort, setSort] = useState<ToolSort>("category");
  const [pinnedTools, setPinnedTools] = useState<string[]>([]);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [exportFormat, setExportFormat] = useState<"file" | "text">("file");
  const [exportName, setExportName] = useState("");
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState("");
  const [layoutSettings, setLayoutSettings] =
    useState<LayoutSettings>(DEFAULT_LAYOUT);
  const [mobile, setMobile] = useState(false);
  const toolsLayout = layoutSettings.toolsLayout;

  useEffect(() => {
    const query = window.matchMedia("(width < 640px)");
    const update = () => setMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const [showExportHelp, setShowExportHelp] = useState(false);
  const [showImportHelp, setShowImportHelp] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const categoryPresence = usePanelPresence(showCategoryDropdown);
  const exportPresence = usePanelPresence(showExportModal, "modal");
  const importPresence = usePanelPresence(showImportModal, "modal");
  const categoryPanelRef = useViewportMenu(categoryPresence.present);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const categoryBarRef = useRef<HTMLDivElement>(null);
  const catDragRef = useRef<{ down: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    down: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const uiText = useMemo(() => {
    const isFa = locale === "fa";
    return {
      pinnedTitle: isFa ? "ابزارهای پین‌شده" : "Pinned tools",
      noPinned: isFa ? "هنوز ابزاری پین نشده" : "No tools pinned yet",
      exportTitle: isFa ? "خروجی تنظیمات" : "Export settings",
      importTitle: isFa ? "وارد کردن تنظیمات" : "Import settings",
      file: isFa ? "فایل" : "File",
      text: isFa ? "متن" : "Text",
      downloadJson: isFa ? "دانلود فایل JSON" : "Download JSON file",
      copyClipboard: isFa ? "کپی در کلیپ‌بورد" : "Copy to clipboard",
      copied: isFa ? "کپی شد" : "Copied",
      uploadFile: isFa ? "آپلود فایل" : "Upload file",
      or: isFa ? "یا" : "or",
      pasteJson: isFa ? "JSON را اینجا پیست کنید..." : "Paste JSON here...",
      import: isFa ? "وارد کردن" : "Import",
      invalidJson: isFa ? "فرمت JSON نامعتبر است" : "Invalid JSON format",
      category: isFa ? "دسته‌بندی" : "Category",
      searchLabel: isFa ? "جستجو در ابزارها" : "Search tools",
    };
  }, [locale]);

  useEffect(() => {
    try {
      const savedLayout = localStorage.getItem(LAYOUT_STORAGE_KEY);
      if (savedLayout) {
        const saved = JSON.parse(savedLayout);
        const prev = saved.toolsLayout;
        const validModes: ToolsLayoutMode[] = ["grid", "compact", "tiles", "list"];
        const resolvedMode: ToolsLayoutMode = validModes.includes(prev)
          ? prev
          : typeof prev === "string" && (prev.startsWith("list") || prev === "grid-1")
            ? "list"
            : "grid";
        setLayoutSettings({
          ...DEFAULT_LAYOUT,
          pinnedLayout: saved.pinnedLayout ?? DEFAULT_LAYOUT.pinnedLayout,
          toolsLayout: resolvedMode,
          expandAll: Boolean(saved.expandAll),
        });
      }

      const savedPins = localStorage.getItem("tm_pinned_tools");
      if (savedPins) {
        const data = JSON.parse(savedPins);
        setPinnedTools(availablePins(Array.isArray(data.pinnedTools) ? data.pinnedTools : []));
      }
    } catch (error) {
      console.error("Failed to load settings:", error);
    }
  }, []);

  useEffect(() => {
    if (!showCategoryDropdown) return;

    const handler = (event: MouseEvent) => {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(event.target as Node)
      ) {
        setShowCategoryDropdown(false);
      }
    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showCategoryDropdown]);

  const saveLayoutSettings = useCallback((settings: LayoutSettings) => {
    localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(settings));
  }, []);

  const handleToolsLayoutChange = useCallback(
    (layout: ToolsLayoutMode) => {
      setLayoutSettings((previous) => {
        const next = { ...previous, toolsLayout: layout };
        saveLayoutSettings(next);
        return next;
      });
    },
    [saveLayoutSettings],
  );

  const handlePinnedLayoutChange = useCallback(
    (layout: PinnedLayoutMode) => {
      setLayoutSettings((previous) => {
        const next = { ...previous, pinnedLayout: layout };
        saveLayoutSettings(next);
        return next;
      });
    },
    [saveLayoutSettings],
  );

  const savePinnedTools = useCallback((pins: string[]) => {
    localStorage.setItem(
      "tm_pinned_tools",
      JSON.stringify({
        pinnedTools: pins,
        exportDate: new Date().toISOString(),
        version: "1.0",
      }),
    );
  }, []);

  const togglePin = useCallback(
    (toolId: string, event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();

      setPinnedTools((previous) => {
        const next = previous.includes(toolId)
          ? previous.filter((id) => id !== toolId)
          : [...previous, toolId];

        savePinnedTools(next);
        return next;
      });
    },
    [savePinnedTools],
  );

  const removePin = useCallback(
    (toolId: string, event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();

      setPinnedTools((previous) => {
        const next = previous.filter((id) => id !== toolId);
        savePinnedTools(next);
        return next;
      });
    },
    [savePinnedTools],
  );

  const toolsWithText = useMemo<ToolWithText[]>(
    () =>
      TOOLS.map((tool) => {
        const item = content.items[tool.id as keyof typeof content.items];

        return item
          ? {
              ...tool,
              title: item.title,
              description: item.description,
              badge: item.badge,
            }
          : {
              ...tool,
              title: tool.id,
              description: "",
              badge: undefined,
            };
      }),
    [content],
  );

  const pinnedToolsList = useMemo(() => {
    const seen = new Set<string>();

    return toolsWithText.filter((tool) => {
      if (pinnedTools.includes(tool.id) && !seen.has(tool.id)) {
        seen.add(tool.id);
        return true;
      }
      return false;
    });
  }, [toolsWithText, pinnedTools]);

  const filteredTools = useMemo(() => {
    let result = toolsWithText;

    if (activeCategory !== "all") {
      result = result.filter((tool) => tool.category === activeCategory);
    }

    const query = searchQuery.trim();
    if (query) {
      const matchedIds = searchToolIds(TOOL_SEARCH_INDEX, query);
      const byId = new Map(result.map((tool) => [tool.id, tool]));
      result = matchedIds
        .map((id) => byId.get(id))
        .filter((tool): tool is ToolWithText => tool !== undefined);
    }

    return result;
  }, [searchQuery, activeCategory, toolsWithText]);

  const resultGroups = useMemo(() => {
    const collator = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    const byName = (a: ToolWithText, b: ToolWithText) => collator.compare(a.title, b.title);
    if (sort === "category") {
      return CATEGORIES.flatMap(({ id, icon }) => {
        if (id === "all") return [];
        const tools = filteredTools.filter((tool) => tool.category === id);
        return tools.length ? [{ id, icon, tools }] : [];
      });
    }
    const pins = new Set(pinnedTools);
    const tools = [...filteredTools].sort((a, b) => {
      if (sort === "most-used") {
        const diff = (usageCounts[b.id] ?? 0) - (usageCounts[a.id] ?? 0);
        if (diff !== 0) return diff;
        const rankA = POPULAR_RANK.get(a.id) ?? 999;
        const rankB = POPULAR_RANK.get(b.id) ?? 999;
        return rankA - rankB || byName(a, b);
      }
      if (sort === "newest") {
        return Number(NEW_TOOL_IDS.has(b.id)) - Number(NEW_TOOL_IDS.has(a.id)) || byName(a, b);
      }
      if (sort === "popular") {
        const rankA = POPULAR_RANK.get(a.id) ?? 999;
        const rankB = POPULAR_RANK.get(b.id) ?? 999;
        return rankA - rankB || byName(a, b);
      }
      if (sort === "pinned") {
        return Number(pins.has(b.id)) - Number(pins.has(a.id)) || byName(a, b);
      }
      return sort === "name-desc" ? byName(b, a) : byName(a, b);
    });
    return tools.length ? [{ id: "all" as const, icon: Grid, tools }] : [];
  }, [filteredTools, locale, pinnedTools, sort, usageCounts]);

  const handleToggleExpandAll = useCallback(() => {
    setLayoutSettings((previous) => {
      const next = { ...previous, expandAll: !previous.expandAll };
      saveLayoutSettings(next);
      return next;
    });
  }, [saveLayoutSettings]);

  const previewCount = PREVIEW_COUNTS[toolsLayout];
  const previewCategories =
    activeCategory === "all" &&
    !searchQuery.trim() &&
    sort === "category" &&
    !layoutSettings.expandAll;
  const gridClass = `grid ${LAYOUT_GRID_CLASSES[toolsLayout]}`;
  const renderTool = (tool: ToolWithText, showCategory: boolean) => (
    <ToolCard
      key={tool.id}
      tool={tool}
      isPinned={pinnedTools.includes(tool.id)}
      onTogglePin={togglePin}
      theme={theme}
      locale={locale}
      content={content}
      layout={toolsLayout}
      showCategory={showCategory}
    />
  );

  const getExportData = useCallback(
    (): ExportData => ({
      pinnedTools,
      exportDate: new Date().toISOString(),
      version: "1.0",
    }),
    [pinnedTools],
  );

  const handleExportFile = useCallback(() => {
    const blob = new Blob([JSON.stringify(getExportData(), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = normaliseOutputName(exportName, `pinned-tools-${new Date().toISOString().split("T")[0]}.json`);
    anchor.click();
    URL.revokeObjectURL(url);
    setShowExportModal(false);
  }, [getExportData, exportName]);

  const handleCopyToClipboard = useCallback(async () => {
    await navigator.clipboard.writeText(
      JSON.stringify(getExportData(), null, 2),
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }, [getExportData]);

  const handleImportFile = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        try {
          const data = JSON.parse(loadEvent.target?.result as string);
          if (data.pinnedTools && Array.isArray(data.pinnedTools)) {
            const unique = availablePins(data.pinnedTools);
            setPinnedTools(unique);
            savePinnedTools(unique);
            setShowImportModal(false);
          }
        } catch {
          alert(uiText.invalidJson);
        }
      };
      reader.readAsText(file);
    },
    [savePinnedTools, uiText.invalidJson],
  );

  const handleImportText = useCallback(() => {
    try {
      const data = JSON.parse(importText);
      if (data.pinnedTools && Array.isArray(data.pinnedTools)) {
        const unique = availablePins(data.pinnedTools);
        setPinnedTools(unique);
        savePinnedTools(unique);
        setImportText("");
        setShowImportModal(false);
      }
    } catch {
      alert(uiText.invalidJson);
    }
  }, [importText, savePinnedTools, uiText.invalidJson]);

  useEffect(() => {
    const syncUsage = () => setUsageCounts(getToolUsageCounts());
    syncUsage();
    window.addEventListener(RECENT_TOOLS_EVENT, syncUsage);
    return () => window.removeEventListener(RECENT_TOOLS_EVENT, syncUsage);
  }, []);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        setShowBackToTop(window.scrollY > 420);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const isScrollSpyMode = sort === "category" && activeCategory === "all" && !searchQuery.trim();

  useEffect(() => {
    if (!isScrollSpyMode) {
      setScrollSpyCategory(activeCategory);
      return;
    }
    let raf = 0;
    const updateSpy = () => {
      raf = 0;
      let current = "all";
      for (const cat of CATEGORIES) {
        if (cat.id === "all") continue;
        const el = document.getElementById(`tools-category-${cat.id}`);
        if (el && el.getBoundingClientRect().top <= 165) {
          current = cat.id;
        }
      }
      setScrollSpyCategory((prev) => (prev === current ? prev : current));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(updateSpy);
    };
    updateSpy();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [isScrollSpyMode, activeCategory]);

  // Keep the active pill visible inside the horizontal bar when scrolling
  useEffect(() => {
    const bar = categoryBarRef.current;
    if (!bar) return;
    const activeBtn = bar.querySelector<HTMLElement>(`[data-cat-pill="${scrollSpyCategory}"]`);
    if (!activeBtn) return;
    const barRect = bar.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    if (btnRect.left < barRect.left + 12 || btnRect.right > barRect.right - 12) {
      activeBtn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [scrollSpyCategory]);

  const activeCategoryData =
    CATEGORIES.find((category) => category.id === activeCategory) ??
    CATEGORIES[0];
  const ActiveCategoryIcon = activeCategoryData.icon;
  const activeCategoryLabel =
    content.categories[
      activeCategory as keyof typeof content.categories
    ];

  return (
    <section
      id="tools-workspace"
      aria-label={locale === "fa" ? "فهرست ابزارها" : "Tools directory"}
      className="mx-auto w-full max-w-7xl scroll-mt-16 space-y-3.5 px-4 pb-16 pt-4 sm:px-6 sm:pt-5 lg:px-8"
    >
      {/* Search + Filters immediately above the fold */}
      <div className="tools-toolbar">
        <div className="tools-search-field relative">
          <label htmlFor="tools-search" className="sr-only">
            {uiText.searchLabel}
          </label>

          <Search
            size={15}
            aria-hidden="true"
            className={`pointer-events-none absolute z-10 top-1/2 -translate-y-1/2 ${
              isRTL ? "right-3" : "left-3"
            } ${theme.textMuted}`}
          />

          <AccessibleInput
            id="tools-search"
            hasVisibleLabel
            style={{ paddingInline: "2.25rem" }}
            type="search"
            value={searchQuery}
            placeholder={content.search.placeholder}
            onChange={(event) => {
              setSearchQuery(event.target.value);
            }}
            className={`h-9 w-full rounded-lg border bg-transparent py-1.5 text-xs sm:text-sm outline-none transition-colors focus:border-[var(--app-accent)] ${theme.border} ${theme.text}`}
            dir={isRTL ? "rtl" : "ltr"}
          />

          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className={`absolute z-10 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded ${
                isRTL ? "left-2" : "right-2"
              } ${theme.secondary} ${theme.textMuted}`}
              aria-label={isRTL ? "پاک کردن جستجو" : "Clear search"}
            >
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="tools-filters">
          <div ref={categoryDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setShowCategoryDropdown((value) => !value)}
              aria-expanded={showCategoryDropdown}
              aria-haspopup="menu"
              onKeyDown={(event) => {
                if (event.key === "Escape") setShowCategoryDropdown(false);
              }}
              className={`ui-control flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold ${theme.card} ${theme.text}`}
            >
              <ActiveCategoryIcon size={15} className={theme.accent} aria-hidden="true" />
              <span>{activeCategoryLabel}</span>
              <ChevronDown
                size={13}
                aria-hidden="true"
                className={`${theme.textMuted} ${
                  showCategoryDropdown ? "rotate-180" : ""
                }`}
              />
            </button>

            {categoryPresence.present && (
              <div
                role="menu"
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setShowCategoryDropdown(false);
                    categoryDropdownRef.current?.querySelector("button")?.focus();
                  }
                }}
                {...categoryPresence.attributes}
                ref={categoryPanelRef}
                className={`absolute top-full z-50 mt-1.5 max-h-[70dvh] overflow-y-auto category-menu w-[min(19rem,calc(100vw-2rem))] rounded-xl border p-1.5 shadow-xl bg-[var(--app-menu)] ${
                  isRTL ? "left-0" : "right-0"
                } ${theme.border}`}
              >
                <div className="grid grid-cols-2 gap-1">
                  {CATEGORIES.map((category) => {
                    const Icon = category.icon;
                    const active = activeCategory === category.id;
                    const label =
                      content.categories[
                        category.id as keyof typeof content.categories
                      ];
                    const count =
                      category.id === "all"
                        ? TOOLS.length
                        : TOOLS.filter(
                            (tool) => tool.category === category.id,
                          ).length;

                    return (
                      <button
                        key={category.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        onClick={() => {
                          setActiveCategory(category.id);
                          setShowCategoryDropdown(false);
                        }}
                        className={`flex min-h-8 items-center gap-2 rounded-md px-2 py-1.5 text-start ${
                          active
                            ? `${theme.secondary} ${theme.accent}`
                            : `${theme.text} hover:bg-black/5 dark:hover:bg-white/5`
                        }`}
                      >
                        <Icon className="shrink-0" size={15} aria-hidden="true" />
                        <span className="flex min-w-0 flex-1 items-center gap-1.5">
                          <span className="truncate text-xs font-semibold">
                            {label}
                          </span>
                          <span className="ms-auto shrink-0 text-[11px] text-[var(--app-text-muted)]">
                            {count}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <PanelDropdown
            label={isRTL ? "مرتب‌سازی ابزارها" : "Sort tools"}
            options={SORT_OPTIONS.map((option) => ({
              value: option.id,
              label: option[locale],
            }))}
            value={sort}
            onChange={(value) => {
              const option = SORT_OPTIONS.find(({ id }) => id === value);
              if (option) setSort(option.id);
            }}
            className="tools-sort-trigger h-9 min-w-[145px]"
          />

          {/* 4-mode readable layout switcher */}
          <div
            role="group"
            aria-label={isRTL ? "چیدمان نمایش ابزارها" : "Tools layout mode"}
            className={`inline-flex h-9 items-center gap-0.5 rounded-lg border p-0.5 ${theme.card} ${theme.border}`}
          >
            {LAYOUT_MODES.map((mode) => {
              const Icon = mode.icon;
              const active = toolsLayout === mode.id;
              const label = isRTL ? mode.fa : mode.en;
              return (
                <button
                  key={mode.id}
                  type="button"
                  title={label}
                  aria-pressed={active}
                  onClick={() => handleToolsLayoutChange(mode.id)}
                  className={`inline-flex h-full items-center justify-center gap-1.5 rounded-md px-2 text-xs font-bold transition-colors ${
                    active
                      ? `${theme.secondary} ${theme.accent}`
                      : `${theme.textMuted} hover:text-[var(--app-text)]`
                  }`}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span className="hidden md:inline">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 1-click sticky color-coded category quick-pills (only in category sort mode) */}
      {sort === "category" && (
      <div
        ref={categoryBarRef}
        role="tablist"
        aria-label={isRTL ? "دسته‌بندی ابزارها" : "Tool categories"}
        onWheel={(e) => {
          const el = categoryBarRef.current;
          if (!el || el.scrollWidth <= el.clientWidth) return;
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.preventDefault();
            el.scrollLeft += e.deltaY;
          }
        }}
        onMouseDown={(e) => {
          const el = categoryBarRef.current;
          if (!el) return;
          catDragRef.current = { down: true, startX: e.clientX, scrollLeft: el.scrollLeft, moved: false };
        }}
        onMouseMove={(e) => {
          const el = categoryBarRef.current;
          if (!el || !catDragRef.current.down) return;
          const dx = e.clientX - catDragRef.current.startX;
          if (Math.abs(dx) > 5) catDragRef.current.moved = true;
          el.scrollLeft = catDragRef.current.scrollLeft - dx;
        }}
        onMouseUp={() => {
          catDragRef.current.down = false;
        }}
        onMouseLeave={() => {
          catDragRef.current.down = false;
        }}
        className={`sticky top-[calc(env(safe-area-inset-top,0px)+4.1rem)] sm:top-[4.55rem] z-30 -mx-4 flex cursor-grab active:cursor-grabbing select-none gap-1.5 overflow-x-auto bg-[var(--app-bg)]/95 px-4 py-2 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
      >
        {CATEGORIES.map((category) => {
          const Icon = category.icon;
          const active = isScrollSpyMode
            ? scrollSpyCategory === category.id
            : activeCategory === category.id;
          const color = getCatColor(category.id);
          const label =
            content.categories[category.id as keyof typeof content.categories];
          return (
            <button
              key={category.id}
              data-cat-pill={category.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                if (catDragRef.current.moved) {
                  catDragRef.current.moved = false;
                  return;
                }
                if (isScrollSpyMode) {
                  if (category.id === "all") {
                    setScrollSpyCategory("all");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                    return;
                  }
                  const target = document.getElementById(`tools-category-${category.id}`);
                  if (target) {
                    setScrollSpyCategory(category.id);
                    target.scrollIntoView({ behavior: "smooth", block: "start" });
                    return;
                  }
                }
                setActiveCategory(category.id);
              }}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-bold transition-colors ${
                active ? theme.text : `${theme.card} ${theme.border} ${theme.textMuted} hover:text-[var(--app-text)]`
              }`}
              style={
                active
                  ? {
                      borderColor: color,
                      backgroundColor: `color-mix(in srgb, ${color} 15%, transparent)`,
                      color,
                    }
                  : undefined
              }
            >
              <Icon size={14} style={{ color: active ? color : category.id === "all" ? undefined : color }} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
      )}

      <PinnedSection
        pinnedTools={pinnedToolsList}
        onRemove={removePin}
        onExport={() => setShowExportModal(true)}
        onImport={() => setShowImportModal(true)}
        layout={layoutSettings.pinnedLayout}
        theme={theme}
        uiText={uiText}
        locale={locale}
        layoutControls={
          <LayoutControls
            mobile={mobile}
            pinnedLayout={layoutSettings.pinnedLayout}
            onPinnedLayoutChange={handlePinnedLayoutChange}
            theme={theme}
            locale={locale}
          />
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <p className="tools-result-count" role="status" aria-live="polite" aria-atomic="true">
          {filteredTools.length.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")}{" "}
          {locale === "fa" ? "ابزار آماده استفاده" : "tools ready"}
        </p>
      </div>

      <div className="space-y-6">
        {resultGroups.length ? resultGroups.map(({ id, icon: Icon, tools }) => {
          const title = content.categories[id];
          const showCategoryInCard = id === "all";

          return (
            <section
              key={id}
              aria-label={id === "all" ? (isRTL ? "نتایج ابزارها" : "Tool results") : undefined}
              aria-labelledby={id === "all" ? undefined : `tools-category-${id}`}
            >
              {id !== "all" && (
                <div className={`mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b pb-2 ${theme.border}`}>
                  <h2 id={`tools-category-${id}`} className={`scroll-mt-32 flex items-center gap-2 text-sm font-extrabold sm:text-[15px] ${theme.text}`}>
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-md"
                      style={{ backgroundColor: getCatBg(id) }}
                    >
                      <Icon size={15} style={{ color: getCatColor(id) }} aria-hidden="true" />
                    </span>
                    <span>{title}</span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[11px] font-bold leading-none"
                      style={{ backgroundColor: getCatBg(id), color: getCatColor(id) }}
                    >
                      {tools.length.toLocaleString(isRTL ? "fa-IR" : "en-US")}
                    </span>
                  </h2>
                </div>
              )}
              <div className={gridClass}>
                {tools.map((t) => renderTool(t, showCategoryInCard))}
              </div>
            </section>
          );
        }) : (
          <div
            className={`col-span-full flex min-h-56 flex-col items-center justify-center rounded-xl border border-dashed px-5 text-center ${theme.border}`}
          >
            <Search size={24} className={theme.textMuted} aria-hidden="true" />
            <p className={`mt-3 text-sm font-black ${theme.text}`}>
              {content.empty.title}
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory("all");
                setSearchQuery("");
              }}
              className={`mt-3 rounded-lg px-4 py-2 text-sm font-black focus-visible:outline-none ${theme.secondary} ${theme.accent}`}
            >
              {content.empty.showAll}
            </button>
          </div>
        )}
      </div>

      {exportPresence.present && (
        <SettingsModal
          presence={exportPresence.attributes}
          title={uiText.exportTitle}
          onClose={() => setShowExportModal(false)}
          theme={theme}
          locale={locale}
          onHelp={() => setShowExportHelp(true)}
        >
          <div className="space-y-4">
            <div className={`grid grid-cols-2 gap-1 rounded-lg p-1 ${theme.secondary}`}>
              <button
                type="button"
                onClick={() => setExportFormat("file")}
                aria-pressed={exportFormat === "file"}
                className={`rounded-md px-3 py-2 text-xs font-black ${
                  exportFormat === "file"
                    ? `${theme.card} ${theme.text} shadow-sm`
                    : theme.textMuted
                }`}
              >
                <FileJson size={15} className="me-1.5 inline" aria-hidden="true" />
                {uiText.file}
              </button>
              <button
                type="button"
                onClick={() => setExportFormat("text")}
                aria-pressed={exportFormat === "text"}
                className={`rounded-md px-3 py-2 text-xs font-black ${
                  exportFormat === "text"
                    ? `${theme.card} ${theme.text} shadow-sm`
                    : theme.textMuted
                }`}
              >
                <Copy size={15} className="me-1.5 inline" aria-hidden="true" />
                {uiText.text}
              </button>
            </div>

            {exportFormat === "file" ? (
              <>
              <label className={`block space-y-2 text-sm ${theme.text}`}>
                <span>{locale === "fa" ? "نام فایل خروجی (اختیاری)" : "Output filename (optional)"}</span>
                <AccessibleInput value={exportName} onChange={event => setExportName(event.target.value)} maxLength={160} placeholder={locale === "fa" ? "نام خودکار؛ پسوند JSON خودکار اضافه می‌شود" : "Automatic name; JSON extension is added automatically"} className={`w-full rounded-lg border px-3 py-2 ${theme.border} ${theme.bg} ${theme.text}`} dir="auto" />
              </label>
              <button data-file-control="download" data-testid="download-result"
                type="button"
                onClick={handleExportFile}
                className={`flex min-h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-black text-white ${theme.primary}`}
              >
                <Download size={16} aria-hidden="true" />
                {uiText.downloadJson}
              </button>
              </>
            ) : (
              <>
                <AccessibleTextarea
                  readOnly
                  aria-label={uiText.text}
                  value={JSON.stringify(getExportData(), null, 2)}
                  className={`h-44 w-full resize-none rounded-lg border p-3.5 font-mono text-xs ${theme.border} ${theme.bg} ${theme.text}`}
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={handleCopyToClipboard}
                  className={`flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border text-sm font-black ${theme.card} ${theme.border} ${theme.text}`}
                >
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  {copied ? uiText.copied : uiText.copyClipboard}
                </button>
              </>
            )}
          </div>
        </SettingsModal>
      )}

      {importPresence.present && (
        <SettingsModal
          presence={importPresence.attributes}
          title={uiText.importTitle}
          onClose={() => {
            setShowImportModal(false);
            setImportText("");
          }}
          theme={theme}
          locale={locale}
          onHelp={() => setShowImportHelp(true)}
        >
          <div className="space-y-4">
            <button data-file-target="fileInputRef" data-file-control="pick"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border text-sm font-black ${theme.card} ${theme.border} ${theme.text}`}
            >
              <Upload size={16} aria-hidden="true" />
              {uiText.uploadFile}
            </button>

            <QueuedFileInput data-file-target="fileInputRef"
              ref={fileInputRef}
              accept=".json"
              onChange={handleImportFile}
              className="hidden"
            />

            <div className={`text-center text-xs ${theme.textMuted}`}>
              {uiText.or}
            </div>

            <AccessibleTextarea
              aria-label={uiText.pasteJson}
              placeholder={uiText.pasteJson}
              value={importText}
              onChange={(event) => setImportText(event.target.value)}
              className={`h-36 w-full resize-none rounded-lg border p-3.5 font-mono text-xs ${theme.border} ${theme.bg} ${theme.text}`}
              dir="ltr"
            />

            <button
              type="button"
              onClick={handleImportText}
              disabled={!importText}
              className={`min-h-10 w-full rounded-lg text-sm font-black text-white disabled:opacity-40 ${theme.primary}`}
            >
              {uiText.import}
            </button>
          </div>
        </SettingsModal>
      )}

      <HelpModal
        isOpen={showExportHelp}
        onClose={() => setShowExportHelp(false)}
        theme={theme}
        locale={locale}
        type="export"
      />
      <HelpModal
        isOpen={showImportHelp}
        onClose={() => setShowImportHelp(false)}
        theme={theme}
        locale={locale}
        type="import"
      />
      {showBackToTop && (
        <button
          type="button"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: "smooth" });
            setTimeout(() => document.getElementById("tools-search")?.focus(), 350);
          }}
          aria-label={isRTL ? "بازگشت به بالا و جستجو" : "Back to top & search"}
          className={`fixed bottom-20 sm:bottom-6 z-40 inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold shadow-lg backdrop-blur-md transition-transform hover:scale-105 ${
            isRTL ? "left-4 sm:left-6" : "right-4 sm:right-6"
          } ${theme.card} ${theme.border} ${theme.text}`}
        >
          <ChevronDown size={15} className={`rotate-180 ${theme.accent}`} aria-hidden="true" />
          <Search size={14} className={theme.accent} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}

function SettingsModal({
  presence,
  title,
  onClose,
  children,
  theme,
  locale,
  onHelp,
}: {
  presence: ReturnType<typeof usePanelPresence>["attributes"];
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  theme: any;
  locale: string;
  onHelp: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[150] flex items-end justify-center bg-black/45 p-3 backdrop-blur-[2px] sm:items-center"
      role="dialog"
      {...presence}
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-md overflow-hidden rounded-xl border shadow-2xl ${theme.card} ${theme.border}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className={`flex items-center justify-between border-b px-4 py-3.5 ${theme.border}`}
        >
          <div className="flex items-center gap-2">
            <h3
              id="settings-modal-title"
              className={`text-base font-black ${theme.text}`}
            >
              {title}
            </h3>
            <button
              type="button"
              onClick={onHelp}
              className={`flex h-7 w-7 items-center justify-center rounded-md ${theme.secondary} ${theme.textMuted}`}
              aria-label={locale === "fa" ? "راهنما" : "Help"}
            >
              <HelpCircle size={14} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`flex h-8 w-8 items-center justify-center rounded-md ${theme.secondary} ${theme.text}`}
            aria-label={locale === "fa" ? "بستن" : "Close"}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}
