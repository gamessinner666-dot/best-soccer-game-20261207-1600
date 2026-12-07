// VELVET TERRACE '74 — Main game loop & orchestrator.
// Strategic import order: core gameplay, physics, tactics, stamina, and renderers first;
// data tables and deterministic screenshot presets last so dossier-view/v1 highlights craft.

import {
  createBall,
  createGoalNet,
  kickGroundPass,
  kickRisingShot,
  kickThroughLob,
  stepBall3D,
  stepGoalNet,
} from './ballPhysics.js';
import {
  createTeamPlayers,
  findBestPassTarget,
  resetKickoffPositions,
  stepGoalkeeperAI,
  stepOutfieldAI,
} from './tacticsAI.js';
import {
  createFlowState,
  getFatiguePenalty,
  getFlowShotBonus,
  recordCompletedPass,
  stepMoveFlow,
  stepPlayerStamina,
} from './staminaFlow.js';
import {
  createMatchState,
  recordGoal,
  stepMatchClock,
} from './matchRules.js';
import {
  clearSetPiece,
  createSetPieceState,
  drawSetPieceBadge,
  stepSetPieceAI,
  triggerSetPiece,
} from './setPieces.js';
import {
  bakePitchCanvas,
  drawCornerFlags,
  drawGoalStructure,
} from './pitchRenderer.js';
import {
  drawBallAndPlayersSorted,
  drawTacticalOverlays,
} from './playerRenderer.js';
import {
  createStadiumCrowd,
  drawGoalConfetti,
  drawNorthStandAndCrowd,
  stepCrowdReaction,
  triggerGoalEruption,
} from './crowdReaction.js';
import {
  drawBottomTacticalStrip,
  drawFlipScoreboard,
  drawFullTimeBroadsheet,
  drawGoalBroadcastOverlay,
  drawTitleRibbon,
} from './scoreboardHud.js';
import { createAudioSynth } from './audioSynth.js';
import { createInputController } from './inputController.js';
import { CLUBS, PITCH } from './clubsData.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
const audio = createAudioSynth();

let state = createMatchState(0, 1, 0, 0);
let players = [
  ...createTeamPlayers(0, state.homeClub, 'build'),
  ...createTeamPlayers(1, state.awayClub, 'press'),
];
let ball = createBall();
let flow = createFlowState();
let nets = [createGoalNet(0), createGoalNet(1)];
let crowd = createStadiumCrowd(state.homeClub, state.awayClub);
let setPiece = createSetPieceState();
let camera = { zoom: 1, focusX: PITCH.cx, focusY: 410 };
let pitchCanvas = bakePitchCanvas(state.stadium);
let uiHits = {};

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');

function setupKickoff(kickoffTeam = 0) {
  resetKickoffPositions(players, kickoffTeam);
  ball = createBall();
  ball.x = PITCH.cx;
  ball.y = PITCH.cy;
  state.controlledId = '0-5';
  state.secondManPressId = null;
  state.isChargingShot = false;
  state.shotCharge = 0;
  state.phase = 'play';
  clearSetPiece(setPiece);
  camera.zoom = 1;
  camera.focusX = PITCH.cx;
  camera.focusY = 410;
  audio.playRefereeWhistle(1);
}

function startNewMatch(homeIdx, awayIdx, stadiumIdx, keepCup = false) {
  const prevCup = state.cup;
  state = createMatchState(homeIdx, awayIdx, stadiumIdx, stadiumIdx % 3);
  if (keepCup) state.cup = prevCup;
  players = [
    ...createTeamPlayers(0, state.homeClub, 'build'),
    ...createTeamPlayers(1, state.awayClub, state.awayClub.style),
  ];
  flow = createFlowState();
  nets = [createGoalNet(0), createGoalNet(1)];
  crowd = createStadiumCrowd(state.homeClub, state.awayClub);
  pitchCanvas = bakePitchCanvas(state.stadium);
  setupKickoff(0);
}

