"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/** The Web Speech API is not in TypeScript's DOM library; only what we use. */
type Recognition = {
  lang: string;
  onresult:
    | ((event: { results: { transcript: string }[][] }) => void)
    | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
};
type RecognitionConstructor = new () => Recognition;

function getRecognition() {
  const scope = window as unknown as Record<string, RecognitionConstructor | undefined>;
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

const subscribe = () => () => {};

export function useVoiceSearch(lang: string, onResult: (text: string) => void) {
  const supported = useSyncExternalStore(
    subscribe,
    () => Boolean(getRecognition()),
    () => false,
  );
  const [listening, setListening] = useState(false);
  const active = useRef<Recognition | null>(null);

  useEffect(() => () => active.current?.abort(), []);

  function toggle() {
    if (active.current) {
      active.current.abort();
      return;
    }
    const RecognitionImpl = getRecognition();
    if (!RecognitionImpl) return;

    const recognition = new RecognitionImpl();
    recognition.lang = lang;
    recognition.onresult = (event) => onResult(event.results[0][0].transcript);
    recognition.onend = () => {
      active.current = null;
      setListening(false);
    };
    active.current = recognition;
    setListening(true);
    recognition.start();
  }

  return { supported, listening, toggle };
}
