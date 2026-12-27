import {
  type AppIcon,
  ClockIcon,
  EntertainmentIcon,
  ExploreIcon,
  GamingIcon,
  HeadphonesIcon,
  HeartIcon,
  HistoryIcon,
  HomeIcon,
  LearningIcon,
  LikeIcon,
  MoviesIcon,
  MusicIcon,
  NewsIcon,
  PlaylistIcon,
  ShortsIcon,
  SportsIcon,
  SubscriptionsIcon,
  TechnologyIcon,
} from "@/components/icons";
import { youtubeAccountEnabled } from "@/lib/features";
import type { Topic } from "@/lib/api-types";
import type messages from "@/messages/vi.json";

export type NavLabel = keyof (typeof messages)["nav"];

export type NavItem = { href: string; label: NavLabel; icon: AppIcon; disabled?: boolean };

export type NavGroup = { heading?: NavLabel; items: NavItem[] };

export const topicIcons: Record<Topic, AppIcon> = {
  gaming: GamingIcon,
  music: HeadphonesIcon,
  movies: MoviesIcon,
  news: NewsIcon,
  learning: LearningIcon,
  technology: TechnologyIcon,
  sports: SportsIcon,
  entertainment: EntertainmentIcon,
};

export const topicHref = (topic: Topic) => `/category/${topic}`;

const home: NavItem = { href: "/", label: "home", icon: HomeIcon };
const shorts: NavItem = { href: "/shorts", label: "shorts", icon: ShortsIcon };
const feed: NavItem = { href: "/feed", label: "subscriptions", icon: SubscriptionsIcon };
const music: NavItem = { href: "/music", label: "music", icon: MusicIcon };
const library: NavItem = { href: "/library", label: "watchLater", icon: ClockIcon };

export const navGroups: NavGroup[] = [
  {
    items: [home, shorts, { href: "/explore", label: "explore", icon: ExploreIcon }, feed, music],
  },
  {
    heading: "personal",
    items: [
      { href: "/history", label: "history", icon: HistoryIcon },
      { href: "/playlists", label: "playlists", icon: PlaylistIcon },
      library,
      { href: "/liked", label: "liked", icon: LikeIcon, disabled: !youtubeAccountEnabled },
      { href: "/favorites", label: "favorites", icon: HeartIcon },
    ],
  },
  {
    heading: "categories",
    items: (Object.keys(topicIcons) as Topic[]).map((topic) => ({
      href: topicHref(topic),
      label: topic,
      icon: topicIcons[topic],
    })),
  },
];

export const bottomNavItems: NavItem[] = [home, shorts, music, feed, library];

export function isActivePath(href: string, pathname: string | null) {
  if (pathname === null) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