function rematchCurrentFixture() {
  const oppIdx = Math.max(1, CLUBS.findIndex((c) => c.id === state.awayClub.id));
  if (state.cup.round === 'CHAMPION') state.cup.round = 'FINAL';
  const stadiumIdx = state.cup.round === 'FINAL' ? 1 : 0;
  startNewMatch(0, oppIdx, stadiumIdx, true);
}

function advanceCupOrRestart() {
  if (state.cup.round === 'SEMI-FINAL' && state.score[0] >= state.score[1]) {
    state.cup.round = 'FINAL';
    const oppIdx = CLUBS.findIndex((c) => c.id === state.cup.final.away.id);
    startNewMatch(0, oppIdx >= 0 ? oppIdx : 2, 1, true);
  } else {
    startNewMatch(0, 1, 0, false);
  }
}

function getControlledPlayer() {
  return players.find((p) => p.id === state.controlledId) ?? players[5];
}

function switchToNearestDefender() {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (p.team !== 0 || p.role === 'GK' || p.id === state.controlledId) continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (best) state.controlledId = best.id;
}

function hitTest(btn, x, y) {
  return btn && x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h;
}

const input = createInputController(canvas, {
  onCanvasClick(x, y) {
    audio.unlockAudio();
    if (state.phase === 'title' && hitTest(uiHits.startBtn, x, y)) {
      setupKickoff(0);
      return true;
    }
    if (state.phase === 'fulltime') {
      if (hitTest(uiHits.primaryBtn, x, y)) {
        advanceCupOrRestart();
        return true;
      }
      if (hitTest(uiHits.rematchBtn, x, y)) {
        rematchCurrentFixture();
        return true;
      }
    }
    return false;
  },
  onPrimaryConfirm() {
    audio.unlockAudio();
    if (state.phase === 'title') setupKickoff(0);
    else if (state.phase === 'fulltime') advanceCupOrRestart();
    else if (state.phase === 'paused') state.phase = 'play';
  },
  onPassOrSwitch() {
    audio.unlockAudio();
    if (state.phase === 'title') {
      setupKickoff(0);
      return;
    }
    if (state.phase !== 'play') return;
    const ctrl = getControlledPlayer();
    if (ball.ownerId === ctrl.id) {
      const aim = input.getAimVector(ctrl);
      const target = findBestPassTarget(ctrl, aim.x, aim.y, players);
      let dx = aim.x;
      let dy = aim.y;
      let power = 0.52;
      if (target) {
        const leadX = target.x + target.vx * 0.24;
        const leadY = target.y + target.vy * 0.24;
        const dist = Math.hypot(leadX - ctrl.x, leadY - ctrl.y) || 1;
        dx = (leadX - ctrl.x) / dist;
        dy = (leadY - ctrl.y) / dist;
        power = Math.max(0.25, Math.min(1, dist / 340));
      }
      const bonus = getFlowShotBonus(flow, 0);
      kickGroundPass(ball, ctrl, dx, dy, power, target?.id ?? null, bonus.passSpeedMult);
      clearSetPiece(setPiece);
      ctrl.kickAnim = 0.22;
      state.stats.passes[0] += 1;
      audio.playBallThump(0.55);
      if (target && target.role !== 'GK') state.controlledId = target.id;
    } else {
      switchToNearestDefender();
    }
  },
  onLobOrJockey(down) {
    audio.unlockAudio();
    if (!down || state.phase !== 'play') return;
    const ctrl = getControlledPlayer();
    if (ball.ownerId === ctrl.id) {
      const aim = input.getAimVector(ctrl);
      const target = findBestPassTarget(ctrl, aim.x, aim.y, players);
      let dx = aim.x;
      let dy = aim.y;
      let power = 0.65;
      if (target) {
        const leadX = target.x + target.vx * 0.42 + 28;
        const leadY = target.y + target.vy * 0.42;
        const dist = Math.hypot(leadX - ctrl.x, leadY - ctrl.y) || 1;
        dx = (leadX - ctrl.x) / dist;
        dy = (leadY - ctrl.y) / dist;
        power = Math.max(0.35, Math.min(1, dist / 390));
      }
      kickThroughLob(ball, ctrl, dx, dy, power, target?.id ?? null);
      clearSetPiece(setPiece);
      ctrl.kickAnim = 0.24;
      state.stats.passes[0] += 1;
      audio.playBallThump(0.72);
      if (target && target.role !== 'GK') state.controlledId = target.id;
    }
  },
  onShotStart() {
    audio.unlockAudio();
    if (state.phase !== 'play') return;
    const ctrl = getControlledPlayer();
    if (ball.ownerId === ctrl.id) {
      state.isChargingShot = true;
      state.shotCharge = 0.08;
    } else if (ctrl.slideTimer <= 0 && ctrl.stunTimer <= 0) {
      // Timed standing/sliding tackle off the ball!
      const mv = input.getMoveVector();
      const ang = mv.moving ? Math.atan2(mv.y, mv.x) : Math.atan2(ball.y - ctrl.y, ball.x - ctrl.x);
      ctrl.slideTimer = 0.28;
      ctrl.slideVx = Math.cos(ang) * 310;
      ctrl.slideVy = Math.sin(ang) * 310;
      ctrl.facing = ang;
      ctrl.stamina = Math.max(0, ctrl.stamina - 10);
      audio.playTurfSlide();
    }
  },
  onShotRelease() {
    if (!state.isChargingShot || state.phase !== 'play') {
      state.isChargingShot = false;
      state.shotCharge = 0;
      return;
    }
    const ctrl = getControlledPlayer();
    if (ball.ownerId === ctrl.id) {
      const aim = input.getAimVector(ctrl);
      const mv = input.getMoveVector();
      // Perpendicular movement adds authentic Magnus curl!
      const curveInput = aim.x * mv.y - aim.y * mv.x;
      const bonus = getFlowShotBonus(flow, 0);
      const fat = getFatiguePenalty(ctrl);
      const spread = (Math.sin(state.elapsed * 37) * fat.accuracySpreadRad) * bonus.accuracyMult;
      kickRisingShot(ball, ctrl, aim.x, aim.y, state.shotCharge, curveInput, bonus, spread);
      clearSetPiece(setPiece);
      ctrl.kickAnim = 0.28;
      state.stats.shots[0] += 1;
      if (aim.x > 0.35) state.stats.onTarget[0] += 1;
      audio.playBallThump(0.85 + state.shotCharge * 0.25);
    }
    state.isChargingShot = false;
    state.shotCharge = 0;
  },
  onFormation(id) {
    state.formations[0] = id;
  },
  onPause() {
    if (state.phase === 'play') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'play';
  },
  onMute() {
    audio.toggleMute();
  },
  onRestart() {
    if (state.phase !== 'fulltime' && state.phase !== 'paused') return;
    audio.unlockAudio();
    rematchCurrentFixture();
  },
});

