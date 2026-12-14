import type { FFmpeg } from "@ffmpeg/ffmpeg";
import { downloadResource } from "@/lib/files/transfer";

export const AUDIO_OUTPUT_FORMATS = {
  mp3: { codec: "libmp3lame", mime: "audio/mpeg", bitrate: "192k" },
  wav: { codec: "pcm_s16le", mime: "audio/wav" },
  ogg: { codec: "libvorbis", mime: "audio/ogg" },
  m4a: { codec: "aac", mime: "audio/mp4", bitrate: "192k" },
  flac: { codec: "flac", mime: "audio/flac" },
} as const;

export type AudioOutputFormat = keyof typeof AUDIO_OUTPUT_FORMATS;

export function audioOutputArgs(format: AudioOutputFormat, bitrate?: string, vorbisQuality = "5") {
  const profile = AUDIO_OUTPUT_FORMATS[format];
  const args = ["-c:a", profile.codec];
  if (format === "ogg") args.push("-ar", "48000", "-q:a", vorbisQuality);
  else if ("bitrate" in profile) args.push("-b:a", bitrate ?? profile.bitrate);
  return args;
}

export async function loadAudioEngine(ffmpeg: FFmpeg, signal: AbortSignal) {
  const baseURL = "/runtime/ffmpeg-v0.12.10";
  const core = await downloadResource(`${baseURL}/ffmpeg-core.js`, "FFmpeg · JavaScript", signal);
  const wasm = await downloadResource(`${baseURL}/ffmpeg-core.wasm`, "FFmpeg · WebAssembly", signal);
  signal.throwIfAborted();

  const coreURL = URL.createObjectURL(new Blob([core], { type: "text/javascript" }));
  const wasmURL = URL.createObjectURL(new Blob([wasm], { type: "application/wasm" }));
  try {
    await ffmpeg.load({ coreURL, wasmURL }, { signal });
    signal.throwIfAborted();
  } finally {
    URL.revokeObjectURL(coreURL);
    URL.revokeObjectURL(wasmURL);
  }
}
