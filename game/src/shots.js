// Deterministic ?shot= state composer for capturing real browser renders of live gameplay.
// Supports ?shot=cover | rising | goal | fulltime (imported last so core modules lead the outline).

import { deformGoalNet, spawnKickSpray } from './ballPhysics.js';
import { PITCH } from './clubsData.js';
import { triggerGoalEruption } from './crowdReaction.js';

export function applyShotPreset(shotName, state, players, ball, flow, nets, crowd, camera) {
  if (!shotName) return false;
  if (camera) {
    camera.zoom = 1;
    camera.focusX = PITCH.cx;
    camera.focusY = 410;
  }

  // Common realistic mid-match baseline
  state.score = [2, 1];
  state.clockSec = 134.5; // 67:15 · 2ND HALF
  state.elapsed = 14.2;
  state.formations = ['build', 'press'];
  state.stats = {
    shots: [9, 5],
    onTarget: [6, 3],
    passes: [42, 31],
    passSuccess: [37, 24],
    possessionSec: [78, 56],
    pressWins: [6, 3],
  };

  if (shotName === 'cover') {
    // Shot 1 (Cover): Full sunlit stadium, BOTH 3D goals visible, crisp 6v6 passing triangle
    // mid-move with a traveling pass across center-right & live Move Flow x2!
    state.phase = 'play';
    state.controlledId = '0-5';
    flow.team = 0;
    flow.chain = 2;
    flow.timer = 2.1;
    flow.bestChainHome = 4;
    flow.bestChainAway = 2;

    placeTeam(players, 0, [
      [114, 460, 0, 96],
      [304, 332, 0.1, 88],
      [318, 582, -0.1, 91],
      [518, 422, 0.28, 82], // Passer (#8 M. CONTI) just struck crisp pass
      [776, 304, 0.15, 84], // Right-channel diagonal runner (#10 P. FERRI)
      [754, 514, -0.22, 86], // Striker (#9 L. BELLINI) receiving in space
    ]);
    placeTeam(players, 1, [
      [1164, 460, Math.PI, 95],
      [932, 368, Math.PI - 0.12, 74],
      [948, 548, Math.PI + 0.12, 78],
      [648, 366, Math.PI - 0.3, 62],
      [598, 558, Math.PI + 0.2, 30], // Fatigued pressing midfielder
      [436, 462, Math.PI, 80],
    ]);

    // Give passer kick follow-through and receiver diagonal run arrow
    players[3].kickAnim = 0.22;
    players[4].makingRun = true;
    players[5].makingRun = true;
    players[5].vx = 140;
    players[5].vy = -25;

    // Traveling ground pass zipping cleanly across sunlit center turf from #8 Conti to #9 Bellini
    ball.ownerId = null;
    ball.x = 674;
    ball.y = 482;
    ball.z = 7;
    ball.vx = 430;
    ball.vy = 110;
    ball.vz = 18;
    ball.kind = 'pass';
    ball.passTargetId = '0-5';
    ball.trail = buildArcTrail(526, 426, 0, 674, 482, 7, 10, 14);
    spawnKickSpray(ball, 0.96, 0.24, 10);
    return true;
  }

  if (shotName === 'rising') {
    // Shot 2 (Rising Shot & Pressing — 1.48x Broadcast Action Zoom on attacking box!):
    // Striker bending a charged rising Magnus curler over a 2-man press toward top corner!
    if (camera) {
      camera.zoom = 1.48;
      camera.focusX = 995;
      camera.focusY = 425;
    }
    state.phase = 'play';
    state.controlledId = '0-5';
    state.shotCharge = 0.78;
    flow.team = 0;
    flow.chain = 3;
    flow.timer = 2.4;

    placeTeam(players, 0, [
      [118, 460, 0, 96],
      [410, 355, 0.05, 86],
      [428, 560, -0.05, 84],
      [742, 472, -0.1, 78],
      [884, 312, 0.3, 74],
      [964, 514, -0.46, 68], // #9 Bellini just struck rising curler from D-arc
    ]);
    placeTeam(players, 1, [
      [1162, 432, Math.PI, 90], // Away GK diving full-stretch toward top corner!
      [1018, 482, Math.PI + 0.4, 28], // Fatigued pressing defender caught half-step late
      [1035, 388, Math.PI - 0.1, 64],
      [842, 444, Math.PI, 55],
      [764, 344, Math.PI, 62],
      [584, 466, Math.PI, 79],
    ]);

    players[5].kickAnim = 0.24;
    players[6].diveTimer = 0.36; // Away GK in full horizontal stretch!
    players[6].diveDirY = -1;
    players[7].fatigued = true;

    // Rising airborne curled strike climbing cleanly toward upper corner
    ball.ownerId = null;
    ball.x = 1108;
    ball.y = 432;
    ball.z = 50;
    ball.vx = 540;
    ball.vy = -210;
    ball.vz = 95;
    ball.spinZ = -2.2;
    ball.kind = 'shot';
    ball.trail = buildArcTrail(972, 510, 2, 1108, 432, 50, 38, 18);
    // Boot-strike chalk/turf burst at striker's kicking foot
    const origX = ball.x;
    const origY = ball.y;
    ball.x = 974;
    ball.y = 510;
    spawnKickSpray(ball, 0.85, -0.45, 11);
    ball.x = origX;
    ball.y = origY;
    crowd.excitement = 0.85;
    return true;
  }

  if (shotName === 'goal') {
    // Shot 3 (GOAL! Crowd Eruption — 1.48x Broadcast Goal Zoom on right net & scarf-waving stands!):
    if (camera) {
      camera.zoom = 1.48;
      camera.focusX = 995;
      camera.focusY = 360;
    }
    state.score = [3, 1];
    state.clockSec = 136.2; // 68:06
    state.phase = 'goal';
    state.goalTimer = 2.4;
    state.lastGoal = {
      team: 0,
      scorerNum: 9,
      scorerName: 'L. BELLINI',
      assistNum: 8,
      assistName: 'M. CONTI',
      minute: 68,
    };
    state.goalLog = [
      { team: 0, scorerNum: 10, scorerName: 'P. FERRI', minute: 19 },
      { team: 1, scorerNum: 9, scorerName: 'U. RICHTER', minute: 41 },
      { team: 0, scorerNum: 8, scorerName: 'M. CONTI', minute: 56 },
      state.lastGoal,
    ];
    flow.team = 0;
    flow.chain = 3;

    placeTeam(players, 0, [
      [140, 460, 0, 96],
      [510, 380, 0, 86],
      [525, 535, 0, 86],
      [860, 460, 0, 80],
      [1010, 360, 0.4, 78],
      [1048, 520, -2.4, 74], // Scorer wheeling away in celebration
    ]);
    placeTeam(players, 1, [
      [1168, 434, Math.PI, 82],
      [1060, 478, Math.PI, 48],
      [1042, 412, Math.PI, 55],
      [890, 485, Math.PI, 60],
      [810, 390, Math.PI, 64],
      [640, 460, Math.PI, 74],
    ]);
    players[6].diveTimer = 0.25;
    players[6].diveDirY = -1;

    // Ball buried deep inside right stanchion net with visible mesh bulge!
    ball.ownerId = null;
    ball.x = PITCH.right + PITCH.goalDepth - 10;
    ball.y = 432;
    ball.z = 26;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.kind = 'shot';
    ball.trail = buildArcTrail(1030, 492, 16, ball.x, ball.y, ball.z, 34, 14);
    // Physically deform the right goal's 7x4 spring-mesh net outward!
    for (let k = 0; k < 4; k++) {
      deformGoalNet(nets[1], 432, 26, 480, -40, 30);
    }
    for (const node of nets[1].nodes) {
      if (!node.pinned) {
        const dist = Math.hypot(node.restY - 432, node.restZ - 26);
        if (dist < 76) {
          node.x += Math.pow(1 - dist / 76, 1.25) * 26;
        }
      }
    }
    triggerGoalEruption(crowd, 0, state.homeClub, state.awayClub, PITCH.right);
    return true;
  }

  if (shotName === 'fulltime') {
    // Shot 4 (Full-Time Broadsheet & 1974 Cup Bracket): Complete match proof!
    state.score = [3, 1];
    state.clockSec = 180;
    state.phase = 'fulltime';
    state.cup.semiA.scoreH = 3;
    state.cup.semiA.scoreA = 1;
    state.cup.semiA.winner = state.homeClub;
    state.cup.final.home = state.homeClub;
    state.stats = {
      shots: [14, 7],
      onTarget: [9, 4],
      passes: [64, 48],
      passSuccess: [57, 36],
      possessionSec: [106, 74],
      pressWins: [9, 4],
    };
    state.goalLog = [
      { team: 0, scorerNum: 10, scorerName: 'P. FERRI', minute: 19 },
      { team: 1, scorerNum: 9, scorerName: 'U. RICHTER', minute: 41 },
      { team: 0, scorerNum: 8, scorerName: 'M. CONTI', minute: 56 },
      { team: 0, scorerNum: 9, scorerName: 'L. BELLINI', minute: 68 },
    ];
    flow.bestChainHome = 5;
    flow.bestChainAway = 2;
    triggerGoalEruption(crowd, 0, state.homeClub, state.awayClub, PITCH.cx);
    return true;
  }

  return false;
}

function placeTeam(players, team, coords) {
  const teamPlayers = players.filter((p) => p.team === team);
  coords.forEach(([x, y, facing, stamina], idx) => {
    const p = teamPlayers[idx];
    if (!p) return;
    p.x = x;
    p.y = y;
    p.facing = facing;
    p.stamina = stamina;
    p.fatigued = stamina < 34;
    p.stridePhase = idx * 1.35 + 0.6;
  });
}

function buildArcTrail(x0, y0, z0, x1, y1, z1, peakZ, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 14;
    const z = z0 + (z1 - z0) * t + Math.sin(t * Math.PI) * (peakZ * 0.45);
    pts.push({ x, y, z, kind: 'shot' });
  }
  return pts;
}
