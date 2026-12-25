import { TOOLS } from "@/config/tools";

export const RECENT_TOOLS_KEY = "tm_recent_tools";
export const TOOL_USAGE_KEY = "tm_tool_usage";
export const PINNED_TOOLS_KEY = "tm_pinned_tools";
export const RECENT_TOOLS_EVENT = "qodeforge-recent-tools";
export const COMMAND_PALETTE_EVENT = "qodeforge-command-palette";

const MAX_RECENT = 8;
const activeToolIds = new Set(TOOLS.filter((t) => t.status === "active").map((t) => t.id));
const hrefToToolId = new Map(TOOLS.map((t) => [t.href, t.id]));

export function getRecentToolIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENT_TOOLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((id): id is string => typeof id === "string" && activeToolIds.has(id)))].slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

export function getToolUsageCounts(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(TOOL_USAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (activeToolIds.has(k) && typeof v === "number" && v > 0) out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export function recordRecentTool(toolId: string): string[] {
  if (typeof window === "undefined" || !activeToolIds.has(toolId)) return [];
  const next = [toolId, ...getRecentToolIds().filter((id) => id !== toolId)].slice(0, MAX_RECENT);
  try {
    localStorage.setItem(RECENT_TOOLS_KEY, JSON.stringify(next));
    const counts = getToolUsageCounts();
    counts[toolId] = (counts[toolId] ?? 0) + 1;
    localStorage.setItem(TOOL_USAGE_KEY, JSON.stringify(counts));
    window.dispatchEvent(new CustomEvent(RECENT_TOOLS_EVENT, { detail: next }));
  } catch {
    // Ignore storage quota / private mode failures.
  }
  return next;
}

export function clearRecentTools(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(RECENT_TOOLS_KEY);
    window.dispatchEvent(new CustomEvent(RECENT_TOOLS_EVENT, { detail: [] }));
  } catch {
    // Ignore storage errors.
  }
}

export function getToolIdFromPath(pathname: string): string | undefined {
  const clean = pathname.replace(/\/+$/, "") || "/";
  return hrefToToolId.get(clean);
}

export function getPinnedToolIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PINNED_TOOLS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const list: unknown[] = Array.isArray(parsed?.pinnedTools) ? parsed.pinnedTools : [];
    return [...new Set(list.filter((id): id is string => typeof id === "string" && activeToolIds.has(id)))];
  } catch {
    return [];
  }
}

export function openCommandPalette(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(COMMAND_PALETTE_EVENT));
}

export interface PendingHandoff {
  targetToolId: string;
  files?: File[];
  text?: string;
  createdAt: number;
}

let pendingHandoff: PendingHandoff | null = null;
const HANDOFF_TTL_MS = 15_000;

export function setPendingHandoff(handoff: Omit<PendingHandoff, "createdAt">): void {
  pendingHandoff = { ...handoff, createdAt: Date.now() };
}

export function consumePendingHandoff(toolId: string): PendingHandoff | null {
  if (!pendingHandoff) return null;
  if (Date.now() - pendingHandoff.createdAt > HANDOFF_TTL_MS) {
    pendingHandoff = null;
    return null;
  }
  if (pendingHandoff.targetToolId !== toolId) return null;
  const current = pendingHandoff;
  pendingHandoff = null;
  return current;
}

export type DropMatchKind =
  | "image"
  | "pdf"
  | "word"
  | "excel"
  | "audio"
  | "video"
  | "html"
  | "json"
  | "markdown"
  | "code"
  | "text"
  | "other";

export interface DropMatchResult {
  kind: DropMatchKind;
  toolIds: string[];
}

const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "webp", "avif", "gif", "bmp", "ico", "tiff", "tif", "heic", "heif", "psd", "svg"]);
const EXCEL_EXTS = new Set(["xlsx", "xls", "csv", "ods", "tsv"]);
const WORD_EXTS = new Set(["doc", "docx", "rtf", "odt"]);
const AUDIO_EXTS = new Set(["mp3", "wav", "ogg", "m4a", "flac", "aac", "opus", "wma"]);
const VIDEO_EXTS = new Set(["mp4", "webm", "mkv", "mov", "avi", "m4v"]);
const CODE_EXTS = new Set(["js", "jsx", "ts", "tsx", "py", "css", "scss", "sql", "xml", "php", "java", "c", "cpp", "h", "rs", "go", "sh", "yaml", "yml", "toml"]);

function extOf(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx + 1).toLowerCase() : "";
}

function onlyActive(ids: string[]): string[] {
  return ids.filter((id) => activeToolIds.has(id));
}

