import { create } from "zustand";
import { persist } from "zustand/middleware";
import type messages from "@/messages/vi.json";

export type NoticeType = Exclude<keyof (typeof messages)["notices"], "markRead">;

export type Notice = { id: string; type: NoticeType; name: string; at: number };

type NoticesState = {
  notices: Notice[];
  unread: number;
  /** Only call this for something that really happened. */
  notify: (type: NoticeType, name?: string) => void;
  markRead: () => void;
  clear: () => void;
};

export const useNoticesStore = create<NoticesState>()(
  persist(
    (set) => ({
      notices: [],
      unread: 0,
      notify: (type, name = "") =>
        set((state) => ({
          notices: [
            { id: crypto.randomUUID(), type, name, at: Date.now() },
            ...state.notices,
          ].slice(0, 30),
          unread: state.unread + 1,
        })),
      markRead: () => set({ unread: 0 }),
      clear: () => set({ notices: [], unread: 0 }),
    }),
    { name: "pi.notices" },
  ),
);
