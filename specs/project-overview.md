# Project Overview

## Project Name
Cricket Pro (working title)

## Vision
A complete, polished, browser-based 2D cricket game that feels like a small indie sports title. The player can configure matches, bat and bowl interactively, and complete full matches with correct cricket rules and a professional UI.

## Goals
- Deliver a fully playable cricket game (not a static demo).
- Provide professional menus, match flow, and in-match HUD.
- Implement interactive batting and bowling with timing/aim mechanics.
- Enforce core cricket rules and accurate scoring.
- Support Quick Match, Tournament, and Practice modes.
- Persist user settings locally.

## Non-Goals (v1)
- Online multiplayer or networking.
- Real player likenesses, licensed team names, or licensed branding.
- Full 3D simulation or realistic physics engine.
- Advanced fielding AI with manual fielder control (fielding is rule-driven/automated in v1).
- DRS/review system, Duckworth-Lewis, super over (tie declared in v1).

## Target Platform
- Desktop and tablet browsers (latest Chrome/Edge/Firefox).
- Responsive layout down to 1024x600; playable on touch-capable devices with on-screen buttons.

## Technology Stack (chosen)
- **Language:** TypeScript (strict)
- **Build tool:** Vite
- **Rendering/UI:** HTML5 Canvas for the match scene + DOM/CSS for menus, HUD overlays, and controls (hybrid). No heavy game framework required; a small custom game loop keeps dependencies minimal and bundle small.
- **Audio:** Web Audio API / HTMLAudioElement with simple synthesized or bundled royalty-free SFX (generated/embedded as small assets).
- **State/persistence:** LocalStorage for settings.
- **Testing:** Vitest for unit tests of rules/scoring; manual playtest checklist for UI.

### Rationale
- The workspace is empty, so we choose a lightweight, modern stack.
- Hybrid Canvas+DOM gives crisp UI (buttons/menus) and smooth scene animation without fighting a framework's UI system.
- TypeScript + modular architecture supports maintainability and testability of cricket logic.

## Success Criteria (Definition of Done)
- All main menu buttons navigate to working screens.
- A user can configure and complete a Quick Match end-to-end.
- Batting and bowling are both interactive and affect outcomes.
- Scoreboard updates in real time and match result is correct.
- Tournament and Practice modes are playable.
- Settings persist and apply (sound/music/mute, difficulty, graphics/animation).
- No console errors during normal play; build passes typecheck and tests.
- All acceptance criteria in specs are met.
