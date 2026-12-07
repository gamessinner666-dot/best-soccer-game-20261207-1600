// True 3D ball physics (height z, Magnus curve, rising shots, lofted passes)
// and 7x4 spring-mesh goal net deformation.

import { PITCH } from './clubsData.js';

export const BALL_GRAVITY = 780;
export const BALL_RADIUS = 7.2;

export function createBall() {
  return {
    x: PITCH.cx,
    y: PITCH.cy,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spinZ: 0,
    rollAngle: 0,
    ownerId: null,
    lastTouchTeam: -1,
    lastTouchPlayerId: null,
    prevTouchPlayerId: null,
    kind: 'idle', // 'idle' | 'dribble' | 'pass' | 'lob' | 'shot'
    passTargetId: null,
    trail: [],
    pickupLock: 0,
    kickSpray: [],
    netHit: false,
  };
}

export function createGoalNet(side) {
  // side: 0 = left goal, 1 = right goal
  const cols = 7;
  const rows = 4;
  const nodes = [];
  const xFront = side === 0 ? PITCH.left : PITCH.right;
  const xBack = side === 0 ? PITCH.left - PITCH.goalDepth : PITCH.right + PITCH.goalDepth;

  for (let r = 0; r < rows; r++) {
    const v = r / (rows - 1);
    const z = PITCH.goalHeight * (1 - v);
    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1);
      const y = PITCH.goalTop + u * (PITCH.goalBottom - PITCH.goalTop);
      const pinned = c === 0 || c === cols - 1 || r === 0 || r === rows - 1;
      nodes.push({
        x: xBack,
        y,
        z,
        restX: xBack,
        restY: y,
        restZ: z,
        vx: 0,
        vy: 0,
        vz: 0,
        pinned,
      });
    }
  }
  return { side, cols, rows, xFront, xBack, nodes };
}

export function deformGoalNet(net, hitY, hitZ, impulseX, impulseY, impulseZ) {
  for (const node of net.nodes) {
    if (node.pinned) continue;
    const dy = node.restY - hitY;
    const dz = node.restZ - hitZ;
    const dist = Math.hypot(dy, dz);
    if (dist < 76) {
      const falloff = Math.pow(1 - dist / 76, 1.4);
      node.vx += impulseX * falloff * 0.42;
      node.vy += impulseY * falloff * 0.28;
      node.vz += impulseZ * falloff * 0.25;
    }
  }
}

export function stepGoalNet(net, dt) {
  const k = 135;
  const damping = 7.8;
  for (const node of net.nodes) {
    if (node.pinned) continue;
    const ax = (node.restX - node.x) * k - node.vx * damping;
    const ay = (node.restY - node.y) * k - node.vy * damping;
    const az = (node.restZ - node.z) * k - node.vz * damping;
    node.vx += ax * dt;
    node.vy += ay * dt;
    node.vz += az * dt;
    node.x += node.vx * dt;
    node.y += node.vy * dt;
    node.z += node.vz * dt;
  }
}

export function spawnKickSpray(ball, dirX, dirY, count = 8) {
  for (let i = 0; i < count; i++) {
    const spread = ((i / Math.max(1, count - 1)) - 0.5) * 1.15;
    const cos = Math.cos(spread);
    const sin = Math.sin(spread);
    const vx = (dirX * cos - dirY * sin) * (55 + (i % 3) * 24);
    const vy = (dirX * sin + dirY * cos) * (55 + (i % 3) * 24);
    ball.kickSpray.push({
      x: ball.x,
      y: ball.y,
      vx: -vx * 0.55,
      vy: -vy * 0.55,
      life: 0.28 + (i % 2) * 0.08,
      maxLife: 0.36,
      size: 2.1 + (i % 3) * 0.7,
      chalk: i % 2 === 0,
    });
  }
}

export function kickGroundPass(ball, passer, dirX, dirY, power, targetId = null, speedMult = 1) {
  const speed = (365 + power * 235) * speedMult;
  ball.ownerId = null;
  ball.pickupLock = 0.14;
  ball.vx = dirX * speed;
  ball.vy = dirY * speed;
  ball.vz = 32 + power * 36;
  ball.spinZ = 0;
  ball.kind = 'pass';
  ball.passTargetId = targetId;
  ball.prevTouchPlayerId = ball.lastTouchPlayerId;
  ball.lastTouchPlayerId = passer.id;
  ball.lastTouchTeam = passer.team;
  spawnKickSpray(ball, dirX, dirY, 7);
}

