"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import { AddIcon, MusicIcon, PauseIcon, PlayIcon, TrashIcon } from "@/components/icons";
import { IconButton } from "@/components/player/icon-button";
import { Button } from "@/components/ui/button";
import { audioManager } from "@/lib/player/audio-manager";
import { useAudioStore } from "@/stores/audio.store";

export function MyAudio() {
  const t = useTranslations("music");
  const player = useTranslations("player");
  const common = useTranslations("common");
  const inputRef = useRef<HTMLInputElement>(null);
  const { tracks, currentId, playing, readTracks, addFile, deleteTrack } = useAudioStore();

  useEffect(() => void readTracks(), [readTracks]);

  async function add(files: File[]) {
    const probe = document.createElement("audio");
    let added = 0;
    for (const file of files) {
      if (!file.type.startsWith("audio/") || probe.canPlayType(file.type) === "") {
        toast.error(t("notAudio", { name: file.name }));
        continue;
      }
      try {
        await addFile(file);
        added++;
      } catch {
        toast.error(t("storageFull"));
        break;
      }
    }
    if (added > 0) toast.success(t("added", { count: added }));
  }

  return (
    <section className="mb-10">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{t("myAudio")}</h2>
          <p className="max-w-xl text-sm text-pretty text-muted-foreground">{t("myAudioHint")}</p>
        </div>
        <Button variant="secondary" onClick={() => inputRef.current?.click()}>
          <AddIcon />
          {t("addFiles")}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="audio/*"
          multiple
          hidden
          aria-label={t("addFiles")}
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            event.target.value = "";
            void add(files);
          }}
        />
      </div>
      <ul className="grid gap-1 lg:grid-cols-2">
        {tracks?.map((track) => {
          const current = track.id === currentId;
          return (
            <li
              key={track.id}
              className={cn("flex items-center gap-3 rounded-xl p-2", current ? "bg-primary-soft text-primary-soft-foreground" : "hover:bg-hover")}
            >
              <MusicIcon className={current ? undefined : "text-muted-foreground"} />
              <span className="min-w-0 flex-1 truncate font-medium">{track.title}</span>
              <IconButton
                icon={current && playing ? PauseIcon : PlayIcon}
                label={`${player(current && playing ? "pause" : "play")}: ${track.title}`}
                onClick={() => (current ? audioManager.toggle() : void audioManager.play(track.id))}
              />
              <IconButton
                icon={TrashIcon}
                label={`${common("delete")}: ${track.title}`}
                onClick={() => {
                  if (current) audioManager.stop();
                  void deleteTrack(track.id);
                }}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
