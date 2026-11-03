export const COPY = {
  title: "The Spring Plate",
  lesson: "Lesson 02 · Multiple Linear Regression",
  intro: {
    heading: "What else decides a car's CO₂?",
    body: [
      "In level 01 a rod through the pegs missed by about 24 g/km. Two cars with the same engine size can differ by 60 g/km or more, so engine size can't be the whole story.",
      "This board holds 19 petrol cars. From the side it looks just like level 01, and the rod is now the edge of a flat plate, still held on springs. But the board has a second direction you can't see yet.",
    ],
    start: "Look from the side",
  },
  side: {
    heading: "The side view: a line again",
    body: "This is the best a plate can do while it is only allowed to tilt with engine size: it is level 01's line, seen edge on. Look at the red springs. Some cars sit far above it and some far below, at the same engine size.",
    turn: "Turn the board",
  },
  try: {
    heading: "Tilt the plate yourself",
    body: "Each peg also stands at a different depth: how much fuel the car burns, in litres per 100 km. The plate can now tilt that way too. Use the three jacks to make every spring go slack.",
    sliders: {
      height: "Height (at the average car)",
      engine: "Tilt with engine size",
      fuel: "Tilt with fuel use",
    },
    units: {
      height: "g/km",
      engine: "g/km per litre",
      fuel: "g/km per L/100 km",
    },
    hint: "Hint: the two tilts fight each other. Big engines burn more fuel, so when you add fuel tilt, the engine tilt has less work to do.",
    orbit: "Drag the scene to look around it.",
    lock: "Lock in my plate",
  },
  predict: {
    heading: "Predict before you look",
    body: "When the springs settle the plate on their own, what will happen to the tilt with engine size? With engine size alone it was about 42 g/km per litre.",
    options: ["Stays about 42", "Drops to about half", "Falls to about zero"],
    answer: 2,
  },
  settle: {
    heading: "Let the springs decide",
    release: "Release the jacks",
    pulling: "The springs are pulling…",
    right: "You called it.",
    wrong: "Surprising, isn't it?",
    explain:
      "Engine size only seemed to matter because big engines burn more fuel. Once the plate knows the fuel use, engine size adds almost nothing: every car's CO₂ is about 23 g/km for each litre per 100 km, because burning one litre of petrol makes about 2.3 kg of CO₂.",
    next: "Test it on new cars",
  },
  test: {
    heading: "Seven petrol cars nobody has seen",
    body: "The blue pegs are new petrol cars. The plate never saw them. Look how short their springs are.",
    plate: "The plate",
    line: "Level 01's kind of line",
    miss: "average miss",
    next: "A mystery batch arrives",
  },
  mystery: {
    heading: "Detective round: the mystery batch",
    body: "Eight more cars arrive, shown in amber. Some fit the plate perfectly. Others hang far from it. Tap or click the cars the plate can't explain, then check your picks.",
    check: "Check my picks",
    retry: "Try again",
    right: "Exactly right. The far-off cars burn different fuels. Ethanol (E85) makes about 16 g of CO₂ per L/100 km, diesel about 27, petrol 23. The plate only knows engine size and fuel use, not the fuel's type, so it can't explain them.",
    wrong: "Not quite. Look at the springs: the cars the plate can't explain are the ones whose springs stretch a long way, up or down.",
    finish: "Finish level",
  },
  done: {
    heading: "Level complete",
    lines: [
      "With two features the model is a flat plate instead of a line: one tilt per feature.",
      "When features move together, they share the credit. Engine size looked important on its own, but fuel use was doing the work.",
      "A model only knows the features you give it. Cars that differ in a way it can't see (here, the type of fuel) will always surprise it.",
    ],
    map: "Back to the map",
    replay: "Play again",
  },
};
