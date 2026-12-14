"use client";

import { useEffect, useId, useRef, useState } from "react";
import FileTransfer from "@/components/ui/FileTransfer";
import { useLanguage } from "@/providers/LanguageContext";
import AudioTrimTool from "./tools/AudioTrimTool";
import AudioVolumeTool from "./tools/AudioVolumeTool";
import AudioWaveformEqTool from "./tools/AudioWaveformEqTool";
import AudioConvertTool from "./tools/AudioConvertTool";
import { useAudioFileDecode } from "./tools/useAudioFileDecode";
import { useAudioEditorContent } from "./audio-editor.content";

const AUDIO_TABS = ["trim", "volume", "equalizer", "convert"] as const;
type TabId = (typeof AUDIO_TABS)[number];
type AudioSource = { file: File; buffer: AudioBuffer; audioUrl: string; id: number };

export default function AudioTool() {
  const { locale } = useLanguage();
  const { ui } = useAudioEditorContent();
  const id = useId();
  const [activeTab, setActiveTab] = useState<TabId>("trim");
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState<AudioSource | null>(null);
  const fileVersion = useRef(0);
  const [selectionId, setSelectionId] = useState(0);
  const objectUrl = useRef<string | null>(null);
  const { decode, decodeFailed, isDecoding, reset } = useAudioFileDecode();

  useEffect(() => () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
  }, []);

  function load(file: File) {
    const id = ++fileVersion.current;
    setSelectionId(id);
    setFile(file);
    void decode(file, buffer => {
      const audioUrl = URL.createObjectURL(file);
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = audioUrl;
      setSource({ file, buffer, audioUrl, id });
    });
  }

  function removeFile() {
    reset();
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    setFile(null);
    setSource(null);
  }

  return <div className="space-y-4 rounded-lg border border-[var(--app-border)] bg-[var(--app-card)] p-3 sm:p-5">
    <FileTransfer accept="audio/*,.wav,.mp3,.m4a,.aac,.flac,.ogg,.opus,.aif,.aiff,.wma,.amr,.mka,.oga" keepPicker
      heading={ui.shared.heading} pickerLabel={file ? ui.shared.replace : ui.trim.upload.button}
      selection={file ? { file, removeLabel: ui.shared.remove, onRemove: removeFile } : undefined}
      onReady={([{ file }]) => load(file)}>
      {file ? ui.shared.replaceHint : ui.shared.hint}
    </FileTransfer>

    <div role="tablist" aria-label={ui.header.smallTitle} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {AUDIO_TABS.map((tab, index) => <button key={tab} type="button" role="tab"
        id={`${id}-${tab}`} aria-controls={`${id}-panel-${tab}`} aria-selected={tab === activeTab}
        tabIndex={tab === activeTab ? 0 : -1}
        className={`min-h-11 rounded-lg border px-2 py-2 text-sm font-semibold
          ${tab === activeTab ? "border-[var(--app-primary-bg)] bg-[var(--app-primary-bg)] text-white" : "border-[var(--app-border)] hover:bg-[var(--app-secondary-bg)]"}`}
        onClick={() => setActiveTab(tab)}
        onKeyDown={event => {
          const direction = locale === "fa" ? -1 : 1;
          const next = event.key === "Home" ? 0 : event.key === "End" ? AUDIO_TABS.length - 1 :
            event.key === "ArrowRight" ? index + direction : event.key === "ArrowLeft" ? index - direction : null;
          if (next === null) return;
          event.preventDefault();
          const target = AUDIO_TABS[(next + AUDIO_TABS.length) % AUDIO_TABS.length];
          setActiveTab(target);
          document.getElementById(`${id}-${target}`)?.focus();
        }}>
        {ui.tabs[tab]}
      </button>)}
    </div>

    {isDecoding && activeTab !== "convert" && <p role="status" className="text-sm">{ui.shared.reading}</p>}
    {decodeFailed && activeTab !== "convert" && <p role="alert" className="text-sm text-[var(--app-error-text)]">
      {source ? ui.shared.previousFile : ui.shared.decodeError}
    </p>}

    {AUDIO_TABS.map(tab => {
      const active = tab === activeTab;
      const props = source && { fileName: source.file.name, buffer: source.buffer, audioUrl: source.audioUrl, active };
      return <section key={tab} hidden={!active} role="tabpanel" id={`${id}-panel-${tab}`} aria-labelledby={`${id}-${tab}`}>
        {tab === "trim" && props && <AudioTrimTool key={source.id} {...props} />}
        {tab === "volume" && props && <AudioVolumeTool key={source.id} {...props} />}
        {tab === "equalizer" && props && <AudioWaveformEqTool key={source.id} {...props} />}
        {tab === "convert" && (file ? <AudioConvertTool key={selectionId} file={file} /> :
          <p className="rounded-lg border border-[var(--app-border)] p-4 text-sm text-[var(--app-text-muted)]">{ui.shared.emptyConvert}</p>)}
      </section>;
    })}
  </div>;
}
