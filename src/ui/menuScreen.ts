export function mountMenu(on: {
  play: () => void; quick: () => void; tournament: () => void; practice: () => void; settings: () => void; howto: () => void; toggleMute: () => void;
}, muted: () => boolean): HTMLElement {
  const s = document.createElement('div');
  s.innerHTML = `
    <div class="menu-title">
      <span class="cricket-icon">🏏</span>
      <h1 class="h1">CRICKET PRO</h1>
      <p class="sub">The Ultimate Browser Cricket Experience</p>
    </div>
    <div class="menu-buttons">
      <button class="primary" id="m-play">PLAY MATCH</button>
      <button id="m-quick">QUICK MATCH</button>
      <button id="m-tournament">TOURNAMENT</button>
      <button id="m-practice">PRACTICE MODE</button>
      <button id="m-settings">SETTINGS</button>
      <button id="m-howto">HOW TO PLAY</button>
    </div>
    <div class="menu-footer"><span>v1.0 • Spec-Driven Build</span><button class="small secondary" id="m-mute"></button></div>
  `;
  const q = (id: string) => s.querySelector<HTMLButtonElement>(`#${id}`)!;
  q('m-play').onclick = on.play;
  q('m-quick').onclick = on.quick;
  q('m-tournament').onclick = on.tournament;
  q('m-practice').onclick = on.practice;
  q('m-settings').onclick = on.settings;
  q('m-howto').onclick = on.howto;
  const muteBtn = q('m-mute');
  const syncMute = () => { muteBtn.textContent = muted() ? '🔇 Sound: OFF' : '🔊 Sound: ON'; };
  muteBtn.onclick = () => { on.toggleMute(); syncMute(); };
  syncMute();
  (s as any).syncMute = syncMute;
  return s;
}

