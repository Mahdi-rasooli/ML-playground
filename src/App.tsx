import { Suspense, lazy, useEffect } from "react";
import { HashRouter, Link, Route, Routes } from "react-router-dom";
import { Stars } from "./components/Stars";
import { MapPage } from "./pages/MapPage";
import { totalStars, useProgress } from "./store/progress";

const Level01 = lazy(() => import("./levels/l01/Level01").then((module) => ({ default: module.Level01 })));

function Shell({ children }: { children: React.ReactNode }) {
  const theme = useProgress((state) => state.theme);
  const setTheme = useProgress((state) => state.setTheme);
  const stars = useProgress((state) => state.stars);
  useEffect(() => {
    document.body.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.5 21 7.5v9L12 21.5 3 16.5v-9z" />
            <path d="M3 7.5 12 12.5l9-5M12 12.5v9" />
          </svg>
          ML Playground
        </Link>
        <div className="topbar-right">
          <span className="score" title="Stars earned">
            <Stars count={1} of={1} size="sm" /> {totalStars(stars)}
          </span>
          <button className="btn ghost" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Switch colour theme">
            {theme === "dark" ? "Light" : "Dark"}
          </button>
        </div>
      </header>
      <main className="page">{children}</main>
      <footer className="footer">
        Lessons from{" "}
        <a href="https://github.com/Mahdi-rasooli/Machine_Learning" target="_blank" rel="noreferrer">
          Machine_Learning
        </a>{" "}
        · machines drawn with the{" "}
        <a href="https://github.com/wheresryan22/anatomy" target="_blank" rel="noreferrer">
          Anatomy
        </a>{" "}
        kit
      </footer>
    </>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Shell>
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route
            path="/level/01"
            element={
              <Suspense fallback={<p className="muted">Building the machine…</p>}>
                <Level01 />
              </Suspense>
            }
          />
          <Route path="*" element={<MapPage />} />
        </Routes>
      </Shell>
    </HashRouter>
  );
}
