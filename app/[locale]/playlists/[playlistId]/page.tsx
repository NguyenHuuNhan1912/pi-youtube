import { Suspense } from "react";
import { LocalPlaylistView } from "@/components/playlist/local-playlist";
import { RowsSkeleton } from "@/components/video/video-grid";
import { personalPage } from "@/lib/page-metadata";

export const generateMetadata = personalPage("playlists");

export default function LocalPlaylistPage() {
  return (
    <div className="max-w-5xl">
      <Suspense fallback={<RowsSkeleton />}>
        <LocalPlaylistView />
      </Suspense>
    </div>
  );
}
