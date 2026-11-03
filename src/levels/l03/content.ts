export const COPY = {
  title: "The Flexible Strip",
  lesson: "Lesson 03 · Polynomial Regression",
  intro: {
    heading: "Should the line be allowed to bend?",
    body: [
      "Level 01's rod could only be straight. This board swaps it for a flexible strip, still held by springs, with a dial that sets how much it may bend: its degree. Degree 1 is a straight rod, degree 2 can curve once, and higher degrees can wiggle more.",
      "Only 9 cars are on the board this time. Fifteen more are kept aside to test the strip later.",
    ],
    start: "Start bending",
  },
  bend: {
    heading: "Turn the dial",
    body: "Each time you turn the dial up, the springs pull the strip into the best shape it is allowed. Watch the training miss: the average distance from the strip to the 9 cars on the board.",
    goal: "Turn it all the way to 8.",
    reached: "At degree 8 the strip passes through every peg. The training miss is zero. A perfect model?",
    next: "Next",
  },
  predict: {
    heading: "Predict before you look",
    body: "The degree-8 strip touches every car on the board. On 15 new cars, will it predict better or worse than the straight rod at degree 1?",
    better: "Better",
    worse: "Worse",
  },
  bet: {
    heading: "Place your bet",
    body: "Choose the degree you trust most to predict the 15 new cars. You can only judge by what you've seen on the board.",
    place: "Reveal the test cars",
  },
  test: {
    heading: "Fifteen cars nobody has seen",
    body: "The blue pegs are the test cars. The dashed lines show how far the strip misses each one. Turn the dial again and watch both lines on the chart.",
    explain:
      "The training miss always falls as the degree rises, because a bendier strip can always do at least as well on the cars it was fitted to. The test miss tells the truth: past degree 1 or 2 the strip starts chasing individual cars and gets worse on new ones. This is overfitting. And the best degree is 1: CO₂ and engine size really are close to a straight line.",
    finish: "Finish level",
  },
  done: {
    heading: "Level complete",
    lines: [
      "Bending is a choice you make, the degree, not something the model learns.",
      "Training error can only go down as a model gets more flexible, so it can never be used to choose the flexibility.",
      "Only data the model hasn't seen can tell a real pattern from a model memorising its examples.",
    ],
    map: "Back to the map",
    replay: "Play again",
  },
};