export function kickThroughLob(ball, passer, dirX, dirY, power, targetId = null) {
  const speed = 340 + power * 220;
  ball.ownerId = null;
  ball.pickupLock = 0.16;
  ball.vx = dirX * speed;
  ball.vy = dirY * speed;
  ball.vz = 235 + power * 135;
  ball.spinZ = 0;
  ball.kind = 'lob';
  ball.passTargetId = targetId;
  ball.prevTouchPlayerId = ball.lastTouchPlayerId;
  ball.lastTouchPlayerId = passer.id;
  ball.lastTouchTeam = passer.team;
  spawnKickSpray(ball, dirX, dirY, 9);
}

export function kickRisingShot(ball, shooter, dirX, dirY, charge, curveInput, flowBonus, fatigueSpread = 0) {
  const angle = Math.atan2(dirY, dirX) + fatigueSpread;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const speed = (510 + charge * 320) * flowBonus.powerMult;
  ball.ownerId = null;
  ball.pickupLock = 0.18;
  ball.vx = dx * speed;
  ball.vy = dy * speed;
  // Crisp rising trajectory: low tap stays skimming, charged shot rises cleanly toward top corner
  ball.vz = 135 + charge * 255;
  ball.spinZ = curveInput * 2.6 * flowBonus.curveMult;
  ball.kind = 'shot';
  ball.passTargetId = null;
  ball.prevTouchPlayerId = ball.lastTouchPlayerId;
  ball.lastTouchPlayerId = shooter.id;
  ball.lastTouchTeam = shooter.team;
  spawnKickSpray(ball, dx, dy, 12);
}