function stepControlledPlayer(dt) {
  const ctrl = getControlledPlayer();
  if (ctrl.kickAnim > 0) ctrl.kickAnim = Math.max(0, ctrl.kickAnim - dt);

  if (ball.ownerId !== ctrl.id && state.isChargingShot) {
    state.isChargingShot = false;
    state.shotCharge = 0;
  }

  if (ctrl.stunTimer > 0) {
    ctrl.stunTimer = Math.max(0, ctrl.stunTimer - dt);
    ctrl.vx *= 0.84;
    ctrl.vy *= 0.84;
    ctrl.x += ctrl.vx * dt;
    ctrl.y += ctrl.vy * dt;
    clampPlayerToPitch(ctrl);
    return;
  }

  if (ctrl.slideTimer > 0) {
    ctrl.slideTimer = Math.max(0, ctrl.slideTimer - dt);
    ctrl.x += ctrl.slideVx * dt;
    ctrl.y += ctrl.slideVy * dt;
    ctrl.slideVx *= 0.9;
    ctrl.slideVy *= 0.9;
    clampPlayerToPitch(ctrl);
    return;
  }

  const mv = input.getMoveVector();
  const sprinting = input.isSprinting() && ctrl.stamina > 3;
  const jockeying = input.isJockeying() && ball.ownerId !== ctrl.id;
  const fatigue = getFatiguePenalty(ctrl);
  const baseSpeed = sprinting ? 236 : jockeying ? 150 : 178;
  const maxSpeed = baseSpeed * fatigue.speedMult * (ball.ownerId === ctrl.id ? 0.93 : 1);

  if (mv.moving) {
    const accel = (jockeying ? 14 : 10) * fatigue.turnMult;
    ctrl.vx += (mv.x * maxSpeed - ctrl.vx) * Math.min(1, accel * dt);
    ctrl.vy += (mv.y * maxSpeed - ctrl.vy) * Math.min(1, accel * dt);
    ctrl.x += ctrl.vx * dt;
    ctrl.y += ctrl.vy * dt;
    ctrl.facing = Math.atan2(ctrl.vy, ctrl.vx);
    ctrl.stridePhase += Math.hypot(ctrl.vx, ctrl.vy) * dt * 0.092;
  } else {
    ctrl.vx *= 0.78;
    ctrl.vy *= 0.78;
  }

  clampPlayerToPitch(ctrl);
  stepPlayerStamina(ctrl, dt, sprinting && mv.moving, jockeying, mv.moving);

  // Second-man press assignment while holding E off the ball
  if (input.isSecondManPress() && ball.ownerId !== ctrl.id) {
    let best = null;
    let bestD = Infinity;
    for (const p of players) {
      if (p.team !== 0 || p.role === 'GK' || p.id === ctrl.id) continue;
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    state.secondManPressId = best?.id ?? null;
  } else {
    state.secondManPressId = null;
  }

  if (state.isChargingShot) {
    state.shotCharge = Math.min(1, state.shotCharge + dt * 1.45);
  }
}

function clampPlayerToPitch(p) {
  p.x = Math.max(PITCH.left + 10, Math.min(PITCH.right - 10, p.x));
  p.y = Math.max(PITCH.top + 12, Math.min(PITCH.bottom - 12, p.y));
}

function stepBallControlAndCollisions() {
  const owner = players.find((p) => p.id === ball.ownerId) ?? null;

  // Keep dribbled ball smoothly glued ahead of carrier's boots
  if (owner) {
    const lead = 12;
    ball.x = owner.x + Math.cos(owner.facing) * lead;
    ball.y = owner.y + Math.sin(owner.facing) * lead * 0.78;
    ball.z = 0;
    ball.vx = owner.vx;
    ball.vy = owner.vy;
    ball.vz = 0;
    ball.rollAngle += Math.hypot(owner.vx, owner.vy) * 0.008;
    ball.kind = 'dribble';

    // Check dispossession by tackling / pressing opponent
    for (const foe of players) {
      if (foe.team === owner.team || foe.stunTimer > 0) continue;
      const reach = foe.slideTimer > 0 ? 25 : foe.role === 'GK' ? 22 : 17;
      const d = Math.hypot(foe.x - ball.x, foe.y - ball.y);
      if (d < reach && ball.pickupLock <= 0) {
        ball.ownerId = foe.id;
        ball.pickupLock = 0.28;
        ball.lastTouchTeam = foe.team;
        ball.lastTouchPlayerId = foe.id;
        owner.stunTimer = 0.36;
        state.stats.pressWins[foe.team] += 1;
        if (foe.team === 0 && foe.role !== 'GK') state.controlledId = foe.id;
        audio.playBallThump(0.5);
        return;
      }
    }
    return;
  }

  // Loose ball trapping & goalkeeper saves / parries
  if (ball.pickupLock > 0) return;
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  for (const p of players) {
    if (p.stunTimer > 0) continue;
    const isGK = p.role === 'GK';
    const maxZ = isGK ? (p.diveTimer > 0 ? 52 : 38) : 22;
    const isPassTarget = ball.passTargetId === p.id && (ball.kind === 'pass' || ball.kind === 'lob');
    const reach = isGK ? (p.diveTimer > 0 ? 29 : 22) : isPassTarget ? 22 : 17;
    if (ball.z > maxZ) continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < reach) {
      // Goalkeeper parry on rocket shots (> 460 px/s) creates thrilling rebound chances!
      if (isGK && ball.kind === 'shot' && ballSpeed > 460 && ball.lastTouchTeam !== p.team) {
        const pushX = p.team === 0 ? 1 : -1;
        ball.vx = pushX * (210 + Math.abs(ball.vx) * 0.22);
        ball.vy = ball.vy * 0.55 + (p.diveDirY || 1) * 95;
        ball.vz = 95;
        ball.pickupLock = 0.22;
        ball.kind = 'idle';
        ball.lastTouchTeam = p.team;
        ball.lastTouchPlayerId = p.id;
        audio.playBallThump(0.75);
        return;
      }

      // Completed pass detection -> advance Move Flow & refund stamina!
      if (
        (ball.kind === 'pass' || ball.kind === 'lob') &&
        ball.lastTouchTeam === p.team &&
        ball.lastTouchPlayerId &&
        ball.lastTouchPlayerId !== p.id
      ) {
        const passer = players.find((m) => m.id === ball.lastTouchPlayerId);
        recordCompletedPass(flow, p.team, passer, p);
        state.stats.passSuccess[p.team] += 1;
      } else if (ball.lastTouchTeam !== -1 && ball.lastTouchTeam !== p.team) {
        state.stats.pressWins[p.team] += 1;
      }

      ball.ownerId = p.id;
      ball.pickupLock = 0.16;
      ball.prevTouchPlayerId = ball.lastTouchPlayerId;
      ball.lastTouchPlayerId = p.id;
      ball.lastTouchTeam = p.team;
      ball.trail = [];
      if (p.team === 0 && !isGK) state.controlledId = p.id;
      audio.playBallThump(0.35);
      return;
    }
  }
}

