export const COPY = {
  title: "The Neighbourhood Board",
  lesson: "Lesson 05 · k-Nearest Neighbours",
  intro: {
    heading: "Which plan will the new customer choose?",
    body: [
      "A phone company sells four plans: Basic, E-Service, Plus and Total Service. Each pin on this table is one of 800 real customers, coloured by the plan they chose, placed by their income (across) and their education level (five streets, from 1 to 5).",
      "The white puck is a new customer. The machine doesn't learn any rule: it finds the K customers nearest the puck, runs a string to each, and lets them vote. The tallest column wins.",
    ],
    start: "Meet the neighbours",
  },
  stretch: {
    heading: "Why is the map flat?",
    body: "The table is drawn in the data's own units, so one step of education is exactly as far as $1,000 of income. All five streets are squashed into one, and the strings pick neighbours by income alone. Education gets no say at all.",
    task: "Pull the stretch lever until the streets sit as far apart as education's spread deserves. That's scaling: every feature measured in its own spread, not its units.",
    lever: "Stretch education",
    score: "Practice score with 15 neighbours",
    baseline: "Guessing the most common plan",
    done: "Fully scaled. One street step now counts as much as one typical difference in income, and the practice score rose from 28% to 34%.",
    next: "Choose K",
  },
  choose: {
    heading: "How many neighbours should vote?",
    body: "Turn K, the number of neighbours. Two scores help, and only one of them is honest:",
    memory: "Memory score: the customers it already knows",
    practice: "Practice score: 5-fold cross-validation, always on customers held out of the vote",
    baseline: "Guessing the most common plan",
    lock: "Lock in my K",
  },
  predict: {
    heading: "Predict before you look",
    body: "With K = 1, every customer is its own nearest neighbour, so the memory score is a flattering 67%. On 200 brand-new customers, what will K = 1 score?",
    options: ["About the same, around 67%", "About 50%", "About 37%"],
    answer: 2,
  },
  test: {
    heading: "200 customers nobody has seen",
    right: "You called it.",
    wrong: "Not quite.",
    body: "The memory score was a mirage: K = 1 scores 67% on customers it remembers and about 37% on new ones. The practice score, measured on held-out customers, tracked the test score far better.",
    peek:
      "One more trap: the best test score of all fifty K values is 43.5%, at K = 21. Picking K by peeking at the test set and reporting that number would be the best of fifty tries on the same 200 customers, which is luck, not skill. The honest number is the test score of the K your practice score chose.",
    finish: "Finish level",
  },
  done: {
    heading: "Level complete",
    lines: [
      "k-nearest neighbours doesn't learn a rule. It stores every example and lets the K most similar ones vote.",
      "Distance only means something once features are scaled. Otherwise the feature with the biggest units decides everything.",
      "Choose K with practice data (cross-validation), never with the test set, and compare against a baseline: here, 40% against a 27% guess.",
    ],
    map: "Back to the map",
    replay: "Play again",
  },
};
