export interface Level {
  id: string;
  title: string;
  machine: string;
  teaser: string;
  playable: boolean;
}

export interface World {
  id: string;
  name: string;
  question: string;
  levels: Level[];
}

export const WORLDS: World[] = [
  {
    id: "regression",
    name: "Regression Valley",
    question: "Predicting a number",
    levels: [
      { id: "01", title: "Simple Linear Regression", machine: "The Spring Board", teaser: "Hang a rod on springs from 18 real cars and beat the springs at finding the best line.", playable: true },
      { id: "02", title: "Multiple Linear Regression", machine: "The Spring Plate", teaser: "Turn the board into 3D, tilt a plate over a field of pegs, then hunt the cars it can't explain.", playable: true },
      { id: "03", title: "Polynomial Regression", machine: "The Flexible Strip", teaser: "Turn the dial until the strip touches every car, then bet on which bend predicts new cars best.", playable: true },
      { id: "04", title: "Non-Linear Regression", machine: "Template Cams", teaser: "Choose a shape cartridge for 55 years of China's GDP, then use a time machine to test its forecast.", playable: true },
    ],
  },
  {
    id: "classification",
    name: "Classification Cliffs",
    question: "Predicting a category",
    levels: [
      { id: "05", title: "k-Nearest Neighbours", machine: "The Neighbourhood Board", teaser: "Strings reach out from a new customer to the K nearest, who vote. Stretch the map, then choose K without peeking.", playable: true },
      { id: "06", title: "Decision Trees", machine: "The Sorting Machine", teaser: "Patients roll like marbles through question gates into bins. Place the gates so every bin holds one drug.", playable: true },
      { id: "07", title: "Logistic Regression", machine: "The Descent Hill", teaser: "Walk a ball down the log-loss hill in 3D, then decide which customers get an offer before you learn who left.", playable: true },
      { id: "08", title: "Linear vs Logistic", machine: "Twin Machines", teaser: "Add five perfectly easy points and watch one machine get worse while the other doesn't move.", playable: true },
      { id: "11", title: "Support Vector Machines", machine: "The Road Builder", teaser: "Build the widest road between two towns, then lift a table into 3D to split a ring with a flat sheet.", playable: true },
    ],
  },
  {
    id: "ensembles",
    name: "Ensemble Forest",
    question: "Many models together",
    levels: [
      { id: "09", title: "Random Forest", machine: "The Jury of Trees", teaser: "Plant a jury of deliberately different trees, then find out why fifty copies of one good tree are no better than one.", playable: true },
      { id: "10", title: "XGBoost", machine: "The Sculptor's Relay", teaser: "Carve a 3D statue of California house prices, one small tree at a time, and find out when to put the chisel down.", playable: true },
    ],
  },
  {
    id: "clustering",
    name: "Cluster Archipelago",
    question: "Finding groups with no answers given",
    levels: [
      { id: "12", title: "K-Means Clustering", machine: "The Magnet Table", teaser: "Drop magnets over a table of iron filings, make k-means get stuck, then find what really split 850 bank customers.", playable: true },
      { id: "13", title: "Hierarchical Clustering", machine: "The Family Tree", teaser: "Merge the closest bubbles into a family tree, then saw it at any height and find there is no one right number of groups.", playable: true },
      { id: "14", title: "DBSCAN", machine: "The Crowd Detector", teaser: "Turn the radius dial to catch two interlocking moons, then find the Canadian weather stations that belong to no crowd at all.", playable: true },
    ],
  },
  {
    id: "recommenders",
    name: "Recommender Station",
    question: "Predicting what you will like",
    levels: [
      { id: "15", title: "Content-Based Filtering", machine: "The Taste Mixing Desk", teaser: "Play rated movies into a genre mixing desk, weigh rare genres, and see why sixteen movies tie for first place.", playable: true },
      { id: "16", title: "Collaborative Filtering", machine: "Taste Twins", teaser: "Find your taste twins among 42,000 strangers with a match meter, then see that they recommend nothing the genre desk did.", playable: true },
    ],
  },
];

export const LEVEL_COUNT = WORLDS.reduce((sum, world) => sum + world.levels.length, 0);
