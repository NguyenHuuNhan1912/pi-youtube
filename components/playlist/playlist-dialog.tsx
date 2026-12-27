"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { type FormEvent, type ReactNode, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, inputClass, Select } from "@/components/ui/field";
import { useSession } from "@/hooks/use-session";
import { apiSend, errorCode } from "@/lib/api-client";
import type { PlaylistPrivacy } from "@/lib/api-types";
import { useLibraryStore } from "@/stores/library.store";
import { useNoticesStore } from "@/stores/notices.store";

export const MY_PLAYLISTS_KEY = ["/api/me/playlists"];

const PRIVACY: PlaylistPrivacy[] = ["private", "unlisted", "public"];

/** Existing playlist to edit; without one the dialog creates a new playlist. */
export type EditablePlaylist = {
  id: string;
  name: string;
  description: string;
  /** Only YouTube playlists have a visibility. */
  privacy?: PlaylistPrivacy;
};

export function PlaylistDialog({ playlist, children }: { playlist?: EditablePlaylist; children: ReactNode }) {
  const t = useTranslations("playlists");
  const common = useTranslations("common");
  const errors = useTranslations("state.errors");
  const { canManage } = useSession();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [place, setPlace] = useState<"local" | "youtube">("local");
  const onYouTube = playlist ? playlist.privacy !== undefined : place === "youtube";

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const description = String(form.get("description")).trim();
    if (!name) return;

    setPending(true);
    try {
      if (onYouTube) {
        await apiSend(playlist ? "PUT" : "POST", "/api/me/playlists", {
          id: playlist?.id,
          title: name,
          description,
          privacy: form.get("privacy"),
        });
        await queryClient.invalidateQueries({ queryKey: MY_PLAYLISTS_KEY });
      } else if (playlist) {
        useLibraryStore.getState().editPlaylist(playlist.id, { name, description });
      } else {
        useLibraryStore.getState().createPlaylist(name, description);
      }
      if (!playlist) useNoticesStore.getState().notify("playlistCreated", name);
      toast.success(playlist ? t("updated") : t("created", { name }));
      setOpen(false);
    } catch (error) {
      toast.error(errors(`${errorCode(error)}.title`));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <DialogTitle>{playlist ? t("rename") : t("create")}</DialogTitle>
        <DialogDescription className="sr-only">{t("emptyBody")}</DialogDescription>
        <form onSubmit={save} className="space-y-4">
          <Field label={t("name")}>
            <input name="name" required maxLength={150} defaultValue={playlist?.name} autoComplete="off" className={inputClass} />
          </Field>
          <Field label={t("description")}>
            <textarea name="description" rows={3} maxLength={5000} defaultValue={playlist?.description} className={inputClass} />
          </Field>
          {!playlist && canManage && (
            <Field label={t("where")}>
              <Select value={place} onChange={(event) => setPlace(event.target.value as typeof place)}>
                <option value="local">{t("local")}</option>
                <option value="youtube">{t("youtube")}</option>
              </Select>
            </Field>
          )}
          {onYouTube && (
            <Field label={t("privacy")}>
              <Select name="privacy" defaultValue={playlist?.privacy ?? "private"}>
                {PRIVACY.map((value) => (
                  <option key={value} value={value}>{t(value)}</option>
                ))}
              </Select>
            </Field>
          )}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {playlist ? common("save") : common("create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
