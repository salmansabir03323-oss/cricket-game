import type { MatchState, MatchConfig, Settings, TournamentState, DeliveryType, Aim, ShotType, Direction, Timing } from './core/types';
import { TEAMS, getTeam } from './core/teams';
import { DEFAULT_SETTINGS, STORAGE_KEY } from './core/constants';
import { MatchEngine } from './core/matchEngine';
import { createTournament, recordTournamentResult, simulateTournamentMatch, getNextTournamentMatch, isPlayerMatch } from './core/tournament';
import { UIManager } from './ui/uiManager';
import { mountMenu } from './ui/menuScreen';
import { mountSetup } from './ui/setupScreen';
import { mountToss } from './ui/tossScreen';
import { mountMatch } from './ui/matchScreen';
import { mountResult } from './ui/resultScreen';
import { mountTournament } from './ui/tournamentScreen';
import { mountSettings } from './ui/settingsScreen';
import { mountHowTo } from './ui/howToPlayScreen';
import { AudioManager } from './game/audio';
import { createAnim, startDelivery, startInPlay, showResult, updateAnim, renderMatch, AnimState } from './game/renderer';

function loadSettings(): Settings {
  try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }; } catch {}
  return { ...DEFAULT_SETTINGS };
}
function saveSettings(s: Settings) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {} }

export class GameApp {
  ui: UIManager;
  audio = new AudioManager();
  settings: Settings = loadSettings();
  engine: MatchEngine | null = null;
  anim: AnimState = createAnim();
  lastTime = 0;
  raf = 0;
  timingPos = 0;
  timingDir = 1;
  timingActive = false;
  pendingConfig: MatchConfig | null = null;
  tournament: TournamentState | null = null;
  matchScreen!: ReturnType<typeof mountMatch>;
  tossScreen!: HTMLElement;
  setupScreen!: HTMLElement;
  resultScreen!: HTMLElement;
  tournamentScreen!: HTMLElement;
  settingsScreen!: HTMLElement;
  menuScreen!: HTMLElement;
  modeForSetup: MatchConfig['mode'] = 'quick';
  isPractice = false;
  practiceStats = { runs:0, balls:0, wickets:0, fours:0, sixes:0 };

