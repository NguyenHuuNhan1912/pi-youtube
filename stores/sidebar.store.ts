import { create } from "zustand";
import { persist } from "zustand/middleware";

export const SIDEBAR_STORAGE_KEY = "pi.sidebar";

type SidebarState = {
  collapsed: boolean;
  toggle: () => void;
};

export const useSidebarStore = create<SidebarState>()(
  persist(
    (set) => ({
      collapsed: false,
      toggle: () => set((state) => ({ collapsed: !state.collapsed })),
    }),
    { name: SIDEBAR_STORAGE_KEY },
  ),
);
