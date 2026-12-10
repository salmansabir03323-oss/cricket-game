import type { MatchState, DeliveryOutcome } from '../core/types';
import { getTeam } from '../core/teams';

export interface AnimState {
  phase: 'idle'|'runup'|'bowling'|'batting'|'inplay'|'result';
  t: number; // 0-1
  duration: number; // ms
  ballX: number; ballY: number;
  ballTrail: {x:number;y:number}[];
  outcome: DeliveryOutcome | null;
  popup: string | null;
  popupT: number;
  batsmanSwing: number; // 0-1
  bowlerRun: number;
  cameraShake: number;
  // target for ball after hit
  hitTargetX: number; hitTargetY: number;
}

export function createAnim(): AnimState {
  return { phase:'idle', t:0, duration:1200, ballX:640, ballY:470, ballTrail:[], outcome:null, popup:null, popupT:0, batsmanSwing:0, bowlerRun:0, cameraShake:0, hitTargetX:640, hitTargetY:200 };
}

export function startDelivery(anim: AnimState) {
  anim.phase = 'bowling'; anim.t = 0; anim.duration = 1200; anim.ballTrail = []; anim.outcome = null; anim.popup = null; anim.batsmanSwing = 0; anim.bowlerRun = 0;
}
export function startBatting(anim: AnimState) {
  anim.phase = 'batting'; anim.t = 0; anim.duration = 700;
}
export function startInPlay(anim: AnimState, outcome: DeliveryOutcome) {
  anim.phase = 'inplay'; anim.t = 0; anim.duration = 900; anim.outcome = outcome;
  // decide target
  if (outcome.wicket) { anim.hitTargetX = 640; anim.hitTargetY = 430; }
  else if (outcome.boundary === 6) { anim.hitTargetX = 200 + Math.random()*880; anim.hitTargetY = 60; anim.duration = 1200; }
  else if (outcome.boundary === 4) { anim.hitTargetX = Math.random()<0.5 ? 80 : 1200; anim.hitTargetY = 200 + Math.random()*200; anim.duration = 1000; }
  else if (outcome.runs === 0) { anim.hitTargetX = 640 + (Math.random()-0.5)*120; anim.hitTargetY = 420 + Math.random()*40; anim.duration = 500; }
  else { anim.hitTargetX = 300 + Math.random()*680; anim.hitTargetY = 220 + Math.random()*180; anim.duration = 700; }
}
export function showResult(anim: AnimState, outcome: DeliveryOutcome) {
  anim.phase = 'result'; anim.t = 0; anim.duration = 800; anim.outcome = outcome;
  anim.popup = outcome.wicket ? 'OUT!' : outcome.extraType==='wide' ? 'WIDE' : outcome.extraType==='noball' ? 'NO BALL' : outcome.boundary===6 ? 'SIX!' : outcome.boundary===4 ? 'FOUR!' : outcome.runs>0 ? `${outcome.runs} RUN${outcome.runs>1?'S':''}` : 'DOT BALL';
  anim.popupT = 1;
}

function lerp(a:number,b:number,t:number){return a+(b-a)*t;}
function easeOut(t:number){return 1-Math.pow(1-t,3);}

export function updateAnim(anim: AnimState, dt: number, speed: number) {
  const d = dt * speed;
  anim.t = Math.min(1, anim.t + d / anim.duration);
  anim.popupT = Math.max(0, anim.popupT - dt/1400);
  anim.cameraShake = Math.max(0, anim.cameraShake - dt/500);

  if (anim.phase === 'bowling') {
    const t = easeOut(anim.t);
    // ball from bowler (640, 250) to batsman (640, 470)
    anim.ballX = 640 + Math.sin(anim.t*2)*10;
    anim.ballY = lerp(250, 460, t);
    anim.bowlerRun = Math.min(1, anim.t*2);
    if (anim.t >= 1) { anim.phase = 'batting'; anim.t = 0; anim.duration = 650; }
  } else if (anim.phase === 'batting') {
    anim.batsmanSwing = Math.sin(anim.t * Math.PI);
    anim.ballX = 640;
    anim.ballY = 465;
  } else if (anim.phase === 'inplay') {
    const t = easeOut(anim.t);
    anim.ballX = lerp(640, anim.hitTargetX, t);
    const arc = (anim.outcome?.boundary===6 ? 180 : anim.outcome?.boundary===4 ? 80 : 30) * Math.sin(t*Math.PI);
    anim.ballY = lerp(460, anim.hitTargetY, t) - arc;
    anim.ballTrail.push({x:anim.ballX,y:anim.ballY});
    if (anim.ballTrail.length > 18) anim.ballTrail.shift();
  }
}

