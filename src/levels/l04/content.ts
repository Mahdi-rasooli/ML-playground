export const COPY = {
  title: "Template Cams",
  lesson: "Lesson 04 · Non-Linear Regression",
  intro: {
    heading: "What shape is growth?",
    body: [
      "Each peg is one year of China's economy, from 1960 to 2014: its GDP, the value of everything the country produced, in trillions of US dollars. For decades it barely moves, then it shoots up.",
      "No straight line fits that. So this machine takes shape cartridges: you choose a shape first, then tune its two knobs to lay it on the pegs. Choosing the shape is the big decision; the knobs only position it.",
    ],
    start: "Load a cartridge",
  },
  shapes: {
    heading: "Try the cartridges",
    body: "Pick a shape, tune its two knobs by hand, then press Search to let the machine hunt for the best knob settings from where you left them. Find the shape that misses the pegs least.",
    search: "Search from here",
    searching: "Searching…",
    lost: "The search got lost. From that start the S-curve is already flat at its ceiling across every year, so there is no slope to follow downhill. Where a search starts can decide where it ends.",
    found: "The search stopped: no small change to the knobs makes the miss any smaller.",
    direct: "A straight line is solved in one step, with a formula. Curves like these have no formula, so the machine has to search.",
    badStart: "Try a bad start",
    scoreboard: "Best miss so far",
    next: "Open the time machine",
  },
  predict: {
    heading: "The time machine",
    body: "Now cover the last ten years. Each cartridge is fitted only on 1960 to 2004, as if it were 2004, and asked to predict 2014. China's real GDP in 2014 was $10.4 trillion. What will the best-fitting shape predict?",
    options: ["About right: around $10 trillion", "About half: around $5 trillion", "Far too much: around $20 trillion"],
    answer: 1,
    reveal: "Uncover 2005 to 2014",
  },
  forecast: {
    heading: "Ten years nobody had seen",
    right: "You called it.",
    wrong: "Not quite.",
    body: "Every shape was fitted to the first 45 years, and every one badly missed the boom that came next. The exponential came closest and still predicted only about half of 2014's GDP. A curve describes the years it was given; it is not a forecast.",
    finish: "Finish level",
  },
  done: {
    heading: "Level complete",
    lines: [
      "Non-linear regression starts with a choice of shape. A good shape needs very few knobs; a wrong shape can't be rescued by any amount of tuning.",
      "Curves like these have no formula for the best knobs, so the machine searches downhill, and where it starts can decide where it ends.",
      "Fitting the past is not predicting the future. Test a time series by hiding the latest years, never random ones.",
    ],
    map: "Back to the map",
    replay: "Play again",
  },
};
