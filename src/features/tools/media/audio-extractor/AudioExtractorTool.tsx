// components/tools/media/audio-extractor/AudioExtractorTool.tsx
"use client";
import { outputFilename } from "@/lib/files/output-name";
import RuntimeCacheControl from "@/components/ui/RuntimeCacheControl";
import { AccessibleDropzone } from "@/components/ui/AccessibleControls";
import { AccessibleInput } from "@/components/ui/AccessibleControls";

import { useState, useRef, useEffect } from "react";
import { useTransferDropzone } from "@/hooks/useTransferDropzone";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { AUDIO_OUTPUT_FORMATS, audioOutputArgs, loadAudioEngine } from "@/lib/media/audio-conversion";
import { readLocalFile, startActivity } from "@/lib/files/transfer";
import { useLanguage } from "@/providers/LanguageContext";
import { saveFile as download } from "@/lib/files/file-export";

import {
  FileUp,
  Trash2,
  Video,
  Music,
  Download,
  Loader2,
  CheckCircle,
  XCircle,
  Info,
  AlertTriangle,
} from "@/components/icons";
import { motion, AnimatePresence } from "framer-motion";

import { useThemeColors } from "@/hooks/useThemeColors";
import {
  useAudioExtractorContent,
  type AudioExtractorToolContent,
} from "./audio-extractor.content";

type AudioFormat = "mp3" | "wav" | "ogg" | "m4a";

