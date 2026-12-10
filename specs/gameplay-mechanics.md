# Gameplay Mechanics

## 1. Core Match Model
- Match has 2 innings (unless chase completed earlier).
- Each innings: max `oversLimit * 6` legal balls, max 10 wickets.
- State: `runs, wickets, ballsLegal, oversLimit, battingTeam, bowlingTeam, striker, nonStriker, currentBowler, overBalls[], target?`.

## 2. Delivery Lifecycle (state machine)
1. **IDLE** -> bowler ready.
2. **BOWLING_SETUP** (player bowling) or **BOWLING_AI** (AI bowling): delivery type/aim chosen.
3. **BALL_RUNNING**: ball travels (animation ~1.2s scaled).
4. **BATTING_WINDOW**: timing indicator active; player (or AI) selects shot.
5. **CONTACT_RESOLVE**: rules engine computes outcome.
6. **BALL_IN_PLAY**: ball travels to field/boundary; runs/wicket animated.
7. **DELIVERY_COMPLETE**: update score, rotate strike if needed, check innings/match end -> next delivery or end.

Player never loses control: during batting they pick shot+timing; during bowling they pick delivery+aim+accuracy.

## 3. Batting Mechanics

### 3.1 Controls
- Direction: `LEFT`, `RIGHT`. Neither pressed = `STRAIGHT`.
- Shot: `DEFEND`, `DRIVE`, `LOFTED SHOT`, `POWER SHOT`. (If none pressed, default DEFEND on contact/miss logic.)

### 3.2 Timing
- A timing bar moves across a zone during BALL_RUNNING. Player presses a shot button to commit.
- Zones: TOO_EARLY (-2), EARLY (-1), PERFECT (0), LATE (+1), TOO_LATE (-2), MISS (no press / way off).
- Timing score combined with shot vs delivery matchup.

### 3.3 Shot vs Delivery (base outcome table)
| Shot        | Good for               | Risk |
|-------------|------------------------|------|
| DEFEND      | survival, yorker/bouncer | low runs (0-1) |
| DRIVE       | fast/medium full       | catch if mistimed |
| LOFTED SHOT  | spin/medium            | catch risk high if mistimed |
| POWER SHOT   | medium/fast bad line   | high miss/wicket risk |

### 3.4 Outcome Resolution (rules engine)
Inputs: shotType, direction, timing, deliveryType, deliveryQuality (aim accuracy), difficulty, batsmanRating, bowlerRating, rng.

Algorithm (simplified, deterministic given inputs+rng):
- Compute `contact` probability from timing (PERFECT 95%, GOOD 80%, EARLY/LATE 55%, MISS 10%).
- Modify by difficulty (Easy +10% contact for player batting, Hard -10%).
- If no contact: DOT (ball missed but safe) 70% or BOWLED/CaughtBehind 30% depending on line (yorker/straight increases bowled).
- If contact: compute `power` from shotType (DEFEND 0.2, DRIVE 0.6, LOFT 0.8, POWER 1.0) * timing multiplier.
- Compute `elevation` (DEFEND low, LOFT/POWER high).
- Map to result:
  - power < 0.25 -> 0 run
  - 0.25-0.45 -> 1 (60%) or 0
  - 0.45-0.65 -> 2 (40%) / 1 / 4 gap (direction+aim mismatch gives 4)
  - 0.65-0.85 -> 4 (ground) or 2
  - >0.85 and elevation low -> 4; elevation high but safe -> 6 (small window); elevation high risky -> Caught OUT
- Catch check: if elevation high and timing not PERFECT, catch probability 35% (modified by difficulty).
- LBW: simplified - only on DEFEND miss against straight/yorker with good aim, 15% chance.
- Run-out: on 2/3 attempts, 8% chance (reduced on Easy).

All probabilities are tunable constants in one config file.

### 3.5 AI Batting (when player bowls)
- AI picks shot based on delivery type + difficulty.
- Easy: poor timing distribution. Hard: favors PERFECT/GOOD.
- Adds randomness so outcomes vary.

## 4. Bowling Mechanics

### 4.1 Controls
- Delivery type: FAST, MEDIUM, SPIN, YORKER, BOUNCER, SWING.
- Aim: LEFT / MIDDLE / RIGHT (3 lanes).
- Accuracy meter: oscillating cursor; player presses BOWL/confirm to stop. Closer to center = better accuracy.

### 4.2 Delivery Characteristics
| Type   | Speed | Wicket bias | Extra risk | Notes |
|--------|-------|-------------|------------|-------|
| FAST   | High  | Medium      | Low        | Hard to time |
| MEDIUM | Med   | Low         | Low        | Balanced |
| SPIN   | Low   | Medium      | Low        | Turn affects direction |
| YORKER | High  | High        | Medium     | Missed = bowled chance |
| BOUNCER| High  | Medium      | Medium     | Mistime = catch |
| SWING  | Med   | Medium      | Medium     | Line movement |

### 4.3 Accuracy
- PERFECT (center): intended line.
- GOOD: slight drift.
- POOR: wide/no-ball chance. Wide if aim far outside and POOR; No-ball small chance on overstep (random 5% when POOR).

### 4.4 AI Bowling (when player bats)
- AI selects delivery based on difficulty and situation (more yorkers at death on Hard).
- Easy: predictable medium/fast middle. Hard: varied, targets weaknesses.

## 5. Fielding (automated v1)
- No manual fielder control.
- Field placement abstracted by shot direction + power: determines if ball reaches boundary or is cut off.
- Catches resolved probabilistically on lofted mishits.
- Run-out resolved probabilistically on risky runs.

## 6. Scoring Rules Details
- Dot ball: 0 runs, legal delivery.
- Singles/2/3: rotate strike on odd runs.
- 4: boundary, ball reaches rope.
- 6: over boundary.
- Wide: +1 team extra, +1 to bowler conceded, ball not legal, batsmen do not rotate (except byes not modeled; simplified).
- No-ball: +1 extra, ball not legal, no dismissal except run-out. Free-hit indicator shown (next ball) but simplified to "no wicket except run-out".
- Wicket types supported: Bowled, Caught, LBW (simplified), Run Out. All increment bowler wickets except Run Out.
- Over end: 6 legal balls -> swap striker/non-striker, prompt/new bowler (auto-rotate from team bowlers).

## 7. Difficulty Modifiers
- Easy: player batting contact +10%, player bowling accuracy forgiveness +10%, AI timing worse.
- Medium: baseline.
- Hard: player batting contact -10%, AI timing better, AI bowling more varied, catch chance +10%.

## 8. Practice Mode
- Batting practice: AI bowls continuously; no wicket ends session (wicket counted but batter resets); track balls/runs/4s/6s.
- Bowling practice: AI bats continuously; track balls/wickets/runs conceded.
- Exit button returns to menu.

## 9. Tournament Mode
- 4 teams: player picks one. Bracket: SF1 (Team A vs B), SF2 (C vs D), Final.
- Player-involved matches are played. Non-player matches simulated (generate plausible score using team ratings + RNG).
- Show bracket screen between matches.
- Winner advances; champion shown.
