"use client";

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  muted?: boolean;
  disabled?: boolean;
}

export default function ToggleSwitch({
  checked,
  onChange,
  label,
  muted = false,
  disabled = false,
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex cursor-pointer items-center gap-2.5 text-start disabled:cursor-not-allowed disabled:opacity-45"
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-md border transition-colors ${
          checked
            ? "border-transparent bg-[var(--app-primary-bg)]"
            : "border-[var(--app-border)] bg-[var(--app-secondary-bg)]"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-sm bg-white shadow-sm transition-transform ${
            checked ? "translate-x-4 rtl:-translate-x-4" : "translate-x-0.5 rtl:-translate-x-0.5"
          }`}
        />
      </span>
      <span className={muted ? "text-[11px] font-semibold text-[var(--app-text-muted)]" : "text-xs font-black"}>
        {label}
      </span>
    </button>
  );
}
