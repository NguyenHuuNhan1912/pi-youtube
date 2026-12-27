"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { Field, Select } from "@/components/ui/field";
import { SPEEDS, useSettingsStore } from "@/stores/settings.store";
import { Switch } from "./switch";

const never = () => () => {};

export function PlaybackSetting() {
  const t = useTranslations("settings");
  const format = useFormatter();
  const settings = useSettingsStore();
  const pip = useSyncExternalStore(never, () => document.pictureInPictureEnabled === true, () => false);
  const media = useSyncExternalStore(never, () => "mediaSession" in navigator, () => false);

  return (
    <>
      <div className="divide-y">
        <Switch label={t("autoplay")} hint={t("autoplayHint")} checked={settings.autoplay} onChange={(autoplay) => settings.update({ autoplay })} />
        <Switch label={t("autoNext")} checked={settings.autoNext} onChange={(autoNext) => settings.update({ autoNext })} />
        <Switch label={t("miniPlayer")} hint={t("miniPlayerHint")} checked={settings.miniPlayer} onChange={(miniPlayer) => settings.update({ miniPlayer })} />
        <Switch label={t("resume")} checked={settings.resume} onChange={(resume) => settings.update({ resume })} />
      </div>
      <div className="mt-4 max-w-48">
        <Field label={t("speed")}>
          <Select value={settings.speed} onChange={(event) => settings.update({ speed: Number(event.target.value) })}>
            {SPEEDS.map((speed) => (
              <option key={speed} value={speed}>{format.number(speed)}×</option>
            ))}
          </Select>
        </Field>
      </div>
      <h3 className="mt-8 font-medium">{t("background")}</h3>
      <p className="mt-1 max-w-prose text-sm leading-relaxed text-muted-foreground">
        {t("backgroundBody")} {t(pip ? "pipSupported" : "pipUnsupported")}{" "}
        {t(media ? "mediaSupported" : "mediaUnsupported")}
      </p>
    </>
  );
}
