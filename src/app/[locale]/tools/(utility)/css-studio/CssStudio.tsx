"use client";

import { useState } from "react";
import Link from "@/components/common/LocalizedLink";
import { ArrowLeft, Check, Copy, Plus, RefreshCw, Trash2 } from "@/components/icons";
import PanelDropdown from "@/components/ui/PanelDropdown";
import PanelSpecialInput from "@/components/ui/PanelSpecialInput";
import ToggleSwitch from "@/components/ui/ToggleSwitch";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useLanguage } from "@/providers/LanguageContext";

type BgType = "linear" | "radial" | "conic" | "solid";
type GradStop = { color: string; pos: number };

const GRADIENT_PRESETS: { name: string; angle: number; stops: GradStop[] }[] = [
  { name: "Ocean", angle: 135, stops: [{ color: "#0062d6", pos: 0 }, { color: "#00c2ff", pos: 100 }] },
  { name: "Sunset", angle: 120, stops: [{ color: "#f97316", pos: 0 }, { color: "#ec4899", pos: 55 }, { color: "#8b5cf6", pos: 100 }] },
  { name: "Aurora", angle: 135, stops: [{ color: "#0ea5e9", pos: 0 }, { color: "#14b8a6", pos: 50 }, { color: "#22c55e", pos: 100 }] },
  { name: "Midnight", angle: 150, stops: [{ color: "#0f172a", pos: 0 }, { color: "#1e3a8a", pos: 60 }, { color: "#3b82f6", pos: 100 }] },
  { name: "Berry", angle: 135, stops: [{ color: "#db2777", pos: 0 }, { color: "#7c3aed", pos: 100 }] },
  { name: "Gold", angle: 135, stops: [{ color: "#f59e0b", pos: 0 }, { color: "#ef4444", pos: 100 }] },
];

function RangeSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
}) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <label className="block space-y-1.5 text-xs font-bold">
      <div className="flex items-center justify-between gap-2">
        <span>{label}</span>
        <span dir="ltr" className="font-mono text-[11px] text-[var(--app-accent)]">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ "--panel-range-fill": `${pct}%` } as React.CSSProperties}
        className="w-full"
      />
    </label>
  );
}

