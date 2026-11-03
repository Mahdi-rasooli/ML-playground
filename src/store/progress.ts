import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Theme = "dark" | "light";

interface Progress {
  stars: Record<string, number>;
  theme: Theme;
  award: (level: string, stars: number) => void;
  setTheme: (theme: Theme) => void;
  reset: () => void;
}

export const useProgress = create<Progress>()(
  persist(
    (set) => ({
      stars: {},
      theme: "dark",
      award: (level, stars) => set((state) => ({ stars: { ...state.stars, [level]: Math.max(state.stars[level] ?? 0, stars) } })),
      setTheme: (theme) => set({ theme }),
      reset: () => set({ stars: {} }),
    }),
    { name: "ml-playground" },
  ),
);

export const totalStars = (stars: Record<string, number>) => Object.values(stars).reduce((sum, value) => sum + value, 0);
