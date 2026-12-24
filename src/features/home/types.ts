// components/home/types.ts

export type ToolsLayoutMode = "grid" | "compact" | "tiles" | "list";
export type PinnedLayoutMode =
  | "horizontal-scroll"
  | "grid-small"
  | "grid-medium"
  | "grid-large"
  | "minimal";

export interface LayoutSettings {
  toolsLayout: ToolsLayoutMode;
  pinnedLayout: PinnedLayoutMode;
  expandAll?: boolean;
}

export const DEFAULT_LAYOUT: LayoutSettings = {
  toolsLayout: "grid",
  pinnedLayout: "grid-medium",
  expandAll: false,
};

export const LAYOUT_STORAGE_KEY = "tm_layout_settings";

export type ToolWithText = import("@/config/tools").Tool & {
  title: string;
  description: string;
  badge?: string;
};
