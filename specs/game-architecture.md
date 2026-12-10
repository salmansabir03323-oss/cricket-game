# Game Architecture

## 1. High-Level Structure
Single-page app (Vite + TS). No backend.

```
/ (root)
  index.html
  package.json
  tsconfig.json
  vite.config.ts
  /specs                # SDD specs
  /src
    main.ts             # bootstrap
    /core               # pure game logic (no DOM/canvas)
      types.ts
      constants.ts
      rng.ts
      rules.ts          # outcome resolution
      scoring.ts        # score/over/innings calculations
      matchEngine.ts    # match state machine
      tournament.ts
      teams.ts          # team/player data
    /ui                 # DOM screens & HUD
      uiManager.ts
      menuScreen.ts
      setupScreen.ts
      tossScreen.ts
      matchHUD.ts
      pauseMenu.ts
      resultScreen.ts
      tournamentScreen.ts
      practiceScreen.ts
      settingsScreen.ts
      howToPlayScreen.ts
      components.ts     # buttons, cards helpers
    /game               # canvas rendering + input wiring
      gameApp.ts        # orchestrates engine + renderer + ui
      renderer.ts       # canvas drawing
      animations.ts
      input.ts          # maps UI/button events to actions
      audio.ts
    /styles
      main.css
  /public
    (optional sfx assets)
  /tests
    rules.test.ts
    scoring.test.ts
    tournament.test.ts
```

## 2. Separation of Concerns
- **core/**: pure functions/classes, no DOM. Fully unit-testable. Owns cricket truth.
- **game/**: renders state, plays audio, forwards input to engine.
- **ui/**: DOM screens, emits intents via callbacks/events.
- **gameApp.ts**: composition root; wires everything.

## 3. State Management
- Single `MatchEngine` holds authoritative `MatchState`.
- UI observes state via `onStateChange` callback / simple event emitter.
- Screens are functions that mount/unmount DOM nodes.
- Global `AppState`: currentScreen, settings, tournamentState, activeMatchConfig.

## 4. MatchEngine API (core)
- `createMatch(config): MatchState`
- `startInnings(state)`
- `submitBowlingChoice(state, choice)` (player bowling)
- `submitBattingChoice(state, choice)` (player batting)
- `tick(state, dt)` / or step-based per delivery
- `getPublicState(state)` for rendering
- Events/callbacks: onDeliveryStart, onOutcome, onInningsEnd, onMatchEnd

Engine advances through delivery phases; when input needed, it enters `AWAITING_BATTING` or `AWAITING_BOWLING` phase.

## 5. Render Loop
- `requestAnimationFrame` loop in `gameApp`.
- Renderer draws current scene based on `MatchState` + animation timers.
- Animation state is separate from rules state (visual only).
- When paused, loop skips updates (or draws frozen frame).

## 6. Input Flow
- DOM button click -> input handler -> validates against current phase -> calls engine method -> engine updates state -> HUD/renderer reflect.
- Keyboard support: optional (arrows/A/D for direction, 1-4 for shots) mapped same as buttons.

## 7. Audio
- `AudioManager` with `play(sfx)`, `setMuted()`, `setMusic()`.
- SFX: hit, wicket, crowd, boundary, click, over. Use small base64/wav or WebAudio beeps as fallback; prefer tiny bundled files generated programmatically (AudioContext) to avoid binary asset issues.
- Graceful if audio context blocked (resume on user gesture).

## 8. Persistence
- `settings` saved as JSON in `localStorage` key `cricket_pro_settings`.
- Load on boot; defaults if missing/corrupt.

## 9. Error Handling
- Guard against invalid state transitions (ignore input in wrong phase).
- Clamp values; never NaN in score.
- Try/catch around localStorage.

## 10. Build & Scripts
- `npm run dev` - vite dev server
- `npm run build` - tsc + vite build
- `npm run test` - vitest run
- `npm run typecheck` - tsc --noEmit

## 11. Key Design Decisions
- **No Phaser:** reduces dependency risk; our 2D scene is simple enough for canvas.
- **Rules engine pure:** enables unit tests for scoring/outs.
- **Event-driven delivery:** avoids complex real-time physics; timing is a controlled mini-game.
- **Automated fielding:** keeps scope achievable while still rule-correct.
