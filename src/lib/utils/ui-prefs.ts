export const UI_PREFS_KEY = "tm_ui_prefs";
export const UI_PREFS_EVENT = "qodeforge-ui-prefs";

export interface UiPrefs {
  seasonalEffects: boolean;
  showRecent: boolean;
  showDropzone: boolean;
  reduceMotion: boolean;
}

export const DEFAULT_UI_PREFS: UiPrefs = {
  seasonalEffects: true,
  showRecent: true,
  showDropzone: true,
  reduceMotion: false,
};

export function applyReduceMotionAttr(reduceMotion: boolean): void {
  if (typeof document === "undefined") return;
  if (reduceMotion) {
    document.documentElement.setAttribute("data-reduce-motion", "true");
  } else {
    document.documentElement.removeAttribute("data-reduce-motion");
  }
}

export function getUiPrefs(): UiPrefs {
  if (typeof window === "undefined") return DEFAULT_UI_PREFS;
  try {
    const raw = localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return DEFAULT_UI_PREFS;
    const parsed = JSON.parse(raw);
    return {
      seasonalEffects: typeof parsed?.seasonalEffects === "boolean" ? parsed.seasonalEffects : true,
      showRecent: typeof parsed?.showRecent === "boolean" ? parsed.showRecent : true,
      showDropzone: typeof parsed?.showDropzone === "boolean" ? parsed.showDropzone : true,
      reduceMotion: typeof parsed?.reduceMotion === "boolean" ? parsed.reduceMotion : false,
    };
  } catch {
    return DEFAULT_UI_PREFS;
  }
}

export function updateUiPrefs(patch: Partial<UiPrefs>): UiPrefs {
  const next = { ...getUiPrefs(), ...patch };
  if (patch.reduceMotion === true) next.seasonalEffects = false;
  if (patch.seasonalEffects === true) next.reduceMotion = false;
  applyReduceMotionAttr(next.reduceMotion);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(UI_PREFS_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(UI_PREFS_EVENT, { detail: next }));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function resetUiPrefs(): UiPrefs {
  return updateUiPrefs(DEFAULT_UI_PREFS);
}
