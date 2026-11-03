export const COPY = {
  title: "Twin Machines",
  lesson: "Lesson 08 · Linear vs Logistic Regression",
  intro: {
    heading: "Same sum, different question",
    body: [
      "Both machines start the same way: a weighted sum of the features. The white rod (linear regression) uses that sum as its answer, so it's a straight line answering \"how much?\". The blue S-curve (logistic regression) squashes the sum between 0 and 1, answering \"how likely?\".",
      "Here are 40 made-up customers. Pegs on the top row said yes (1), pegs on the bottom row said no (0). The real switch from no to yes happens near 5, with three labels flipped to make it realistic.",
    ],
    start: "Compare the twins",
  },
  twins: {
    heading: "Two answers to a yes/no question",
    body: "Each dashed mark shows where a machine's answer crosses 0.5: its boundary between no and yes. Right now the two agree closely. But look at the red bands: the rod climbs above 1 and dips below 0, values that are impossible as probabilities. The S-curve never leaves 0 to 1.",
    next: "What if more data arrives?",
  },
  predict: {
    heading: "Predict before you look",
    body: "Five new customers arrive far to the right, at 30 to 40. All five said yes, exactly as both machines expect: they are the easiest points imaginable. What happens to the two boundaries?",
    options: ["Neither moves: easy points change nothing", "The rod's boundary moves, the S-curve's stays", "Both move the same amount"],
    answer: 1,
  },
  add: {
    heading: "Add the easy points",
    button: "Add an easy point",
    body: "Watch the springs. The rod is held by squared distance, so a correct point far away still pulls hard and tilts it. The S-curve already gives those points a probability of almost exactly 1, so they cost nothing and pull nothing.",
    right: "You called it.",
    wrong: "Not quite.",
    after: "Five perfectly labelled points made the rod worse at the job it had: its boundary slid from 4.77 to 3.44, and it now gets two more of the original 40 wrong. The S-curve didn't move at all.",
    next: "Compare the rulers",
  },
  rulers: {
    heading: "Two rulers for a wrong guess",
    body: "Take one customer who really did leave. Slide the chance that a model gave them of leaving, and compare the penalty each machine's ruler charges.",
    task: "Find a guess where squared error is still under 1 but log loss charges more than 4.",
    found: "Found it. Squared error can never charge more than 1, however confident and wrong a probability is. Log loss charges without limit, which is why it's the right ruler for probabilities.",
    next: "Finish level",
  },
  done: {
    heading: "Level complete",
    lines: [
      "Linear regression answers \"how much?\" with any number. Logistic regression answers \"how likely?\" with a probability between 0 and 1.",
      "On a yes/no target a line can reach similar accuracy, but its \"probabilities\" go impossible, and correct points far away can drag its boundary.",
      "Judge numbers with squared error and probabilities with log loss. Use linear regression for amounts, logistic for yes/no.",
    ],
    map: "Back to the map",
    replay: "Play again",
  },
};