export default function AudioExtractorTool() {
  const theme = useThemeColors();
  const { locale } = useLanguage();
  const fa = locale === "fa";
  const [isLoadingEngine, setIsLoadingEngine] = useState(false);
  const loadingController = useRef<AbortController | null>(null);
  const extractionTask = useRef<ReturnType<typeof startActivity> | null>(null);
  const alive = useRef(true);
  const content: AudioExtractorToolContent = useAudioExtractorContent();

  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<AudioFormat>("mp3");
  const [quality, setQuality] = useState<"low" | "medium" | "high">("high");
  const [isFFmpegLoaded, setIsFFmpegLoaded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [extractedAudio, setExtractedAudio] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  const [duration, setDuration] = useState("");

  const ffmpegRef = useRef<FFmpeg | null>(null);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; loadingController.current?.abort(); ffmpegRef.current?.terminate(); extractionTask.current?.fail(new DOMException("Cancelled", "AbortError")); };
  }, []);

  const loadFFmpeg = async () => {
    if (isFFmpegLoaded && ffmpegRef.current) return ffmpegRef.current;
    if (loadingController.current) return null;
    const controller = new AbortController(); loadingController.current = controller;
    setIsLoadingEngine(true); setError("");
    const ffmpeg = new FFmpeg(); ffmpegRef.current = ffmpeg;
    try {
      ffmpeg.on("progress", ({ progress: value }: { progress: number }) => { const percent = Math.min(99, Math.max(0, Math.round(value * 100))); setProgress(percent); extractionTask.current?.progress(percent, 100); });
      await loadAudioEngine(ffmpeg, controller.signal);
      if (alive.current) setIsFFmpegLoaded(true);
      return ffmpeg;
    } catch {
      ffmpeg.terminate();
      if (alive.current && !controller.signal.aborted) setError(fa ? "دریافت یا راه‌اندازی موتور ناموفق بود؛ دوباره تلاش کنید." : "Engine download or initialization failed; please retry.");
      return null;
    } finally {
      if (loadingController.current === controller) {
        loadingController.current = null;
        if (alive.current) setIsLoadingEngine(false);
      }
    }
  };
  const cancelOperation = () => {
    loadingController.current?.abort(); loadingController.current = null; ffmpegRef.current?.terminate(); ffmpegRef.current = null;
    extractionTask.current?.fail(new DOMException("Cancelled", "AbortError"));
    setIsFFmpegLoaded(false); setIsLoadingEngine(false); setIsProcessing(false); setProgress(0);
  };

  const { getRootProps, getInputProps, isDragActive, fileQueue } = useTransferDropzone({
    accept: {
      "video/*": [".mp4", ".avi", ".mov", ".mkv", ".webm", ".flv", ".wmv"],
    },
    maxFiles: 1,
    disabled: isLoadingEngine || isProcessing,
    onDrop: (acceptedFiles) => {
      if (acceptedFiles.length > 0) {
        const videoFile = acceptedFiles[0];
        if (videoFile.size > 250 * 1024 * 1024) { setError(fa ? "حداکثر حجم ویدئو ۲۵۰ مگابایت است." : "Maximum video size is 250 MB."); return; }
        setDuration("");
        setFile(videoFile);
        setExtractedAudio(null);
        setError("");

      }
    },
  });

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      if (!Number.isFinite(video.duration)) return;
      const minutes = Math.floor(video.duration / 60);
      const seconds = Math.floor(video.duration % 60);
      setDuration(`${minutes}:${String(seconds).padStart(2, "0")}`);
    };
    video.src = url;
    return () => {
      video.onloadedmetadata = null;
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const getBitrate = () => {
    const bitrates = {
      mp3: { low: "128k", medium: "192k", high: "320k" },
      wav: { low: "128k", medium: "192k", high: "320k" },
      ogg: { low: "128k", medium: "192k", high: "256k" },
      m4a: { low: "128k", medium: "192k", high: "256k" },
    };
    return bitrates[format][quality];
  };

  const handleExtract = async () => {
    if (!file || isLoadingEngine || isProcessing) return;
    const ffmpeg = await loadFFmpeg();
    if (!ffmpeg || ffmpegRef.current !== ffmpeg || !alive.current) return;

    setIsProcessing(true);
    setProgress(0);
    setError("");
    setExtractedAudio(null);

    extractionTask.current = startActivity(fa ? "استخراج صدا" : "Audio extraction", "process", 100, cancelOperation);

    try {
      const inputName = "input.mp4";
      const outputName = `output.${format}`;

      await ffmpeg.writeFile(inputName, new Uint8Array(await readLocalFile(file)));

      const profile = AUDIO_OUTPUT_FORMATS[format];
      const vorbisQuality = { low: "3", medium: "5", high: "7" }[quality];
      const args = ["-y", "-i", inputName, "-vn", ...audioOutputArgs(format, getBitrate(), vorbisQuality)];

      const exitCode = await ffmpeg.exec([...args, outputName]);
      if (exitCode !== 0) throw new Error("FFMPEG_FAILED");

      const data = await ffmpeg.readFile(outputName);
      if (typeof data === "string") throw new Error("INVALID_AUDIO_OUTPUT");
      const uint8 = new Uint8Array(data);
      const blob = new Blob([uint8], { type: profile.mime });
      setExtractedAudio(blob);
      extractionTask.current?.progress(100, 100); extractionTask.current?.finish();
      await ffmpeg.deleteFile(inputName); await ffmpeg.deleteFile(outputName);
    } catch (err) {
      console.error("Extraction error:", err);
      if (ffmpegRef.current === ffmpeg) { setError(content.ui.status.error); extractionTask.current?.fail(err); }
    } finally {
      if (ffmpegRef.current === ffmpeg && alive.current) {
        setIsProcessing(false);
        setProgress(0);
      }
    }
  };

  const handleDownload = () => {
    if (!extractedAudio || !file) return;
    const fileName = file.name.replace(/\.[^/.]+$/, "") + `.${format}`;
    download(extractedAudio, outputFilename(fileName));
  };

  const handleClear = () => {
    setFile(null);
    setExtractedAudio(null);
    setError("");
    setProgress(0);
    setDuration("");
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const formats = [
    {
      value: "mp3" as const,
      label: content.ui.formats.mp3,
      desc: content.ui.formats.mp3Desc,
    },
    {
      value: "wav" as const,
      label: content.ui.formats.wav,
      desc: content.ui.formats.wavDesc,
    },
    {
      value: "ogg" as const,
      label: content.ui.formats.ogg,
      desc: content.ui.formats.oggDesc,
    },
    {
      value: "m4a" as const,
      label: content.ui.formats.m4a,
      desc: content.ui.formats.m4aDesc,
    },
  ];

  return (
    <div
      className={`rounded-3xl border p-6 md:p-10 shadow-xl transition-colors duration-300 ${theme.card} ${theme.border}`}
    >
      {(isLoadingEngine || isProcessing) && <button className="ai-button mb-4" onClick={cancelOperation}>{fa ? "لغو عملیات" : "Cancel operation"}</button>}
      {isLoadingEngine && (
        <div
          className={`flex items-center gap-3 p-4 rounded-xl border mb-6 ${theme.note.infoBorder} ${theme.note.infoBg}`}
        >
          <Loader2
            className={`animate-spin ${theme.note.infoText}`}
            size={20}
          />
          <p className={`text-sm ${theme.note.infoText}`}>
            {content.ui.status.loading}
          </p>
        </div>
      )}

      <RuntimeCacheControl group="audio" busy={isLoadingEngine || isProcessing} onClear={cancelOperation} />
      <AnimatePresence mode="wait">
        {!file ? (
          <motion.div
            key="upload"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <>
            <AccessibleDropzone
              {...getRootProps()}
              className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-200
              ${
                isDragActive
                  ? "border-[var(--app-accent)] scale-[0.99] bg-[var(--app-secondary-bg)]"
                  : `${theme.border} hover:border-[var(--app-accent)]`
              }
              ${theme.bg}
              `}
            >
              <AccessibleInput {...getInputProps()} />
              <div className="flex flex-col items-center gap-4">
                <div
                  className={`p-4 rounded-full ${
                    theme.secondary
                  } transition-transform ${isDragActive ? "scale-110" : ""}`}
                >
                  <FileUp size={32} className={theme.accent} />
                </div>
                <div>
                  <p className={`text-lg font-bold ${theme.text}`}>
                    {content.ui.upload.dropTitle}
                  </p>
                  <p className={`text-sm mt-1 ${theme.textMuted}`}>
                    {content.ui.upload.dropSubtitle}
                  </p>
                  <p className={`text-xs mt-2 ${theme.textMuted}`}>
                    {content.ui.upload.supportedFormats}
                  </p>
                </div>
              </div>
            </AccessibleDropzone>
            {fileQueue}
            </>
          </motion.div>
        ) : (
          <motion.div
            key="editor"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* هشدار پردازش */}
            {!isProcessing && !extractedAudio && (
              <div
                className={`flex items-start gap-3 p-4 rounded-xl border ${theme.note.warningBorder} ${theme.note.warningBg}`}
              >
                <AlertTriangle
                  className={`flex-shrink-0 ${theme.note.warningText}`}
                  size={20}
                />
                <div className={`text-sm ${theme.note.warningText}`}>
                  <p className="font-bold mb-1">{content.ui.warning.title}</p>
                  <p>{content.ui.warning.description}</p>
                </div>
              </div>
            )}

            {/* اطلاعات فایل */}
            <div
              className={`flex items-center justify-between p-4 rounded-xl border ${theme.border} ${theme.bg}`}
            >
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-lg ${theme.secondary}`}>
                  <Video size={24} className={theme.accent} />
                </div>
                <div>
                  <p className={`font-bold ${theme.text}`}>{file.name}</p>
                  <div className={`text-xs ${theme.textMuted} space-y-1`}>
                    <p>
                      {content.ui.fileInfo.fileSize} {formatSize(file.size)}
                    </p>
                    {duration && (
                      <p>
                        {content.ui.fileInfo.duration} {duration}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              <button aria-label={content.ui.buttons.clear}
                onClick={handleClear}
                disabled={isProcessing}
                className={`p-2 text-[var(--app-error-text)] hover:bg-[var(--app-error-bg)] rounded-lg transition-colors disabled:opacity-50`}
                title={content.ui.buttons.clear}
              >
                <Trash2 size={20} />
              </button>
            </div>

            {/* انتخاب فرمت */}
            <div className="space-y-3">
              <label className={`text-sm font-bold ${theme.text}`}>
                {content.ui.formats.title}
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {formats.map((fmt) => (
                  <button
                    key={fmt.value}
                    type="button"
                    onClick={() => {
                      if (fmt.value === format) return;
                      setFormat(fmt.value);
                      setExtractedAudio(null);
                      setError("");
                    }}
                    aria-pressed={format === fmt.value}
                    disabled={isProcessing || isLoadingEngine}
                    className={`p-3 rounded-xl text-sm font-medium transition-all border text-center disabled:opacity-50
                      ${
                        format === fmt.value
                          ? `${theme.primary} border-transparent shadow-lg`
                          : `${theme.bg} ${theme.border} ${theme.text} hover:brightness-95`
                      }`}
                  >
                    <div className="font-bold">{fmt.label}</div>
                    <div className="text-xs mt-1">{fmt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* کیفیت */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className={`text-sm font-bold ${theme.text}`}>
                  {content.ui.quality.title}
                </label>
                <span className={`text-sm ${theme.accent}`}>
                  {format === "ogg" ? content.ui.quality.variableBitrate : format !== "wav" && `${content.ui.quality.bitrate} ${getBitrate()}`}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {(["low", "medium", "high"] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      if (q === quality) return;
                      setQuality(q);
                      setExtractedAudio(null);
                      setError("");
                    }}
                    aria-pressed={quality === q}
                    disabled={isProcessing || isLoadingEngine}
                    className={`p-2 rounded-lg text-sm font-medium transition-all border disabled:opacity-50
                      ${
                        quality === q
                          ? `${theme.primary} border-transparent`
                          : `${theme.bg} ${theme.border} ${theme.text}`
                      }`}
                  >
                    {content.ui.quality[q]}
                  </button>
                ))}
              </div>
            </div>

            {/* پیشرفت */}
            {isProcessing && (
              <div role="status" aria-live="polite" className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className={theme.text}>
                    {content.ui.status.processing}
                  </span>
                  <span className={theme.accent}>{progress}%</span>
                </div>
                <div
                  className={`w-full h-2 rounded-full overflow-hidden ${theme.bg}`}
                >
                  <motion.div
                    className="h-full bg-gradient-to-r from-[var(--app-gradient-from)] to-[var(--app-gradient-to)]"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
                <div
                  className={`flex items-start gap-3 p-3 rounded-lg border ${theme.note.infoBorder} ${theme.note.infoBg}`}
                >
                  <Info
                    className={`flex-shrink-0 ${theme.note.infoText}`}
                    size={16}
                  />
                  <p className={`text-xs ${theme.note.infoText}`}>
                    {content.ui.processing.patience}
                  </p>
                </div>
              </div>
            )}

            {/* خطا */}
            {error && (
              <div role="alert"
                className={`flex items-center gap-3 p-4 rounded-xl border ${theme.note.errorBorder} ${theme.note.errorBg}`}
              >
                <XCircle className={theme.note.errorText} size={20} />
                <p className={`text-sm ${theme.note.errorText}`}>{error}</p>
              </div>
            )}

            {/* موفقیت */}
            {extractedAudio && (
              <div
                className={`flex items-center gap-3 p-4 rounded-xl border ${theme.note.infoBorder} ${theme.note.infoBg}`}
              >
                <CheckCircle className={theme.note.infoText} size={20} />
                <p className={`text-sm ${theme.note.infoText}`}>
                  {content.ui.status.completed}
                </p>
              </div>
            )}

            {/* دکمه‌ها */}
            <div className="space-y-3">
              {!extractedAudio ? (
                <button
                  onClick={handleExtract}
                  disabled={isProcessing || isLoadingEngine}
                  className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${theme.primary}`}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="animate-spin" size={20} />
                      {content.ui.buttons.extracting}
                    </>
                  ) : (
                    <>
                      <Music size={20} />
                      {content.ui.buttons.extract}
                    </>
                  )}
                </button>
              ) : (
                <button data-file-control="download" data-testid="download-result"
                  onClick={handleDownload}
                  className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg active:scale-[0.98] ${theme.primary}`}
                >
                  <Download size={20} />
                  {content.ui.buttons.download}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