export function stepBall3D(ball, dt, nets, weather, callbacks = {}) {
  if (ball.pickupLock > 0) ball.pickupLock = Math.max(0, ball.pickupLock - dt);

  // Update kick-spray particles
  for (let i = ball.kickSpray.length - 1; i >= 0; i--) {
    const p = ball.kickSpray[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.9;
    p.vy *= 0.9;
    p.life -= dt;
    if (p.life <= 0) ball.kickSpray.splice(i, 1);
  }

  if (ball.ownerId !== null) {
    if (ball.trail.length > 4) ball.trail.shift();
    return null;
  }

  // Magnus curve & subtle weather crosswind
  const ax = -ball.vy * ball.spinZ * 0.0024 + (weather?.windX ?? 0) * (ball.z > 8 ? 0.35 : 0.05);
  const ay = ball.vx * ball.spinZ * 0.0024 + (weather?.windY ?? 0) * (ball.z > 8 ? 0.35 : 0.05);

  ball.vx += ax * dt;
  ball.vy += ay * dt;
  ball.vz -= BALL_GRAVITY * dt;
  ball.spinZ *= Math.pow(0.45, dt);

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  // Turf bounce & rolling friction
  if (ball.z <= 0) {
    ball.z = 0;
    if (ball.vz < -95) {
      ball.vz = -ball.vz * 0.54;
      if (callbacks.onBounce) callbacks.onBounce(Math.min(1, Math.abs(ball.vz) / 300));
    } else {
      ball.vz = 0;
    }
    const drag = Math.pow(weather?.turfFriction ?? 0.979, dt * 60);
    ball.vx *= drag;
    ball.vy *= drag;
  } else {
    const airDrag = Math.pow(0.994, dt * 60);
    ball.vx *= airDrag;
    ball.vy *= airDrag;
  }

  const speed = Math.hypot(ball.vx, ball.vy);
  ball.rollAngle += (speed * dt) / BALL_RADIUS;

  // Record 3D trajectory ribbon
  if (speed > 65 || ball.z > 4) {
    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z, kind: ball.kind });
    if (ball.trail.length > 20) ball.trail.shift();
  } else if (ball.trail.length > 0) {
    ball.trail.shift();
  }

  // Check goal posts, crossbar, and goal scoring
  const inGoalMouthY = ball.y > PITCH.goalTop + 5 && ball.y < PITCH.goalBottom - 5;
  const underCrossbar = ball.z <= PITCH.goalHeight + 4;

  // Post collisions (4 goalposts)
  const posts = [
    { x: PITCH.left, y: PITCH.goalTop },
    { x: PITCH.left, y: PITCH.goalBottom },
    { x: PITCH.right, y: PITCH.goalTop },
    { x: PITCH.right, y: PITCH.goalBottom },
  ];
  for (const post of posts) {
    const dx = ball.x - post.x;
    const dy = ball.y - post.y;
    const dist = Math.hypot(dx, dy);
    if (dist < BALL_RADIUS + 4.5 && ball.z < PITCH.goalHeight + 8) {
      const nx = dx / (dist || 1);
      const ny = dy / (dist || 1);
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        ball.vx -= 1.72 * dot * nx;
        ball.vy -= 1.72 * dot * ny;
        ball.x = post.x + nx * (BALL_RADIUS + 5);
        ball.y = post.y + ny * (BALL_RADIUS + 5);
        if (callbacks.onPostClang) callbacks.onPostClang();
      }
    }
  }

  // Left goal (Away defends? No: Home attacks RIGHT, Away attacks LEFT!)
  if (ball.x < PITCH.left - 3 && inGoalMouthY && underCrossbar) {
    if (ball.x <= PITCH.left - PITCH.goalDepth + 10) {
      deformGoalNet(nets[0], ball.y, ball.z, ball.vx, ball.vy, ball.vz);
      ball.x = PITCH.left - PITCH.goalDepth + 10;
      ball.vx = Math.abs(ball.vx) * 0.16;
      ball.vy *= 0.35;
      ball.vz *= 0.25;
      if (!ball.netHit && callbacks.onNetSwish) {
        ball.netHit = true;
        callbacks.onNetSwish();
      }
    }
    return { type: 'goal', scoringTeam: 1 };
  }

  if (ball.x > PITCH.right + 3 && inGoalMouthY && underCrossbar) {
    if (ball.x >= PITCH.right + PITCH.goalDepth - 10) {
      deformGoalNet(nets[1], ball.y, ball.z, ball.vx, ball.vy, ball.vz);
      ball.x = PITCH.right + PITCH.goalDepth - 10;
      ball.vx = -Math.abs(ball.vx) * 0.16;
      ball.vy *= 0.35;
      ball.vz *= 0.25;
      if (!ball.netHit && callbacks.onNetSwish) {
        ball.netHit = true;
        callbacks.onNetSwish();
      }
    }
    return { type: 'goal', scoringTeam: 0 };
  }

  // Full Laws of Football: touchlines -> Throw-In; goal line outside posts -> Corner / Goal Kick
  if (ball.y < PITCH.top - 4 || ball.y > PITCH.bottom + 4) {
    const outY = ball.y < PITCH.top ? PITCH.top + 6 : PITCH.bottom - 6;
    const outX = Math.max(PITCH.left + 22, Math.min(PITCH.right - 22, ball.x));
    const awardTeam = ball.lastTouchTeam === 0 ? 1 : 0;
    return { type: 'throwin', team: awardTeam, x: outX, y: outY };
  }

  if (ball.x < PITCH.left - 4 && (!inGoalMouthY || !underCrossbar)) {
    // Left goal line (Home defends left): if Home touched last -> Away Corner, else Home Goal Kick
    if (ball.lastTouchTeam === 0) {
      const cy = ball.y < PITCH.cy ? PITCH.top + 8 : PITCH.bottom - 8;
      return { type: 'corner', team: 1, x: PITCH.left + 8, y: cy };
    }
    return { type: 'goalkick', team: 0, x: PITCH.left + 44, y: PITCH.cy };
  }

  if (ball.x > PITCH.right + 4 && (!inGoalMouthY || !underCrossbar)) {
    // Right goal line (Away defends right): if Away touched last -> Home Corner, else Away Goal Kick
    if (ball.lastTouchTeam === 1) {
      const cy = ball.y < PITCH.cy ? PITCH.top + 8 : PITCH.bottom - 8;
      return { type: 'corner', team: 0, x: PITCH.right - 8, y: cy };
    }
    return { type: 'goalkick', team: 1, x: PITCH.right - 44, y: PITCH.cy };
  }

  return null;
}
