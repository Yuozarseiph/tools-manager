"use client";
import { usePanelPresence } from "@/hooks/usePanelPresence";


import { useEffect, useId, useImperativeHandle, useRef, useState, type ComponentProps, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Palette, X } from "@/components/icons";
import { useLanguage } from "@/providers/LanguageContext";
import { calendarDays, calendarParts, calendarMonth, dateValue, normaliseHex, parseDate, rgbChannels, rgbHex } from "@/lib/utils/panel-controls";
import { usePanelPopover } from "../../hooks/usePanelPopover";

type Props = ComponentProps<"input">;
function useNativeInput(props: Props) {
  const native = useRef<HTMLInputElement>(null);
  const [localValue, setLocalValue] = useState(String(props.defaultValue ?? (props.type === "color" ? "#000000" : "")));
  const value = props.value === undefined ? localValue : String(props.value);
  const change = (value: string) => {
    if (!native.current || native.current.matches(":disabled") || props.readOnly) return;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    setter.call(native.current, value);
    setLocalValue(value);
    native.current.dispatchEvent(new Event("input", { bubbles: true }));
    native.current.dispatchEvent(new Event("change", { bubbles: true }));
  };
  useImperativeHandle(props.ref, () => native.current!);
  const bind = (element: HTMLInputElement | null) => { native.current = element; };
  return { native, bind, value, change };
}

export default function PanelSpecialInput(props: Props) {
  return props.type === "color" ? <PanelColorInput {...props} /> : <PanelDateInput {...props} />;
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbHex([Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)]);
}

