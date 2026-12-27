import { MyPlaylists } from "@/components/playlist/my-playlists";
import { personalPage } from "@/lib/page-metadata";

export const generateMetadata = personalPage("playlists");

export default function PlaylistsPage() {
  return <MyPlaylists />;
}
