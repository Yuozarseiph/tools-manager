// components/home/types.ts

export type ToolsLayoutMode = "grid" | "list";
export type PinnedLayoutMode =
  | "horizontal-scroll"
  | "grid-small"
  | "grid-medium"
  | "grid-large"
  | "minimal";

export interface LayoutSettings {
  toolsLayout: ToolsLayoutMode;
  pinnedLayout: PinnedLayoutMode;
}

export const DEFAULT_LAYOUT: LayoutSettings = {
  toolsLayout: "grid",
  pinnedLayout: "grid-medium",
};

export const LAYOUT_STORAGE_KEY = "tm_layout_settings";

export type ToolWithText = import("@/config/tools").Tool & {
  title: string;
  description: string;
  badge?: string;
};
