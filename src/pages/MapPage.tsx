import { Link } from "react-router-dom";
import { DepthPicker } from "../components/Settings";
import { Stars } from "../components/Stars";
import { LEVEL_COUNT, WORLDS } from "../content/levels";
import { totalStars, useProgress } from "../store/progress";

export function MapPage() {
  const stars = useProgress((state) => state.stars);
  return (
    <div className="map">
      <section className="hero">
        <span className="eyebrow">Machine learning, built with your hands</span>
        <h1>Every idea is a machine you can play with.</h1>
        <p>
          Sixteen levels, one for each lesson of a full machine learning course, for curious people of any age. In each one you
          solve the problem yourself first, then watch the algorithm do it as a real working machine, then test it on data it
          has never seen.
        </p>
        <div className="hero-depth">
          <span className="eyebrow">How deep do you want to go? You can change this any time.</span>
          <DepthPicker />
        </div>
        <div className="hero-stats">
          <Stars count={1} of={1} size="sm" />
          <span>
            {totalStars(stars)} of {LEVEL_COUNT * 3} stars
          </span>
        </div>
      </section>

      {WORLDS.map((world, worldIndex) => (
        <section key={world.id} className="world" data-world={world.id}>
          <header className="world-head">
            <span className="world-number">World {worldIndex + 1}</span>
            <h2>{world.name}</h2>
            <span className="muted">{world.question}</span>
          </header>
          <ol className="path">
            {world.levels.map((level) => {
              const earned = stars[level.id] ?? 0;
              const body = (
                <>
                  <span className="node" aria-hidden="true">
                    {level.id}
                  </span>
                  <span className="card-text">
                    <span className="card-machine">{level.machine}</span>
                    <span className="card-title">{level.title}</span>
                    <span className="card-teaser">{level.teaser}</span>
                  </span>
                  <span className="card-foot">{level.playable ? <Stars count={earned} size="sm" /> : <span className="soon">Coming soon</span>}</span>
                </>
              );
              return (
                <li key={level.id} className="level-card" data-playable={level.playable || undefined}>
                  {level.playable ? (
                    <Link to={`/level/${level.id}`} className="card-link">
                      {body}
                    </Link>
                  ) : (
                    <div className="card-link" aria-disabled="true">
                      {body}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
