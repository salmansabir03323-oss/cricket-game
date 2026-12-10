import type { MatchResult } from '../core/types';
import { getTeam } from '../core/teams';

export function mountResult(onPlayAgain: () => void, onMenu: () => void): HTMLElement {
  const s = document.createElement('div');
  s.innerHTML = `
    <div class="panel result-box">
      <div style="font-size:48px">🏆</div>
      <h2 class="h2" style="margin-top:8px;">Match Result</h2>
      <div class="result-winner" id="res-winner"></div>
      <div class="result-summary" id="res-summary"></div>
      <div class="scorecards" id="res-scores"></div>
      <div class="awards">
        <div class="award"><div class="label">Top Scorer</div><div class="value" id="res-top"></div></div>
        <div class="award"><div class="label">Best Bowler</div><div class="value" id="res-bowler"></div></div>
        <div class="award"><div class="label">Player of the Match</div><div class="value" id="res-pom"></div></div>
      </div>
      <div class="row" style="justify-content:center;margin-top:20px;">
        <button class="primary" id="res-again">PLAY AGAIN</button>
        <button class="secondary" id="res-menu">MAIN MENU</button>
      </div>
    </div>
  `;
  s.querySelector<HTMLButtonElement>('#res-again')!.onclick = onPlayAgain;
  s.querySelector<HTMLButtonElement>('#res-menu')!.onclick = onMenu;
  (s as any).setResult = (r: MatchResult) => {
    const winner = r.winnerTeamId ? getTeam(r.winnerTeamId).name : 'Match Tied';
    s.querySelector<HTMLElement>('#res-winner')!.textContent = r.winnerTeamId ? `${winner} Wins!` : "It's a Tie!";
    s.querySelector<HTMLElement>('#res-summary')!.textContent = r.summary;
    s.querySelector<HTMLElement>('#res-scores')!.innerHTML = r.inningsScores.map(i => {
      const t = getTeam(i.teamId);
      return `<div class="scorecard"><div style="font-weight:800;color:${t.color}">${t.name}</div><div style="font-size:28px;font-weight:900;margin:6px 0;">${i.runs}/${i.wickets}</div><div style="color:#b8c7bc">${i.overs} overs</div></div>`;
    }).join('');
    s.querySelector<HTMLElement>('#res-top')!.textContent = r.topScorer ? `${r.topScorer.name} (${r.topScorer.runs})` : '-';
    s.querySelector<HTMLElement>('#res-bowler')!.textContent = r.bestBowler ? `${r.bestBowler.name} (${r.bestBowler.wickets}/${r.bestBowler.runs})` : '-';
    s.querySelector<HTMLElement>('#res-pom')!.textContent = r.playerOfMatch;
  };
  return s;
}
