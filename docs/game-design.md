# Game design

How every lesson of [Machine_Learning](https://github.com/Mahdi-rasooli/Machine_Learning)
becomes a level, and the rules that keep the games teaching rather than
decorating.

---

## The rule that decides every level

**The game mechanic is the concept.** If you could swap the game for a quiz
and lose nothing, the game was decoration. Educational research calls this
*intrinsic integration* (Habgood & Ainsworth, 2011): learners who play a game
whose core action *is* the thing being learned learn more, and choose to play
longer, than learners given the same content with a game wrapped around it.

The Anatomy skill (`.claude/skills/anatomy`) says the same thing about
pictures: *the object is the explanation*. Don't draw boxes and arrows. Invent
a real machine whose working *is* the idea. Put the two together and every
level gets:

- **a machine** the player recognises, built as a detailed isometric object,
  whose physics is mathematically the same as the algorithm;
- **a game** that is the player operating that machine against a goal that is
  the algorithm's own objective.

The first level shows the pattern. A rod hangs from real pegs (real cars) on
vertical springs. A spring stores energy ½·k·x², so the total energy in the
springs *is* the squared error, and the rod comes to rest exactly on the
least-squares line. The player isn't told what least squares means. They
feel the springs pull, watch the energy gauge, and then watch the machine
find the answer on its own.

## How every level runs

| Step | What the player does | Why |
|---|---|---|
| 1. The question | Meets the real data and the real question in two sentences | Context before technique |
| 2. You try | Solves it by hand on the machine, with a live gauge of the true metric | *Productive failure*: struggling first makes the explanation land |
| 3. Predict | Commits to a guess before the machine runs ("Where will the rod stop?") | Predict → observe → explain beats watching |
| 4. The machine tries | Lets go; the algorithm runs as the machine's own motion | Seeing the algorithm as a process, not a formula |
| 5. The test | Hidden data the model never saw arrives; was the answer any good? | Held-out evaluation, the heart of every lesson |
| 6. Break it | A boss round that sets up exactly the failure the lesson describes | Every lesson in the course ends with where its model fails |
| 7. Takeaway | Three lines, plus the math for anyone who opens it | Consolidation; the math is there, never forced |

**Stars measure understanding, not speed.** One star for finishing, two for
getting close to the machine's own answer, three for the test or boss round.
Nothing is lost by experimenting: there are no lives and no timers.

## Where 3D earns its place

3D is used only where depth *is* the idea, never as decoration (the same rule
as Anatomy's 3D mode):

- **Cost landscapes** (levels 01, 07): a learning algorithm is a ball rolling
  downhill, and you can only see a hill in 3D.
- **Two features at once** (level 02): a plane through a cloud of points only
  makes sense when you can orbit it.
- **The kernel trick** (level 11): points that no line can split on a flat
  table are lifted onto a bowl, where a flat sheet splits them. That is the
  whole idea, and it is a 3D movement.
- **Clusters in three features** (level 12, optional).

The machines are drawn with the Anatomy kit (crisp isometric SVG). The free-orbit
data scenes use React Three Fiber, because orbiting a surface of data is not
what Anatomy's beta turning mode is designed for.

## The levels

Lesson numbers follow the course. Each row gives the machine, the game, what
it teaches, and the misconception it is designed to break.

### World 1: Regression Valley (predicting a number)

| # | Machine | Game | Teaches | Misconception it breaks |
|---|---|---|---|---|
| 01 | **Spring board**: cars as pegs on a pegboard, a rod held on vertical springs | Beat the springs: set the rod by hand for the lowest spring energy, then let go and watch it settle; test cars arrive; drag one peg into an outlier | Squared error, least squares, held-out testing, outlier sensitivity. **3D:** the cost bowl J(w, b) beside the board, with your rod as a ball on it | "The best line goes through the most points" |
| 02 | **Spring plate (3D)**: the same idea with two features; a plate on springs over a field of pegs | Tilt the plate with two knobs; residuals hidden from one viewing angle appear when you orbit | Several features at once; a plane, not a line | "One feature tells the whole story" |
| 03 | **Flexible strip** with a joint count dial (the degree) | The overfit trap: bend the strip through the training pegs, then bet on a degree before the test pegs drop in | Overfitting, bias and variance, why the test set exists | "Lower training error always means a better model" |
| 04 | **Template cams**: interchangeable shape cartridges (line, exponential, S-curve) for China's GDP | Choose a cartridge, then tune two knobs; the wrong shape never fits however well you tune | Choosing the model family before fitting it | "Any model fits any data if you tune it enough" |

### World 2: Classification Cliffs (predicting a category)

| # | Machine | Game | Teaches | Misconception it breaks |
|---|---|---|---|---|
| 05 | **Neighbourhood board**: a new customer drops in and strings reach out to the k nearest houses, which vote with flags | Pick k to classify new customers; a stretch lever rescales one axis and the "nearest" neighbours change | k as a trade-off; why features must be scaled | "Distance is distance, whatever the units" |
| 06 | **Sorting machine**: patients roll down a chute through gates, each gate a yes/no question, into bins | Choose each gate's question to make the bins pure; a purity gauge on every bin | Splits, entropy and information gain, greedy tree building | "A deeper tree is always better" (a test batch answers it) |
| 07 | **Probability gauge and descent hill (3D)**: a churn meter with a threshold dial, and a ball on the log-loss landscape | Set the learning rate and reach the valley within a step budget (too big bounces out); then set the threshold to save the most customers on a budget | Sigmoid, log-loss, gradient descent, thresholds and their costs | "0.5 is always the right threshold" |
| 08 | **Twin machines**: one linear, one logistic, fed the same yes/no pegs | Boss round: drag one extreme customer far out and watch the linear machine's 0.5 crossing slide away while the logistic one holds | Why classification needs its own model | "Linear regression on 0/1 labels is fine" |
| 11 | **Road builder**: lay a road with two kerbs between two kinds of cells; **kernel lift (3D)** | Build the widest road; posts light up on the cells that touch the kerbs; then lift an inseparable table onto a bowl and slice it with a flat sheet | Margin, support vectors, the kernel trick | "If no straight line separates them, a straight method can't help" |

### World 3: Ensemble Forest (many models together)

| # | Machine | Game | Teaches | Misconception it breaks |
|---|---|---|---|---|
| 09 | **Jury of trees**: a grove of small trees, each trained on its own bag of patients, voting with lamps | Plant trees one at a time and watch accuracy climb past the best single tree; turn off the randomness and watch the jury agree with itself and stop improving | Bagging, feature randomness, why diversity wins | "Averaging copies of one good model helps" |
| 10 | **Sculptor's relay**: each small tree chisels away part of the remaining error from a block | Carve toward the target house prices with a limited number of strokes; learning rate is the chisel size; too many strokes carves the test statue wrong | Boosting, residuals, learning rate, early stopping | "More rounds is always better" |

### World 4: Cluster Archipelago (no answers given)

| # | Machine | Game | Teaches | Misconception it breaks |
|---|---|---|---|---|
| 12 | **Magnet table**: k magnetic pucks over a table of customers like iron filings | Drop the pucks; each step customers snap to the nearest puck, pucks move to their centre; bad starting spots get stuck (unlike level 01's single valley); then choose k at the elbow | Assignment and update steps, local optima, choosing k | "The algorithm always finds the best grouping" |
| 13 | **Family-tree builder**: bubbles that merge into a growing dendrogram | Merge the closest pair by hand, then cut the finished tree with a saw at the height that fits the question | Agglomerative merging, linkage, cutting a dendrogram | "There is one right number of clusters" |
| 14 | **Crowd detector**: a dial for ε (the radius) and a counter for min_samples; points light as core, border or noise | Catch the two moons that k-means splits wrongly; finish on the real map of 1,189 Canadian weather stations | Density, noise as an honest answer, clusters of any shape | "Every point must belong to a cluster" |

### World 5: Recommender Station

| # | Machine | Game | Teaches | Misconception it breaks |
|---|---|---|---|---|
| 15 | **Taste mixing desk**: a genre slider for each genre, set by the movies you rate | Rate five movies and watch your profile build; predict what the desk will recommend before it does | Profile vectors, dot products, content-based filtering | "The machine understands movies" |
| 16 | **Taste twins**: strangers' rating cards slide in, a match meter compares them to yours | Find your taste twins from ratings alone; the two recommenders' top-10 lists share no movies, as in the course project | Similarity, collaborative filtering, cold start | "Recommendations need to know what a movie is about" |

## Audience: every age, three depths

The site is for anyone curious, from a ten-year-old to a retired engineer to
a data scientist checking their intuition. Rather than write for one age, every
level is written in plain language first and offers three depths, chosen on
the map and changeable any time in Settings:

| Depth | Who it suits | What changes |
|---|---|---|
| **Explore** | Children, and anyone new to the subject | Machines and story only; every math panel is hidden |
| **Learn** (default) | Most people | Plain language first; "Show the math" is one click away on every step |
| **Master** | Students and professionals | Math panels open by default, plus "In code" panels with the course's real scikit-learn code and its exact numbers |

The game itself is the same at every depth, so a parent and a child can play
the same level side by side. Other choices that keep it open to everyone:

- **Plain words, no talking down.** No baby talk, no jargon without the
  machine that explains it.
- **Larger text** in Settings, for older eyes and small screens.
- **Keyboard play** on every machine, and still frames under reduced motion.
- **No timers, no lives.** Nothing punishes slow or careful players.

## Language

English first. Layout uses CSS logical properties (`margin-inline`,
`inset-inline`) and all of a level's text lives in one `content.ts`, so a
Persian (right-to-left) translation is a content job, not a rewrite.

## As built

All sixteen levels are playable. Where the build differs from the plan above:

- **Every level checks its numbers** against the lesson's scikit-learn or SciPy
  results; the data scripts in `scripts/` print them.
- **Algorithms run in the browser** where the data allows it: boosting on
  location (10), k-means (12), agglomerative clustering (13), DBSCAN (14), the
  content-based scores over all 34,208 movies (15) and the user similarities
  (16). Level 10's trees and level 14's HDBSCAN differ slightly from the
  lesson's; each level says so on its last screen.
- **Level 12's trap** is won with a magnet that pulls no filings: on the
  lesson's tidy blobs, plain k-means escapes almost every other bad start (one
  in 1,500 random starts gets stuck, offered as "Show me one").
- **Level 13's table** is drawn from higher overhead than the others, so that
  distances on screen match the distances the merges use.
- **Level 16's recommendations** are the lesson's own result: the neighbours'
  full histories run to hundreds of thousands of ratings, too many to ship.
  The similarities and the choice of the 50 neighbours are computed live.