export function matchToolsForFile(file: { name: string; type: string }): DropMatchResult {
  const ext = extOf(file.name);
  const type = (file.type || "").toLowerCase();

  if (type.startsWith("image/") || IMAGE_EXTS.has(ext)) {
    return {
      kind: "image",
      toolIds: onlyActive([
        "image-editor",
        "image-compressor",
        "image-converter",
        "background-remover",
        "image-resizer",
        "image-enhancer",
        "image-to-pdf",
        "image-to-text",
        "image-to-svg",
        "exif-remover",
        "color-picker",
        "qr-reader",
      ]),
    };
  }

  if (type === "application/pdf" || ext === "pdf") {
    return {
      kind: "pdf",
      toolIds: onlyActive(["pdf-toolkit", "pdf-editor", "pdf-merge", "pdf-to-image", "pdf-to-word", "file-to-markdown"]),
    };
  }

  if (WORD_EXTS.has(ext) || type.includes("wordprocessingml") || type === "application/msword") {
    return {
      kind: "word",
      toolIds: onlyActive(["word-to-pdf", "file-to-markdown"]),
    };
  }

  if (EXCEL_EXTS.has(ext) || type.includes("spreadsheetml") || type === "text/csv") {
    return {
      kind: "excel",
      toolIds: onlyActive(["excel-viewer", "excel-editor", "excel-chart", "data-converter", "file-to-markdown"]),
    };
  }

  if (type.startsWith("audio/") || AUDIO_EXTS.has(ext)) {
    return {
      kind: "audio",
      toolIds: onlyActive(["audio-editor", "send-forge"]),
    };
  }

  if (type.startsWith("video/") || VIDEO_EXTS.has(ext)) {
    return {
      kind: "video",
      toolIds: onlyActive(["video-toolkit", "audio-extractor", "send-forge"]),
    };
  }

  if (ext === "html" || ext === "htm" || type === "text/html") {
    return {
      kind: "html",
      toolIds: onlyActive(["html-to-pptx", "code-editor", "file-to-markdown", "text-diff"]),
    };
  }

  if (ext === "json" || type === "application/json") {
    return {
      kind: "json",
      toolIds: onlyActive(["json-formatter", "data-converter", "code-editor", "text-diff", "sensitive-data-redactor"]),
    };
  }

  if (ext === "md" || ext === "markdown" || type === "text/markdown") {
    return {
      kind: "markdown",
      toolIds: onlyActive(["markdown-preview", "text-to-pdf", "text-cleaner", "word-counter", "text-chunker"]),
    };
  }

  if (CODE_EXTS.has(ext)) {
    return {
      kind: "code",
      toolIds: onlyActive(["code-editor", "code-visualizer", "text-diff", "sensitive-data-redactor", "project-to-markdown"]),
    };
  }

  if (ext === "txt" || type.startsWith("text/")) {
    return {
      kind: "text",
      toolIds: onlyActive(["text-cleaner", "word-counter", "text-diff", "text-chunker", "text-to-pdf", "sensitive-data-redactor", "file-to-markdown"]),
    };
  }

  return {
    kind: "other",
    toolIds: onlyActive(["send-forge", "hash-generator", "base64", "file-to-markdown"]),
  };
}

export function matchToolsForFiles(files: { name: string; type: string }[]): DropMatchResult {
  if (files.length === 0) return { kind: "other", toolIds: [] };
  if (files.length === 1) return matchToolsForFile(files[0]);

  const matches = files.map((file) => matchToolsForFile(file));
  const kinds = new Set(matches.map((m) => m.kind));

  if (kinds.size === 1) {
    const onlyKind = matches[0].kind;
    if (onlyKind === "pdf") {
      return {
        kind: "pdf",
        toolIds: onlyActive(["pdf-merge", "pdf-editor", "pdf-to-image", "pdf-to-word", "file-to-markdown", "send-forge"]),
      };
    }
    if (onlyKind === "image") {
      return {
        kind: "image",
        toolIds: onlyActive([
          "image-stitcher",
          "image-to-pdf",
          "image-compressor",
          "image-converter",
          "image-resizer",
          "background-remover",
          "exif-remover",
          "image-editor",
          "send-forge",
        ]),
      };
    }
    return {
      kind: onlyKind,
      toolIds: [...new Set([...matches[0].toolIds, ...onlyActive(["send-forge"])])],
    };
  }

  return {
    kind: "other",
    toolIds: onlyActive(["send-forge", "file-to-markdown", "project-to-markdown", "hash-generator"]),
  };
}

export function matchToolsForText(text: string): DropMatchResult {
  const trimmed = text.trim();
  if (!trimmed) return { kind: "text", toolIds: [] };

  if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
    try {
      JSON.parse(trimmed);
      return {
        kind: "json",
        toolIds: onlyActive(["json-formatter", "code-editor", "text-diff", "sensitive-data-redactor"]),
      };
    } catch {
      // Fall through to general text checks.
    }
  }

  if (/^<!doctype\s+html|<html[\s>]|<(div|section|article|table|body)[\s>]/i.test(trimmed)) {
    return {
      kind: "html",
      toolIds: onlyActive(["html-to-pptx", "code-editor", "text-diff"]),
    };
  }

  if (/^(#{1,6}\s|```|- \[[ x]\])/m.test(trimmed)) {
    return {
      kind: "markdown",
      toolIds: onlyActive(["markdown-preview", "text-to-pdf", "word-counter", "text-cleaner", "text-chunker"]),
    };
  }

  return {
    kind: "text",
    toolIds: onlyActive([
      "text-cleaner",
      "word-counter",
      "text-diff",
      "text-chunker",
      "sensitive-data-redactor",
      "text-to-pdf",
      "base64",
      "hash-generator",
      "qr-gen",
    ]),
  };
}
