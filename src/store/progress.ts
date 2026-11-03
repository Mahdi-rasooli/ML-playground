import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Theme = "dark" | "light";
export type Depth = "explore" | "learn" | "master";
export type TextSize = "normal" | "large";

export const DEPTHS: { id: Depth; name: string; blurb: string }[] = [
  { id: "explore", name: "Explore", blurb: "Just the machines and the story. No formulas. Great for children and anyone new." },
  { id: "learn", name: "Learn", blurb: "Plain language first, with the math one click away. The recommended way." },
  { id: "master", name: "Master", blurb: "Math open, plus the course's real scikit-learn code and exact numbers." },
];

interface Progress {
  stars: Record<string, number>;
  theme: Theme;
  depth: Depth;
  text: TextSize;
  award: (level: string, stars: number) => void;
  setTheme: (theme: Theme) => void;
  setDepth: (depth: Depth) => void;
  setText: (text: TextSize) => void;
  reset: () => void;
}

export const useProgress = create<Progress>()(
  persist(
    (set) => ({
      stars: {},
      theme: "dark",
      depth: "learn",
      text: "normal",
      award: (level, stars) => set((state) => ({ stars: { ...state.stars, [level]: Math.max(state.stars[level] ?? 0, stars) } })),
      setTheme: (theme) => set({ theme }),
      setDepth: (depth) => set({ depth }),
      setText: (text) => set({ text }),
      reset: () => set({ stars: {} }),
    }),
    { name: "ml-playground" },
  ),
);

export const totalStars = (stars: Record<string, number>) => Object.values(stars).reduce((sum, value) => sum + value, 0);
