import { cn } from "cn";
import {
  Add,
  ArrowCircleDown,
  ArrowCircleRight,
  ArrowCircleUp,
  ArrowLeft as ArrowLeftBase,
  Book1,
  Clock,
  CloseCircle,
  CloudCross,
  Cpu,
  Cup,
  Danger,
  Discover,
  Edit2,
  ExportSquare,
  EyeSlash as EyeSlashBase,
  Game,
  HamburgerMenu,
  Headphone,
  Heart as HeartBase,
  Home2,
  type Icon as IconsaxIcon,
  Key as KeyBase,
  Like1,
  LoginCurve,
  LogoutCurve,
  Magicpen,
  Microphone2,
  More as MoreBase,
  Musicnote,
  MusicPlaylist,
  MusicSquareAdd,
  Next as NextBase,
  Notification,
  Pause as PauseBase,
  Play as PlayBase,
  PlayAdd as PlayAddBase,
  Previous as PreviousBase,
  ProfileCircle,
  ReceiptText,
  Refresh2,
  RepeateMusic,
  RepeateOne,
  SearchNormal1,
  SearchStatus1,
  Send2,
  Setting2,
  Setting4,
  Shuffle as ShuffleBase,
  Speedometer,
  TickCircle,
  Trash as TrashBase,
  UserAdd,
  UserTick,
  VideoPlay,
  VideoSquare,
  VideoVertical,
  VolumeHigh,
  VolumeSlash as VolumeSlashBase,
  Maximize4,
} from "iconsax-reactjs";

export type AppIcon = (props: { className?: string }) => React.ReactNode;

/** Every icon in the app is an Iconsax "Bulk" icon, sized and coloured by classes. */
function bulk(Base: IconsaxIcon, extraClass?: string): AppIcon {
  return function BulkIcon({ className }) {
    return (
      <Base
        variant="Bulk"
        color="currentColor"
        size={undefined}
        aria-hidden
        className={cn("size-5 shrink-0", extraClass, className)}
      />
    );
  };
}

// Navigation
export const HomeIcon = bulk(Home2);
export const ShortsIcon = bulk(VideoVertical);
export const ExploreIcon = bulk(Discover);
export const SubscriptionsIcon = bulk(VideoSquare);
export const MusicIcon = bulk(Musicnote);
export const HistoryIcon = bulk(Refresh2);
export const PlaylistIcon = bulk(MusicPlaylist);
export const ClockIcon = bulk(Clock);
export const LikeIcon = bulk(Like1);
export const HeartIcon = bulk(HeartBase);
export const GamingIcon = bulk(Game);
export const HeadphonesIcon = bulk(Headphone);
export const MoviesIcon = bulk(VideoPlay);
export const NewsIcon = bulk(ReceiptText);
export const LearningIcon = bulk(Book1);
export const TechnologyIcon = bulk(Cpu);
export const SportsIcon = bulk(Cup);
export const EntertainmentIcon = bulk(Magicpen);

// Interface
export const MenuIcon = bulk(HamburgerMenu);
export const CloseIcon = bulk(CloseCircle);
/** The handle is hairline-thin at small sizes, so it gets a stroke. */
export const SearchIcon = bulk(SearchNormal1, "[&>path:last-child]:stroke-current [&>path:last-child]:stroke-[1.5]");
export const NoResultsIcon = bulk(SearchStatus1);
export const MicIcon = bulk(Microphone2);
export const BellIcon = bulk(Notification);
export const UserIcon = bulk(ProfileCircle);
export const SettingsIcon = bulk(Setting2);
export const FiltersIcon = bulk(Setting4);
export const SignInIcon = bulk(LoginCurve);
export const SignOutIcon = bulk(LogoutCurve);
export const BackIcon = bulk(ArrowLeftBase);
export const ExternalIcon = bulk(ExportSquare);
export const MoreIcon = bulk(MoreBase);
export const AddIcon = bulk(Add);
export const EditIcon = bulk(Edit2);
export const TrashIcon = bulk(TrashBase);
export const CheckIcon = bulk(TickCircle);
export const ChevronRightIcon = bulk(ArrowCircleRight);
export const ChevronUpIcon = bulk(ArrowCircleUp);
export const ChevronDownIcon = bulk(ArrowCircleDown);
export const ShareIcon = bulk(Send2);
export const HideIcon = bulk(EyeSlashBase);
export const FollowIcon = bulk(UserAdd);
export const FollowingIcon = bulk(UserTick);

// States
export const WarningIcon = bulk(Danger);
export const KeyIcon = bulk(KeyBase);
export const QuotaIcon = bulk(Speedometer);
export const OfflineIcon = bulk(CloudCross);

// Player
export const PlayIcon = bulk(PlayBase);
export const PauseIcon = bulk(PauseBase);
export const NextIcon = bulk(NextBase);
export const PreviousIcon = bulk(PreviousBase);
export const ShuffleIcon = bulk(ShuffleBase);
export const RepeatIcon = bulk(RepeateMusic);
export const RepeatOneIcon = bulk(RepeateOne);
export const VolumeIcon = bulk(VolumeHigh);
export const MutedIcon = bulk(VolumeSlashBase);
export const PlayNextIcon = bulk(PlayAddBase);
export const QueueAddIcon = bulk(MusicSquareAdd);
export const RestoreIcon = bulk(Maximize4);
