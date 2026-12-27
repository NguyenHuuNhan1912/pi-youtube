"use client";

import { useEffect, useRef } from "react";
import { useSettingsStore } from "@/stores/settings.store";
import { useSidebarStore } from "@/stores/sidebar.store";
import { type Theme, useThemeStore } from "@/stores/theme.store";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function applyTheme(theme: Theme) {
  const dark =
    theme === "dark" || (theme === "system" && matchMedia(DARK_QUERY).matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

/** Mirrors stored preferences onto <html>, where the CSS tokens read them. */
export function PreferencesSync() {
  const theme = useThemeStore((state) => state.theme);
  const collapsed = useSidebarStore((state) => state.collapsed);
  const accent = useSettingsStore((state) => state.accent);
  const density = useSettingsStore((state) => state.density);
  const appliedTheme = useRef<Theme | null>(null);

  useEffect(() => {
    const isUserChange =
      appliedTheme.current !== null && appliedTheme.current !== theme;
    appliedTheme.current = theme;

    if (isUserChange && "startViewTransition" in document) {
      document.startViewTransition(() => applyTheme(theme));
    } else {
      applyTheme(theme);
    }

    if (theme !== "system") return;
    const query = matchMedia(DARK_QUERY);
    const onChange = () => applyTheme("system");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.sidebar = collapsed ? "collapsed" : "expanded";
  }, [collapsed]);

  useEffect(() => {
    Object.assign(document.documentElement.dataset, { accent, density });
  }, [accent, density]);

  return null;
}