function hexToRgba(hex: string, alphaPct: number) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${(alphaPct / 100).toFixed(2)})`;
}

export default function CssStudio() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const isFa = locale === "fa";

  // 1. Background / Glassmorphism (mutually exclusive radio)
  const [surfaceMode, setSurfaceMode] = useState<"bg" | "glass" | "none">("bg");
  const useBg = surfaceMode === "bg";
  const useGlass = surfaceMode === "glass";
  const [bgType, setBgType] = useState<BgType>("linear");
  const [angle, setAngle] = useState(135);
  const [radialShape, setRadialShape] = useState<"circle" | "ellipse">("circle");
  const [stops, setStops] = useState<GradStop[]>([
    { color: "#0062d6", pos: 0 },
    { color: "#00c2ff", pos: 100 },
  ]);

  // 2. Glassmorphism params
  const [gBlur, setGBlur] = useState(16);
  const [gSaturate, setGSaturate] = useState(160);
  const [gAlpha, setGAlpha] = useState(20);

  // 3. Border
  const [useBorder, setUseBorder] = useState(true);
  const [borderWidth, setBorderWidth] = useState(1);
  const [borderStyle, setBorderStyle] = useState<"solid" | "dashed" | "dotted">("solid");
  const [borderColor, setBorderColor] = useState("#ffffff");
  const [borderAlpha, setBorderAlpha] = useState(25);

  // 4. Border Radius
  const [useRadius, setUseRadius] = useState(true);
  const [linkRadius, setLinkRadius] = useState(true);
  const [rTL, setRTL] = useState(12);
  const [rTR, setRTR] = useState(12);
  const [rBR, setRBR] = useState(12);
  const [rBL, setRBL] = useState(12);

  // 5. Box Shadow
  const [useShadow, setUseShadow] = useState(true);
  const [shadowInset, setShadowInset] = useState(false);
  const [sx, setSx] = useState(0);
  const [sy, setSy] = useState(14);
  const [sBlur, setSBlur] = useState(32);
  const [sSpread, setSSpread] = useState(-6);
  const [sColor, setSColor] = useState("#000000");
  const [sAlpha, setSAlpha] = useState(35);

  // 6. Transform & Size
  const [useTransform, setUseTransform] = useState(false);
  const [rotateDeg, setRotateDeg] = useState(0);
  const [scaleVal, setScaleVal] = useState(100);
  const [cardW, setCardW] = useState(260);
  const [cardH, setCardH] = useState(168);

  const [copiedKey, setCopiedKey] = useState("");

  const setAllRadius = (v: number) => {
    setRTL(v);
    setRTR(v);
    setRBR(v);
    setRBL(v);
  };

  const resetAll = () => {
    setSurfaceMode("bg");
    setBgType("linear");
    setAngle(135);
    setRadialShape("circle");
    setStops([
      { color: "#0062d6", pos: 0 },
      { color: "#00c2ff", pos: 100 },
    ]);
    setGBlur(16);
    setGSaturate(160);
    setGAlpha(20);
    setUseBorder(true);
    setBorderWidth(1);
    setBorderStyle("solid");
    setBorderColor("#ffffff");
    setBorderAlpha(25);
    setUseRadius(true);
    setLinkRadius(true);
    setAllRadius(12);
    setUseShadow(true);
    setShadowInset(false);
    setSx(0);
    setSy(14);
    setSBlur(32);
    setSSpread(-6);
    setSColor("#000000");
    setSAlpha(35);
    setUseTransform(false);
    setRotateDeg(0);
    setScaleVal(100);
    setCardW(260);
    setCardH(168);
  };

  const cssLines: string[] = [];
  const twClasses: string[] = [];

  let computedBg: string | undefined;
  if (useGlass) {
    computedBg = `rgba(255, 255, 255, ${(gAlpha / 100).toFixed(2)})`;
    cssLines.push(`background: ${computedBg};`);
    cssLines.push(`backdrop-filter: blur(${gBlur}px) saturate(${gSaturate}%);`);
    cssLines.push(`-webkit-backdrop-filter: blur(${gBlur}px) saturate(${gSaturate}%);`);
    twClasses.push(`bg-white/${gAlpha}`, `backdrop-blur-[${gBlur}px]`, `backdrop-saturate-[${gSaturate}%]`);
  } else if (useBg) {
    const stopsCss = stops.map((s) => `${s.color} ${s.pos}%`).join(", ");
    const stopsTw = stops.map((s) => `${s.color}_${s.pos}%`).join(",");
    if (bgType === "linear") {
      computedBg = `linear-gradient(${angle}deg, ${stopsCss})`;
      cssLines.push(`background: ${computedBg};`);
      twClasses.push(`bg-[linear-gradient(${angle}deg,${stopsTw})]`);
    } else if (bgType === "radial") {
      computedBg = `radial-gradient(${radialShape}, ${stopsCss})`;
      cssLines.push(`background: ${computedBg};`);
      twClasses.push(`bg-[radial-gradient(${radialShape},${stopsTw})]`);
    } else if (bgType === "conic") {
      computedBg = `conic-gradient(from ${angle}deg, ${stopsCss})`;
      cssLines.push(`background: ${computedBg};`);
      twClasses.push(`bg-[conic-gradient(from_${angle}deg,${stopsTw})]`);
    } else {
      const solid = stops[0]?.color ?? "#0062d6";
      computedBg = solid;
      cssLines.push(`background: ${solid};`);
      twClasses.push(`bg-[${solid}]`);
    }
  }

  let computedBorder: string | undefined;
  if (useBorder && borderWidth > 0) {
    const bc = hexToRgba(borderColor, borderAlpha);
    computedBorder = `${borderWidth}px ${borderStyle} ${bc}`;
    cssLines.push(`border: ${computedBorder};`);
    twClasses.push(`border-[${borderWidth}px]`, `border-${borderStyle}`, `border-[${borderColor}]/${borderAlpha}`);
  }

  let computedRadius: string | undefined;
  if (useRadius) {
    if (linkRadius) {
      computedRadius = `${rTL}px`;
      cssLines.push(`border-radius: ${computedRadius};`);
      twClasses.push(`rounded-[${rTL}px]`);
    } else {
      computedRadius = `${rTL}px ${rTR}px ${rBR}px ${rBL}px`;
      cssLines.push(`border-radius: ${computedRadius};`);
      twClasses.push(`rounded-[${rTL}px_${rTR}px_${rBR}px_${rBL}px]`);
    }
  }

  let computedShadow: string | undefined;
  if (useShadow) {
    const rgba = hexToRgba(sColor, sAlpha);
    computedShadow = `${shadowInset ? "inset " : ""}${sx}px ${sy}px ${sBlur}px ${sSpread}px ${rgba}`;
    cssLines.push(`box-shadow: ${computedShadow};`);
    twClasses.push(
      `shadow-[${shadowInset ? "inset_" : ""}${sx}px_${sy}px_${sBlur}px_${sSpread}px_${rgba.replace(/\s+/g, "")}]`,
    );
  }

  let computedTransform: string | undefined;
  if (useTransform) {
    computedTransform = `rotate(${rotateDeg}deg) scale(${(scaleVal / 100).toFixed(2)})`;
    cssLines.push(`width: ${cardW}px;`);
    cssLines.push(`height: ${cardH}px;`);
    cssLines.push(`transform: ${computedTransform};`);
    twClasses.push(`w-[${cardW}px]`, `h-[${cardH}px]`, `rotate-[${rotateDeg}deg]`, `scale-[${(scaleVal / 100).toFixed(2)}]`);
  }

  const cssCode = cssLines.join("\n") || "/* Enable any section on the left */";
  const tailwindCode = twClasses.join(" ") || "/* Enable any section */";

  const previewStyle: React.CSSProperties = {
    background: computedBg ?? "var(--app-card)",
    backdropFilter: useGlass ? `blur(${gBlur}px) saturate(${gSaturate}%)` : undefined,
    WebkitBackdropFilter: useGlass ? `blur(${gBlur}px) saturate(${gSaturate}%)` : undefined,
    border: computedBorder ?? "none",
    borderRadius: computedRadius ?? "0px",
    boxShadow: computedShadow ?? "none",
    transform: computedTransform,
    width: useTransform ? `${cardW}px` : "260px",
    height: useTransform ? `${cardH}px` : "168px",
  };

  const copy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 1500);
  };

  return (
    <div className={`min-h-screen py-6 px-4 sm:px-6 ${theme.bg}`}>
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Link href="/" className={`inline-flex items-center gap-1.5 text-xs font-bold ${theme.textMuted}`}>
              <ArrowLeft size={14} className={isFa ? "rotate-180" : ""} />
              {isFa ? "بازگشت به ابزارها" : "Back to tools"}
            </Link>
            <h1 className={`mt-1 text-xl font-black sm:text-2xl ${theme.text}`}>
              {isFa ? "استودیوی یکپارچه CSS و Tailwind" : "All-in-One CSS & Tailwind Studio"}
            </h1>
          </div>

          <button
            type="button"
            onClick={resetAll}
            className={`ui-control inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-bold ${theme.card} ${theme.text}`}
          >
            <RefreshCw size={13} />
            {isFa ? "بازنشانی" : "Reset"}
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
          {/* All 6 toggleable sections in one place */}
          <div className={`min-w-0 space-y-4 rounded-lg border p-4 ${theme.card} ${theme.border}`}>
            {/* 1. Background (Radio) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-black">
                    <input type="radio" name="css-surface-mode" checked={surfaceMode === "bg"} onChange={() => setSurfaceMode("bg")} />
                    <span>{isFa ? "۱. پس‌زمینه (گرادیانت / تک‌رنگ)" : "1. Background (Gradient / Solid)"}</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--app-text-muted)]">
                    <input type="radio" name="css-surface-mode" checked={surfaceMode === "none"} onChange={() => setSurfaceMode("none")} />
                    <span>{isFa ? "بدون پس‌زمینه" : "None"}</span>
                  </label>
                </div>
                {useBg && !useGlass && (
                  <div className="flex flex-wrap gap-1">
                    {([
                      ["linear", isFa ? "خطی" : "Linear"],
                      ["radial", isFa ? "دایره‌ای" : "Radial"],
                      ["conic", isFa ? "مخروطی" : "Conic"],
                      ["solid", isFa ? "تک‌رنگ" : "Solid"],
                    ] as const).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setBgType(id)}
                        className={`rounded-md px-2 py-1 text-[11px] font-bold ${bgType === id ? theme.primary : `${theme.secondary} ${theme.textMuted}`}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {useBg && !useGlass && (
                <div className="space-y-3 ps-6">
                  {bgType !== "solid" && (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {GRADIENT_PRESETS.map((p) => (
                          <button
                            key={p.name}
                            type="button"
                            onClick={() => {
                              setAngle(p.angle);
                              setStops(p.stops.map((s) => ({ ...s })));
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--app-border)] px-2 py-1 text-[11px] font-bold"
                          >
                            <span
                              className="h-3 w-3 rounded"
                              style={{ background: `linear-gradient(135deg, ${p.stops.map((s) => s.color).join(",")})` }}
                            />
                            {p.name}
                          </button>
                        ))}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        {(bgType === "linear" || bgType === "conic") && (
                          <RangeSlider label={isFa ? "زاویه" : "Angle"} value={angle} min={0} max={360} unit="°" onChange={setAngle} />
                        )}
                        {bgType === "radial" && (
                          <div className="space-y-1 text-xs font-bold">
                            <span className="block">{isFa ? "شکل" : "Shape"}</span>
                            <PanelDropdown
                              label={isFa ? "شکل گرادیانت" : "Radial shape"}
                              value={radialShape}
                              onChange={(v) => setRadialShape(v as "circle" | "ellipse")}
                              options={[
                                { value: "circle", label: "Circle" },
                                { value: "ellipse", label: "Ellipse" },
                              ]}
                            />
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        {stops.map((stop, idx) => (
                          <div key={idx} className="grid items-center gap-2 sm:grid-cols-[140px_1fr_auto]">
                            <PanelSpecialInput
                              type="color"
                              value={stop.color}
                              onChange={(e) =>
                                setStops((prev) => prev.map((s, i) => (i === idx ? { ...s, color: e.target.value } : s)))
                              }
                            />
                            <RangeSlider
                              label={`${isFa ? "رنگ" : "Stop"} ${idx + 1}`}
                              value={stop.pos}
                              min={0}
                              max={100}
                              unit="%"
                              onChange={(v) =>
                                setStops((prev) => prev.map((s, i) => (i === idx ? { ...s, pos: v } : s)))
                              }
                            />
                            <button
                              type="button"
                              disabled={stops.length <= 2}
                              onClick={() => setStops((prev) => prev.filter((_, i) => i !== idx))}
                              aria-label={isFa ? "حذف رنگ" : "Remove stop"}
                              className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--app-border)] text-[var(--app-error-text)] disabled:opacity-30"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={stops.length >= 6}
                          onClick={() => setStops((prev) => [...prev, { color: "#8b5cf6", pos: 100 }])}
                          className={`ui-control inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-bold disabled:opacity-40 ${theme.bg} ${theme.text}`}
                        >
                          <Plus size={13} />
                          {isFa ? "افزودن رنگ" : "Add stop"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setStops((prev) =>
                              [...prev].reverse().map((s) => ({ ...s, pos: 100 - s.pos })),
                            )
                          }
                          className={`ui-control inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-bold ${theme.bg} ${theme.text}`}
                        >
                          <RefreshCw size={12} />
                          {isFa ? "معکوس کردن" : "Reverse"}
                        </button>
                      </div>
                    </>
                  )}

                  {bgType === "solid" && (
                    <PanelSpecialInput
                      type="color"
                      value={stops[0]?.color ?? "#0062d6"}
                      onChange={(e) =>
                        setStops((prev) => prev.map((s, i) => (i === 0 ? { ...s, color: e.target.value } : s)))
                      }
                    />
                  )}
                </div>
              )}
            </div>

            {/* 2. Glassmorphism (Radio) */}
            <div className={`space-y-2.5 border-t pt-3 ${theme.border}`}>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-black">
                <input type="radio" name="css-surface-mode" checked={surfaceMode === "glass"} onChange={() => setSurfaceMode("glass")} />
                <span>{isFa ? "۲. افکت شیشه‌ای (Glassmorphism)" : "2. Glassmorphism"}</span>
              </label>
              {useGlass && (
                <div className="grid gap-3 ps-6 sm:grid-cols-3">
                  <RangeSlider label="Blur" value={gBlur} min={0} max={40} unit="px" onChange={setGBlur} />
                  <RangeSlider label="Saturate" value={gSaturate} min={100} max={220} unit="%" onChange={setGSaturate} />
                  <RangeSlider label="Opacity" value={gAlpha} min={5} max={65} unit="%" onChange={setGAlpha} />
                </div>
              )}
            </div>

            {/* 3. Border */}
            <div className={`space-y-2.5 border-t pt-3 ${theme.border}`}>
              <ToggleSwitch
                checked={useBorder}
                onChange={setUseBorder}
                label={isFa ? "۳. کادر (Border)" : "3. Border"}
              />
              {useBorder && (
                <div className="space-y-2.5 ps-6">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <RangeSlider label={isFa ? "ضخامت" : "Width"} value={borderWidth} min={1} max={10} unit="px" onChange={setBorderWidth} />
                    <RangeSlider label={isFa ? "شفافیت" : "Alpha"} value={borderAlpha} min={5} max={100} unit="%" onChange={setBorderAlpha} />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 text-xs font-bold">
                    <div className="space-y-1">
                      <span className="block">{isFa ? "رنگ کادر" : "Border Color"}</span>
                      <PanelSpecialInput type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} />
                    </div>
                    <div className="space-y-1">
                      <span className="block">{isFa ? "استایل کادر" : "Border Style"}</span>
                      <PanelDropdown
                        label={isFa ? "استایل کادر" : "Border Style"}
                        value={borderStyle}
                        onChange={(v) => setBorderStyle(v as typeof borderStyle)}
                        options={[
                          { value: "solid", label: "Solid" },
                          { value: "dashed", label: "Dashed" },
                          { value: "dotted", label: "Dotted" },
                        ]}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 4. Border Radius */}
            <div className={`space-y-2.5 border-t pt-3 ${theme.border}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ToggleSwitch
                  checked={useRadius}
                  onChange={setUseRadius}
                  label={isFa ? "۴. گردی گوشه‌ها (Border Radius)" : "4. Border Radius"}
                />
                {useRadius && (
                  <ToggleSwitch
                    checked={linkRadius}
                    onChange={setLinkRadius}
                    label={isFa ? "همسان (۴ گوشه)" : "Uniform"}
                    muted
                  />
                )}
              </div>
              {useRadius && (
                <div className="ps-6">
                  {linkRadius ? (
                    <RangeSlider label={isFa ? "شعاع گوشه‌ها" : "All corners"} value={rTL} min={0} max={80} unit="px" onChange={setAllRadius} />
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <RangeSlider label="Top-Left" value={rTL} min={0} max={80} unit="px" onChange={setRTL} />
                      <RangeSlider label="Top-Right" value={rTR} min={0} max={80} unit="px" onChange={setRTR} />
                      <RangeSlider label="Bottom-Right" value={rBR} min={0} max={80} unit="px" onChange={setRBR} />
                      <RangeSlider label="Bottom-Left" value={rBL} min={0} max={80} unit="px" onChange={setRBL} />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 5. Box Shadow */}
            <div className={`space-y-2.5 border-t pt-3 ${theme.border}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ToggleSwitch
                  checked={useShadow}
                  onChange={setUseShadow}
                  label={isFa ? "۵. سایه (Box Shadow)" : "5. Box Shadow"}
                />
                {useShadow && (
                  <ToggleSwitch
                    checked={shadowInset}
                    onChange={setShadowInset}
                    label="Inset"
                    muted
                  />
                )}
              </div>
              {useShadow && (
                <div className="space-y-2.5 ps-6">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <RangeSlider label="Offset X" value={sx} min={-40} max={40} unit="px" onChange={setSx} />
                    <RangeSlider label="Offset Y" value={sy} min={-40} max={50} unit="px" onChange={setSy} />
                    <RangeSlider label="Blur" value={sBlur} min={0} max={80} unit="px" onChange={setSBlur} />
                    <RangeSlider label="Spread" value={sSpread} min={-30} max={30} unit="px" onChange={setSSpread} />
                    <RangeSlider label="Opacity" value={sAlpha} min={5} max={90} unit="%" onChange={setSAlpha} />
                    <div className="space-y-1 text-xs font-bold">
                      <span className="block">{isFa ? "رنگ سایه" : "Shadow Color"}</span>
                      <PanelSpecialInput type="color" value={sColor} onChange={(e) => setSColor(e.target.value)} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 6. Size & Transform */}
            <div className={`space-y-2.5 border-t pt-3 ${theme.border}`}>
              <ToggleSwitch
                checked={useTransform}
                onChange={setUseTransform}
                label={isFa ? "۶. ابعاد و چرخش (Size & Transform)" : "6. Size & Transform"}
              />
              {useTransform && (
                <div className="grid gap-3 ps-6 sm:grid-cols-2">
                  <RangeSlider label="Width" value={cardW} min={120} max={360} unit="px" onChange={setCardW} />
                  <RangeSlider label="Height" value={cardH} min={80} max={260} unit="px" onChange={setCardH} />
                  <RangeSlider label="Rotate" value={rotateDeg} min={-45} max={45} unit="°" onChange={setRotateDeg} />
                  <RangeSlider label="Scale" value={scaleVal} min={70} max={125} unit="%" onChange={setScaleVal} />
                </div>
              )}
            </div>
          </div>

          {/* Sticky Live Preview + Combined Code */}
          <div className="min-w-0 space-y-4 lg:sticky lg:top-20 lg:self-start">
            <div
              className={`flex min-h-[290px] items-center justify-center overflow-hidden rounded-lg border p-8 ${theme.border}`}
              style={
                useGlass
                  ? { background: "linear-gradient(135deg, #0062d6 0%, #6366f1 50%, #ec4899 100%)" }
                  : undefined
              }
            >
              <div className="flex items-center justify-center text-sm font-black text-white transition-all duration-150" style={previewStyle}>
                <span className={!useBg && !useGlass ? theme.text : "text-white"}>QodeForge Card</span>
              </div>
            </div>

            <div className={`rounded-lg border p-3.5 ${theme.card} ${theme.border}`}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className={`text-[11px] font-bold ${theme.textMuted}`}>CSS</span>
                <button type="button" onClick={() => copy("css", cssCode)} className="inline-flex items-center gap-1 text-xs font-bold text-[var(--app-accent)]">
                  {copiedKey === "css" ? <Check size={13} /> : <Copy size={13} />}
                  {copiedKey === "css" ? (isFa ? "کپی شد" : "Copied") : isFa ? "کپی" : "Copy"}
                </button>
              </div>
              <pre dir="ltr" className="overflow-auto font-mono text-xs leading-6">{cssCode}</pre>
            </div>

            <div className={`rounded-lg border p-3.5 ${theme.card} ${theme.border}`}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className={`text-[11px] font-bold ${theme.textMuted}`}>Tailwind</span>
                <button type="button" onClick={() => copy("tw", tailwindCode)} className="inline-flex items-center gap-1 text-xs font-bold text-[var(--app-accent)]">
                  {copiedKey === "tw" ? <Check size={13} /> : <Copy size={13} />}
                  {copiedKey === "tw" ? (isFa ? "کپی شد" : "Copied") : isFa ? "کپی" : "Copy"}
                </button>
              </div>
              <pre dir="ltr" className="overflow-auto whitespace-pre-wrap break-all font-mono text-xs leading-6">{tailwindCode}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