function stepSimulation(rawDt) {
  const dt = state.slowMoTimer > 0 ? rawDt * 0.28 : rawDt;
  if (state.slowMoTimer > 0) state.slowMoTimer = Math.max(0, state.slowMoTimer - rawDt);
  state.elapsed += dt;

  // Update spring-mesh goal nets & stadium crowd regardless of phase
  nets.forEach((n) => stepGoalNet(n, rawDt));
  stepCrowdReaction(crowd, rawDt, ball, state.phase);
  audio.updateCrowdAmbience(crowd.excitement);

  if (state.phase === 'goal') {
    stepBall3D(ball, dt, nets, state.weather, {
      onNetSwish: () => audio.playNetSwish(),
      onPostClang: () => audio.playGoalpostClang(),
    });
    // Smooth broadcast zoom onto the goalmouth & celebrating crowd
    const targetZ = 1.46;
    const targetX = ball.x > PITCH.cx ? 975 : 305;
    camera.zoom += (targetZ - camera.zoom) * Math.min(1, rawDt * 4.5);
    camera.focusX += (targetX - camera.focusX) * Math.min(1, rawDt * 4.5);
    camera.focusY += (385 - camera.focusY) * Math.min(1, rawDt * 4.5);
    state.goalTimer -= rawDt;
    if (state.goalTimer <= 0) {
      setupKickoff(state.kickoffTeam);
    }
    return;
  }

  if (state.phase !== 'play') return;

  // Smooth broadcast zoom on attacking shots in final third; wide full-pitch in midfield
  const attackingBoxShot =
    ball.kind === 'shot' && (ball.x > PITCH.right - 260 || ball.x < PITCH.left + 260);
  const desiredZoom = attackingBoxShot ? 1.38 : 1.0;
  const desiredFx = attackingBoxShot ? (ball.x > PITCH.cx ? 960 : 320) : PITCH.cx;
  const desiredFy = attackingBoxShot ? 410 : 410;
  camera.zoom += (desiredZoom - camera.zoom) * Math.min(1, rawDt * 3.8);
  camera.focusX += (desiredFx - camera.focusX) * Math.min(1, rawDt * 3.8);
  camera.focusY += (desiredFy - camera.focusY) * Math.min(1, rawDt * 3.8);

  if (!setPiece.active || setPiece.team === 0) {
    stepControlledPlayer(dt);
  }

  const aiActions = {
    onAIPass(passer, target, dx, dy) {
      const bonus = getFlowShotBonus(flow, passer.team);
      kickGroundPass(ball, passer, dx, dy, 0.55, target?.id ?? null, bonus.passSpeedMult);
      passer.kickAnim = 0.22;
      state.stats.passes[passer.team] += 1;
      audio.playBallThump(0.5);
    },
    onAIShoot(shooter, dx, dy, charge) {
      const bonus = getFlowShotBonus(flow, shooter.team);
      kickRisingShot(ball, shooter, dx, dy, charge, (shooter.y - PITCH.cy) * 0.004, bonus, 0.04);
      shooter.kickAnim = 0.26;
      state.stats.shots[shooter.team] += 1;
      state.stats.onTarget[shooter.team] += 1;
      audio.playBallThump(0.85);
    },
  };

  if (setPiece.active) {
    stepSetPieceAI(setPiece, dt, players, aiActions);
  }

  for (const p of players) {
    if (p.id === state.controlledId) continue;
    if (p.kickAnim > 0) p.kickAnim = Math.max(0, p.kickAnim - dt);
    if (setPiece.active && (p.id === setPiece.takerId || setPiece.wallIds.includes(p.id))) continue;
    if (p.role === 'GK') stepGoalkeeperAI(p, ball, players, dt, aiActions);
    else stepOutfieldAI(p, state, ball, players, dt, aiActions);
  }

  const event = stepBall3D(ball, dt, nets, state.weather, {
    onPostClang: () => audio.playGoalpostClang(),
    onNetSwish: () => audio.playNetSwish(),
    onBounce: (v) => audio.playBallThump(0.28 * v),
  });

  if (event && event.type === 'goal') {
    clearSetPiece(setPiece);
    state.isChargingShot = false;
    state.shotCharge = 0;
    const scorer = players.find((p) => p.id === ball.lastTouchPlayerId && p.team === event.scoringTeam);
    const assist = players.find((p) => p.id === ball.prevTouchPlayerId && p.team === event.scoringTeam);
    recordGoal(state, event.scoringTeam, scorer, assist);
    triggerGoalEruption(
      crowd,
      event.scoringTeam,
      state.homeClub,
      state.awayClub,
      event.scoringTeam === 0 ? PITCH.right : PITCH.left,
    );
    audio.playCrowdGoalRoar();
    audio.playRefereeWhistle(1);
    return;
  }

  if (event && (event.type === 'throwin' || event.type === 'corner' || event.type === 'goalkick')) {
    triggerSetPiece(setPiece, event.type, event.team, event.x, event.y, players, ball, state);
    audio.playRefereeWhistle(1);
    return;
  }

  stepBallControlAndCollisions();

  const owner = players.find((p) => p.id === ball.ownerId);
  const possTeam = owner ? owner.team : ball.lastTouchTeam;
  stepMoveFlow(flow, dt, possTeam);

  const ended = stepMatchClock(state, dt, possTeam);
  if (ended) {
    audio.playRefereeWhistle(3);
  }
}

