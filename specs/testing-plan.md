# Testing Plan

## 1. Automated Tests (Vitest, core logic)

### 1.1 Scoring (`scoring.test.ts`)
- Adds runs correctly for 0/1/2/3/4/6.
- Wide/no-ball: adds extra, does not increment legal ball, increments team total.
- Legal ball increments ball count; 6 legal balls completes over.
- Strike rotates on odd runs.
- Strike rotates at over end.
- Wicket increments wickets and advances next batsman.
- Innings completes at 10 wickets.
- Innings completes at overs limit.
- 2nd innings completes when target reached.
- Required run rate / current run rate correct (zero-ball safe).
- Target = first innings runs + 1.

### 1.2 Rules (`rules.test.ts`)
- Perfect timing + DRIVE produces contact outcome (not miss).
- Miss timing yields dot or wicket (no boundary).
- LOFT/POWER mistimed can produce caught.
- YORKER + miss increases bowled chance (statistical/seeded).
- Wide/no-ball only on poor accuracy.
- No-ball/wide marked not legal.
- Difficulty modifies outcome distribution (seeded determinism).

### 1.3 Tournament (`tournament.test.ts`)
- Bracket advances winner to final.
- Simulation produces valid score (>=0, wickets 0-10, overs <= limit).
- Champion set after final.

### 1.4 Engine (`matchEngine.test.ts` - if time)
- Full over progresses phases.
- Match completes and produces result.

## 2. Manual Test Checklist (must pass)

### 2.1 Menus & Navigation
- [ ] Main menu shows all 6 buttons.
- [ ] Each button opens correct screen.
- [ ] Back buttons return correctly.
- [ ] No dead clicks.

### 2.2 Setup & Toss
- [ ] Can select both teams; cannot start with same team.
- [ ] Overs/difficulty selectable.
- [ ] Toss flip works; winner can choose bat/bowl; AI choice displayed.
- [ ] Start match loads match screen.

### 2.3 Batting Gameplay
- [ ] All 6 batting controls respond.
- [ ] Timing affects outcome (observe over multiple balls).
- [ ] Runs 0/1/2/3/4/6 occur.
- [ ] Wickets occur.
- [ ] Ball animates and outcome text shown.
- [ ] Scoreboard updates.

### 2.4 Bowling Gameplay
- [ ] All 6 delivery buttons work.
- [ ] Aim selection works.
- [ ] Accuracy meter works; BOWL delivers.
- [ ] AI bats and outcomes vary.
- [ ] Wides/no-balls possible.

### 2.5 Scoreboard/Rules
- [ ] Runs, wickets, overs update correctly.
- [ ] Over completes at 6 legal balls; strike rotates.
- [ ] Extras handled correctly.
- [ ] Innings ends correctly; 2nd innings target shown.
- [ ] RRR shown in 2nd innings.
- [ ] Match ends with correct winner.

### 2.6 Modes
- [ ] Quick Match completes end-to-end.
- [ ] Tournament bracket works; player plays own matches; final produces champion.
- [ ] Practice batting works and can exit.
- [ ] Practice bowling works and can exit.

### 2.7 Pause/Settings
- [ ] Pause stops gameplay; resume continues.
- [ ] Restart resets match.
- [ ] Main Menu exits.
- [ ] Settings save and persist after reload.
- [ ] Mute/sound toggles work.

### 2.8 Result
- [ ] Correct winner and scores.
- [ ] Play Again and Main Menu work.

### 2.9 Quality
- [ ] No console errors in normal flow.
- [ ] `npm run typecheck` passes.
- [ ] `npm run test` passes.
- [ ] `npm run build` succeeds.
- [ ] Responsive at 1280x720 and 1024x600.

## 3. Bug-Fix Rule
- Any failing manual item blocks completion; fix before moving on.
- Core logic bugs get a regression test when feasible.
