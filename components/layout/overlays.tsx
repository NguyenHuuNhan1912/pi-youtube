"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import { useAudioStore } from "@/stores/audio.store";
import { usePlayerStore } from "@/stores/player.store";
import { useUiStore } from "@/stores/ui.store";
import { AuthResult, TrackRefresher } from "./background-tasks";

// Each loads the first time it is needed, so pages without playback stay light.
const PlayerFrame = dynamic(() => import("@/components/player/player-frame"), { ssr: false });
const QueueSheet = dynamic(() => import("@/components/player/queue-sheet"), { ssr: false });
const AudioBar = dynamic(() => import("@/components/player/audio-bar"), { ssr: false });
const SaveDialog = dynamic(() => import("@/components/playlist/save-dialog"), { ssr: false });

export function Overlays() {
  const playerActive = usePlayerStore((state) => state.active);
  const queueOpen = usePlayerStore((state) => state.queueOpen);
  const audioActive = useAudioStore((state) => state.currentId !== null);
  const saving = useUiStore((state) => state.savingTrack !== null);

  return (
    <>
      {playerActive && <PlayerFrame />}
      {queueOpen && <QueueSheet />}
      {audioActive && <AudioBar />}
      {saving && <SaveDialog />}
      <TrackRefresher />
      <Suspense>
        <AuthResult />
      </Suspense>
    </>
  );
}