export function renderMatch(ctx: CanvasRenderingContext2D, state: MatchState, anim: AnimState, w: number, h: number) {
  ctx.save();
  ctx.clearRect(0,0,w,h);
  const shake = anim.cameraShake * 4;
  ctx.translate((Math.random()-0.5)*shake, (Math.random()-0.5)*shake);

  // sky/stadium
  const sky = ctx.createLinearGradient(0,0,0,h*0.45);
  sky.addColorStop(0,'#0a1830'); sky.addColorStop(1,'#1a3a5a');
  ctx.fillStyle = sky; ctx.fillRect(0,0,w,h*0.45);

  // stadium lights
  for (const lx of [180, 480, 800, 1100]) {
    ctx.fillStyle = '#cfd8dc'; ctx.fillRect(lx-4, 40, 8, 160);
    ctx.fillStyle = '#fff9c4';
    ctx.beginPath(); ctx.ellipse(lx, 38, 28, 10, 0, 0, Math.PI*2); ctx.fill();
    const glow = ctx.createRadialGradient(lx, 60, 10, lx, 200, 220);
    glow.addColorStop(0,'rgba(255,255,200,0.18)'); glow.addColorStop(1,'rgba(255,255,200,0)');
    ctx.fillStyle = glow; ctx.fillRect(lx-220, 0, 440, 360);
  }
  // crowd band
  ctx.fillStyle = '#142a3a';
  ctx.fillRect(0, 170, w, 90);
  for (let i=0;i<120;i++) {
    const x = (i*11) % w; const y = 185 + (i%5)*10;
    ctx.fillStyle = ['#e53935','#f5c542','#43a047','#1e88e5','#eeeeee'][i%5];
    ctx.fillRect(x, y, 6, 8);
  }

  // ground
  const grass = ctx.createRadialGradient(w/2,h*0.7,50,w/2,h*0.7,520);
  grass.addColorStop(0,'#4caf50'); grass.addColorStop(1,'#1b5e20');
  ctx.fillStyle = grass;
  ctx.beginPath(); ctx.ellipse(w/2, h*0.68, 620, 300, 0, 0, Math.PI*2); ctx.fill();

  // boundary rope
  ctx.strokeStyle = '#f5f5f5'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(w/2, h*0.68, 590, 280, 0, 0, Math.PI*2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(w/2, h*0.68, 560, 260, 0, 0, Math.PI*2); ctx.stroke();

  // pitch
  ctx.fillStyle = '#d7c89a';
  roundRect(ctx, w/2-70, h*0.35, 140, 320, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
  // creases
  ctx.strokeRect(w/2-55, h*0.38, 110, 2);
  ctx.strokeRect(w/2-55, h*0.75, 110, 2);
  ctx.strokeRect(w/2-25, h*0.35, 2, 50);
  ctx.strokeRect(w/2+23, h*0.35, 2, 50);
  ctx.strokeRect(w/2-25, h*0.70, 2, 50);
  ctx.strokeRect(w/2+23, h*0.70, 2, 50);

  // stumps
  drawStumps(ctx, w/2, h*0.38);
  drawStumps(ctx, w/2, h*0.76);

  // fielders (simple)
  const fielders = [[250,420],[400,300],[640,280],[880,300],[1030,420],[250,560],[500,600],[780,600],[1030,560]];
  fielders.forEach((p,i) => {
    const bob = Math.sin(Date.now()/300 + i)*2;
    ctx.fillStyle = '#1565c0';
    ctx.beginPath(); ctx.arc(p[0], p[1]+bob, 8, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ffd54f'; ctx.fillRect(p[0]-4, p[1]-18+bob, 8, 10);
  });

  // bowler
  const bowlerY = lerp(240, 300, anim.bowlerRun*0.5);
  drawPlayer(ctx, w/2, bowlerY, '#e53935', anim.phase==='bowling', false);

  // batsman
  drawPlayer(ctx, w/2+10, h*0.72, getTeam(state.innings[state.currentInnings]!.battingTeamId).color, false, true, anim.batsmanSwing);

  // ball
  if (anim.phase !== 'idle') {
    // trail
    if (anim.ballTrail.length > 1) {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(anim.ballTrail[0].x, anim.ballTrail[0].y);
      for (const p of anim.ballTrail) ctx.lineTo(p.x,p.y);
      ctx.stroke();
    }
    ctx.fillStyle = '#d32f2f';
    ctx.beginPath(); ctx.arc(anim.ballX, anim.ballY, 6, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
  } else {
    // ball at bowler hand
    ctx.fillStyle = '#d32f2f'; ctx.beginPath(); ctx.arc(w/2+10, 250, 5, 0, Math.PI*2); ctx.fill();
  }

  // popup
  if (anim.popup && anim.popupT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, anim.popupT*1.5);
    ctx.font = 'bold 72px Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = anim.outcome?.wicket ? '#ff6b6b' : '#f5c542';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 6;
    ctx.strokeText(anim.popup, w/2, h*0.45);
    ctx.fillText(anim.popup, w/2, h*0.45);
    ctx.restore();
  }

  // phase hint
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, h-36, w, 36);
  ctx.fillStyle = '#e8f5e9'; ctx.font = '14px Segoe UI, sans-serif'; ctx.textAlign = 'center';
  const hint = state.phase === 'AWAITING_BATTING' ? 'Choose your shot and direction!' :
    state.phase === 'AWAITING_BOWLING' ? 'Pick a delivery, aim, and bowl!' :
    state.phase === 'BALL_RUNNING' ? 'Ball in play...' :
    state.phase === 'DELIVERY_COMPLETE' ? (state.lastOutcome?.commentary ?? '') :
    state.phase === 'INNINGS_BREAK' ? `Target: ${state.target}` : '';
  ctx.fillText(hint, w/2, h-14);

  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x:number,y:number,w:number,h:number,r:number){
  ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
function drawStumps(ctx: CanvasRenderingContext2D, x:number, y:number) {
  ctx.fillStyle = '#f5f0d0';
  for (let i=-1;i<=1;i++) ctx.fillRect(x+i*6-1, y-22, 3, 24);
  ctx.fillStyle = '#d7c89a'; ctx.fillRect(x-8, y-24, 16, 2);
}
function drawPlayer(ctx: CanvasRenderingContext2D, x:number, y:number, color:string, bowling:boolean, batting:boolean, swing=0) {
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y+18, 14, 5, 0,0,Math.PI*2); ctx.fill();
  // legs
  ctx.strokeStyle = '#f5f5f5'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x-4,y+2); ctx.lineTo(x-6,y+16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x+4,y+2); ctx.lineTo(x+6,y+16); ctx.stroke();
  // body
  ctx.fillStyle = color; roundRect(ctx, x-9, y-18, 18, 22, 4); ctx.fill();
  // head
  ctx.fillStyle = '#ffcc99'; ctx.beginPath(); ctx.arc(x, y-24, 7, 0, Math.PI*2); ctx.fill();
  // helmet/cap
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y-26, 7, Math.PI, 0); ctx.fill();
  // bat or arm
  ctx.strokeStyle = '#ffcc99'; ctx.lineWidth = 3;
  if (batting) {
    const angle = -0.5 + swing * 1.6;
    ctx.beginPath(); ctx.moveTo(x+8,y-8); ctx.lineTo(x+18, y+2); ctx.stroke();
    // bat
    ctx.save(); ctx.translate(x+18, y+2); ctx.rotate(angle);
    ctx.fillStyle = '#deb887'; ctx.fillRect(-2, -2, 5, 28);
    ctx.restore();
  } else if (bowling) {
    ctx.beginPath(); ctx.moveTo(x-8,y-10); ctx.lineTo(x-20,y-25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+8,y-10); ctx.lineTo(x+18,y); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(x-8,y-8); ctx.lineTo(x-16,y+4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x+8,y-8); ctx.lineTo(x+16,y+4); ctx.stroke();
  }
}
