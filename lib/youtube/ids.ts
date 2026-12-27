/** Shapes of YouTube IDs, to reject bad URLs before spending quota on them. */
export const VIDEO_ID = /^[\w-]{11}$/;
export const CHANNEL_ID = /^UC[\w-]{22}$/;
export const PLAYLIST_ID = /^[\w-]{2,64}$/;
