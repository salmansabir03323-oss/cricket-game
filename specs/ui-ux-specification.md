# UI/UX Specification

## 1. Visual Direction
- Theme: premium broadcast-sports look. Deep greens, night-stadium accents, gold/white typography.
- Background: stylized stadium under lights (gradient + illustrated canvas shapes / CSS) with subtle crowd glow.
- Font: clean sports sans (system UI stack + "Segoe UI"/"Trebuchet MS" fallback; optionally load a Google font if online not required - prefer system for offline reliability).
- Color tokens:
  - Pitch green: #2e7d32 / #1b5e20
  - Grass: #3a9d3f
  - Accent gold: #f5c542
  - Danger red: #e53935
  - UI dark: #0f1a14 / rgba panels
  - Text: #f5f7f5

## 2. Screen Map
1. **Main Menu** (`#menu`)
2. **Team/Match Setup** (`#setup`)
3. **Toss** (`#toss`)
4. **Match** (`#match`) - canvas + HUD overlays
5. **Pause Overlay** (modal over match)
6. **Match Result** (`#result`)
7. **Tournament Bracket** (`#tournament`)
8. **Practice Setup** (`#practice`)
9. **Settings** (`#settings`)
10. **How To Play** (`#howto`)

Navigation is state-driven (single-page app, show/hide screens). No page reloads.

## 3. Main Menu
- Centered logo/title "CRICKET PRO" with bat/ball motif.
- Vertical stack of large buttons (primary = PLAY MATCH gold, others secondary).
- Subtle animated background (slow cloud/light shimmer on canvas or CSS).
- Footer: small "v1.0" and mute icon toggle.

## 4. Match Setup Screen
- Two team cards side-by-side with emblem, name, color stripe; dropdown/click to cycle teams.
- "VS" center.
- Options grouped: Overs (segmented buttons 2/5/10/20), Difficulty (Easy/Medium/Hard), Mode label.
- START MATCH (primary) / BACK.
- Validation message if same team selected.

## 5. Toss Screen
- Coin graphic (CSS/canvas) with flip animation.
- Heads/Tails buttons. Result text. If player wins: choose BAT or BOWL. If AI wins: AI choice shown with short delay.
- Proceed to match.

## 6. Match Screen Layout
- **Top HUD (DOM):** scoreboard panel - team score, wickets, overs, CRR, target/RRR.
- **Center (Canvas):** stadium scene. Top-down-ish perspective (slight angle) showing pitch, crease, batsman, bowler, field ellipse, boundary rope.
- **Bottom HUD (DOM):** control panel context-sensitive.
  - Batting: direction buttons (LEFT/RIGHT) + shot buttons (DEFEND/DRIVE/LOFTED/POWER). Timing bar above.
  - Bowling: delivery type buttons + aim selector + accuracy meter + BOWL button.
- **Side panel (right or collapsible):** batsmen card, bowler card, this-over balls, mini commentary.
- **Top-right:** Pause button, sound toggle.

### 6.1 Canvas Scene Elements
- Oval field (green gradient), boundary rope.
- Pitch strip (tan) with creases.
- Stumps at both ends.
- Batsman (stylized figure) at striker end, bowler at bowling end.
- Ball (red/white) animated.
- Fielders as simple positioned markers (6-8) that animate slightly on ball hit.
- Shot/ball trail effect (optional on Medium/High graphics).

### 6.2 Feedback
- Big pop-up text: "FOUR!", "SIX!", "OUT!", "WIDE", "NO BALL", "FOUR!" etc. (animated, fades).
- Score flashes on change.
- Button press: scale/color change.
- Commentary line appended.

## 7. Pause Menu
- Dimmed backdrop, centered modal.
- RESUME, RESTART MATCH, SETTINGS, MAIN MENU.
- Settings here reuses settings panel (embedded).

## 8. Match Result
- Trophy/banner graphic.
- "TEAM X WINS by N runs / N wickets" or "MATCH TIED".
- Scorecard summary: both teams totals.
- Highlights: Top Scorer, Best Bowler, Player of Match.
- PLAY AGAIN / MAIN MENU buttons.

## 9. Tournament Screen
- Bracket diagram (4 teams -> 2 semis -> final).
- Show completed match scores, upcoming TBD.
- "PLAY NEXT MATCH" when it's player's turn.
- Champion celebration on completion.

## 10. Practice Screen
- Simple setup: Batting Practice / Bowling Practice toggle + Start.
- In-match HUD shows practice stats instead of chase info.
- "END PRACTICE" button.

## 11. Settings Screen
- Toggles/sliders: Sound, Music, Graphics (Low/Med/High), Animation (Normal/Slow), Default Difficulty.
- BACK / SAVE (auto-save on change also fine).

## 12. How To Play
- Scrollable/cards explaining batting, bowling, rules.
- BACK button.

## 13. Responsive Behavior
- Base design 1280x720. Scale canvas to fit while preserving aspect ratio; letterbox.
- On narrow screens, stack controls; ensure buttons >= 44px touch target.
- DOM uses flex/grid.

## 14. Accessibility / UX Basics
- Visible focus states.
- Buttons have aria-labels where icon-only.
- Color not sole indicator (text labels too).
- Mute accessible from menu and match.

## 15. Animation & Polish
- Menu button hover/active transitions (150-200ms).
- Screen transitions fade/slide (200ms).
- Ball easing for delivery/hit.
- Batsman swing pose swap (2-3 frames) on shot.
- Bowler run-up simplified (2-step animation).
- Crowd cheer pulse on boundary/wicket (subtle).
- Respect Animation setting (Slow = 0.7x, Normal = 1x; Low graphics reduces particles).
