import { useEffect, useRef } from "react";
import { DEPTHS, useProgress } from "../store/progress";

export function DepthPicker({ compact = false }: { compact?: boolean }) {
  const depth = useProgress((state) => state.depth);
  const setDepth = useProgress((state) => state.setDepth);
  return (
    <div className="depth" data-compact={compact || undefined} role="radiogroup" aria-label="How deep to go">
      {DEPTHS.map((option) => (
        <button key={option.id} role="radio" aria-checked={depth === option.id} className="depth-option" onClick={() => setDepth(option.id)}>
          <span className="depth-name">{option.name}</span>
          {!compact && <span className="depth-blurb">{option.blurb}</span>}
        </button>
      ))}
    </div>
  );
}

export function Settings() {
  const theme = useProgress((state) => state.theme);
  const setTheme = useProgress((state) => state.setTheme);
  const text = useProgress((state) => state.text);
  const setText = useProgress((state) => state.setText);
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (menu.current?.open && !menu.current.contains(event.target as Node)) menu.current.open = false;
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  return (
    <details className="settings" ref={menu}>
      <summary className="btn ghost">Settings</summary>
      <div className="settings-menu">
        <span className="eyebrow">Depth</span>
        <DepthPicker compact />
        <span className="eyebrow">Theme</span>
        <div className="segmented" role="radiogroup" aria-label="Colour theme">
          {(["dark", "light"] as const).map((option) => (
            <button key={option} role="radio" aria-checked={theme === option} onClick={() => setTheme(option)}>
              {option === "dark" ? "Dark" : "Light"}
            </button>
          ))}
        </div>
        <span className="eyebrow">Text size</span>
        <div className="segmented" role="radiogroup" aria-label="Text size">
          {(["normal", "large"] as const).map((option) => (
            <button key={option} role="radio" aria-checked={text === option} onClick={() => setText(option)}>
              {option === "normal" ? "Normal" : "Larger"}
            </button>
          ))}
        </div>
      </div>
    </details>
  );
}
