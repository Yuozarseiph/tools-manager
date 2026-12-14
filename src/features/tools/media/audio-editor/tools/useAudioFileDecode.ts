"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fileToAudioBuffer } from "@/lib/media/audio-actions";

export function useAudioFileDecode() {
  const request = useRef(0);
  const [isDecoding, setIsDecoding] = useState(false);
  const [decodeFailed, setDecodeFailed] = useState(false);

  useEffect(() => () => { request.current += 1; }, []);

  const decode = useCallback(async (file: File, commit: (buffer: AudioBuffer) => void) => {
    const id = ++request.current;
    setDecodeFailed(false);
    setIsDecoding(true);
    try {
      const buffer = await fileToAudioBuffer(file);
      if (request.current === id) commit(buffer);
    } catch {
      if (request.current === id) setDecodeFailed(true);
    } finally {
      if (request.current === id) setIsDecoding(false);
    }
  }, []);

  function reset() {
    request.current += 1;
    setDecodeFailed(false);
    setIsDecoding(false);
  }

  return { decode, decodeFailed, isDecoding, reset };
}