  constructor(root: HTMLElement) {
    this.ui = new UIManager(root);
    this.buildScreens();
    this.applySettings();
    this.ui.show('menu');
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  buildScreens() {
    this.menuScreen = mountMenu({
      play: () => { this.modeForSetup = 'quick'; (this.setupScreen as any).setDefaults({ mode:'quick', oversLimit:5, difficulty:this.settings.difficulty }); this.ui.show('setup'); },
      quick: () => { this.modeForSetup = 'quick'; (this.setupScreen as any).setDefaults({ mode:'quick', oversLimit:5, difficulty:this.settings.difficulty, team1Id: TEAMS[0].id, team2Id: TEAMS[1].id, playerTeamId: TEAMS[0].id }); this.ui.show('setup'); },
      tournament: () => { this.startTournamentSetup(); },
      practice: () => { this.ui.show('practice'); },
      settings: () => { (this.settingsScreen as any).refresh(); this.ui.show('settings'); },
      howto: () => this.ui.show('howto'),
      toggleMute: () => { this.settings.sound = !this.settings.sound; this.settings.music = this.settings.sound ? this.settings.music : false; this.applySettings(); saveSettings(this.settings); },
    }, () => !this.settings.sound);
    this.ui.register('menu', this.menuScreen);

    this.setupScreen = mountSetup((config) => this.beginToss(config), () => this.ui.show('menu'), 'quick');
    this.ui.register('setup', this.setupScreen);

    this.tossScreen = mountToss('', '', '', () => {}, () => this.ui.show('setup'));
    this.ui.register('toss', this.tossScreen);

    this.matchScreen = mountMatch({
      pause: () => this.pause(),
      resume: () => this.resume(),
      restart: () => this.restartMatch(),
      mainMenu: () => this.goMainMenu(),
      settings: () => { this.pause(); (this.settingsScreen as any).refresh(); this.ui.show('settings'); },
      shot: (shot, dir) => this.handleShot(shot, dir),
      bowl: (type) => this.handleBowl(type),
      selectAim: () => {},
      next: () => this.nextDelivery(),
      startSecondInnings: () => this.startSecondInnings(),
    }, () => this.engine?.state ?? null);
    this.ui.register('match', this.matchScreen.root);

    this.resultScreen = mountResult(() => this.playAgain(), () => this.goMainMenu());
    this.ui.register('result', this.resultScreen);

    this.tournamentScreen = mountTournament(() => this.playTournamentMatch(), () => this.simTournamentMatch(), () => this.ui.show('menu'));
    this.ui.register('tournament', this.tournamentScreen);

    this.settingsScreen = mountSettings(() => this.settings, (patch) => { this.settings = { ...this.settings, ...patch }; this.applySettings(); saveSettings(this.settings); (this.menuScreen as any).syncMute(); }, () => {
      // return to match if paused
      if (this.engine && this.engine.state.phase === 'PAUSED') { this.ui.show('match'); }
      else this.ui.show('menu');
    });
    this.ui.register('settings', this.settingsScreen);

    this.ui.register('howto', mountHowTo(() => this.ui.show('menu')));

    this.ui.register('practice', this.buildPracticeScreen());
  }

  buildPracticeScreen(): HTMLElement {
    const s = document.createElement('div');
    s.innerHTML = `
      <div class="row" style="justify-content:space-between;"><div><h2 class="h2">Practice Mode</h2><p class="sub">Hone your skills with no pressure.</p></div><button class="secondary small" id="pr-back">← Back</button></div>
      <div class="panel" style="max-width:700px;margin:30px auto;padding:28px;text-align:center;">
        <p style="font-size:18px;margin-bottom:18px;">Choose what you want to practice:</p>
        <div class="row" style="justify-content:center;gap:16px;">
          <button class="primary" id="pr-bat">🏏 Batting Practice</button>
          <button class="primary" id="pr-bowl">🎯 Bowling Practice</button>
        </div>
        <p class="sub" style="margin-top:18px;">Practice has unlimited deliveries. Exit anytime from the pause menu.</p>
      </div>`;
    s.querySelector<HTMLButtonElement>('#pr-back')!.onclick = () => this.ui.show('menu');
    s.querySelector<HTMLButtonElement>('#pr-bat')!.onclick = () => this.startPractice('batting');
    s.querySelector<HTMLButtonElement>('#pr-bowl')!.onclick = () => this.startPractice('bowling');
    return s;
  }

  applySettings() {
    this.audio.setSound(this.settings.sound);
    this.audio.setMusic(this.settings.music);
  }

  startTournamentSetup() {
    // quick setup: pick player team using setup screen but mode tournament
    this.modeForSetup = 'quick'; // reuse setup
    (this.setupScreen as any).setDefaults({ mode:'quick', oversLimit:5, difficulty:this.settings.difficulty });
    // create tournament after team pick via special flow: show setup then create tournament
    // simpler: ask via setup and then build bracket
    this.pendingTournamentStart = true;
    this.ui.show('setup');
  }
  pendingTournamentStart = false;

  beginToss(config: MatchConfig) {
    this.audio.click();
    if (this.pendingTournamentStart) {
      this.pendingTournamentStart = false;
      this.tournament = createTournament(config.playerTeamId, TEAMS.map(t=>t.id));
      (this.tournamentScreen as any).render(this.tournament);
      this.pendingConfig = { ...config, mode: 'tournament' };
      this.ui.show('tournament');
      return;
    }
    this.pendingConfig = config;
    const t1 = getTeam(config.team1Id); const t2 = getTeam(config.team2Id);
    const pt = getTeam(config.playerTeamId);
    // rebuild toss screen
    const newToss = mountToss(t1.name, t2.name, pt.name, (call) => this.resolveToss(call), () => this.ui.show('setup'));
    this.ui.get('toss').replaceWith(newToss);
    this.ui.register('toss', newToss);
    this.tossScreen = newToss;
    this.ui.show('toss');
  }

  resolveToss(call: 'heads'|'tails') {
    this.audio.click();
    const toss = this.tossScreen as any;
    toss.disableCalls();
    const result = Math.random() < 0.5 ? 'heads' : 'tails';
    toss.flip(result);
    const config = this.pendingConfig!;
    const playerWon = call === result;
    const winnerId = playerWon ? config.playerTeamId : (config.team1Id === config.playerTeamId ? config.team2Id : config.team1Id);
    const winnerName = getTeam(winnerId).name;
    setTimeout(() => {
      if (playerWon) {
        toss.setMessage(`${winnerName} won the toss! Choose to bat or bowl.`);
        // show bat/bowl buttons
        const box = this.tossScreen.querySelector('.toss-box')!;
        const row = document.createElement('div');
        row.className = 'row'; row.style.justifyContent = 'center'; row.style.marginTop = '12px'; row.style.gap = '10px';
        const bat = document.createElement('button'); bat.className='primary'; bat.textContent='BAT';
        const bowl = document.createElement('button'); bowl.className='primary'; bowl.textContent='BOWL';
        bat.onclick = () => { this.audio.click(); this.startMatch(winnerId, 'bat'); };
        bowl.onclick = () => { this.audio.click(); this.startMatch(winnerId, 'bowl'); };
        row.append(bat,bowl); box.appendChild(row);
      } else {
        const decision = Math.random() < 0.5 ? 'bat' : 'bowl';
        toss.setMessage(`${winnerName} won the toss and chose to ${decision}.`);
        setTimeout(() => this.startMatch(winnerId, decision), 1400);
      }
    }, 900);
  }

  startMatch(tossWinnerId: string, decision: 'bat'|'bowl') {
    const config = this.pendingConfig!;
    this.engine = new MatchEngine(config);
    this.engine.setToss(tossWinnerId, decision);
    this.engine.start();
    this.anim = createAnim();
    this.isPractice = config.mode === 'practice';
    this.practiceStats = { runs:0, balls:0, wickets:0, fours:0, sixes:0 };
    this.ui.show('match');
    this.sync();
  }

  startPractice(type: 'batting'|'bowling') {
    this.audio.click();
    const config: MatchConfig = { mode:'practice', team1Id: TEAMS[0].id, team2Id: TEAMS[1].id, oversLimit: 50, difficulty: this.settings.difficulty, playerTeamId: type==='batting'?TEAMS[0].id:TEAMS[1].id, practiceType: type };
    // If bowling practice, player team bowls (so playerTeamId should be bowling team)
    if (type === 'bowling') { config.playerTeamId = TEAMS[0].id; config.team1Id = TEAMS[1].id; config.team2Id = TEAMS[0].id; }
    else { config.playerTeamId = TEAMS[0].id; config.team1Id = TEAMS[0].id; config.team2Id = TEAMS[1].id; }
    this.pendingConfig = config;
    // skip toss for practice
    this.engine = new MatchEngine(config);
    this.engine.setToss(config.team1Id, 'bat'); // team1 bats first
    this.engine.start();
    this.anim = createAnim();
    this.isPractice = true;
    this.practiceStats = { runs:0, balls:0, wickets:0, fours:0, sixes:0 };
    this.ui.show('match');
    this.sync();
  }

  sync() {
    if (!this.engine) return;
    this.matchScreen.sync(this.engine.state, this.settings);
  }

  pause() { this.audio.click(); this.engine?.pause(); this.sync(); }
  resume() { this.audio.click(); this.engine?.resume(); this.sync(); }
  restartMatch() {
    this.audio.click();
    if (!this.engine) return;
    const config = this.engine.state.config;
    this.engine = new MatchEngine(config);
    // auto toss
    const tossWinner = Math.random()<0.5 ? config.team1Id : config.team2Id;
    const decision = Math.random()<0.5 ? 'bat' : 'bowl';
    this.engine.setToss(tossWinner, decision);
    this.engine.start();
    this.anim = createAnim();
    this.ui.show('match');
    this.sync();
  }
  goMainMenu() { this.audio.click(); this.engine = null; this.ui.show('menu'); }

  handleShot(shot: ShotType, dir: Direction) {
    if (!this.engine) return;
    if (this.engine.state.phase !== 'AWAITING_BATTING') return;
    this.audio.click();
    const timing = this.getTiming();
    this.engine.submitBatting({ shot, direction: dir, timing });
    this.timingActive = false;
    startDelivery(this.anim);
    this.sync();
    // resolve after animation
    this.scheduleResolve();
  }

  handleBowl(type: DeliveryType) {
    if (!this.engine) return;
    if (this.engine.state.phase !== 'AWAITING_BOWLING') return;
    this.audio.click();
    const aim = this.matchScreen.getSelectedAim();
    const accuracy = this.matchScreen.getAccuracy();
    this.engine.submitBowling({ type, aim, accuracy });
    startDelivery(this.anim);
    this.sync();
    this.scheduleResolve();
  }

  getTiming(): Timing {
    // based on timingPos 0-1, green zone around 0.5
    const d = Math.abs(this.timingPos - 0.5);
    if (d < 0.07) return 'perfect';
    if (d < 0.15) return 'good';
    if (this.timingPos < 0.35) return this.timingPos < 0.18 ? 'too_early' : 'early';
    if (this.timingPos > 0.65) return this.timingPos > 0.82 ? 'too_late' : 'late';
    return 'good';
  }

  scheduleResolve() {
    // let animation play a bit then resolve
    setTimeout(() => {
      if (!this.engine) return;
      if (this.engine.state.phase !== 'BALL_RUNNING') return;
      this.engine.resolve();
      const outcome = this.engine.state.lastOutcome;
      if (outcome) {
        startInPlay(this.anim, outcome);
        setTimeout(() => {
          if (!this.engine) return;
          showResult(this.anim, outcome);
          if (outcome.wicket) { this.audio.wicket(); this.audio.crowd(); }
          else if (outcome.boundary === 6) { this.audio.six(); this.audio.crowd(); }
          else if (outcome.boundary === 4) { this.audio.boundary(); this.audio.crowd(); }
          else if (outcome.runs > 0) { this.audio.hit(); }
          else { this.audio.click(); }
          this.matchScreen.showPopup(outcome.wicket ? 'OUT!' : outcome.extraType==='wide' ? 'WIDE' : outcome.extraType==='noball' ? 'NO BALL' : outcome.boundary===6 ? 'SIX!' : outcome.boundary===4 ? 'FOUR!' : outcome.runs===0 ? 'DOT' : `+${outcome.runs}`);
          this.sync();
          // auto-advance after pause
          setTimeout(() => {
            if (!this.engine) return;
            if (this.engine.state.phase === 'DELIVERY_COMPLETE') {
              this.afterDelivery();
            }
          }, 1200);
        }, 700);
      }
    }, 900);
  }

  afterDelivery() {
    if (!this.engine) return;
    const state = this.engine.state;
    // practice mode: don't end innings normally
    if (this.isPractice) {
      const inn = state.innings[state.currentInnings]!;
      // reset wicket/overs for endless practice
      if (inn.isComplete) {
        // reset innings but keep stats
        const config = state.config;
        this.engine = new MatchEngine(config);
        this.engine.setToss(config.team1Id, 'bat');
        this.engine.start();
        this.anim = createAnim();
        this.sync();
        return;
      }
    }
    // check match complete
    this.engine.next();
    this.sync();
    const s2 = this.engine.state;
    if (s2.phase === 'MATCH_COMPLETE') {
      this.audio.over();
      if (this.tournament && s2.result) {
        this.handleTournamentMatchEnd();
      } else if (!this.isPractice) {
        setTimeout(() => this.showResult(), 800);
      }
    } else if (s2.phase === 'INNINGS_BREAK') {
      this.audio.over();
    } else if (s2.phase === 'AWAITING_BATTING' || s2.phase === 'AWAITING_BOWLING') {
      this.anim = createAnim();
      this.timingPos = 0; this.timingDir = 1; this.timingActive = (s2.phase === 'AWAITING_BATTING');
      this.matchScreen.resetAccuracy();
      this.sync();
    }
  }

  nextDelivery() {
    this.audio.click();
    if (!this.engine) return;
    if (this.engine.state.phase === 'DELIVERY_COMPLETE') {
      this.afterDelivery();
    }
  }

  startSecondInnings() {
    this.audio.click();
    if (!this.engine) return;
    this.engine.startSecondInnings();
    this.anim = createAnim();
    this.timingActive = this.engine.state.phase === 'AWAITING_BATTING';
    this.sync();
  }

  showResult() {
    if (!this.engine?.state.result) return;
    (this.resultScreen as any).setResult(this.engine.state.result);
    this.ui.show('result');
  }

  playAgain() {
    this.audio.click();
    if (!this.engine) { this.ui.show('menu'); return; }
    const config = this.engine.state.config;
    this.pendingConfig = config;
    this.startMatch(config.team1Id, 'bat'); // quick restart
  }

  handleTournamentMatchEnd() {
    if (!this.engine || !this.tournament || !this.engine.state.result) return;
    const res = this.engine.state.result;
    const inn1 = this.engine.state.innings[0];
    const inn2 = this.engine.state.innings[1]!;
    const scoreA = `${inn1.runs}/${inn1.wickets}`;
    const scoreB = `${inn2.runs}/${inn2.wickets}`;
    // map to bracket order
    const match = getNextTournamentMatch(this.tournament)!;
    // determine which is a/b in match
    const aIsInn1 = inn1.battingTeamId === match.a;
    const sA = aIsInn1 ? scoreA : scoreB;
    const sB = aIsInn1 ? scoreB : scoreA;
    const winnerId = res.winnerTeamId ?? match.a;
    this.tournament = recordTournamentResult(this.tournament, winnerId, sA, sB);
    (this.tournamentScreen as any).render(this.tournament);
    setTimeout(()=> this.ui.show('tournament'), 1200);
  }

  playTournamentMatch() {
    this.audio.click();
    if (!this.tournament || !this.pendingConfig) return;
    const m = getNextTournamentMatch(this.tournament);
    if (!m) return;
    this.pendingConfig = { ...this.pendingConfig, mode: 'tournament', team1Id: m.a, team2Id: m.b, playerTeamId: this.tournament.playerTeamId, oversLimit: this.pendingConfig.oversLimit, difficulty: this.pendingConfig.difficulty };
    // go to toss
    const t1 = getTeam(m.a); const t2 = getTeam(m.b); const pt = getTeam(this.tournament.playerTeamId);
    const newToss = mountToss(t1.name, t2.name, pt.name, (call) => this.resolveToss(call), () => this.ui.show('tournament'));
    this.ui.get('toss').replaceWith(newToss); this.ui.register('toss', newToss); this.tossScreen = newToss;
    this.ui.show('toss');
  }

  simTournamentMatch() {
    this.audio.click();
    if (!this.tournament || !this.pendingConfig) return;
    const sim = simulateTournamentMatch(this.tournament, this.pendingConfig.oversLimit);
    this.tournament = recordTournamentResult(this.tournament, sim.winnerId, sim.scoreA, sim.scoreB);
    (this.tournamentScreen as any).render(this.tournament);
  }

  loop(time: number) {
    const dt = Math.min(50, time - this.lastTime || 16);
    this.lastTime = time;
    const speed = this.settings.animation === 'slow' ? 0.7 : 1;

    // timing bar for batting
    if (this.engine && this.engine.state.phase === 'AWAITING_BATTING' && this.ui.current === 'match') {
      this.timingActive = true;
      this.timingPos += this.timingDir * dt * 0.0012 * speed;
      if (this.timingPos >= 1) { this.timingPos = 1; this.timingDir = -1; }
      if (this.timingPos <= 0) { this.timingPos = 0; this.timingDir = 1; }
      this.matchScreen.setTiming(this.timingPos);
    } else {
      this.matchScreen?.setTiming(null);
    }

    // update animation
    if (this.anim.phase !== 'idle') {
      updateAnim(this.anim, dt, speed);
    }

    // render
    if (this.ui.current === 'match' && this.engine) {
      const ctx = this.matchScreen.canvas.getContext('2d');
      if (ctx) renderMatch(ctx, this.engine.state, this.anim, 1280, 720);
    }

    this.raf = requestAnimationFrame(this.loop);
  }
}



