export function mountHowTo(onBack: () => void): HTMLElement {
  const s = document.createElement('div');
  s.innerHTML = `
    <div class="row" style="justify-content:space-between;">
      <div><h2 class="h2">How To Play</h2><p class="sub">Learn the controls and rules.</p></div>
      <button class="secondary small" id="how-back">← Back</button>
    </div>
    <div class="panel howto-box">
      <div class="howto-grid">
        <div class="howto-card"><h3>Batting Controls</h3><ul>
          <li><b>LEFT / STRAIGHT / RIGHT</b> — choose shot direction.</li>
          <li><b>DEFEND</b> — safe shot, low risk, few runs.</li>
          <li><b>DRIVE</b> — balanced ground shot for 1-4 runs.</li>
          <li><b>LOFTED SHOT</b> — aerial shot, can hit 6 but risky.</li>
          <li><b>POWER SHOT</b> — maximum power, big runs or wicket risk.</li>
          <li>Watch the timing bar and press a shot at the right moment.</li>
        </ul></div>
        <div class="howto-card"><h3>Bowling Controls</h3><ul>
          <li><b>FAST / MEDIUM / SPIN / YORKER / BOUNCER / SWING</b> — choose delivery type.</li>
          <li><b>LEFT / MIDDLE / RIGHT</b> — set aim.</li>
          <li>Accuracy meter moves automatically — press a delivery button when it's near center for best accuracy.</li>
          <li>Poor accuracy can cause wides or no-balls.</li>
        </ul></div>
        <div class="howto-card"><h3>Scoring & Rules</h3><ul>
          <li>6 legal balls = 1 over.</li>
          <li>Wide / No-ball: +1 extra and ball doesn't count.</li>
          <li>No-ball: no wicket except run-out.</li>
          <li>Odd runs rotate strike; strike rotates at over end.</li>
          <li>Innings ends at overs limit or 10 wickets.</li>
          <li>Second innings chases the target.</li>
        </ul></div>
        <div class="howto-card"><h3>Game Modes</h3><ul>
          <li><b>Quick Match</b> — jump into a match with default settings.</li>
          <li><b>Play Match</b> — full configuration.</li>
          <li><b>Tournament</b> — 4-team knockout (semis + final).</li>
          <li><b>Practice</b> — batting or bowling practice with no pressure.</li>
          <li>Use Pause anytime to resume, restart, change settings, or quit.</li>
        </ul></div>
      </div>
    </div>
  `;
  s.querySelector<HTMLButtonElement>('#how-back')!.onclick = onBack;
  return s;
}
