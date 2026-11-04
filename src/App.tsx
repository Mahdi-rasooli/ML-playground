import { Suspense, lazy, useEffect } from "react";
import { HashRouter, Link, Route, Routes } from "react-router-dom";
import { Settings } from "./components/Settings";
import { Stars } from "./components/Stars";
import { MapPage } from "./pages/MapPage";
import { totalStars, useProgress } from "./store/progress";

const LEVELS = {
  "01": lazy(() => import("./levels/l01/Level01").then((module) => ({ default: module.Level01 }))),
  "02": lazy(() => import("./levels/l02/Level02").then((module) => ({ default: module.Level02 }))),
  "03": lazy(() => import("./levels/l03/Level03").then((module) => ({ default: module.Level03 }))),
  "04": lazy(() => import("./levels/l04/Level04").then((module) => ({ default: module.Level04 }))),
  "05": lazy(() => import("./levels/l05/Level05").then((module) => ({ default: module.Level05 }))),
  "06": lazy(() => import("./levels/l06/Level06").then((module) => ({ default: module.Level06 }))),
  "07": lazy(() => import("./levels/l07/Level07").then((module) => ({ default: module.Level07 }))),
  "08": lazy(() => import("./levels/l08/Level08").then((module) => ({ default: module.Level08 }))),
  "09": lazy(() => import("./levels/l09/Level09").then((module) => ({ default: module.Level09 }))),
  "10": lazy(() => import("./levels/l10/Level10").then((module) => ({ default: module.Level10 }))),
  "12": lazy(() => import("./levels/l12/Level12").then((module) => ({ default: module.Level12 }))),
  "13": lazy(() => import("./levels/l13/Level13").then((module) => ({ default: module.Level13 }))),
  "14": lazy(() => import("./levels/l14/Level14").then((module) => ({ default: module.Level14 }))),
  "15": lazy(() => import("./levels/l15/Level15").then((module) => ({ default: module.Level15 }))),
  "16": lazy(() => import("./levels/l16/Level16").then((module) => ({ default: module.Level16 }))),
  "11": lazy(() => import("./levels/l11/Level11").then((module) => ({ default: module.Level11 }))),
};

function Shell({ children }: { children: React.ReactNode }) {
  const theme = useProgress((state) => state.theme);
  const text = useProgress((state) => state.text);
  const stars = useProgress((state) => state.stars);
  useEffect(() => {
    document.body.dataset.theme = theme;
    document.body.dataset.text = text;
    document.documentElement.style.colorScheme = theme;
  }, [theme, text]);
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
          <Settings />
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
          {Object.entries(LEVELS).map(([id, Level]) => (
            <Route
              key={id}
              path={`/level/${id}`}
              element={
                <Suspense fallback={<p className="muted">Building the machine…</p>}>
                  <Level />
                </Suspense>
              }
            />
          ))}
          <Route path="*" element={<MapPage />} />
        </Routes>
      </Shell>
    </HashRouter>
  );
}