function PanelColorInput(props: Props) {
  const { locale } = useLanguage(), fa = locale === "fa", autoId = useId(), id = props.id ?? autoId;
  const { bind, value, change } = useNativeInput(props);
  const [open, setOpen] = useState(false), [draft, setDraft] = useState(value);
  const presence = usePanelPresence(open);
  const trigger = useRef<HTMLButtonElement>(null);
  const { panel, position } = usePanelPopover(open, () => setOpen(false), trigger, { width: 264, maxHeight: 460 });
  const hex = normaliseHex(value) ?? "#000000", channels = rgbChannels(hex);
  const [hue, sat, val] = rgbToHsv(channels[0], channels[1], channels[2]);
  const [activeHue, setActiveHue] = useState(hue);
  useEffect(() => { if (sat > 0.02 && val > 0.02) setActiveHue(hue); }, [hue, sat, val]);
  const compact = /\bw-(?:8|10|12)\b/.test(props.className ?? "");
  const presets = ["#000000", "#ffffff", "#64748b", "#0062d6", "#0ea5e9", "#14b8a6", "#16a34a", "#eab308", "#f97316", "#ef4444", "#ec4899", "#8b5cf6"];
  const apply = (nextHex: string) => { change(nextHex); setDraft(nextHex); };
  const pickFromSquare = (el: HTMLDivElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect();
    const s = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const v = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
    apply(hsvToHex(activeHue, s, v));
  };
  return <>
    <input {...props} ref={bind} id={`${id}-native`} className="panel-native-select" tabIndex={-1} aria-hidden="true" />
    <button type="button" ref={trigger} id={id} className={`panel-color-trigger ${compact ? "panel-color-compact" : ""} ${props.className ?? ""}`} style={props.style} disabled={props.disabled || props.readOnly} aria-label={props["aria-label"] ?? (fa ? "انتخاب رنگ" : "Choose color")} aria-labelledby={props["aria-labelledby"]} aria-describedby={props["aria-describedby"]} aria-haspopup="dialog" aria-expanded={open} onClick={() => { setDraft(hex); setOpen(!open); }}><span className="panel-color-swatch" style={{ background: hex }} aria-hidden="true" />{!compact && <><bdi>{hex.toUpperCase()}</bdi><Palette size={15} aria-hidden="true" /></>}</button>
    {presence.present && createPortal(<div {...presence.attributes} ref={panel} role="dialog" aria-label={fa ? "تنظیم رنگ" : "Color settings"} className="panel-popover panel-color-popover" style={position} dir={fa ? "rtl" : "ltr"}>
      <div className="panel-picker-heading"><span>{fa ? "انتخاب رنگ" : "Choose color"}</span><button type="button" aria-label={fa ? "بستن انتخاب رنگ" : "Close color picker"} onClick={() => { setOpen(false); trigger.current?.focus(); }}><X size={15} /></button></div>
      <div
        role="slider"
        aria-label={fa ? "ناحیه انتخاب رنگ" : "Color area"}
        aria-valuenow={Math.round(sat * 100)}
        tabIndex={0}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pickFromSquare(e.currentTarget, e.clientX, e.clientY); }}
        onPointerMove={(e) => { if (e.buttons === 1) pickFromSquare(e.currentTarget, e.clientX, e.clientY); }}
        className="relative h-36 w-full cursor-crosshair select-none overflow-hidden rounded-md border border-[var(--app-border)]"
        style={{ backgroundColor: `hsl(${activeHue}, 100%, 50%)`, backgroundImage: "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)" }}
      >
        <span
          className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
          style={{ left: `${sat * 100}%`, top: `${(1 - val) * 100}%`, backgroundColor: hex }}
        />
      </div>
      <input
        type="range"
        min={0}
        max={359}
        value={activeHue}
        aria-label={fa ? "طیف رنگ" : "Hue"}
        onChange={(e) => { const h = Number(e.target.value); setActiveHue(h); apply(hsvToHex(h, Math.max(sat, 0.2), Math.max(val, 0.2))); }}
        style={{ background: "linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)", height: "10px", border: "none" }}
        className="w-full"
      />
      <div className="grid grid-cols-6 gap-1.5">{presets.map(preset => <button key={preset} type="button" aria-label={preset} aria-pressed={hex === preset} style={{ background: preset }} className="flex h-6 items-center justify-center rounded border border-black/15 dark:border-white/15" onClick={() => apply(preset)}>{hex === preset && <Check size={13} color={rgbChannels(preset).reduce((a, b) => a + b) > 420 ? "#000" : "#fff"} aria-hidden="true" />}</button>)}</div>
      <div className="flex items-center gap-2">
        <span className="h-8 w-8 shrink-0 rounded border border-[var(--app-border)]" style={{ background: hex }} />
        <input type="text" dir="ltr" maxLength={7} value={draft} aria-label="HEX" aria-invalid={!normaliseHex(draft)} className="h-8 flex-1 rounded px-2 font-mono text-xs" onChange={event => { setDraft(event.target.value); const valid = normaliseHex(event.target.value); if (valid && event.target.value.replace(/^#/, "").length === 6) change(valid); }} onBlur={() => { const valid = normaliseHex(draft); if (valid) apply(valid); }} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); const valid = normaliseHex(draft); if (valid) apply(valid); } }} />
      </div>
    </div>, document.body)}
  </>;
}

function PanelDateInput(props: Props) {
  const { locale } = useLanguage(), fa = locale === "fa", autoId = useId(), id = props.id ?? autoId;
  const { bind, value, change } = useNativeInput(props);
  const [open, setOpen] = useState(false), [month, setMonth] = useState(() => parseDate(value) ?? new Date());
  const [today] = useState(() => new Date());
  const [focusedDate, setFocusedDate] = useState(() => value || dateValue(new Date()));
  const presence = usePanelPresence(open);
  const trigger = useRef<HTMLButtonElement>(null);
  const { panel, position } = usePanelPopover(open, () => setOpen(false), trigger, { width: 360, maxHeight: 480 });
  useEffect(() => { if (open) panel.current?.querySelector<HTMLButtonElement>(`[data-date="${focusedDate}"]`)?.focus(); }, [open, focusedDate, panel]);
  const selected = parseDate(value), weekStart = fa ? 6 : 0;
  const calendar = fa ? "persian" : "gregory";
  const dateLocale = `${locale}-u-ca-${calendar}`;
  const formatter = new Intl.DateTimeFormat(dateLocale, { year: "numeric", month: "long", day: "numeric" });
  const allowed = (date: string) => (!props.min || date >= String(props.min)) && (!props.max || date <= String(props.max));
  const choose = (date: string) => { if (date && !allowed(date)) return; change(date); setOpen(false); trigger.current?.focus(); };
  const moveMonth = (delta: number) => { const next = calendarMonth(month, delta, calendar); setMonth(next); setFocusedDate(dateValue(next)); };
  const calendarKey = (event: KeyboardEvent<HTMLButtonElement>, date: Date) => {
    const delta = event.key === "ArrowRight" ? (fa ? -1 : 1) : event.key === "ArrowLeft" ? (fa ? 1 : -1) : event.key === "ArrowDown" ? 7 : event.key === "ArrowUp" ? -7 : event.key === "Home" ? -(date.getDay() - weekStart + 7) % 7 : event.key === "End" ? 6 - (date.getDay() - weekStart + 7) % 7 : null;
    if (delta === null && !["PageUp", "PageDown"].includes(event.key)) return;
    event.preventDefault();
    const next = delta === null ? calendarMonth(date, event.key === "PageUp" ? -1 : 1, calendar) : new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta, 12);
    if (!allowed(dateValue(next))) return;
    setMonth(next); setFocusedDate(dateValue(next));
  };
  return <>
    <input {...props} ref={bind} id={`${id}-native`} className="panel-native-select" tabIndex={-1} aria-hidden="true" onInvalid={event => { props.onInvalid?.(event); event.preventDefault(); trigger.current?.focus(); }} />
    <button id={id} ref={trigger} type="button" className={`panel-date-trigger ${props.className ?? ""}`} style={props.style} disabled={props.disabled || props.readOnly} aria-label={props["aria-label"] ?? (fa ? "انتخاب تاریخ شمسی" : "Choose Gregorian date")} aria-labelledby={props["aria-labelledby"]} aria-describedby={props["aria-describedby"]} aria-haspopup="dialog" aria-expanded={open} onClick={() => { setMonth(selected ?? today); setFocusedDate(value || dateValue(today)); setOpen(!open); }}><span>{selected ? formatter.format(selected) : fa ? "انتخاب تاریخ" : "Choose date"}</span><CalendarDays size={18} aria-hidden="true" /></button>
    {presence.present && createPortal(<div {...presence.attributes} ref={panel} role="dialog" aria-label={fa ? "انتخاب تاریخ شمسی" : "Choose Gregorian date"} className="panel-popover panel-date-popover" style={position} dir={fa ? "rtl" : "ltr"}>
      <div className="panel-picker-heading"><button type="button" aria-label={fa ? "ماه قبل" : "Previous month"} onClick={() => moveMonth(-1)}><ChevronLeft size={17} className={fa ? "rotate-180" : ""} /></button><span aria-live="polite">{new Intl.DateTimeFormat(dateLocale, { month: "long", year: "numeric" }).format(month)}</span><button type="button" aria-label={fa ? "ماه بعد" : "Next month"} onClick={() => moveMonth(1)}><ChevronRight size={17} className={fa ? "rotate-180" : ""} /></button></div>
      <div className="panel-calendar"><div className="panel-calendar-week">{Array.from({ length: 7 }, (_, index) => <span key={index}>{new Intl.DateTimeFormat(`${locale}-u-ca-gregory`, { weekday: "short" }).format(new Date(2023, 0, 1 + (weekStart + index) % 7))}</span>)}</div><div key={new Intl.DateTimeFormat(dateLocale, { month: "numeric", year: "numeric" }).format(month)} className="panel-calendar-days">{calendarDays(month, weekStart, calendar).map(date => { const iso = dateValue(date); return <button key={iso} type="button" aria-label={formatter.format(date)} aria-pressed={value === iso} aria-current={iso === dateValue(today) ? "date" : undefined} tabIndex={focusedDate === iso ? 0 : -1} data-date={iso} data-outside={calendarParts(date, calendar).month !== calendarParts(month, calendar).month} disabled={!allowed(iso)} onKeyDown={event => calendarKey(event, date)} onClick={() => choose(iso)}>{calendarParts(date, calendar).day.toLocaleString(locale)}</button>; })}</div></div>
      <div className="panel-calendar-actions"><button type="button" disabled={!allowed(dateValue(today))} onClick={() => choose(dateValue(today))}>{fa ? "امروز" : "Today"}</button><button type="button" disabled={props.required} onClick={() => choose("")}>{fa ? "پاک کردن" : "Clear"}</button><button type="button" onClick={() => { setOpen(false); trigger.current?.focus(); }}>{fa ? "بستن" : "Close"}</button></div>
    </div>, document.body)}
  </>;
}
