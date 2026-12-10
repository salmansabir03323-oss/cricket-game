# Technical Design

## 1. Core Types (summary)

```ts
type TeamId = string;
type PlayerRole = 'batsman' | 'bowler' | 'allrounder';
type Difficulty = 'easy' | 'medium' | 'hard';
type MatchMode = 'quick' | 'tournament' | 'practice';
type ShotType = 'defend' | 'drive' | 'loft' | 'power';
type Direction = 'left' | 'straight' | 'right';
type DeliveryType = 'fast' | 'medium' | 'spin' | 'yorker' | 'bouncer' | 'swing';
type Aim = 'left' | 'middle' | 'right';
type Timing = 'too_early' | 'early' | 'perfect' | 'late' | 'too_late' | 'miss';

type WicketKind = 'bowled' | 'caught' | 'lbw' | 'runout' | null;

interface Player { id: string; name: string; batting: number; bowling: number; role: PlayerRole; }
interface Team { id: TeamId; name: string; shortName: string; color: string; secondary: string; emblem: string; players: Player[]; }

interface DeliveryOutcome {
  runs: number; // off bat/team for this ball
  extraType: 'none'|'wide'|'noball';
  extraRuns: number;
  wicket: WicketKind;
  wicketPlayerId?: string;
  isLegal: boolean;
  boundary: 4|6|null;
  commentary: string;
}

interface InningsState {
  battingTeamId: TeamId; bowlingTeamId: TeamId;
  runs: number; wickets: number; legalBalls: number; // 0-oversLimit*6
  oversLimit: number;
  strikerIndex: number; nonStrikerIndex: number; nextBatsmanIndex: number;
  bowlerIndex: number; overBalls: string[]; // '0','1','4','6','W','Wd','Nb'
  battingCard: BatterCard[]; bowlingCard: BowlerCard[];
  isComplete: boolean;
}

interface MatchState {
  config: MatchConfig;
  innings: [InningsState, InningsState|null];
  currentInnings: 0|1;
  phase: MatchPhase;
  target: number|null;
  result: MatchResult|null;
  rngSeed: number;
  pendingDelivery?: PendingDelivery;
}
```

## 2. Match Phases
`SETUP | TOSS | INNINGS_BREAK | AWAITING_BOWLING | BALL_RUNNING | AWAITING_BATTING | RESOLVING | DELIVERY_COMPLETE | PAUSED | MATCH_COMPLETE`

- Player bats: engine auto-generates AI bowling -> BALL_RUNNING -> AWAITING_BATTING (player picks shot within window) -> RESOLVING.
- Player bowls: AWAITING_BOWLING (player picks) -> BALL_RUNNING -> engine auto-picks AI batting -> RESOLVING.
- PAUSED can overlay AWAITING_* states; resume restores previous phase.

## 3. Rules Engine (`core/rules.ts`)
Pure function:
`resolveDelivery(input: ResolveInput): DeliveryOutcome`

Inputs include delivery, shot (or null for miss), timing, accuracy, ratings, difficulty, rng.
Returns outcome only; engine applies it to state.

Key constants (tunable):
```ts
CONTACT_BASE = { perfect:0.95, good:0.80, early:0.55, late:0.55, too_early:0.25, too_late:0.25, miss:0.10 }
WICKET_ON_MISS = 0.30
CATCH_ON_LOFT_MISTIME = 0.35
RUNOUT_ON_TWO = 0.08
```

## 4. Scoring (`core/scoring.ts`)
- `applyOutcome(state, outcome): state` (immutable update preferred).
- Handles: add runs/extras, increment balls only if legal, record wicket, over completion, strike rotation, innings end, target chase.
- `formatOvers(legalBalls): string` e.g. 8.4
- `currentRunRate`, `requiredRunRate`.
- `isInningsComplete`, `isMatchComplete`.

## 5. Match Engine (`core/matchEngine.ts`)
- Holds state, exposes methods:
  - `init(config, teams, rng)`
  - `setToss(winner, decision)`
  - `start()`
  - `submitBowling(choice)` / `submitBatting(choice)`
  - `confirmDelivery()` after animation
  - `pause()/resume()/restart()`
- Uses `rules.resolveDelivery` and `scoring.applyOutcome`.
- Emits events for UI.

## 6. AI
- `aiBowling(state, difficulty): BowlingChoice` - weighted random by situation.
- `aiBatting(state, delivery, difficulty): {shot, direction, timing}` - timing distribution by difficulty.

## 7. Tournament (`core/tournament.ts`)
- Structure: `{ teams: TeamId[4], semis: MatchResultSlot[2], final: MatchResultSlot, playerTeamId }`
- `simulateMatch(teamA, teamB, overs, rng): MatchResult` - produces realistic score from ratings.

## 8. Renderer (`game/renderer.ts`)
- Canvas 1280x720 logical size, CSS-scaled.
- Draw layers: sky/stadium -> field -> pitch -> creases/stumps -> fielders -> bowler -> batsman -> ball -> overlays.
- Entity positions interpolated based on animation phase (0..1).
- `render(state, anim, assets)` pure draw per frame.

## 9. Animations (`game/animations.ts`)
- Tracks `animPhase`, `animT`, ball path bezier points, batsman pose, popup text.
- Duration scaled by settings.animationSpeed and delivery speed.
- On outcome known, set ball trajectory target (boundary/field/wicket).

## 10. Audio (`game/audio.ts`)
- Use WebAudio oscillator/noise for minimal built-in SFX (no external files needed):
  - click: short blip
  - bat hit: noise burst + low thump
  - wicket: clack + descend
  - crowd: filtered noise swell
  - boundary: rising tone
- Optional: load real files from /public if added later.
- Respects sound/music/mute settings.

## 11. Settings Persistence
```ts
interface Settings { sound: boolean; music: boolean; graphics: 'low'|'medium'|'high'; animation: 'normal'|'slow'; difficulty: Difficulty; }
const KEY = 'cricket_pro_settings';
```

## 12. Input/Controls UI
- Batting panel: [LEFT][STRAIGHT? implied][RIGHT] row + [DEFEND][DRIVE][LOFT][POWER].
- During BALL_RUNNING show timing bar; pressing shot commits choice.
- Bowling panel: delivery type 6 buttons + aim 3 buttons + accuracy meter (auto-oscillates) + BOWL.
- Controls disabled when not in relevant phase.

## 13. Performance Notes
- No per-frame allocations in hot path (reuse objects where easy).
- Canvas redraw full frame (simple scene, cheap).
- Low graphics: skip trails/extra particles.

## 14. File Naming / Conventions
- camelCase files, PascalCase types, UPPER_SNAKE constants.
- Explicit return types on exported functions.
- No `any`.
