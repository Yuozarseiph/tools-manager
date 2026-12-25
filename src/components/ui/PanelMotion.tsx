"use client";
import { useEffect, type ReactNode } from "react";
import { MotionConfig, motion, useIsPresent, useReducedMotion, type HTMLMotionProps } from "framer-motion";

function syncRangeFill(el: HTMLInputElement) {
  const min = el.min === "" ? 0 : Number(el.min);
  const max = el.max === "" ? 100 : Number(el.max);
  const val = Number(el.value);
  const pct = max > min ? Math.min(100, Math.max(0, ((val - min) / (max - min)) * 100)) : 0;
  el.style.setProperty("--panel-range-fill", `${pct}%`);
}

export function PanelMotionProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const syncAll = () => {
      document.querySelectorAll<HTMLInputElement>('input[type="range"]').forEach(syncRangeFill);
    };
    const onInput = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLInputElement && target.type === "range") {
        syncRangeFill(target);
      }
    };
    syncAll();
    document.addEventListener("input", onInput, true);
    document.addEventListener("change", onInput, true);
    const observer = new MutationObserver(() => syncAll());
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("change", onInput, true);
      observer.disconnect();
    };
  }, []);

  return <MotionConfig reducedMotion="user" transition={{ duration: .18, ease: [.2, .7, .2, 1] }}>{children}</MotionConfig>;
}

/** AnimatePresence retains this existing dialog during its exit without extra DOM. */
export function AnimatedDialog(props: HTMLMotionProps<"div">) {
  const present = useIsPresent(), reduced = useReducedMotion();
  return <motion.div {...props} aria-hidden={!present || undefined} inert={!present || undefined}
    data-modal-motion={present ? "open" : "closing"}
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    transition={{ duration: reduced ? 0 : present ? .26 : .20, ease: [.2, .7, .2, 1] }} />;
}
