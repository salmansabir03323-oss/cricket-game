# Game Requirements

## 1. Functional Requirements

### 1.1 Main Menu
- FR-M1: Display title, stadium-themed background, and buttons: PLAY MATCH, QUICK MATCH, TOURNAMENT, PRACTICE MODE, SETTINGS, HOW TO PLAY.
- FR-M2: Each button navigates to its screen/mode. No disabled placeholder actions.
- FR-M3: Hover/press feedback on all buttons. Keyboard/touch activation supported.

### 1.2 Match Configuration (PLAY MATCH / QUICK MATCH entry)
- FR-C1: Select Team 1 and Team 2 (cannot be the same team).
- FR-C2: Select overs: 2, 5, 10, 20.
- FR-C3: Select difficulty: Easy, Medium, Hard.
- FR-C4: Toss: player chooses Heads/Tails; coin flips; winner chooses Bat or Bowl.
- FR-C5: "Start Match" button begins match with selected config.
- FR-C6: QUICK MATCH skips to config prefilled with defaults (5 overs, Medium) but still editable.

### 1.3 Batting (interactive)
- FR-B1: Controls shown during player's batting innings: LEFT, RIGHT, DEFEND, DRIVE, LOFTED SHOT, POWER SHOT.
- FR-B2: Player chooses shot direction (LEFT/RIGHT/STRAIGHT via LEFT+RIGHT neutral default = straight) and shot type before/during delivery window.
- FR-B3: Timing window determines contact quality: Perfect / Good / Early / Late / Miss.
- FR-B4: Outcomes: dot, 1,2,3,4,6, wicket (bowled/caught/LBW/run-out chance), or extra-affected ball.
- FR-B5: Shot selection + timing + bowler delivery + difficulty determine outcome via deterministic-with-variance rules (seeded RNG for fairness/repeatability in debug).
- FR-B6: Ball animates from bowler to pitch to batsman to field/boundary; outcome label shown ("FOUR!", "OUT! Bowled", etc.).

### 1.4 Bowling (interactive)
- FR-W1: Controls shown during player's bowling innings: FAST BALL, MEDIUM BALL, SPIN BALL, YORKER, BOUNCER, SWING.
- FR-W2: Player selects delivery type and aim (Left / Middle / Right) and a power/accuracy meter (timed click/press to stop).
- FR-W3: Delivery type affects speed, bounce, and wicket chance.
- FR-W4: AI batsman reacts based on difficulty and delivery; outcome resolved by rules engine.
- FR-W5: Wides/no-balls possible based on poor accuracy (and rare on Easy for player).
- FR-W6: Ball delivery animated.

### 1.5 Scoring & Rules
- FR-R1: 6 legal balls per over; wides/no-balls do not count as legal balls and add 1 extra run.
- FR-R2: No-ball gives +1 run (and a free-hit style simplified: no wicket except run-out; v1 note shown) — OR simplified: no-ball = +1, ball not counted, no dismissal except run-out. (See mechanics spec for final.)
- FR-R3: Strike rotates on odd runs and at end of over.
- FR-R4: Wicket ends batsman's innings; next batsman in (10 wickets max, 11 players per team).
- FR-R5: Innings ends when overs completed or 10 wickets fallen or target chased (2nd innings).
- FR-R6: Target = 1st innings runs + 1.
- FR-R7: Match result: win by runs or wickets, or tie.
- FR-R8: Run rate and required run rate calculated and displayed.

### 1.6 Scoreboard / HUD
- FR-S1: Live display: batting team, runs/wickets, overs (balls), target (2nd innings), CRR, RRR.
- FR-S2: Current batsmen names & scores (striker indicator).
- FR-S3: Current bowler name & figures (overs-maidens-runs-wickets).
- FR-S4: This over ball-by-ball results (e.g., 1 4 . W 2 1).
- FR-S5: Commentary feed (last 3-5 events).

### 1.7 Game Modes
- FR-G1 QUICK MATCH: one match, chosen config, goes to result.
- FR-G2 TOURNAMENT: 4-team knockout (Semi1, Semi2, Final). Bracket shown, player plays their team's matches; sim other matches with plausible scores. Points/fixture view shown. Champion declared.
- FR-G3 PRACTICE MODE: choose Batting or Bowling practice, unlimited deliveries (no innings end), stats shown (runs/balls/wickets), exit anytime.

### 1.8 Teams
- FR-T1: At least 6 fictional teams with unique name, color scheme, emblem, 11 players.
- FR-T2: Each player has batting and bowling rating (affects simulation/outcomes modestly).
- FR-T3: Team selection screen with cards.

### 1.9 Settings
- FR-SE1: Sound ON/OFF, Music ON/OFF, Master mute.
- FR-SE2: Difficulty (default), Graphics quality (Low/Medium/High affects particle/animation detail), Animation speed (Normal/Slow).
- FR-SE3: Persist to LocalStorage; load on startup; applied immediately.

### 1.10 Pause & Navigation
- FR-P1: Pause button during match opens pause menu: RESUME, RESTART MATCH, SETTINGS, MAIN MENU.
- FR-P2: Pause freezes gameplay/animations/timers.
- FR-P3: Restart resets current match with same config.
- FR-P4: Main Menu confirms (optional) and abandons match.

### 1.11 Match Result
- FR-E1: Show winner/tie, final scores, top scorer, best bowler, Player of Match.
- FR-E2: Buttons: PLAY AGAIN (same config), MAIN MENU.

### 1.12 How To Play
- FR-H1: Screen explaining controls for batting/bowling, rules basics, scoring.

## 2. Non-Functional Requirements
- NFR-1: Runs at 60fps on typical desktop; degrades gracefully on Low graphics.
- NFR-2: No console errors in normal flow.
- NFR-3: Initial load under ~3s on local dev build (no huge assets).
- NFR-4: Code modular, typed, lint-clean.
- NFR-5: Responsive UI for common desktop sizes; canvas scales with aspect ratio.
- NFR-6: Deterministic rules core testable without rendering.

## 3. Out of Scope (v1)
- Multiplayer, online leaderboards, save mid-match, custom team editor, 3D, commentary audio voice, licensed content.
