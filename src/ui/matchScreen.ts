import type { MatchState, Settings } from '../core/types';
import { formatOvers, currentRunRate, requiredRunRate } from '../core/scoring';
import { getTeam } from '../core/teams';

export interface MatchScreenRefs {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  popup: HTMLElement;
  pauseOverlay: HTMLElement;
  inningsOverlay: HTMLElement;
  sync: (state: MatchState, settings: Settings) => void;
  showPopup: (text: string) => void;
  setTiming: (pct: number | null, label?: string) => void;
  setBattingMode: (enabled: boolean) => void;
  setBowlingMode: (enabled: boolean) => void;
  getSelectedAim: () => 'left'|'middle'|'right';
  getAccuracy: () => number;
  resetAccuracy: () => void;
}

export function mountMatch(on: {
  pause: () => void; resume: () => void; restart: () => void; mainMenu: () => void; settings: () => void;
  shot: (shot: any, dir: any) => void;
  bowl: (type: any) => void;
  selectAim: (aim: any) => void;
  next: () => void;
  startSecondInnings: () => void;
}, _getState?: () => MatchState | null): MatchScreenRefs {
  const s = document.createElement('div');
  s.innerHTML = `
    <div class="hud-top">
      <div class="score-main">
        <div class="score-team" id="hud-team">TEAM</div>
        <div class="score-big"><span id="hud-score">0/0</span> <small style="font-size:16px;color:#b8c7bc" id="hud-overs">(0.0 ov)</small></div>
        <div class="score-sub" id="hud-crr">CRR: 0.00</div>
      </div>
      <div class="hud-center">
        <div id="hud-status" style="font-size:13px;color:#b8c7bc;">Match in progress</div>
        <div class="target" id="hud-target"></div>
        <div id="hud-rrr" style="font-size:13px;color:#b8c7bc;margin-top:4px;"></div>
      </div>
      <div class="hud-right">
        <div style="font-size:12px;color:#b8c7bc" id="hud-format">5 Overs</div>
        <div class="row" style="justify-content:flex-end;">
          <button class="small secondary" id="btn-pause">⏸ Pause</button>
        </div>
      </div>
    </div>
    <div class="match-mid">
      <div class="canvas-wrap">
        <canvas id="gameCanvas" width="1280" height="720"></canvas>
        <div class="popup-text" id="popup-text"></div>
      </div>
      <div class="side-panel">
        <div class="side-card"><div class="label">Batsmen</div><div id="hud-batsmen"></div></div>
        <div class="side-card"><div class="label">Bowler</div><div id="hud-bowler"></div></div>
        <div class="side-card"><div class="label">This Over</div><div class="over-balls" id="hud-over"></div></div>
        <div class="side-card" style="flex:1;min-height:90px;"><div class="label">Commentary</div><div class="commentary" id="hud-comm"></div></div>
      </div>
    </div>
    <div class="hud-bottom" id="hud-controls">
      <div id="batting-controls">
        <div class="timing-wrap">
          <div class="timing-label"><span>Timing</span><span id="timing-hint">Press a shot when the marker is in the green zone</span></div>
          <div class="timing-bar"><div class="timing-fill" id="timing-fill" style="left:0%"></div><div class="timing-marker"></div></div>
        </div>
        <div class="controls-row" style="margin-bottom:8px;">
          <span class="control-label">Direction</span>
          <button class="action-btn small" id="dir-left">◀ LEFT</button>
          <button class="action-btn small selected" id="dir-straight">▲ STRAIGHT</button>
          <button class="action-btn small" id="dir-right">RIGHT ▶</button>
          <span style="flex:1"></span>
          <span class="control-label">Shot</span>
        </div>
        <div class="controls-row">
          <span class="control-label">Batting</span>
          <button class="action-btn shot" id="shot-defend">DEFEND</button>
          <button class="action-btn shot" id="shot-drive">DRIVE</button>
          <button class="action-btn shot" id="shot-loft">LOFTED SHOT</button>
          <button class="action-btn shot" id="shot-power">POWER SHOT</button>
        </div>
      </div>
      <div id="bowling-controls" style="display:none;">
        <div class="controls-row" style="margin-bottom:8px;">
          <span class="control-label">Delivery</span>
          <button class="action-btn bowl" id="bowl-fast">FAST</button>
          <button class="action-btn bowl" id="bowl-medium">MEDIUM</button>
          <button class="action-btn bowl" id="bowl-spin">SPIN</button>
          <button class="action-btn bowl" id="bowl-yorker">YORKER</button>
          <button class="action-btn bowl" id="bowl-bouncer">BOUNCER</button>
          <button class="action-btn bowl" id="bowl-swing">SWING</button>
        </div>
        <div class="controls-row">
          <span class="control-label">Aim</span>
          <button class="action-btn small" id="aim-left">LEFT</button>
          <button class="action-btn small selected" id="aim-middle">MIDDLE</button>
          <button class="action-btn small" id="aim-right">RIGHT</button>
          <span style="width:20px"></span>
          <span class="control-label">Accuracy</span>
          <div class="timing-bar" style="width:220px;"><div class="timing-marker" id="acc-marker" style="left:50%"></div><div style="position:absolute;left:40%;right:40%;top:0;bottom:0;background:rgba(67,160,71,0.35)"></div></div>
          <span id="acc-label" style="font-size:12px;color:#b8c7bc;min-width:50px;">OK</span>
        </div>
      </div>
      <div id="neutral-controls" style="display:none; align-items:center; justify-content:center; height:100%; gap:16px;" class="row">
        <div id="neutral-msg" style="color:#d8e6dc; font-size:16px;">Get ready...</div>
        <button class="primary" id="btn-next" style="display:none;">Continue</button>
        <button class="primary" id="btn-start-inn2" style="display:none;">Start 2nd Innings</button>
      </div>
    </div>

    <div class="overlay" id="pause-overlay">
      <div class="panel modal">
        <h2 class="h2">Paused</h2>
        <p class="sub">Match is paused.</p>
        <div class="col">
          <button class="primary" id="p-resume">RESUME</button>
          <button id="p-restart">RESTART MATCH</button>
          <button id="p-settings">SETTINGS</button>
          <button class="danger" id="p-menu">MAIN MENU</button>
        </div>
      </div>
    </div>
    <div class="overlay" id="innings-overlay">
      <div class="panel modal">
        <h2 class="h2" id="inn-break-title">Innings Break</h2>
        <p class="sub" id="inn-break-msg"></p>
        <div class="col" style="margin-top:16px;">
          <button class="primary" id="inn-continue">Start 2nd Innings</button>
        </div>
      </div>
    </div>
  `;

  const q = <T extends HTMLElement>(id: string) => s.querySelector<T>(`#${id}`)!;
  const canvas = q<HTMLCanvasElement>('gameCanvas');
  const popup = q<HTMLElement>('popup-text');
  const pauseOverlay = q<HTMLElement>('pause-overlay');
  const inningsOverlay = q<HTMLElement>('innings-overlay');

  // direction selection
  let selectedDir: 'left'|'straight'|'right' = 'straight';
  const dirBtns = { left: q<HTMLButtonElement>('dir-left'), straight: q<HTMLButtonElement>('dir-straight'), right: q<HTMLButtonElement>('dir-right') };
  const setDir = (d: 'left'|'straight'|'right') => { selectedDir = d; (Object.keys(dirBtns) as Array<keyof typeof dirBtns>).forEach(k => dirBtns[k].classList.toggle('selected', k===d)); };
  dirBtns.left.onclick = () => setDir('left');
  dirBtns.straight.onclick = () => setDir('straight');
  dirBtns.right.onclick = () => setDir('right');

  // aim
  let selectedAim: 'left'|'middle'|'right' = 'middle';
  const aimBtns = { left: q<HTMLButtonElement>('aim-left'), middle: q<HTMLButtonElement>('aim-middle'), right: q<HTMLButtonElement>('aim-right') };
  const setAim = (a: 'left'|'middle'|'right') => { selectedAim = a; (Object.keys(aimBtns) as Array<keyof typeof aimBtns>).forEach(k => aimBtns[k].classList.toggle('selected', k===a)); on.selectAim(a); };
  aimBtns.left.onclick = () => setAim('left');
  aimBtns.middle.onclick = () => setAim('middle');
  aimBtns.right.onclick = () => setAim('right');

  // accuracy meter
  let acc = 0.5; let accDir = 1; let accAnim = 0; let accRunning = false;
  const accMarker = q<HTMLElement>('acc-marker');
  const accLabel = q<HTMLElement>('acc-label');
  const tickAcc = () => {
    if (accRunning) {
      acc += accDir * 0.018;
      if (acc >= 1) { acc = 1; accDir = -1; }
      if (acc <= 0) { acc = 0; accDir = 1; }
      accMarker.style.left = `${acc*100}%`;
      const dist = Math.abs(acc - 0.5);
      accLabel.textContent = dist < 0.1 ? 'PERFECT' : dist < 0.22 ? 'GOOD' : 'RISKY';
      accLabel.style.color = dist < 0.1 ? '#7dff9a' : dist < 0.22 ? '#f5c542' : '#ff8a80';
    }
    accAnim = requestAnimationFrame(tickAcc);
  };
  accAnim = requestAnimationFrame(tickAcc);

  // shot buttons
  const shotHandler = (shot: string) => () => on.shot(shot, selectedDir);
  q<HTMLButtonElement>('shot-defend').onclick = shotHandler('defend');
  q<HTMLButtonElement>('shot-drive').onclick = shotHandler('drive');
  q<HTMLButtonElement>('shot-loft').onclick = shotHandler('loft');
  q<HTMLButtonElement>('shot-power').onclick = shotHandler('power');

  // bowl buttons
  const bowlHandler = (type: string) => () => on.bowl(type);
  q<HTMLButtonElement>('bowl-fast').onclick = bowlHandler('fast');
  q<HTMLButtonElement>('bowl-medium').onclick = bowlHandler('medium');
  q<HTMLButtonElement>('bowl-spin').onclick = bowlHandler('spin');
  q<HTMLButtonElement>('bowl-yorker').onclick = bowlHandler('yorker');
  q<HTMLButtonElement>('bowl-bouncer').onclick = bowlHandler('bouncer');
  q<HTMLButtonElement>('bowl-swing').onclick = bowlHandler('swing');

  q<HTMLButtonElement>('btn-pause').onclick = on.pause;
  q<HTMLButtonElement>('p-resume').onclick = on.resume;
  q<HTMLButtonElement>('p-restart').onclick = () => { pauseOverlay.classList.remove('active'); on.restart(); };
  q<HTMLButtonElement>('p-settings').onclick = on.settings;
  q<HTMLButtonElement>('p-menu').onclick = () => { pauseOverlay.classList.remove('active'); on.mainMenu(); };
  q<HTMLButtonElement>('btn-next').onclick = on.next;
  q<HTMLButtonElement>('btn-start-inn2').onclick = on.startSecondInnings;
  q<HTMLButtonElement>('inn-continue').onclick = () => { inningsOverlay.classList.remove('active'); on.startSecondInnings(); };

  const sync = (state: MatchState, _settings: Settings) => {
    const inn = state.innings[state.currentInnings]!;
    const batTeam = getTeam(inn.battingTeamId);
    q<HTMLElement>('hud-team').textContent = `${batTeam.name} (${batTeam.shortName})`;
    q<HTMLElement>('hud-score').textContent = `${inn.runs}/${inn.wickets}`;
    q<HTMLElement>('hud-overs').textContent = `(${formatOvers(inn.legalBalls)} ov)`;
    q<HTMLElement>('hud-crr').textContent = `CRR: ${currentRunRate(inn.runs, inn.legalBalls).toFixed(2)}`;
    q<HTMLElement>('hud-format').textContent = `${state.config.oversLimit} Overs • ${state.config.difficulty.toUpperCase()}`;
    if (state.currentInnings === 1 && state.target) {
      q<HTMLElement>('hud-target').textContent = `TARGET: ${state.target}`;
      const rem = Math.max(0, state.target - inn.runs);
      q<HTMLElement>('hud-rrr').textContent = `Need ${rem} runs • RRR: ${requiredRunRate(state.target, inn.runs, inn.legalBalls, inn.oversLimit).toFixed(2)}`;
    } else {
      q<HTMLElement>('hud-target').textContent = state.currentInnings === 0 ? '1st Innings' : '';
      q<HTMLElement>('hud-rrr').textContent = '';
    }
    q<HTMLElement>('hud-status').textContent =
      state.phase === 'MATCH_COMPLETE' ? 'Match Complete' :
      state.phase === 'INNINGS_BREAK' ? 'Innings Break' :
      state.phase === 'PAUSED' ? 'Paused' :
      (inn.battingTeamId === state.config.playerTeamId ? 'You are batting' : 'You are bowling');

    // batsmen
    const striker = inn.battingCard[inn.strikerIndex];
    const non = inn.battingCard[inn.nonStrikerIndex];
    q<HTMLElement>('hud-batsmen').innerHTML = `
      <div class="batter-row on-strike"><span>▶ ${striker?.name ?? '-'}</span><span>${striker?.runs ?? 0} (${striker?.balls ?? 0})</span></div>
      <div class="batter-row"><span>  ${non?.name ?? '-'}</span><span>${non?.runs ?? 0} (${non?.balls ?? 0})</span></div>`;

    // bowler
    const bowler = inn.bowlingCard[inn.bowlerIndex];
    const bowlerOvers = `${Math.floor(bowler.balls/6)}.${bowler.balls%6}`;
    q<HTMLElement>('hud-bowler').innerHTML = `<div style="font-weight:700">${bowler.name}</div><div style="color:#b8c7bc">${bowlerOvers} ov • ${bowler.runs} runs • ${bowler.wickets} wkts</div>`;

    // over
    const overEl = q<HTMLElement>('hud-over');
    overEl.innerHTML = '';
    inn.overBalls.forEach(b => {
      const d = document.createElement('div');
      d.className = 'ball-chip' + (b==='4'||b==='6' ? ' boundary' : b==='W' ? ' wicket' : (b==='Wd'||b==='Nb' ? ' extra':''));
      d.textContent = b;
      overEl.appendChild(d);
    });

    // commentary
    q<HTMLElement>('hud-comm').innerHTML = state.commentary.slice(0,6).map(c=>`<div>${c}</div>`).join('');

    // overlays
    pauseOverlay.classList.toggle('active', state.phase === 'PAUSED');
    inningsOverlay.classList.toggle('active', state.phase === 'INNINGS_BREAK');
    if (state.phase === 'INNINGS_BREAK') {
      q<HTMLElement>('inn-break-msg').textContent = `Target: ${state.target} runs. ${getTeam(state.innings[1]!.battingTeamId).name} needs ${state.target} to win.`;
    }

    // controls visibility
    const isBatting = inn.battingTeamId === state.config.playerTeamId;
    const showBat = isBatting && state.phase === 'AWAITING_BATTING';
    const showBowl = !isBatting && state.phase === 'AWAITING_BOWLING';
    const showNeutral = !showBat && !showBowl;
    q<HTMLElement>('batting-controls').style.display = showBat ? 'block' : 'none';
    q<HTMLElement>('bowling-controls').style.display = showBowl ? 'block' : 'none';
    const neutral = q<HTMLElement>('neutral-controls');
    neutral.style.display = showNeutral ? 'flex' : 'none';
    const nextBtn = q<HTMLButtonElement>('btn-next');
    const startInn2 = q<HTMLButtonElement>('btn-start-inn2');
    nextBtn.style.display = state.phase === 'DELIVERY_COMPLETE' ? 'inline-block' : 'none';
    startInn2.style.display = state.phase === 'INNINGS_BREAK' ? 'inline-block' : 'none';
    const neutralMsg = q<HTMLElement>('neutral-msg');
    neutralMsg.textContent =
      state.phase === 'BALL_RUNNING' ? (isBatting ? 'Bowler is delivering... watch the timing!' : 'Ball in play...') :
      state.phase === 'DELIVERY_COMPLETE' ? (state.lastOutcome?.commentary ?? 'Delivery complete.') :
      state.phase === 'INNINGS_BREAK' ? `Innings break. Target: ${state.target}` :
      state.phase === 'MATCH_COMPLETE' ? 'Match complete!' :
      state.phase === 'PAUSED' ? 'Paused' : 'Get ready...';

    // enable/disable batting buttons
    q<HTMLElement>('batting-controls').querySelectorAll('button').forEach(b => (b as HTMLButtonElement).disabled = !showBat);
    q<HTMLElement>('bowling-controls').querySelectorAll('button').forEach(b => (b as HTMLButtonElement).disabled = !showBowl);
    accRunning = showBowl;
  };

  const showPopup = (text: string) => {
    popup.textContent = text;
    popup.classList.remove('show');
    void popup.offsetWidth;
    popup.classList.add('show');
  };

  const setTiming = (pct: number | null) => {
    const fill = q<HTMLElement>('timing-fill');
    if (pct === null) { fill.style.display = 'none'; }
    else { fill.style.display = 'block'; fill.style.left = `${pct*100}%`; }
  };

  return {
    root: s, canvas, popup, pauseOverlay, inningsOverlay,
    sync, showPopup, setTiming,
    setBattingMode: (_e:boolean)=>{}, setBowlingMode: (_e:boolean)=>{},
    getSelectedAim: () => selectedAim,
    getAccuracy: () => { const dist = Math.abs(acc - 0.5); return 1 - dist*2; },
    resetAccuracy: () => { acc = 0; accDir = 1; },
  };
}


