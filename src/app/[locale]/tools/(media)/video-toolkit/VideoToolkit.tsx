"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from "@ffmpeg/util";
import Link from "@/components/common/LocalizedLink";
import { ArrowLeft, Download, FileUp, Loader2, Maximize, Pause, Play, Scissors, Volume2 } from "@/components/icons";
import PanelDropdown from "@/components/ui/PanelDropdown";
import ToggleSwitch from "@/components/ui/ToggleSwitch";
import { useThemeColors } from "@/hooks/useThemeColors";
import { saveFile } from "@/lib/files/file-export";
import { loadAudioEngine } from "@/lib/media/audio-conversion";
import { useLanguage } from "@/providers/LanguageContext";

type EditorTab = "trim" | "speed" | "audio" | "compress" | "export";
type OutputFormat = "mp4" | "webm" | "mkv" | "mov" | "gif" | "mp3" | "png";
type DragTarget = "start" | "end" | "range" | "playhead" | null;

function formatTime(sec: number): string {
  const s = Math.max(0, Number.isFinite(sec) ? sec : 0);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, "0")}:${rem < 10 ? "0" : ""}${rem.toFixed(1)}`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function buildAtempoFilter(speed: number): string {
  const stages: number[] = [];
  let rem = speed;
  while (rem > 2) {
    stages.push(2);
    rem /= 2;
  }
  while (rem < 0.5) {
    stages.push(0.5);
    rem /= 0.5;
  }
  stages.push(Number(rem.toFixed(3)));
  return stages.map((s) => `atempo=${s}`).join(",");
}

export default function VideoToolkit() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const isFa = locale === "fa";

  const ffmpegRef = useRef<FFmpeg | null>(null);
  const loadedRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerBoxRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ target: DragTarget; originX: number; origStart: number; origEnd: number }>({
    target: null,
    originX: 0,
    origStart: 0,
    origEnd: 0,
  });

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [activeTab, setActiveTab] = useState<EditorTab>("trim");

  // Player state
  const [mediaDuration, setMediaDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [playerMuted, setPlayerMuted] = useState(false);
  const [volume, setVolume] = useState(1);

  // Independent, combinable edit modules (each has its own enable toggle)
  const [trimEnabled, setTrimEnabled] = useState(true);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(10);
  const [accurateTrim, setAccurateTrim] = useState(false);

  const [speedEnabled, setSpeedEnabled] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [syncAudioSpeed, setSyncAudioSpeed] = useState(true);

  const [muteEnabled, setMuteEnabled] = useState(false);

  const [compressEnabled, setCompressEnabled] = useState(false);
  const [crf, setCrf] = useState(28);
  const [maxHeight, setMaxHeight] = useState<"orig" | "1080" | "720" | "480">("orig");

  // Output format
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("mp4");
  const [gifFps, setGifFps] = useState(10);
  const [gifWidth, setGifWidth] = useState(480);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      setMediaDuration(0);
      setCurrentTime(0);
      setPlaying(false);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Live-sync ALL enabled edits with our custom video player regardless of active tab
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = speedEnabled ? speed : 1;
    v.muted = playerMuted || muteEnabled;
    v.volume = volume;
  }, [speedEnabled, speed, playerMuted, muteEnabled, volume, previewUrl]);

  const seekTo = useCallback((t: number) => {
    const v = videoRef.current;
    if (!v) return;
    const clamped = clamp(t, 0, mediaDuration || v.duration || 0);
    v.currentTime = clamped;
    setCurrentTime(clamped);
  }, [mediaDuration]);

  const handleLoadedMetadata = () => {
    const v = videoRef.current;
    const dur = v?.duration ?? 0;
    if (!Number.isFinite(dur) || dur <= 0) return;
    setMediaDuration(dur);
    setStartSec(0);
    setEndSec(Number(dur.toFixed(1)));
    setCurrentTime(0);
    if (v) {
      v.playbackRate = speedEnabled ? speed : 1;
      v.muted = playerMuted || muteEnabled;
      v.volume = volume;
    }
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    setCurrentTime(v.currentTime);
    if (trimEnabled && outputFormat !== "png" && !v.paused && v.currentTime >= endSec) {
      v.pause();
      v.currentTime = endSec;
      setPlaying(false);
    }
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (!v.paused) {
      v.pause();
      setPlaying(false);
      return;
    }
    if (trimEnabled && outputFormat !== "png") {
      if (v.currentTime < startSec || v.currentTime >= endSec - 0.05) {
        v.currentTime = startSec;
      }
    }
    void v.play();
    setPlaying(true);
  };

  const toggleFullscreen = () => {
    const el = playerBoxRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (el.requestFullscreen) {
      void el.requestFullscreen();
    }
  };

  const xToTime = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || mediaDuration <= 0) return 0;
    const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
    return Number((ratio * mediaDuration).toFixed(2));
  };

  const startDrag = (target: DragTarget, e: React.PointerEvent) => {
    if (mediaDuration <= 0) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { target, originX: e.clientX, origStart: startSec, origEnd: endSec };
    if (target === "playhead") {
      seekTo(xToTime(e.clientX));
    }
  };

  const onDragMove = (e: React.PointerEvent) => {
    const { target, originX, origStart, origEnd } = dragRef.current;
    if (!target || mediaDuration <= 0) return;
    const minGap = Math.min(0.2, mediaDuration);

    if (target === "playhead") {
      seekTo(xToTime(e.clientX));
    } else if (target === "start") {
      const t = clamp(xToTime(e.clientX), 0, Math.max(0, endSec - minGap));
      setStartSec(t);
      seekTo(t);
    } else if (target === "end") {
      const t = clamp(xToTime(e.clientX), Math.min(mediaDuration, startSec + minGap), mediaDuration);
      setEndSec(t);
      seekTo(t);
    } else if (target === "range") {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const deltaSec = ((e.clientX - originX) / rect.width) * mediaDuration;
      const span = origEnd - origStart;
      const nextStart = clamp(origStart + deltaSec, 0, Math.max(0, mediaDuration - span));
      const roundedStart = Number(nextStart.toFixed(2));
      const roundedEnd = Number((roundedStart + span).toFixed(2));
      setStartSec(roundedStart);
      setEndSec(roundedEnd);
      seekTo(roundedStart);
    }
  };

  const endDrag = () => {
    dragRef.current.target = null;
  };

  const processVideo = async () => {
    if (!file) return;
    setBusy(true);
    setProgress(0);
    setError("");
    setStatus(isFa ? "در حال بارگذاری موتور FFmpeg..." : "Loading FFmpeg engine...");

    const controller = new AbortController();
    try {
      if (!ffmpegRef.current) ffmpegRef.current = new FFmpeg();
      const ffmpeg = ffmpegRef.current;

      if (!loadedRef.current) {
        ffmpeg.on("progress", ({ progress: p }) => {
          setProgress(Math.min(100, Math.max(0, Math.round(p * 100))));
        });
        await loadAudioEngine(ffmpeg, controller.signal);
        loadedRef.current = true;
      }

      setStatus(isFa ? "در حال اعمال ویرایش‌ها..." : "Applying edits...");
      const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
      const inName = `input.${ext}`;
      await ffmpeg.writeFile(inName, await fetchFile(file));

      const trimDur = Math.max(0.1, Number((endSec - startSec).toFixed(2)));
      let outName = "output.mp4";
      let outMime = "video/mp4";
      let outExt = "mp4";
      const args: string[] = [];

      if (outputFormat === "png") {
        outName = "frame.png";
        outMime = "image/png";
        outExt = "png";
        args.push("-ss", String(Number(currentTime.toFixed(2))), "-i", inName, "-frames:v", "1", outName);
      } else if (outputFormat === "mp3") {
        outName = "output.mp3";
        outMime = "audio/mpeg";
        outExt = "mp3";
        if (trimEnabled) args.push("-ss", String(startSec));
        args.push("-i", inName);
        if (trimEnabled) args.push("-t", String(trimDur));
        args.push("-vn");
        if (speedEnabled && speed !== 1) args.push("-filter:a", buildAtempoFilter(speed));
        args.push("-c:a", "libmp3lame", "-q:a", "2", outName);
      } else if (outputFormat === "gif") {
        outName = "output.gif";
        outMime = "image/gif";
        outExt = "gif";
        if (trimEnabled) args.push("-ss", String(startSec), "-t", String(trimDur));
        args.push("-i", inName);
        const vf: string[] = [];
        if (speedEnabled && speed !== 1) vf.push(`setpts=${(1 / speed).toFixed(3)}*PTS`);
        vf.push(`fps=${gifFps}`, `scale=${gifWidth}:-1:flags=lanczos`);
        args.push("-vf", vf.join(","), outName);
      } else {
        // Video formats: mp4, webm, mkv, mov
        const fmtMeta: Record<"mp4" | "webm" | "mkv" | "mov", { mime: string; ext: string }> = {
          mp4: { mime: "video/mp4", ext: "mp4" },
          webm: { mime: "video/webm", ext: "webm" },
          mkv: { mime: "video/x-matroska", ext: "mkv" },
          mov: { mime: "video/quicktime", ext: "mov" },
        };
        const chosen = fmtMeta[outputFormat];
        outExt = chosen.ext;
        outMime = chosen.mime;
        outName = `output.${outExt}`;

        if (trimEnabled) args.push("-ss", String(startSec));
        args.push("-i", inName);
        if (trimEnabled) args.push("-t", String(trimDur));

        const vf: string[] = [];
        if (speedEnabled && speed !== 1) vf.push(`setpts=${(1 / speed).toFixed(3)}*PTS`);
        if (compressEnabled && maxHeight !== "orig") vf.push(`scale=-2:${maxHeight}`);

        const isWebm = outputFormat === "webm";
        const needsVideoReencode = isWebm || vf.length > 0 || compressEnabled || (trimEnabled && accurateTrim);
        if (vf.length > 0) args.push("-vf", vf.join(","));

        if (isWebm) {
          args.push("-c:v", "libvpx", "-b:v", "1M", "-crf", String(compressEnabled ? crf : 30));
        } else if (needsVideoReencode) {
          args.push("-c:v", "libx264", "-preset", "veryfast");
          if (compressEnabled) args.push("-crf", String(crf));
        } else {
          args.push("-c:v", "copy");
        }

        if (muteEnabled || (speedEnabled && speed !== 1 && !syncAudioSpeed)) {
          args.push("-an");
        } else if (speedEnabled && speed !== 1 && syncAudioSpeed) {
          args.push("-filter:a", buildAtempoFilter(speed), "-c:a", isWebm ? "libvorbis" : "aac");
        } else if (isWebm) {
          args.push("-c:a", "libvorbis");
        } else if (needsVideoReencode) {
          args.push("-c:a", "aac");
        } else {
          args.push("-c:a", "copy");
        }

        args.push(outName);
      }

      await ffmpeg.exec(args);
      const outData = (await ffmpeg.readFile(outName)) as Uint8Array;
      await ffmpeg.deleteFile(inName).catch(() => {});
      await ffmpeg.deleteFile(outName).catch(() => {});

      const blob = new Blob([new Uint8Array(outData)], { type: outMime });
      const suggested = `${file.name.replace(/\.[^.]+$/, "")}-edited.${outExt}`;
      const saved = await saveFile(blob, suggested, outMime);

      setProgress(100);
      setStatus(
        saved
          ? isFa
            ? "ویرایش کامل شد و فایل ذخیره شد."
            : "Export complete and file saved."
          : "",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus("");
    } finally {
      setBusy(false);
    }
  };

  const showTrimHandles = trimEnabled && outputFormat !== "png";
  const startPct = mediaDuration > 0 ? (startSec / mediaDuration) * 100 : 0;
  const endPct = mediaDuration > 0 ? (endSec / mediaDuration) * 100 : 100;
  const playheadPct = mediaDuration > 0 ? (currentTime / mediaDuration) * 100 : 0;
  const selectedSpan = Math.max(0, endSec - startSec);
  const effectiveMuted = playerMuted || muteEnabled;

  const isVideoOutput = outputFormat === "mp4" || outputFormat === "webm" || outputFormat === "mkv" || outputFormat === "mov";
  // Active edits summary badges
  const activeBadges: string[] = [];
  if (outputFormat === "png") {
    activeBadges.push(isFa ? `فریم ${formatTime(currentTime)}` : `Frame @ ${formatTime(currentTime)}`);
  } else {
    if (trimEnabled) activeBadges.push(isFa ? `برش ${formatTime(selectedSpan)}` : `Trim ${formatTime(selectedSpan)}`);
    if (speedEnabled && speed !== 1) activeBadges.push(`${speed}x`);
    if (muteEnabled && isVideoOutput) activeBadges.push(isFa ? "بی‌صدا" : "Muted");
    if (compressEnabled && isVideoOutput) {
      activeBadges.push(maxHeight === "orig" ? `CRF ${crf}` : `${maxHeight}p · CRF ${crf}`);
    }
    if (outputFormat === "gif") activeBadges.push(`GIF ${gifFps}fps · ${gifWidth}px`);
    else activeBadges.push(outputFormat.toUpperCase());
  }

  const tabs: { id: EditorTab; label: string; active: boolean }[] = [
    { id: "trim", label: isFa ? "برش (Trim)" : "Trim", active: trimEnabled && outputFormat !== "png" },
    { id: "speed", label: isFa ? "سرعت" : "Speed", active: speedEnabled && speed !== 1 && outputFormat !== "png" },
    { id: "audio", label: isFa ? "صدا" : "Audio", active: muteEnabled && isVideoOutput },
    { id: "compress", label: isFa ? "فشرده‌سازی" : "Compress", active: compressEnabled && isVideoOutput },
    { id: "export", label: isFa ? "فرمت خروجی" : "Format", active: outputFormat !== "mp4" },
  ];

  return (
    <div className={`min-h-screen py-5 px-3 sm:px-6 ${theme.bg}`}>
      <div className="mx-auto max-w-4xl space-y-3.5">
        <div>
          <Link href="/" className={`inline-flex items-center gap-1.5 text-xs font-bold ${theme.textMuted}`}>
            <ArrowLeft size={14} className={isFa ? "rotate-180" : ""} />
            {isFa ? "بازگشت به ابزارها" : "Back to tools"}
          </Link>
          <h1 className={`mt-1 text-lg font-black sm:text-2xl ${theme.text}`}>
            {isFa ? "ویرایشگر ویدیو (برش، سرعت، صدا، فشرده‌سازی و GIF)" : "Video Editor"}
          </h1>
        </div>

        {!previewUrl ? (
          <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center ${theme.card} ${theme.border}`}>
            <FileUp size={24} className={theme.accent} />
            <span className="text-sm font-bold">
              {isFa ? "فایل ویدیو (MP4, WebM, MOV) را انتخاب کنید" : "Choose a video file (MP4, WebM, MOV)"}
            </span>
            <input
              type="file"
              accept="video/*"
              className="sr-only"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
        ) : (
          /* Custom Synced Video Player + Pro Timeline (top) */
          <div ref={playerBoxRef} className={`overflow-hidden rounded-lg border ${theme.card} ${theme.border}`}>
            <div className="relative bg-black">
              <video
                ref={videoRef}
                src={previewUrl}
                playsInline
                onClick={togglePlay}
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                className="mx-auto max-h-[42vh] sm:max-h-[420px] w-full cursor-pointer object-contain"
              />

              {!playing && (
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label="Play"
                  className="absolute inset-0 flex items-center justify-center bg-black/20 transition-opacity hover:bg-black/30"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--app-accent)] text-white shadow-lg">
                    <Play size={22} />
                  </span>
                </button>
              )}

              <div className="absolute inset-x-2 top-2 flex items-center justify-between gap-2 pointer-events-none">
                <span className="max-w-[65%] truncate rounded bg-black/65 px-2 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                  {file?.name} ({file ? (file.size / 1024 / 1024).toFixed(1) : "0"} MB)
                </span>
                <label className="pointer-events-auto cursor-pointer rounded bg-black/65 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm hover:bg-black/85">
                  {isFa ? "تغییر ویدیو" : "Change"}
                  <input
                    type="file"
                    accept="video/*"
                    className="sr-only"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>
            </div>

            {/* Interactive Timeline + Custom Transport Bar */}
            <div className="space-y-2.5 border-t border-[var(--app-border-muted)] bg-[var(--app-surface-2)]/80 p-2.5 sm:p-3">
              <div
                ref={trackRef}
                dir="ltr"
                onPointerDown={(e) => startDrag("playhead", e)}
                onPointerMove={onDragMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                className="relative h-11 w-full cursor-pointer select-none touch-none overflow-hidden rounded-md border border-[var(--app-border-muted)] bg-[var(--app-surface-1)]"
              >
                <div className="pointer-events-none absolute inset-x-0 top-0 flex h-3 justify-between px-1 opacity-40">
                  {Array.from({ length: 17 }).map((_, i) => (
                    <span key={i} className={`w-px bg-[var(--app-text-muted)] ${i % 4 === 0 ? "h-2.5" : "h-1.5"}`} />
                  ))}
                </div>

                {showTrimHandles ? (
                  <>
                    <div className="pointer-events-none absolute inset-y-0 left-0 bg-black/55" style={{ width: `${startPct}%` }} />
                    <div className="pointer-events-none absolute inset-y-0 right-0 bg-black/55" style={{ width: `${100 - endPct}%` }} />

                    <div
                      onPointerDown={(e) => startDrag("range", e)}
                      onPointerMove={onDragMove}
                      onPointerUp={endDrag}
                      onPointerCancel={endDrag}
                      className="absolute inset-y-0 cursor-grab active:cursor-grabbing border-y-2 border-[var(--app-accent)] bg-[var(--app-accent)]/15"
                      style={{ left: `${startPct}%`, width: `${Math.max(1, endPct - startPct)}%` }}
                    />

                    <div
                      onPointerDown={(e) => startDrag("start", e)}
                      onPointerMove={onDragMove}
                      onPointerUp={endDrag}
                      onPointerCancel={endDrag}
                      title={isFa ? "شروع برش" : "Trim start"}
                      className="absolute inset-y-0 z-20 flex w-4 -translate-x-1/2 cursor-ew-resize items-center justify-center rounded-sm bg-[var(--app-accent)] shadow"
                      style={{ left: `${startPct}%` }}
                    >
                      <span className="h-4 w-0.5 rounded-full bg-white/90" />
                    </div>

                    <div
                      onPointerDown={(e) => startDrag("end", e)}
                      onPointerMove={onDragMove}
                      onPointerUp={endDrag}
                      onPointerCancel={endDrag}
                      title={isFa ? "پایان برش" : "Trim end"}
                      className="absolute inset-y-0 z-20 flex w-4 -translate-x-1/2 cursor-ew-resize items-center justify-center rounded-sm bg-[var(--app-accent)] shadow"
                      style={{ left: `${endPct}%` }}
                    >
                      <span className="h-4 w-0.5 rounded-full bg-white/90" />
                    </div>
                  </>
                ) : (
                  <div
                    className="pointer-events-none absolute inset-y-0 left-0 bg-[var(--app-accent)]/20"
                    style={{ width: `${playheadPct}%` }}
                  />
                )}

                <div
                  className="pointer-events-none absolute inset-y-0 z-30 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_6px_rgba(255,255,255,0.85)]"
                  style={{ left: `${playheadPct}%` }}
                >
                  <span className="absolute -top-0.5 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-white" />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-bold ${theme.primary}`}
                  >
                    {playing ? <Pause size={13} /> : <Play size={13} />}
                    <span>
                      {showTrimHandles
                        ? playing
                          ? isFa ? "توقف" : "Pause"
                          : isFa ? "پخش بازه" : "Play range"
                        : playing
                          ? isFa ? "توقف" : "Pause"
                          : isFa ? "پخش" : "Play"}
                    </span>
                  </button>

                  {showTrimHandles && (
                    <>
                      <button
                        type="button"
                        onClick={() => setStartSec(Number(clamp(currentTime, 0, Math.max(0, endSec - 0.2)).toFixed(2)))}
                        className={`h-8 rounded-md px-2 text-[11px] font-bold ${theme.secondary} ${theme.text}`}
                      >
                        {isFa ? "شروع اینجا" : "Set In"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEndSec(Number(clamp(currentTime, Math.min(mediaDuration, startSec + 0.2), mediaDuration).toFixed(2)))}
                        className={`h-8 rounded-md px-2 text-[11px] font-bold ${theme.secondary} ${theme.text}`}
                      >
                        {isFa ? "پایان اینجا" : "Set Out"}
                      </button>
                    </>
                  )}

                  {outputFormat === "png" && (
                    <>
                      <button
                        type="button"
                        onClick={() => seekTo(Number(clamp(currentTime - 0.1, 0, mediaDuration).toFixed(2)))}
                        className={`h-8 rounded-md px-2 font-mono text-[11px] font-bold ${theme.secondary} ${theme.text}`}
                      >
                        -0.1s
                      </button>
                      <button
                        type="button"
                        onClick={() => seekTo(Number(clamp(currentTime + 0.1, 0, mediaDuration).toFixed(2)))}
                        className={`h-8 rounded-md px-2 font-mono text-[11px] font-bold ${theme.secondary} ${theme.text}`}
                      >
                        +0.1s
                      </button>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div dir="ltr" className="flex items-center gap-1.5 font-mono text-[11px] font-bold">
                    {showTrimHandles ? (
                      <>
                        <span className={`hidden sm:inline ${theme.textMuted}`}>{formatTime(startSec)}</span>
                        <span className="inline-flex items-center gap-1 text-[var(--app-accent)]">
                          <Scissors size={12} /> {formatTime(selectedSpan)}
                        </span>
                        <span className={`hidden sm:inline ${theme.textMuted}`}>{formatTime(endSec)}</span>
                      </>
                    ) : (
                      <span className={theme.textMuted}>
                        {formatTime(currentTime)} / {formatTime(mediaDuration)}
                      </span>
                    )}
                    {speedEnabled && (
                      <span className="rounded bg-[var(--app-accent)]/15 px-1.5 py-0.5 text-[10px] text-[var(--app-accent)]">
                        {speed}x
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPlayerMuted((m) => !m)}
                    title={effectiveMuted ? "Unmute" : "Mute"}
                    className={`flex h-8 w-8 items-center justify-center rounded-md ${theme.secondary} ${effectiveMuted ? "opacity-45" : theme.text}`}
                  >
                    <Volume2 size={14} />
                  </button>

                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={effectiveMuted ? 0 : volume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setVolume(v);
                      if (v > 0 && playerMuted) setPlayerMuted(false);
                    }}
                    className="hidden sm:block w-16"
                    aria-label="Volume"
                  />

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    title={isFa ? "تمام‌صفحه" : "Fullscreen"}
                    className={`flex h-8 w-8 items-center justify-center rounded-md ${theme.secondary} ${theme.text}`}
                  >
                    <Maximize size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Combinable Editing Modules Panel (bottom) */}
        <div className={`space-y-4 rounded-lg border p-3.5 sm:p-4 ${theme.card} ${theme.border}`}>
          <div className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold ${
                  activeTab === tab.id ? theme.primary : `${theme.secondary} ${theme.textMuted}`
                }`}
              >
                <span>{tab.label}</span>
                {tab.active && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${activeTab === tab.id ? "bg-white" : "bg-[var(--app-accent)]"}`}
                  />
                )}
              </button>
            ))}
          </div>

          {activeTab === "trim" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 rounded-md border border-[var(--app-border-muted)] px-3 py-2 text-xs font-bold">
                <span>{isFa ? "فعال‌سازی برش ویدیو (Trim)" : "Enable video trim"}</span>
                <ToggleSwitch checked={trimEnabled} onChange={setTrimEnabled} label="" />
              </div>

              {trimEnabled && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block space-y-1 text-xs font-bold">
                      <span>{isFa ? "زمان شروع (ثانیه)" : "Start time (sec)"}</span>
                      <input
                        dir="ltr"
                        type="number"
                        min={0}
                        max={mediaDuration || undefined}
                        step="0.1"
                        value={startSec}
                        onChange={(e) => {
                          const v = Math.max(0, Number(e.target.value) || 0);
                          setStartSec(v);
                          if (v >= endSec) setEndSec(Number((v + 1).toFixed(1)));
                          seekTo(v);
                        }}
                        className="h-9 w-full rounded-md px-3 font-mono text-sm"
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-bold">
                      <span>{isFa ? "زمان پایان (ثانیه)" : "End time (sec)"}</span>
                      <input
                        dir="ltr"
                        type="number"
                        min={Number((startSec + 0.1).toFixed(1))}
                        max={mediaDuration || undefined}
                        step="0.1"
                        value={endSec}
                        onChange={(e) => {
                          const v = Math.max(startSec + 0.1, Number(e.target.value) || 0);
                          setEndSec(mediaDuration > 0 ? Math.min(mediaDuration, v) : v);
                          seekTo(v);
                        }}
                        className="h-9 w-full rounded-md px-3 font-mono text-sm"
                      />
                    </label>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-md border border-[var(--app-border-muted)] px-3 py-2 text-xs font-bold">
                    <div>
                      <span>{isFa ? "برش دقیق فریمی (Re-encode)" : "Frame-accurate cut (Re-encode)"}</span>
                      <p className={`text-[11px] font-normal ${theme.textMuted}`}>
                        {isFa
                          ? "خاموش = بسیار سریع بدون افت کیفیت (برش روی Keyframe)"
                          : "Off = instant lossless copy (snaps to nearest keyframe)"}
                      </p>
                    </div>
                    <ToggleSwitch checked={accurateTrim} onChange={setAccurateTrim} label="" />
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "speed" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 rounded-md border border-[var(--app-border-muted)] px-3 py-2 text-xs font-bold">
                <span>{isFa ? "فعال‌سازی تغییر سرعت" : "Enable speed change"}</span>
                <ToggleSwitch checked={speedEnabled} onChange={setSpeedEnabled} label="" />
              </div>

              {speedEnabled && (
                <>
                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSpeed(s)}
                        className={`rounded-md px-3 py-1.5 text-xs font-bold ${speed === s ? theme.primary : `${theme.secondary} ${theme.text}`}`}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-md border border-[var(--app-border-muted)] px-3 py-2 text-xs font-bold">
                    <span>{isFa ? "حفظ و همگام‌سازی صدا با سرعت جدید" : "Keep & sync audio with new speed"}</span>
                    <ToggleSwitch checked={syncAudioSpeed} onChange={setSyncAudioSpeed} label="" />
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "audio" && (
            <div className="flex items-center justify-between gap-3 rounded-md border border-[var(--app-border-muted)] px-3 py-2.5 text-xs font-bold">
              <div>
                <span>{isFa ? "حذف کامل صدا (Mute)" : "Mute / Remove audio track"}</span>
                <p className={`text-[11px] font-normal ${theme.textMuted}`}>
                  {isFa ? "صدای ویدیو در خروجی حذف می‌شود و در پلیر هم بی‌صدا پخش می‌شود." : "Strips the audio track on export and mutes preview."}
                </p>
              </div>
              <ToggleSwitch checked={muteEnabled} onChange={setMuteEnabled} label="" />
            </div>
          )}

          {activeTab === "compress" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 rounded-md border border-[var(--app-border-muted)] px-3 py-2 text-xs font-bold">
                <span>{isFa ? "فعال‌سازی فشرده‌سازی و تغییر رزولوشن" : "Enable compression & resize"}</span>
                <ToggleSwitch checked={compressEnabled} onChange={setCompressEnabled} label="" />
              </div>

              {compressEnabled && (
                <div className="grid gap-3 sm:grid-cols-2 text-xs font-bold">
                  <label className="block">
                    <span>{isFa ? `فشردگی CRF: ${crf} (بیشتر = سبک‌تر)` : `CRF: ${crf} (higher = smaller)`}</span>
                    <input type="range" min={20} max={36} value={crf} onChange={(e) => setCrf(Number(e.target.value))} className="mt-1.5 w-full" />
                  </label>
                  <div className="space-y-1">
                    <span className="block">{isFa ? "رزولوشن خروجی" : "Output resolution"}</span>
                    <PanelDropdown
                      label={isFa ? "رزولوشن خروجی" : "Output resolution"}
                      value={maxHeight}
                      onChange={(v) => setMaxHeight(v as typeof maxHeight)}
                      options={[
                        { value: "orig", label: isFa ? "اصلی (بدون تغییر)" : "Original" },
                        { value: "1080", label: "1080p" },
                        { value: "720", label: "720p" },
                        { value: "480", label: "480p" },
                      ]}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "export" && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {([
                  ["mp4", "MP4"],
                  ["webm", "WebM"],
                  ["mkv", "MKV"],
                  ["mov", "MOV"],
                  ["gif", "GIF"],
                  ["mp3", isFa ? "صدا (MP3)" : "Audio (MP3)"],
                  ["png", isFa ? "فریم (PNG)" : "Frame (PNG)"],
                ] as const).map(([fmt, label]) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setOutputFormat(fmt)}
                    className={`rounded-md px-3 py-1.5 text-xs font-bold ${outputFormat === fmt ? theme.primary : `${theme.secondary} ${theme.text}`}`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {outputFormat === "gif" && (
                <div className="grid gap-3 sm:grid-cols-2 text-xs font-bold">
                  <label className="block">FPS: {gifFps} <input type="range" min={5} max={20} value={gifFps} onChange={(e) => setGifFps(Number(e.target.value))} className="mt-1 w-full" /></label>
                  <label className="block">{isFa ? `عرض: ${gifWidth}px` : `Width: ${gifWidth}px`} <input type="range" min={240} max={720} step={40} value={gifWidth} onChange={(e) => setGifWidth(Number(e.target.value))} className="mt-1 w-full" /></label>
                </div>
              )}

              {outputFormat === "png" && (
                <p className={`text-xs ${theme.textMuted}`}>
                  {isFa
                    ? `فریم دقیق لحظه فعلی پلیر (${formatTime(currentTime)}) به صورت PNG ذخیره می‌شود.`
                    : `Captures the exact frame at the current playhead (${formatTime(currentTime)}) as PNG.`}
                </p>
              )}
            </div>
          )}

          {/* Active pipeline summary + Export */}
          <div className="space-y-2.5 border-t border-[var(--app-border-muted)] pt-3">
            {activeBadges.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                <span className={theme.textMuted}>{isFa ? "ویرایش‌های فعال:" : "Active edits:"}</span>
                {activeBadges.map((b) => (
                  <span key={b} className="rounded bg-[var(--app-accent)]/15 px-2 py-0.5 text-[var(--app-accent)]">
                    {b}
                  </span>
                ))}
              </div>
            )}

            {busy && <progress value={progress} max={100} className="task-progress" />}
            {status && <p className="text-xs font-semibold text-[var(--app-accent)]">{status}</p>}
            {error && <p className="text-xs font-bold text-[var(--app-error-text)]">{error}</p>}

            <button
              type="button"
              disabled={!file || busy}
              onClick={processVideo}
              className={`inline-flex h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-md px-5 text-xs font-bold disabled:opacity-45 ${theme.primary}`}
            >
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
              <span>
                {busy
                  ? `${progress}%`
                  : isFa
                    ? `اعمال ویرایش‌ها و ذخیره (${outputFormat.toUpperCase()})`
                    : `Apply Edits & Export (${outputFormat.toUpperCase()})`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
