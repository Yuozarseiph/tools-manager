"use client";

import { useEffect, useRef, useState } from "react";
import { Download, RefreshCw } from "@/components/icons";
import type { FFmpeg } from "@ffmpeg/ffmpeg";
import { AccessibleSelect } from "@/components/ui/AccessibleControls";
import { AUDIO_OUTPUT_FORMATS, audioOutputArgs, loadAudioEngine, type AudioOutputFormat } from "@/lib/media/audio-conversion";
import { readLocalFile } from "@/lib/files/transfer";
import { saveFile } from "@/lib/files/file-export";
import { outputFilename } from "@/lib/files/output-name";
import { useAudioEditorContent } from "../audio-editor.content";

type ConversionJob = { controller: AbortController; engine?: FFmpeg };

export default function AudioConvertTool({ file }: { file: File }) {
  const { ui: { convert: text } } = useAudioEditorContent();
  const [format, setFormat] = useState<AudioOutputFormat>("mp3");
  const [stage, setStage] = useState<"loading" | "converting" | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(false);
  const [result, setResult] = useState<Blob | null>(null);
  const job = useRef<ConversionJob | null>(null);

  function cancel() {
    const current = job.current;
    job.current = null;
    current?.controller.abort();
    current?.engine?.terminate();
  }

  useEffect(() => cancel, []);

  async function convert() {
    if (job.current) return;
    const controller = new AbortController();
    const current: ConversionJob = { controller };
    job.current = current;
    setError(false);
    setResult(null);
    setProgress(0);
    setStage("loading");

    try {
      const { FFmpeg } = await import("@ffmpeg/ffmpeg");
      controller.signal.throwIfAborted();
      const engine = new FFmpeg();
      current.engine = engine;
      engine.on("progress", ({ progress }) => {
        if (job.current === current && Number.isFinite(progress)) {
          setProgress(value => Math.max(value, Math.min(99, Math.round(progress * 100))));
        }
      });
      await loadAudioEngine(engine, controller.signal);
      setStage("converting");

      const extension = file.name.match(/\.[a-z0-9]{1,10}$/i)?.[0] ?? "";
      const input = `input${extension}`;
      const output = `output.${format}`;
      const profile = AUDIO_OUTPUT_FORMATS[format];
      const bytes = await readLocalFile(file);
      controller.signal.throwIfAborted();
      await engine.writeFile(input, new Uint8Array(bytes), { signal: controller.signal });
      const args = ["-i", input, "-map", "0:a:0", "-vn", ...audioOutputArgs(format)];
      if (await engine.exec([...args, output], -1, { signal: controller.signal }) !== 0) throw new Error("Conversion failed");
      const data = await engine.readFile(output, "binary", { signal: controller.signal });
      if (typeof data === "string" || !data.length) throw new Error("Invalid audio output");
      if (job.current === current) setResult(new Blob([new Uint8Array(data)], { type: profile.mime }));
    } catch {
      if (job.current === current) setError(true);
    } finally {
      if (job.current === current) {
        cancel();
        setStage(null);
      }
    }
  }

  function download() {
    if (!result) return;
    const base = file.name.replace(/\.[^/.]+$/, "") || "audio";
    void saveFile(result, outputFilename(`${base}-converted.${format}`));
  }

  return <div className="space-y-5 rounded-lg border border-[var(--app-border)] p-4 sm:p-5">
    <p className="text-sm text-[var(--app-text-muted)]">{text.description}</p>
    <div className="grid items-end gap-4 sm:grid-cols-[minmax(12rem,15rem)_1fr]">
      <label className="grid min-w-0 gap-2 text-sm font-medium">
        {text.format}
        <AccessibleSelect hasVisibleLabel aria-label={text.format} disabled={stage !== null} value={format} onChange={event => {
          setFormat(event.target.value as AudioOutputFormat);
          setResult(null);
          setError(false);
        }} dir="ltr">
          {Object.keys(AUDIO_OUTPUT_FORMATS).map(value => <option key={value} value={value}>{value === "ogg" ? "OGG (Vorbis)" : value.toUpperCase()}</option>)}
        </AccessibleSelect>
      </label>
      <div className="flex min-w-0 flex-wrap gap-2">
        <button type="button" className="ai-button ai-primary min-h-11" disabled={stage !== null} onClick={() => void convert()}>
          <RefreshCw size={16} aria-hidden="true" />{text.run}
        </button>
        {stage && <button type="button" className="ai-button min-h-11" onClick={() => { cancel(); setStage(null); }}>
          {text.cancel}
        </button>}
        {result && <button type="button" className="ai-button min-h-11" data-file-control="download" data-testid="download-result" onClick={download}>
          <Download size={16} aria-hidden="true" />{text.download}
        </button>}
      </div>
    </div>
    <p role="status" className="empty:hidden text-sm">{stage === "loading" ? text.loading : stage === "converting" ? text.running : result ? text.ready : ""}</p>
    {stage === "converting" && <progress className="task-progress" max={100} value={progress} aria-label={text.running} />}
    {error && <p role="alert" className="text-sm text-[var(--app-error-text)]">{text.error}</p>}
  </div>;
}
