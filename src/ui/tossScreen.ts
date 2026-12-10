export function mountToss(team1Name: string, team2Name: string, playerTeamName: string, onDone: (choice: 'heads'|'tails') => void, onBack: () => void): HTMLElement {
  const s = document.createElement('div');
  s.innerHTML = `
    <div class="panel toss-box">
      <h2 class="h2">Coin Toss</h2>
      <p class="sub" id="toss-sub">${team1Name} vs ${team2Name}</p>
      <div class="coin" id="coin">🏏</div>
      <p id="toss-msg" style="min-height:24px; font-size:16px;">${playerTeamName}, call the toss!</p>
      <div class="row" style="justify-content:center; margin-top:14px;" id="toss-btns">
        <button class="primary" id="t-heads">HEADS</button>
        <button class="primary" id="t-tails">TAILS</button>
      </div>
      <div class="row" style="justify-content:center; margin-top:12px;">
        <button class="secondary small" id="t-back">Back</button>
      </div>
    </div>
  `;
  const q = (id: string) => s.querySelector<HTMLElement>(`#${id}`)!;
  q('t-back').onclick = onBack;
  q('t-heads').onclick = () => onDone('heads');
  q('t-tails').onclick = () => onDone('tails');
  (s as any).setMessage = (msg: string) => { q('toss-msg').textContent = msg; };
  (s as any).flip = (result: string) => {
    const coin = q('coin'); coin.classList.remove('flip'); void (coin as any).offsetWidth; coin.classList.add('flip');
    setTimeout(()=>{ coin.textContent = result === 'heads' ? 'H' : 'T'; }, 450);
  };
  (s as any).disableCalls = () => { (q('t-heads') as HTMLButtonElement).disabled = true; (q('t-tails') as HTMLButtonElement).disabled = true; };
  (s as any).reset = (playerTeamName2: string) => {
    (q('t-heads') as HTMLButtonElement).disabled = false; (q('t-tails') as HTMLButtonElement).disabled = false;
    q('coin').textContent = '🏏'; q('toss-msg').textContent = `${playerTeamName2}, call the toss!`;
  };
  return s;
}
