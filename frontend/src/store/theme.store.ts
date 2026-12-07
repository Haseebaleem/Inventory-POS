import { create } from "zustand";
import { STORAGE } from "@/constants/storage";

export type Theme = "light" | "dark";

const stored = (): Theme => {
  try {
    const v = localStorage.getItem(STORAGE.theme);
    if (v === "light" || v === "dark") return v;
  } catch {
    /* storage blocked */
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const apply = (t: Theme) => document.documentElement.classList.toggle("dark", t === "dark");

interface ThemeState {
  theme: Theme;
  toggle: () => void;
}

export const useThemeStore = create<ThemeState>()((set, get) => ({
  theme: stored(),
  toggle: () => {
    const theme = get().theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE.theme, theme);
    } catch {
      /* ignore */
    }
    apply(theme);
    set({ theme });
  },
}));