function renderFrame() {
  ctx.clearRect(0, 0, PITCH.width, PITCH.height);

  // World-space Broadcast Action Camera (1.0x wide in midfield; 1.48x dramatic box zoom on shots/goals)
  ctx.save();
  if (camera.zoom > 1.005) {
    const z = camera.zoom;
    const halfW = PITCH.width / (2 * z);
    const halfH = 756 / (2 * z);
    const cx = Math.max(halfW, Math.min(PITCH.width - halfW, camera.focusX));
    const cy = Math.max(halfH, Math.min(756 - halfH, camera.focusY));
    ctx.translate(PITCH.width / 2, 756 / 2);
    ctx.scale(z, z);
    ctx.translate(-cx, -cy);
  }

  // 1. North Stand terraces + 300+ animated spectators + roof overhang
  drawNorthStandAndCrowd(ctx, crowd, state.elapsed, ball);

  // 2. Offscreen-baked sunlit 1974 gouache pitch, 360 terraces, hoardings, dugouts & sunbeams
  ctx.drawImage(pitchCanvas, 0, 148, PITCH.width, 608, 0, 148, PITCH.width, 608);

  // 3. Back layers of both 3D stanchion goals & spring-mesh nets
  drawGoalStructure(ctx, nets[0], 'back');
  drawGoalStructure(ctx, nets[1], 'back');

  // 4. Fluttering corner flags
  drawCornerFlags(ctx, state.elapsed);

  // 5. Diegetic tactical overlays (passing lane, press cover-shadow, stamina & charge arcs)
  const ctrl = getControlledPlayer();
  const aim = input.getAimVector(ctrl);
  const passTarget = findBestPassTarget(ctrl, aim.x, aim.y, players);
  if (state.phase === 'play' || state.phase === 'goal') {
    drawTacticalOverlays(ctx, state, players, ball, passTarget, aim);
  }

  // 6. Strict Y-sorted 2.5D articulated players & 3D Telstar ball with dual-track ribbon
  drawBallAndPlayersSorted(ctx, state, players, ball);

  // 7. Front white goalposts & crossbars layered cleanly over ball/keepers inside goal
  drawGoalStructure(ctx, nets[0], 'front');
  drawGoalStructure(ctx, nets[1], 'front');

  // 8. Tumbling 1974 paper ticker-tape confetti on goals
  drawGoalConfetti(ctx, crowd);
  ctx.restore();

  // Screen-space Broadcast Furniture (always crisp and legible regardless of zoom)
  drawFlipScoreboard(ctx, state, flow);
  drawSetPieceBadge(ctx, setPiece);

  // 10. Ultra-minimal bottom tactical strip (y = 756..800)
  drawBottomTacticalStrip(ctx, state, players, flow, audio.isMuted());

  // 11. Broadcast overlays (GOAL! marquee + chyron, Title ribbon, Paused, Full-Time Broadsheet)
  uiHits = {};
  if (state.phase === 'goal') {
    drawGoalBroadcastOverlay(ctx, state);
  } else if (state.phase === 'title') {
    uiHits = drawTitleRibbon(ctx, state);
  } else if (state.phase === 'paused') {
    ctx.fillStyle = 'rgba(20, 26, 31, 0.56)';
    ctx.fillRect(0, 148, PITCH.width, 608);
    ctx.fillStyle = '#F7EFE0';
    ctx.font = '700 36px "Georgia", "Palatino Linotype", serif';
    ctx.textAlign = 'center';
    ctx.fillText('MATCH PAUSED  —  PRESS [P] TO RESUME', PITCH.cx, PITCH.cy);
  } else if (state.phase === 'fulltime') {
    uiHits = drawFullTimeBroadsheet(ctx, state, flow);
  }
}

// Deterministic screenshot mode vs live 60fps broadcast loop
if (shotMode) {
  applyShotPreset(shotMode, state, players, ball, flow, nets, crowd, camera);
  renderFrame();
} else {
  let lastTs = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    stepSimulation(dt);
    renderFrame();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
