import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { YouTubePlaylistView } from "@/components/playlist/youtube-playlist";
import { YouTubeError } from "@/components/states/youtube-error";
import { RowsSkeleton } from "@/components/video/video-grid";
import { getPlaylist } from "@/lib/youtube/api";
import { PLAYLIST_ID } from "@/lib/youtube/ids";

type Props = PageProps<"/[locale]/playlist/[playlistId]">;

async function loadPlaylist(params: Props["params"]) {
  const { playlistId } = await params;
  if (!PLAYLIST_ID.test(playlistId)) notFound();
  await connection();
  return getPlaylist(playlistId);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadPlaylist(params);
  return result.ok ? { title: result.data.title } : { robots: { index: false } };
}

async function Playlist({ params }: Pick<Props, "params">) {
  const result = await loadPlaylist(params);
  // A private playlist is "not found" with the API key alone; its owner may still open it.
  if (!result.ok && result.code !== "notFound") return <YouTubeError code={result.code} />;
  return <YouTubePlaylistView summary={result.ok ? result.data : null} />;
}

export default function PlaylistPage({ params }: Props) {
  return (
    <div className="max-w-5xl">
      <Suspense fallback={<RowsSkeleton />}>
        <Playlist params={params} />
      </Suspense>
    </div>
  );
}
