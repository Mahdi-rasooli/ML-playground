# ML Playground

Learn machine learning by playing with real machines.

Every level turns one lesson of the
[Machine_Learning](https://github.com/Mahdi-rasooli/Machine_Learning) course
into a working machine whose physics *is* the algorithm. You solve the problem
by hand first, then watch the machine solve it, then test the answer on data
it has never seen.

All sixteen lessons are playable, in five worlds:

| World | Levels |
|---|---|
| Regression Valley | 01 Spring Board · 02 Spring Plate · 03 Flexible Strip · 04 Template Cams |
| Classification Cliffs | 05 Neighbourhood Board · 06 Sorting Machine · 07 Descent Hill · 08 Twin Machines · 11 Road Builder |
| Ensemble Forest | 09 Jury of Trees · 10 Sculptor's Relay |
| Cluster Archipelago | 12 Magnet Table · 13 Family Tree · 14 Crowd Detector |
| Recommender Station | 15 Taste Mixing Desk · 16 Taste Twins |

## Level 01: The Spring Board

Eighteen real cars from the Canadian fuel consumption dataset hang as pegs on
a pegboard: engine size across, CO₂ up. A rod is tied to every peg by a
vertical spring. A spring stores energy ½·k·x², so the total energy in the
springs is exactly the squared error, and the rod comes to rest on the
least-squares line.

| Step | What happens |
|---|---|
| The question | Meet the data and the question |
| You try | Drag the rod against a live energy gauge; turn on the squares to see each spring's energy as an area |
| Predict | Will the springs make the rod steeper or flatter? |
| The machine | Release the sliders and watch the rod settle, while a ball rolls to the bottom of the 3D cost bowl |
| Test | Six cars neither of you saw: who predicts them better? |
| Break it | Drag one car into an outlier and watch it drag the whole line |

Stars: one for finishing, one for getting within 5% of the springs' energy,
one for breaking the machine with a single car.

## Level 02: The Spring Plate

The same idea in 3D, with two features. Nineteen petrol cars stand as pegs
over a floor marked with engine size and fuel use, and a plate hangs from them
on springs. Seen from the side, the plate is level 01's line. Turned into 3D,
the player tilts it with three jacks until every spring goes slack, predicts
what the springs will do to the engine tilt (it falls to about zero, because
fuel use was doing the work), tests the plate on new cars, and finishes with a
detective round: finding the ethanol and diesel cars a plate of these two
features can't explain.

## Level 03: The Flexible Strip

The pegboard again, with nine cars and a strip whose bend is set by a degree
dial. Turning the dial up always lowers the training miss, until at degree 8
the strip passes through every peg. The player predicts whether that perfect
strip will do better on new cars, bets on a degree, and then fifteen test cars
arrive: the test miss climbs from 29 g/km at degree 1 to 699 at degree 8.

## Level 04: Template Cams

Fifty-five years of China's GDP on the pegboard. The player loads shape
cartridges (a straight line, an exponential and the lesson's S-curve), tunes
each one's two knobs, and presses Search to watch a Levenberg–Marquardt
search finish the job, including from a bad start where it gets lost. Then a
time machine covers 2005–2014: every shape, fitted on the years before, badly
misses the boom, and the best one predicts about half of 2014's GDP.

## Level 05: The Neighbourhood Board

The first classification level. Eight hundred real telecom customers stand as
coloured pins on a table, placed by income and by education level (five
streets), and a new customer is a puck the player drags around. Strings run
to the K nearest pins and a ballot box shows their vote. The table starts in
raw units, so all five streets are squashed into one; a stretch lever scales
education until it gets a fair say, and the practice score rises from 28% to
34%. The player then chooses K with a memory score and a practice score
(cross-validation), predicts what K = 1 really scores on new customers, and
sees why choosing K by peeking at the test set reports luck.

## Level 06: The Sorting Machine

A decision tree as a marble run. 140 patients roll from a hopper through
question gates into bins, and the player builds the tree: choose a bin, pick a
feature and threshold, watch the live information gain and the two groups it
would make, then place the gate. The goal is a bin per drug in five questions
or fewer. The machine then builds its own greedy tree (the same one
scikit-learn grows), ranks every feature's best first question, and sorts 59
of 60 new patients; the one miss sits just past a threshold placed halfway
across an empty gap.

## Level 07: The Descent Hill

Two machines. First, a 3D log-loss landscape for one feature (tenure): the
player picks a learning rate and steps a ball downhill with gradient descent,
watching the probability curve bend into shape beside it. 0.01 crawls, 1
reaches the valley floor in 12 steps, 10 bounces and 20 ends higher than it
started. Second, an isometric churn gauge: 40 unseen customers stacked by
their predicted chance of leaving, and a gate the player slides to decide who
gets a retention offer, before learning who actually left. A line near the
break-even point (20%) saves twice as much as the default 50%.

## Level 08: Twin Machines

Linear and logistic regression on the same pegboard: 40 made-up yes/no points,
a straight rod on springs and a blue S-curve, with red bands where the rod's
answers are impossible as probabilities. The player predicts what five
perfectly easy points far to the right will do, then adds them one at a time:
the rod's boundary slides from 4.77 to 3.44 and it gets two more points
wrong, while the S-curve doesn't move. A last round compares the two rulers:
squared error can never charge more than 1, log loss charges 4.6 for a
confident 1% miss.

## Level 09: The Jury of Trees

Random forests on the course's 569 breast biopsies (30 measurements each).
A grove of isometric trees, each as tall as it is deep, whose crowns light red
or blue with their vote on the patient in the witness box. The lone tree scores
100% on its training patients and 91.2% on 114 new ones; replanting it with
new seeds flips its verdicts on borderline patients. The player then plants
the lesson's hand-built jury one tree at a time (each tree gets its own bag of
patients and 5 random measurements): the average tree is worse than the lone
tree, the 50-tree jury scores 93.9%. Before planting 50 copies with all
randomness switched off, the player predicts the result: they are identical,
so the jury is just the lone tree again. Then scikit-learn's 100-tree forest
(95.6%, out-of-bag 95.4%, steadier across seeds), and a last challenge: choose
how many trees must vote malignant to flag a biopsy, missing no cancer with as
few false alarms as possible (33 of 100: 7 false alarms).

## Level 10: The Sculptor's Relay

Gradient boosting as carving. California's 20,640 census districts become a 3D
statue of clay columns, one per 0.2° square of the map, as tall as the model's
predicted house value, with pale plates at the true prices and red or blue
where the clay is too high or too low. Boosting runs live in the browser on
location alone, so every stroke (a small tree fitted to the residuals) is a set
of rectangles on the map. The player strikes stroke by stroke (the first only
reaches R² 0.05: it predicts a correction, not a price), predicts which
learning rate makes the best statue in 300 strokes, then carves with each
(0.01 never arrives, 1 overcorrects, the middle wins, as in the lesson's
XGBoost sweep). The boss: on only 500 districts, stop carving at the right
moment by watching a validation set, then see the test score slide after its
peak, and how a big chisel with deep cuts memorises the 500 districts at once.

## Level 11: The Road Builder

Support vector machines in three rounds. On an isometric table, the player
turns and slides a road between two made-up towns; it widens until its kerbs
touch the nearest houses, which glow as support vectors, and the goal is the
widest road (the hard-margin SVM, 2.80 wide, held by three houses). Then a
ring of points around another, which no straight road can split: the player
lifts the table onto a 3D bowl and slides a flat sheet between them, and the
cut shows up as a circle back on the table, which is the kernel trick.
Finally, real biopsies: an RBF and a linear SVM tie at 132 of 137, both
catching all 47 malignant samples, so the simpler one wins.

## Level 12: The Magnet Table

K-means as magnets over iron filings. 1,000 of the lesson's generated points
lie on an isometric table; the player drags four magnets, then presses Assign
(every filing swings to point at its nearest magnet, in its colour) and Update
(every magnet slides to the middle of its filings), watching the spread J fall
to the best grouping. Then the player tries to make k-means fail: a magnet
nearest to no filings never moves, and a rare start (one in 1,500 random ones)
settles in a worse valley, which is why scikit-learn uses k-means++, re-seeds
empty clusters and restarts 12 times. After predicting what k = 3 does to four
groups (it merges two), the player finds the elbow at k = 4. Last, the
lesson's 850 bank customers: blue and amber clusters overlap on age and
income, and the player changes the axes until Defaulted pulls them apart, with
the 150 blanks that were filled with 0 ringed.

## Level 13: The Family Tree

Hierarchical clustering as a family tree that grows while you merge. On an
isometric table of the lesson's 50 generated points, the player clicks the two
closest groups (complete linkage: a group's distance is its farthest pair);
each merge becomes a soft bubble on the table and a joint in the dendrogram
below, and a miss rings the pair that was really closest. The machine finishes
the tree, the player predicts how many groups the biggest gap gives (two, not
four), then drags a saw up and down the tree; at four groups, 48 of 50 points
sit with their true group. Four linkages grow four different trees. Last, the
lesson's 117 vehicles: sawn into six groups, they line up as a price ladder
from a $9k Metro to $66k sports cars, though price was never used. The trees
are built in the browser and match SciPy's merge heights.

## Level 14: The Crowd Detector

DBSCAN with a lens. On the lesson's 500 two-moon points, the player sets the
radius ε and min_samples; core points light up solid, border points as rings,
noise as small grey dots, and clicking any point holds a lens of radius ε over
it with its neighbour count. The goal is both moons with no noise, then a look
at k-means cutting straight across them. After predicting what happens to
Newfoundland's thinly spread stations (all noise), the player runs DBSCAN on a
map of 1,189 Canadian weather stations with real distance over the Earth
(haversine, ε in km), reads the k-distance plot, tries other radii, and
switches to HDBSCAN's answer, which handles the dense south and the sparse
north in one run. DBSCAN runs in the browser and gives exactly scikit-learn's
labels.

## Level 15: The Taste Mixing Desk

Content-based recommendation as a mixing desk with one fader per genre. The
player plays the lesson's listener's five rated movies into the desk: each
pushes its genres up or pulls them down by how far its rating sits from the
listener's 4.0 average (after first predicting that Animation lands exactly at
zero, where Toy Story and Akira cancel). Turning the centring off shows why it
matters; rarity pots raise rare genres by their IDF weight. After predicting
the first pick, the desk scores all 34,208 MovieLens movies by cosine
similarity in the browser and shows the lesson's exact top 20, sixteen of them
tied on the same genres and ordered by popularity. Last, the player rates
their own movies and hears their own mix.

## Level 16: Taste Twins

Collaborative filtering with a match meter. On a card table, the listener's
five ratings stand as columns next to a real MovieLens stranger's, with a dial
showing their similarity. Over three rounds the player picks the stranger
whose taste matches best: the closest twin rates everything lower but in the
same order (Pearson ignores the scale), and a perfect +1 from only three shared
movies loses to a 0.83 from five once similarity is weighted by evidence. A
histogram of all 3,384 comparable users shows the artefact spikes; the browser
picks the same 50 neighbours as the lesson. After predicting how many of level
15's recommendations reappear (none), the player sees the lesson's top 10 and
who rated each, then slides away the listener's ratings to reach the cold
start: with fewer than three, nobody can be compared.

The plan for all sixteen levels is in [docs/game-design.md](docs/game-design.md).

Every level has three depths, chosen on the map or in Settings: **Explore**
(no formulas), **Learn** (math one click away) and **Master** (math open, plus
the course's scikit-learn code and numbers).

## Running it

```bash
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`. There is no backend:
progress is saved in the browser.

## How it is built

| Part | Tool |
|---|---|
| App | Vite, React, TypeScript |
| Machines (isometric figures) | The [Anatomy](https://github.com/wheresryan22/anatomy) kit, copied into `src/iso` (MIT) |
| 3D scenes | three.js with React Three Fiber |
| Math | KaTeX |
| Progress | Zustand, saved to localStorage |

```
src/
├── iso/              Anatomy kit: camera, solids, lathe parts, styles
├── levels/lNN/       One folder per level: model.ts (data and the
│                     algorithm), the machine's drawing, LevelNN.tsx (the
│                     game flow) and content.ts (all of its text)
├── machines/         The pegboard shared by the regression levels
├── pages/MapPage.tsx The world map
├── content/levels.ts Worlds and levels
├── store/            Saved stars and theme
└── data/             Datasets prepared by scripts/
```

All of a level's text lives in its `content.ts`, so translating a level is a
content change.

### Data

Every dataset in `src/data/` is built from the course's own files by a script
in `scripts/`, which also prints the numbers the lesson reports so they can be
checked. `L` is the path to the course's `lessons/` folder.

| Levels | Script | Input |
|---|---|---|
| 01, 03 | `prepare_fuel.py` | `L/01-simple-linear-regression/data/FuelConsumption.csv` |
| 02 | `prepare_plate.py` | `L/02-multiple-linear-regression/data/FuelConsumption.csv` |
| 04 | `prepare_gdp.py` | `L/04-non-linear-regression/data/china_gdp.csv` |
| 05 | `prepare_customers.py` | `L/05-k-nearest-neighbours/data/teleCust1000t.csv` |
| 06 | `prepare_drugs.py` | `L/06-decision-trees/data/drug200.csv` |
| 07 | `prepare_churn.py` | `L/07-logistic-regression/data/ChurnData.csv` |
| 08 | `prepare_twins.py` | none: the lesson's points are generated |
| 09 | `prepare_forest.py` | `L/09-random-forest/data/breast_cancer.csv` |
| 10 | `prepare_boost.py` | `L/10-xgboost/data/california_housing.csv` |
| 11 | `prepare_svm.py` | `L/11-support-vector-machines/data/cell_samples.csv` |
| 12 | `prepare_kmeans.py` | `L/12-k-means-clustering/data/Cust_Segmentation.csv` |
| 13 | `prepare_hier.py` | `L/13-hierarchical-clustering/data/cars_clus.csv` |
| 14 | `prepare_dbscan.py` | `L/14-dbscan/data/weather-stations20140101-20141231.csv` |
| 15, 16 | `prepare_movies.py`, then `prepare_cf.py` | `L/15-content-based-recommender/data` (the folder) |

```bash
python scripts/prepare_fuel.py path/to/Machine_Learning/lessons/01-simple-linear-regression/data/FuelConsumption.csv
```

Where a level runs the algorithm itself in the browser (boosting in 10, the
clustering in 12–14, both recommenders), it was checked against scikit-learn
or SciPy; any difference is stated on the level's last screen.

### The Anatomy skill

`.claude/skills/anatomy` holds the Anatomy skill, so Claude Code sessions in
this repository can use it to design new machines. Its examples are not
copied; see `.claude/skills/anatomy/UPSTREAM.md`.

## Publishing

`.github/workflows/deploy.yml` lints, builds and publishes the site to
GitHub Pages on every push to `main`. Turn it on once in the repository's
**Settings → Pages → Source: GitHub Actions**.
