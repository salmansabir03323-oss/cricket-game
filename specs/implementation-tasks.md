# Implementation Tasks (Roadmap)

## Phase A - Foundation
- [ ] A1. Scaffold Vite + TypeScript project (`package.json`, `tsconfig`, `vite.config`, `index.html`).
- [ ] A2. Create base folder structure (`src/core`, `src/ui`, `src/game`, `src/styles`, `tests`).
- [ ] A3. Add global styles, theme variables, layout shell, screen container.
- [ ] A4. Implement app bootstrap and screen manager.

## Phase B - Core Data & Rules
- [ ] B1. Define types/constants.
- [ ] B2. Implement RNG utility (seeded).
- [ ] B3. Create teams/players data (6 teams).
- [ ] B4. Implement scoring module (apply outcome, overs, RR, innings/match end).
- [ ] B5. Implement rules/outcome resolver (batting/bowling inputs -> outcome).
- [ ] B6. Implement match engine state machine.
- [ ] B7. Implement tournament logic + simulation.
- [ ] B8. Write unit tests for scoring/rules/tournament; pass.

## Phase C - UI Screens
- [ ] C1. Main menu screen with working navigation.
- [ ] C2. Match setup screen (teams, overs, difficulty, mode).
- [ ] C3. Toss screen (coin flip, bat/bowl choice).
- [ ] C4. Settings screen (sound/music/graphics/animation/difficulty) + persistence.
- [ ] C5. How To Play screen.
- [ ] C6. Tournament bracket screen.
- [ ] C7. Practice setup screen.
- [ ] C8. Match result screen.

## Phase D - Match Scene & Gameplay
- [ ] D1. Canvas renderer (stadium, pitch, players, ball, fielders).
- [ ] D2. HUD (scoreboard, batsmen, bowler, over balls, commentary).
- [ ] D3. Batting controls + timing bar + input wiring.
- [ ] D4. Bowling controls + aim/accuracy meter + input wiring.
- [ ] D5. Animation system for delivery, hit, wicket, boundary.
- [ ] D6. Integrate engine with renderer/UI (full delivery loop).
- [ ] D7. AI batting and AI bowling.
- [ ] D8. Pause menu (resume/restart/settings/main menu).

## Phase E - Modes
- [ ] E1. Quick Match end-to-end.
- [ ] E2. Play Match (from menu) end-to-end.
- [ ] E3. Tournament mode (play player matches, sim others, bracket progression).
- [ ] E4. Practice mode (batting/bowling, free play, exit).

## Phase F - Audio & Polish
- [ ] F1. Audio manager (WebAudio SFX) + mute toggles.
- [ ] F2. Visual feedback (popups, button states, transitions).
- [ ] F3. Responsive scaling and small-screen adjustments.
- [ ] F4. Save/load settings.

## Phase G - QA & Finalization
- [ ] G1. Run tests/typecheck/build.
- [ ] G2. Manual playtest per checklist; fix bugs.
- [ ] G3. Verify no console errors and no dead buttons.
- [ ] G4. Final spec compliance review.

## Spec Review Notes (Phase 3 resolution)
- No-ball rule (v1): +1 extra, not legal, NO wicket except run-out. Free-hit not fully simulated; message shown. (Simple, clear.)
- Fielding manual control: out of scope; automated/probabilistic.
- LBW simplified (line+miss+defend) to keep playable/fair.
- 3 runs rare but supported.
- Tournament 4 teams, knockout (fits small roster, fully playable).
- Audio uses WebAudio-generated SFX to avoid missing asset files.
- AI "simulated" non-player tournament matches generate scoreline from ratings (no ball-by-ball sim).
- Same-team selection blocked in UI.
- Pause freezes engine tick/animation. 
- Default config: 5 overs, Medium, Quick Match. 

## Acceptance Criteria (global)
- All menu buttons functional.
- Full match playable start to finish with correct result.
- Both batting and bowling interactive.
- Score/rules correct for core cases.
- Settings persist.
- Build/test/typecheck pass.