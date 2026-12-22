# Game Design & Progression

The ideas behind why a game is worth playing and keeps changing over time: loops, challenge, rewards, balance and testing. Values marked `[n]` come from the numbered reference; all other numbers are tunable starting points.

## Core Loop
> The small cycle of action and reward that the player repeats all game.

A core loop is the thing you do over and over: fight, collect loot, upgrade, fight something tougher. If it is not enjoyable on its own, levels and story will struggle to save it. Longer loops wrap around it, such as finishing a quest or unlocking a region, and give the short loop a purpose.

```mermaid
flowchart TD
  A[Act: fight] --> R[Reward: loot]
  R --> U[Upgrade gear]
  U --> C[New, harder challenge]
  C --> A
```

**Agent Spec:** define `verb → feedback → reward → spend → new challenge` as data · rough periods: moment loop `5-30 s`, session loop `5-30 min`, long-term loop days · feedback within `100 ms` of the action · each pass should change something (gear, info, space) · build and test this loop first ([Prototyping](#prototyping)) · avoid: rewards with nothing to spend them on; meta systems hiding a dull action.

## MDA Framework
> A lens linking rules (Mechanics), behaviour in play (Dynamics) and player feelings (Aesthetics).

Mechanics are the rules and data. Dynamics are what happens when players use them. Aesthetics are the emotional responses, such as challenge, fellowship or discovery [1]. Designers build mechanics; players feel aesthetics first. In card games, betting rules can lead to bluffing [1]. It is a thinking tool, not a formula: its list of feelings is openly incomplete [1].

```mermaid
flowchart TD
  M["Mechanics: rules"] --> D["Dynamics: behaviour"]
  D --> A["Aesthetics: feelings"]
  A -.->|player sees first| D
  D -.->|then| M
```

**Agent Spec:** start from `1-3` target aesthetics: sensation, fantasy, narrative, challenge, fellowship, discovery, expression, submission, or your own [1] · list dynamics that would produce each · pick the fewest mechanics that create those dynamics · verify in playtests, since dynamics cannot be read off the rules alone · tune one mechanic at a time · avoid: treating the list as complete or as player categories.

## Meaningful Choice
> A decision matters when options trade off and the best one depends on the situation.

If one sword is better in every way, picking it is not really a decision. Choices become interesting when each option costs something, suits different situations or play styles, and has effects that last. Players also need enough information to judge, and a visible response from the game. Game designer Sid Meier notes that if players always take the same option, it is probably not an interesting one [2].

![Left: a new sword beats the old one in both power and speed, so there is no choice. Right: a hammer is powerful but slow and a dagger is fast but weak, so the best pick depends on the enemy.](../assets/12-game-design-progression/meaningful-choice.svg)

**Agent Spec:** check dominance: reject option A if some B is `≥` A on every stat and `>` on one, at equal cost · log pick rates; investigate any option `>70%` or `<10%` of a 3-way choice · risk: `EV = Σ p_i*value_i`, give risky options higher EV or a unique effect · show consequences before commit · avoid: random or uninformed picks posing as strategy.

## Flow Channel
> Keep challenge close to skill, between boredom and anxiety.

Flow is the absorbed state where you lose track of time. In this model, a task far above your skill causes anxiety and one far below causes boredom. Between them is a tolerant zone rather than a thin line, and it differs between players [3]. Treat it as a useful guide: it does not explain every reason people play, including relaxing or social games.

![A chart of challenge against player skill. Above a broad diagonal zone is anxiety, below it is boredom, and a good path weaves up through the zone, sometimes harder and sometimes easier.](../assets/12-game-design-progression/flow-channel.svg)

**Agent Spec:** raise challenge as skill grows, with relief beats · proxies: deaths per section, retries, time-to-clear, quit points · e.g. flag if `deaths > 5` on one obstacle, or zero damage for `>3 min` · offer player-chosen difficulty and optional hard routes [3] · avoid: one curve for all; pushing difficulty up every time the player succeeds · pair with: [Difficulty Curves](#difficulty-curves).

## Difficulty Curves
> Plan how hard the game gets over time, with peaks followed by breathers.

A difficulty curve is the shape of challenge across a game. A good starting shape is a rising sawtooth: each section climbs, ends in a test, then eases while introducing something new. The player's skill is rising too, so content that stays numerically the same feels easier later. Designers judge the gap between the two, then check it in playtests.

![Difficulty drawn as a rising sawtooth over four levels, each peak higher than the last and followed by an easier stretch, crossing a steadily rising dashed line for player skill.](../assets/12-game-design-progression/difficulty-curves.svg)

**Agent Spec:** per section: `base += step`, ramp up, peak at the end, drop to `~70%` of peak · change one variable at a time: enemy count, speed, damage, reaction window, new mechanic · store curves as data ([Data-Driven Design](10-architecture-networking.md#data-driven-design)) · checkpoint before peaks · avoid: scaling only health (longer, not harder); spikes at new mechanics · pair with: [Pacing Curves](11-level-world-design.md#pacing-curves).

## Dynamic Difficulty
> The game watches how you are doing and adjusts itself.

Dynamic difficulty adjustment (DDA) changes things such as enemy strength, supplies or timing based on performance. Resident Evil 4 used a hidden scale from 1 to 10, and Left 4 Dead's director varies pacing [4][5]. It can smooth frustration, but players who notice may resent it or deliberately play badly to exploit it [4].

```mermaid
stateDiagram-v2
  Measure --> Struggling: many deaths
  Measure --> Cruising: no damage
  Struggling --> Ease: add supplies
  Cruising --> Push: add pressure
  Ease --> Measure
  Push --> Measure
```

**Agent Spec:** `score` from a rolling window (deaths, damage, accuracy, time) · `difficulty = clamp(difficulty + k*(score - target), min, max)`, `k` small · evaluate at checkpoints or encounter starts, step `≤10%` · prefer supplies and spawn pacing over visible stat changes · disable in competitive modes · tell players, or offer off · pair with: [Difficulty and Assist Options](13-accessibility-comfort.md#difficulty-and-assist-options).

## Feedback Loops
> Outcomes that feed back into the game, either widening or closing a gap.

In a positive feedback loop, success brings more power, which brings more success. Monopoly is the classic case: the rich collect more rent and pull away [1][6]. A negative loop pushes back, like extra help for whoever is behind. "Positive" and "negative" describe direction, not good and bad: snowballing can end matches decisively, while too much catch-up makes early play feel pointless.

![Two simulations. With positive feedback the leader's score curves away from the rival. With negative feedback a rival who starts far behind closes the gap until both rise together.](../assets/12-game-design-progression/feedback-loops.svg)

**Agent Spec:** positive: `income = f(current_advantage)`, f increasing · negative: `bonus_trailing = k*(leader - self)` with cap · tune `k: 0.05-0.25` per turn · list every loop as `state → effect → state` and mark its sign · simulate `1000+` matches; track how often the early leader wins · avoid: unbounded compounding; hidden rubber banding that makes skill irrelevant.

## Economy Sources and Sinks
> Track where resources enter the game and where they leave it.

A source creates money or materials (quest rewards, drops). A sink destroys them (repairs, shop purchases, consumables). If sources far outpace sinks, players hoard, prices stop mattering and rewards feel empty. Sources can be one-off, steady, earned by grinding, reinvested or random; sinks can be fixed, repeatable or rising in price [7].

![A wallet filled by sources such as quests and drops and drained by sinks such as repairs and shops. A chart shows money growing without limit with no sinks, and levelling off with sinks.](../assets/12-game-design-progression/economy-sources-and-sinks.svg)

**Agent Spec:** ledger every transaction `{resource, amount, source|sink id}` · per hour: `net = Σsources - Σsinks`, plot median and p90 balance · source types: capped, trickle, grind, investment, random; sinks: fixed, repeatable, exponential, competitive [7] · price in minutes of play · simulate before launch · avoid: unbounded compounding sources; punishing mandatory sinks.

## XP Curves
> A formula for how much experience each new level costs.

Experience points (XP) measure progress toward the next level. Costs usually rise so early levels come quickly and later ones take longer. A linear curve rises steadily, a polynomial one (such as level squared) bends upward, and an exponential one multiplies. RuneScape's formula is exponential [8], with each step about 10% bigger than the last. The curve only makes sense next to how fast XP is earned.

![XP needed for the next level over 60 levels: a linear line, a squared curve, and RuneScape's exponential curve, which stays lowest for a long time and ends far above the others.](../assets/12-game-design-progression/xp-curves.svg)

**Agent Spec:** step cost: `linear a*L`, `poly a*L^k (k 1.5-3)`, `geometric a*r^L (r 1.05-1.15)` · RuneScape total: `floor(1/4 * Σ_{l=1}^{L-1} floor(l + 300*2^(l/7)))` [8] · design from `time_to_level(L) = cost(L)/xp_per_min(L)` and tabulate it · store the table as data · use integers; check overflow at max level.

## Loot Tables
> A weighted list that decides what drops, with common things common and rare things rare.

Each entry gets a weight, a number saying how big its share is. The game rolls a random number up to the total and picks whichever entry it lands on. Weights need not add to 100. Rare odds surprise people: a 1% item has only about a 63% chance of showing up at least once in 100 drops, so some players wait far longer.

![A bar split into common 60, rare 30, epic 9 and gold 1, with a roll of 45 landing in common. Below, the chance of at least one gold rises with drops and reaches only 63% after 100.](../assets/12-game-design-progression/loot-tables.svg)

**Agent Spec:** `r = rand()*Σw`; walk entries, `r -= w_i`, return first with `r < 0` · `P_i = w_i/Σw` · at least one in n: `1-(1-p)^n` · nested tables for tiers; optional "nothing" entry · large tables: binary search on prefix sums · server rolls in online games · [seeded RNG](10-architecture-networking.md#seeded-randomness) for tests · avoid: negative or zero-total weights; modulo bias.

## Pity and Pseudo-Random Distribution
> Limit unlucky streaks while keeping drops and critical hits unpredictable.

True randomness produces long dry spells that feel broken. Pseudo-random distribution (PRD) starts with a low chance that grows after every failure and resets on success; Dota 2 uses it [9]. A pity system is a related but different promise: after a set number of failures, success is guaranteed. Either way, if you show players odds, make sure the shown numbers match what they get.

![For a 25 percent average, a flat chance most often succeeds on the first try but has a long tail. PRD clusters successes around tries 3 and 4 and never needs more than 12.](../assets/12-game-design-progression/pity-and-pseudo-random-distribution.svg)

**Agent Spec:** PRD: `p(n) = min(1, C*n)`, n = tries since last success [9]; `C ≈ 0.0847` gives 25% average [9] · computed C: 5% → 0.0038, 10% → 0.0148, 20% → 0.0557, 50% → 0.302 · C is not the shown rate · pity: `if fails >= N: force` (raises true average; publish it) · persist counters per player and pool · avoid: resetting counters on relog.

## Balance and Counters
> Make options worth picking, by matching power to cost or by giving each a weakness.

Balance does not mean everything is identical. Transitive balance uses a cost curve: stronger things cost more, so anything far above the line is a bargain that everyone takes [10]. Intransitive balance works like rock-paper-scissors, where each option beats one and loses to another [11]. If an opponent throws mostly rock, always throwing paper is the best answer [11].

![Left: rock beats scissors, scissors beats paper, paper beats rock. Right: units plotted by cost and power lie on a line, except one cheap unit far above it that is too strong.](../assets/12-game-design-progression/balance-and-counters.svg)

**Agent Spec:** cost curve: express costs and benefits in one unit, fit `benefit = f(cost)`, flag residual `>15%` [10] · counters: payoff matrix `M[a][b]` in `-1..1`; reject a row that dominates another [11] · track win rate by matchup and skill band; investigate outside `45-55%` · change `5-15%` per patch · avoid: balancing from one skill level or tiny samples.

## Emergent Gameplay
> Simple rules combine into situations nobody scripted.

Emergence happens when systems interact: fire spreads through grass, wind pushes it, water stops it, and a player invents a trap from all three. Card rules can likewise give rise to bluffing [1]. It creates surprise and replay value from little content, but also exploits and states the designer never imagined, so systems need testing together and sensible limits.

![Three snapshots of a grid simulation. A spark in grass spreads mostly downwind, is blocked by a river, and works around its end, leaving an ash shape nobody drew.](../assets/12-game-design-progression/emergent-gameplay.svg)

**Agent Spec:** give objects shared properties (`flammable`, `conductive`, `heavy`) and write rules on properties, not object pairs · double-buffer updates · cap chain depth and active effects per tick · rule order must be deterministic · fuzz with random bots to find softlocks and infinite loops · avoid: special-case exceptions that block reasonable player ideas.

## Prototyping
> Build the cheapest thing that can answer one design question.

A prototype is a quick, throwaway version made to learn something: is this jump fun, is this card rule confusing? Paper cards, grey boxes and hard-coded numbers are all fine. The aim is to find bad ideas while they are cheap. A vertical slice is different: a small finished-quality sample that shows what the full game will feel like.

```mermaid
flowchart TD
  Q[One question] --> B[Build cheaply]
  B --> T[Play and watch]
  T --> D{Answer?}
  D -->|Unclear| B
  D -->|No| X[Drop or change idea]
  D -->|Yes| K[Keep, rebuild properly]
```

**Agent Spec:** write `question`, `success_criterion`, `timebox: hours-days` before coding · hard-code content, expose tuning values as live variables · placeholder art and sound · no save, menus or netcode unless they are the question · pair with: [Greyboxing](11-level-world-design.md#greyboxing) · avoid: shipping prototype code unreviewed; polishing before the answer.

## Playtesting
> Watch real people play, say little, and fix what you see.

You know your game too well to see its problems. A playtest puts it in front of someone who does not, while you observe quietly without helping. About five people per round is a common starting point for finding usability problems; measuring rates needs many more, at least 20 [12]. Player "types" can help describe testers, but real people mix many motives [13].

![A side view of a level with a cross for every tester death. A few are scattered, but 17 cluster in the third gap, showing where the design needs fixing.](../assets/12-game-design-progression/playtesting.svg)

**Agent Spec:** `5` testers per qualitative round, `≥20` for quantitative claims [12] · script a task, no coaching · log `{time, position, event: death|quit|stuck}`; render heatmaps · note what they did before what they said · get consent for recording, minimise personal data · fix, then retest with new players · avoid: friends only; leading questions.

## Dark Patterns
> Designs that deliberately work against the player, and fairer ways to do the same job.

Researchers define dark game design patterns as ones used on purpose to cause negative experiences that go against players' interests and happen without their consent [14]. They group them as temporal (wasting or dictating time), monetary (tricking spending) and social (using friendships as pressure) [14]. Ordinary challenge and repetition are not automatically dark; intent, consent and the player's interest matter.

![Three pairs of dark and fair designs: crops that die unless you return in two hours versus crops that wait; gem prices hiding real cost versus prices shown in real money; required friend requests versus optional gifts.](../assets/12-game-design-progression/dark-patterns.svg)

**Agent Spec:** audit each timer, price, prompt · fair defaults: no loss for absence · show real-currency price and odds before purchase · no forced social asks · easy quit and cancel, same effort as joining · spending limits and child protections · check current law for loot boxes per market · avoid: fake scarcity, countdown pressure, currency bundles that leave unusable remainders.

## References
1. [Hunicke, LeBlanc, Zubek: MDA](https://users.cs.northwestern.edu/~hunicke/MDA.pdf)
2. [Game Developer: Sid Meier on interesting decisions](https://gamedeveloper.com/design/gdc-2012-sid-meier-on-how-to-see-games-as-sets-of-interesting-decisions)
3. [Jenova Chen: Flow in Games](https://www.jenovachen.com/flowingames/Flow_in_games_final.pdf)
4. [Wikipedia: Dynamic game difficulty balancing](https://en.wikipedia.org/wiki/Dynamic_game_difficulty_balancing)
5. [Michael Booth: The AI Systems of Left 4 Dead](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf)
6. [Joris Dormans: Machinations, a new way to design game mechanics](https://www.gamedeveloper.com/design/the-designer-s-notebook-machinations-a-new-way-to-design-game-mechanics)
7. [Lostgarden: Value chains](https://lostgarden.com/2021/12/12/value-chains/)
8. [Old School RuneScape Wiki: Experience](https://oldschool.runescape.wiki/w/Experience)
9. [Diplograph: Dota 2 pseudo-random distribution](https://diplograph.net/notes/games/randomness/dota-2-prd)
10. [Game Balance Concepts: Transitive mechanics and cost curves](https://gamebalanceconcepts.wordpress.com/2010/07/21/level-3-transitive-mechanics-and-cost-curves/)
11. [Game Balance Concepts: Intransitive mechanics](https://gamebalanceconcepts.wordpress.com/2010/09/01/level-9-intransitive-mechanics/)
12. [Nielsen Norman Group: How many test users](https://www.nngroup.com/articles/how-many-test-users/)
13. [The Level Design Book: Player persona](https://book.leveldesignbook.com/process/blockout/playtesting/persona)
14. [Zagal, Björk, Lewis: Dark patterns in the design of games](https://gup.ub.gu.se/file/101018)
