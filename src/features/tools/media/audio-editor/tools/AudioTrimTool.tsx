"use client";
import { saveFile } from "@/lib/files/file-export";
import { outputFilename } from "@/lib/files/output-name";
import { AccessibleInput } from "@/components/ui/AccessibleControls";

import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  Scissors,
  Clock,
  RotateCcw,
  Download,
  Waves,
} from "@/components/icons";

import { useThemeColors } from "@/hooks/useThemeColors";
import {
  trimAudioBuffer,
  audioBufferToWavBlob,
  applyFadeIn,
  applyFadeOut,
} from "@/lib/media/audio-actions";

//  مسیر اصلاح شده برای دسترسی به فایل محتوا
import {
  useAudioEditorContent,
  type AudioEditorToolContent,
} from "../audio-editor.content";

export default function AudioTrimTool({ fileName, buffer: originalBuffer, audioUrl, active }: {
  fileName: string; buffer: AudioBuffer; audioUrl: string; active: boolean;
}) {
  const theme = useThemeColors();
  const content: AudioEditorToolContent = useAudioEditorContent();

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const duration = originalBuffer.duration;
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const [startTime, setStartTime] = useState<number>(0);
  const [endTime, setEndTime] = useState(duration);

  const [isExporting, setIsExporting] = useState(false);

  const [fadeInEnabled, setFadeInEnabled] = useState(false);
  const [fadeOutEnabled, setFadeOutEnabled] = useState(false);
  const [fadeInDuration, setFadeInDuration] = useState(0.5);
  const [fadeOutDuration, setFadeOutDuration] = useState(0.5);

  useEffect(() => {
    if (!active) audioRef.current?.pause();
  }, [active]);

  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    const t = audioRef.current.currentTime;
    setCurrentTime(t);

    if (t >= endTime && isPlaying) {
      audioRef.current.pause();
      audioRef.current.currentTime = endTime;
      setIsPlaying(false);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const playSelectedRange = () => {
    if (!audioRef.current || !duration) return;
    audioRef.current.currentTime = startTime;
    audioRef.current.play();
    setIsPlaying(true);
  };

  const resetSelection = () => {
    setStartTime(0);
    setEndTime(duration);
    if (audioRef.current) audioRef.current.currentTime = 0;
  };

  const formatTime = (t: number) => {
    if (!Number.isFinite(t)) return "0:00";
    const minutes = Math.floor(t / 60);
    const seconds = Math.floor(t % 60)
      .toString()
      .padStart(2, "0");
    return `${minutes}:${seconds}`;
  };

  const selectionDuration = endTime > startTime ? endTime - startTime : 0;

  const disableControls = !active;

  const handleDownloadSelection = async () => {
    if (!originalBuffer || !selectionDuration) return;

    try {
      setIsExporting(true);

      const trimmed = trimAudioBuffer(originalBuffer, startTime, endTime);

      const maxFade = trimmed.duration / 2 || 0.001;

      if (fadeInEnabled && fadeInDuration > 0) {
        applyFadeIn(trimmed, Math.min(fadeInDuration, maxFade));
      }
      if (fadeOutEnabled && fadeOutDuration > 0) {
        applyFadeOut(trimmed, Math.min(fadeOutDuration, maxFade));
      }

      const blob = audioBufferToWavBlob(trimmed);
      const baseName = fileName.replace(/\.[^/.]+$/, "") || "audio";
      void saveFile(blob, outputFilename(`${baseName}-trimmed.wav`));
    } catch (err) {
      console.error("Error exporting trimmed audio", err);
      alert(content.ui.trim.errors.export);
    } finally {
      setIsExporting(false);
    }
  };

  const handleStartInputChange = (value: string) => {
    if (!duration) return;
    let v = Number(value.replace(",", "."));
    if (Number.isNaN(v) || v < 0) v = 0;
    if (v > endTime) v = endTime;
    setStartTime(v);
    if (audioRef.current && currentTime < v) {
      audioRef.current.currentTime = v;
      setCurrentTime(v);
    }
  };

  const handleEndInputChange = (value: string) => {
    if (!duration) return;
    let v = Number(value.replace(",", "."));
    if (Number.isNaN(v) || v < startTime) v = startTime;
    if (v > duration) v = duration;
    setEndTime(v);
    if (audioRef.current && currentTime > v) {
      audioRef.current.currentTime = v;
      setCurrentTime(v);
    }
  };

  const clampFade = (v: number) => {
    if (!selectionDuration) return 0.1;
    if (v < 0.1) return 0.1;
    if (v > selectionDuration) return selectionDuration;
    return v;
  };

  return (
    <div className="space-y-4">
      {/* اطلاعات فایل */}
      <div
        className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-3 ${theme.bg} ${theme.border}`}
      >
        <div className="truncate max-w-[65%]">
          <p className={`text-sm font-semibold truncate ${theme.text}`}>
            {fileName}
          </p>
          <p className={`text-xs ${theme.textMuted}`}>
            {content.ui.trim.fileInfo.totalDurationLabel}{" "}
            {formatTime(duration)}
          </p>
        </div>

        <div className="flex flex-col items-end gap-1 text-xs">
          <div
            className={`flex items-center gap-1 px-2 py-1 rounded-lg ${theme.secondary}`}
          >
            <Clock size={12} className={theme.accent} />
            <span className={theme.text}>
              {content.ui.trim.fileInfo.currentPositionLabel}{" "}
              {formatTime(currentTime)}
            </span>
          </div>
          <span className={theme.textMuted}>
            {content.ui.trim.fileInfo.selectionLabel}{" "}
            {formatTime(selectionDuration)}
          </span>
        </div>
      </div>

      {/* اسلایدر زمان + پخش کل */}
      <div className="space-y-3">
        <AccessibleInput
          type="range"
          fieldLabel={content.ui.trim.fileInfo.currentPositionLabel}
          min={0}
          max={duration || 0}
          step={0.1}
          value={currentTime}
          onChange={(e) => {
            const v = Number(e.target.value);
            setCurrentTime(v);
            if (audioRef.current) audioRef.current.currentTime = v;
          }}
          disabled={disableControls}
          className="w-full"
        />

        <div className="flex items-center gap-3">
          <button
            onClick={togglePlay}
            disabled={disableControls}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              disableControls
                ? "opacity-50 cursor-not-allowed"
                : theme.primary
            }`}
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
            {isPlaying
              ? content.ui.trim.transport.stop
              : content.ui.trim.transport.playAll}
          </button>

          <p className={`text-xs ${theme.textMuted}`}>
            {content.ui.trim.transport.playHelper}
          </p>
        </div>
      </div>

      {/* محدوده برش */}
      <div
        className={`mt-4 rounded-xl border p-4 space-y-4 ${theme.bg} ${theme.border}`}
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2">
            <Scissors size={16} className={theme.accent} />
            <p className={`text-sm font-semibold ${theme.text}`}>
              {content.ui.trim.selection.title}
            </p>
          </div>

          <button
            onClick={resetSelection}
            disabled={disableControls || !duration}
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs transition-all ${
              disableControls || !duration
                ? "opacity-40 cursor-not-allowed"
                : `${theme.secondary} ${theme.text}`
            }`}
          >
            <RotateCcw size={12} />
            {content.ui.trim.selection.resetLabel}
          </button>
        </div>

        <div className="space-y-3">
          {/* شروع */}
          <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className={theme.textMuted}>
                  {content.ui.trim.selection.startLabel}
                </span>
                <span className={theme.text}>{formatTime(startTime)}</span>
              </div>
              <AccessibleInput
                type="range"
                fieldLabel={content.ui.trim.selection.startLabel}
                min={0}
                max={endTime || duration || 0}
                step={0.1}
                value={startTime}
                onChange={(e) =>
                  setStartTime(Math.min(Number(e.target.value), endTime))
                }
                disabled={disableControls}
                className="w-full"
              />
            </div>
            <AccessibleInput
              type="number"
              fieldLabel={content.ui.trim.selection.startLabel}
              min={0}
              max={duration || 0}
              step={0.1}
              value={startTime.toFixed(2)}
              onChange={(e) => handleStartInputChange(e.target.value)}
              disabled={disableControls}
              className={`w-28 rounded-lg border px-2 py-1 text-xs text-left ${theme.bg} ${theme.border} ${theme.text}`}
            />
          </div>

          {/* پایان */}
          <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className={theme.textMuted}>
                  {content.ui.trim.selection.endLabel}
                </span>
                <span className={theme.text}>{formatTime(endTime)}</span>
              </div>
              <AccessibleInput
                type="range"
                fieldLabel={content.ui.trim.selection.endLabel}
                min={startTime}
                max={duration || 0}
                step={0.1}
                value={endTime}
                onChange={(e) =>
                  setEndTime(Math.max(Number(e.target.value), startTime))
                }
                disabled={disableControls}
                className="w-full"
              />
            </div>
            <AccessibleInput
              type="number"
              fieldLabel={content.ui.trim.selection.endLabel}
              min={0}
              max={duration || 0}
              step={0.1}
              value={endTime.toFixed(2)}
              onChange={(e) => handleEndInputChange(e.target.value)}
              disabled={disableControls}
              className={`w-28 rounded-lg border px-2 py-1 text-xs text-left ${theme.bg} ${theme.border} ${theme.text}`}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mt-3">
          <button
            onClick={playSelectedRange}
            disabled={disableControls || !selectionDuration}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              disableControls || !selectionDuration
                ? "opacity-50 cursor-not-allowed"
                : `${theme.secondary} ${theme.accent}`
            }`}
          >
            <Play size={16} />
            {`${content.ui.trim.selection.playSelectionPrefix} (${formatTime(
              selectionDuration
            )})`}
          </button>

          <button data-file-control="download" data-testid="download-result"
            onClick={handleDownloadSelection}
            disabled={
              disableControls ||
              !selectionDuration ||
              !originalBuffer ||
              isExporting
            }
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              disableControls || !selectionDuration || !originalBuffer
                ? "opacity-50 cursor-not-allowed"
                : theme.primary
            }`}
          >
            <Download size={16} />
            {isExporting
              ? content.ui.trim.selection.downloadWorking
              : content.ui.trim.selection.downloadIdle}
          </button>
        </div>
      </div>

      {/* Fade */}
      <div
        className={`rounded-xl border p-4 space-y-3 ${theme.bg} ${theme.border}`}
      >
        <div className="flex items-center gap-2 mb-1">
          <Waves size={16} className={theme.accent} />
          <p className={`text-sm font-semibold ${theme.text}`}>
            {content.ui.trim.fade.title}
          </p>
        </div>

        <p className={`text-xs ${theme.textMuted}`}>
          {content.ui.trim.fade.description}
        </p>

        <div className="grid gap-3 md:grid-cols-2">
          {/* Fade In */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs">
              <AccessibleInput hasVisibleLabel
                type="checkbox"
                checked={fadeInEnabled}
                onChange={(e) => setFadeInEnabled(e.target.checked)}
                disabled={disableControls || !selectionDuration}
              />
              <span className={theme.text}>
                {content.ui.trim.fade.fadeInLabel}
              </span>
            </label>

            <div className="grid gap-2 grid-cols-[1fr_auto] items-center">
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className={theme.textMuted}>
                    {content.ui.trim.fade.fadeInDurationLabel}
                  </span>
                  <span className={theme.text}>
                    {fadeInDuration.toFixed(2)}s
                  </span>
                </div>
                <AccessibleInput
                  type="range"
                  fieldLabel={content.ui.trim.fade.fadeInDurationLabel}
                  min={0.1}
                  max={Math.max(0.5, selectionDuration || 1)}
                  step={0.1}
                  value={fadeInDuration}
                  onChange={(e) =>
                    setFadeInDuration(clampFade(Number(e.target.value)))
                  }
                  disabled={
                    !fadeInEnabled || !selectionDuration || disableControls
                  }
                  className="w-full"
                />
              </div>
              <AccessibleInput
                type="number"
                fieldLabel={content.ui.trim.fade.fadeInDurationLabel}
                min={0.1}
                max={selectionDuration || 10}
                step={0.1}
                value={fadeInDuration.toFixed(2)}
                onChange={(e) =>
                  setFadeInDuration(
                    clampFade(Number(e.target.value.replace(",", ".")))
                  )
                }
                disabled={
                  !fadeInEnabled || !selectionDuration || disableControls
                }
                className={`w-20 rounded-lg border px-2 py-1 text-xs text-left ${theme.bg} ${theme.border} ${theme.text}`}
              />
            </div>
          </div>

          {/* Fade Out */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs">
              <AccessibleInput hasVisibleLabel
                type="checkbox"
                checked={fadeOutEnabled}
                onChange={(e) => setFadeOutEnabled(e.target.checked)}
                disabled={disableControls || !selectionDuration}
              />
              <span className={theme.text}>
                {content.ui.trim.fade.fadeOutLabel}
              </span>
            </label>

            <div className="grid gap-2 grid-cols-[1fr_auto] items-center">
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className={theme.textMuted}>
                    {content.ui.trim.fade.fadeOutDurationLabel}
                  </span>
                  <span className={theme.text}>
                    {fadeOutDuration.toFixed(2)}s
                  </span>
                </div>
                <AccessibleInput
                  type="range"
                  fieldLabel={content.ui.trim.fade.fadeOutDurationLabel}
                  min={0.1}
                  max={Math.max(0.5, selectionDuration || 1)}
                  step={0.1}
                  value={fadeOutDuration}
                  onChange={(e) =>
                    setFadeOutDuration(clampFade(Number(e.target.value)))
                  }
                  disabled={
                    !fadeOutEnabled || !selectionDuration || disableControls
                  }
                  className="w-full"
                />
              </div>
              <AccessibleInput
                type="number"
                fieldLabel={content.ui.trim.fade.fadeOutDurationLabel}
                min={0.1}
                max={selectionDuration || 10}
                step={0.1}
                value={fadeOutDuration.toFixed(2)}
                onChange={(e) =>
                  setFadeOutDuration(
                    clampFade(Number(e.target.value.replace(",", ".")))
                  )
                }
                disabled={
                  !fadeOutEnabled || !selectionDuration || disableControls
                }
                className={`w-20 rounded-lg border px-2 py-1 text-xs text-left ${theme.bg} ${theme.border} ${theme.text}`}
              />
            </div>
          </div>
        </div>
      </div>

      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onTimeUpdate={handleTimeUpdate}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        className="hidden"
      />
    </div>
  );
}
