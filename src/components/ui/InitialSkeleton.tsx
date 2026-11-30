export type SkeletonVariant = "home" | "tool" | "page";

export interface InitialSkeletonProps {
  variant?: SkeletonVariant;
  label?: string;
}

const TOOL_CARDS = Array.from({ length: 6 }, (_, index) => index);
const PAGE_CARDS = Array.from({ length: 4 }, (_, index) => index);

export default function InitialSkeleton({
  variant = "home",
  label = "در حال بارگذاری... / Loading...",
}: InitialSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
      className="min-h-screen w-full select-none bg-[var(--app-bg)] text-[var(--app-text)]"
    >
      <span className="sr-only">{label}</span>

      {/* Top Floating Header Skeleton */}
      <div
        aria-hidden="true"
        className="site-header sticky top-0 z-40 flex items-center justify-between gap-3 px-3 sm:px-5"
      >
        <div className="flex items-center gap-2.5">
          <div className="skeleton-shimmer h-11 w-11 shrink-0 rounded-lg border border-[var(--app-border)]" />
          <div className="skeleton-shimmer h-4 w-24 rounded-md" />
        </div>

        <div className="hidden lg:flex items-center gap-2">
          <div className="skeleton-shimmer h-9 w-20 rounded-md" />
          <div className="skeleton-shimmer h-9 w-20 rounded-md" />
          <div className="skeleton-shimmer h-9 w-20 rounded-md" />
          <div className="skeleton-shimmer h-9 w-24 rounded-md" />
          <div className="skeleton-shimmer h-9 w-20 rounded-md" />
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="skeleton-shimmer header-action rounded-lg border border-[var(--app-border)]" />
          <div className="skeleton-shimmer header-action rounded-lg border border-[var(--app-border)]" />
          <div className="skeleton-shimmer hidden sm:block h-11 w-24 rounded-lg border border-[var(--app-border)]" />
        </div>
      </div>

      {variant === "home" && <HomeContentSkeleton />}
      {variant === "tool" && <ToolContentSkeleton />}
      {variant === "page" && <PageContentSkeleton />}

      {/* Mobile Bottom Navigation Skeleton */}
      <div
        aria-hidden="true"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pointer-events-none"
      >
        <div className="mobile-tab-bar mx-3 mb-3 rounded-lg border border-[var(--app-border)] px-3 py-2">
          <div className="grid grid-cols-4 gap-3">
            <div className="flex flex-col items-center gap-1.5 py-1">
              <div className="skeleton-shimmer h-5 w-5 rounded-md" />
              <div className="skeleton-shimmer h-2.5 w-10 rounded-sm" />
            </div>
            <div className="flex flex-col items-center gap-1.5 py-1">
              <div className="skeleton-shimmer h-5 w-5 rounded-md" />
              <div className="skeleton-shimmer h-2.5 w-10 rounded-sm" />
            </div>
            <div className="flex flex-col items-center gap-1.5 py-1">
              <div className="skeleton-shimmer h-5 w-5 rounded-md" />
              <div className="skeleton-shimmer h-2.5 w-10 rounded-sm" />
            </div>
            <div className="flex flex-col items-center gap-1.5 py-1">
              <div className="skeleton-shimmer h-5 w-5 rounded-md" />
              <div className="skeleton-shimmer h-2.5 w-10 rounded-sm" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RouteContentSkeleton({
  label = "در حال بارگذاری... / Loading...",
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
      className="min-h-[75vh] w-full select-none bg-[var(--app-bg)]"
    >
      <span className="sr-only">{label}</span>
      <PageContentSkeleton />
    </div>
  );
}

export function ToolWorkspaceSkeleton({
  label = "در حال بارگذاری... / Loading...",
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
      className="min-h-[75vh] w-full select-none bg-[var(--app-bg)]"
    >
      <span className="sr-only">{label}</span>
      <ToolContentSkeleton />
    </div>
  );
}

function HomeContentSkeleton() {
  return (
    <div aria-hidden="true" className="flow-root w-full pb-20 sm:block">
      {/* Hero Skeleton */}
      <div className="home-hero relative flex w-full items-center justify-center border-b border-[var(--app-border)] bg-[var(--app-card)] px-5 pb-10 pt-[calc(var(--home-header-space)+2.5rem)] sm:px-10 sm:pb-12 sm:pt-[calc(var(--home-header-space)+3rem)]">
        <div className="mx-auto flex w-full max-w-2xl flex-col items-center">
          <div className="skeleton-shimmer h-9 w-3/4 max-w-md rounded-lg sm:h-11" />
          <div className="skeleton-shimmer mt-3 h-9 w-3/5 max-w-sm rounded-lg sm:h-11" />
          <div className="skeleton-shimmer mt-5 h-4 w-full max-w-xl rounded-md" />
          <div className="skeleton-shimmer mt-2.5 h-4 w-4/5 max-w-md rounded-md" />
          <div className="skeleton-shimmer mt-6 h-12 w-44 rounded-lg" />
          <div className="skeleton-shimmer mt-4 h-4 w-56 rounded-md" />
        </div>
      </div>

      {/* Tools Workspace Skeleton */}
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 pb-12 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        {/* Pinned Bar */}
        <div className="flex flex-col gap-3 rounded-lg border border-[var(--app-border)] bg-[var(--app-card)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="skeleton-shimmer h-10 w-10 shrink-0 rounded-lg" />
            <div className="space-y-2">
              <div className="skeleton-shimmer h-4 w-36 rounded-md" />
              <div className="skeleton-shimmer h-3.5 w-56 max-w-[65vw] rounded-md" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="skeleton-shimmer h-11 w-11 rounded-lg" />
            <div className="skeleton-shimmer h-11 w-11 rounded-lg" />
            <div className="skeleton-shimmer h-11 w-11 rounded-lg" />
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="tools-toolbar">
          <div className="tools-search-field">
            <div className="skeleton-shimmer h-12 w-full rounded-lg border border-[var(--app-border)]" />
          </div>
          <div className="tools-filters">
            <div className="skeleton-shimmer h-12 w-28 rounded-lg border border-[var(--app-border)]" />
            <div className="skeleton-shimmer h-12 w-36 rounded-lg border border-[var(--app-border)]" />
          </div>
        </div>

        {/* Result Count */}
        <div className="flex justify-end">
          <div className="skeleton-shimmer h-4 w-28 rounded-md" />
        </div>

        {/* Tool Cards Grid */}
        <div className="tools-grid-two grid grid-cols-2 gap-3">
          {TOOL_CARDS.map((item) => (
            <div
              key={item}
              className="flex flex-col rounded-lg border border-[var(--app-border)] bg-[var(--app-card)] p-4 sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="skeleton-shimmer h-11 w-11 rounded-lg sm:h-12 sm:w-12" />
                <div className="skeleton-shimmer h-9 w-9 rounded-lg sm:h-11 sm:w-11" />
              </div>
              <div className="mt-4 space-y-2.5">
                <div className="skeleton-shimmer h-5 w-3/5 rounded-md" />
                <div className="skeleton-shimmer h-5 w-20 rounded-md" />
                <div className="skeleton-shimmer mt-3 h-3.5 w-full rounded-md" />
                <div className="skeleton-shimmer h-3.5 w-4/5 rounded-md" />
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[var(--app-border)] pt-3">
                <div className="skeleton-shimmer h-4 w-24 rounded-md" />
                <div className="skeleton-shimmer h-4 w-4 rounded-sm" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ToolContentSkeleton() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-20 pt-6 sm:px-6 sm:pt-8">
      {/* Breadcrumb & Back Link */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="skeleton-shimmer h-4 w-14 rounded-md" />
          <div className="skeleton-shimmer h-4 w-20 rounded-md" />
          <div className="skeleton-shimmer h-4 w-28 rounded-md" />
        </div>
        <div className="skeleton-shimmer h-10 w-32 rounded-lg border border-[var(--app-border)]" />
      </div>

      {/* Tool Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-3.5">
          <div className="skeleton-shimmer h-12 w-12 shrink-0 rounded-lg" />
          <div className="skeleton-shimmer h-8 w-56 max-w-[70vw] rounded-lg" />
        </div>
        <div className="skeleton-shimmer h-4 w-full max-w-xl rounded-md" />
      </div>

      {/* Main Tool Workspace */}
      <div className="rounded-lg border border-[var(--app-border)] bg-[var(--app-card)] p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="skeleton-shimmer h-10 w-28 rounded-lg" />
            <div className="skeleton-shimmer h-10 w-28 rounded-lg" />
          </div>
          <div className="skeleton-shimmer h-10 w-32 rounded-lg" />
        </div>

        <div className="skeleton-shimmer h-64 w-full rounded-lg border border-dashed border-[var(--app-border)]" />

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="skeleton-shimmer h-12 rounded-lg" />
          <div className="skeleton-shimmer h-12 rounded-lg" />
          <div className="skeleton-shimmer h-12 rounded-lg" />
        </div>
      </div>

      {/* Guide Section Preview */}
      <div className="rounded-lg border border-[var(--app-border)] bg-[var(--app-card)] p-5 sm:p-7 space-y-3">
        <div className="flex items-center gap-3">
          <div className="skeleton-shimmer h-11 w-11 rounded-lg" />
          <div className="skeleton-shimmer h-6 w-48 rounded-md" />
        </div>
        <div className="skeleton-shimmer h-4 w-full rounded-md" />
        <div className="skeleton-shimmer h-4 w-4/5 rounded-md" />
      </div>
    </div>
  );
}

function PageContentSkeleton() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-20 pt-6 sm:px-6 lg:px-8 lg:pt-10">
      <div className="skeleton-shimmer h-10 w-32 rounded-lg border border-[var(--app-border)]" />

      <div className="rounded-lg border border-[var(--app-border)] bg-[var(--app-card)] p-6 sm:p-10 space-y-4">
        <div className="skeleton-shimmer h-6 w-28 rounded-md" />
        <div className="skeleton-shimmer h-10 w-64 max-w-[75vw] rounded-lg" />
        <div className="skeleton-shimmer h-4 w-full max-w-2xl rounded-md" />
        <div className="skeleton-shimmer h-4 w-3/4 max-w-xl rounded-md" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {PAGE_CARDS.map((item) => (
          <div
            key={item}
            className="rounded-lg border border-[var(--app-border)] bg-[var(--app-card)] p-5 space-y-3"
          >
            <div className="skeleton-shimmer h-10 w-10 rounded-lg" />
            <div className="skeleton-shimmer h-5 w-2/5 rounded-md" />
            <div className="skeleton-shimmer h-4 w-full rounded-md" />
            <div className="skeleton-shimmer h-4 w-4/5 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
