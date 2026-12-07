// 6v6 tactical formations, passing-lane evaluation, pressing traps, and goalkeeper diving AI.

import { PITCH } from './clubsData.js';
import { getFatiguePenalty, stepPlayerStamina } from './staminaFlow.js';

export const FORMATIONS = {
  build: {
    id: 'build',
    label: '2-1-2 BUILD',
    key: '1',
    // Normalized (0..1) pitch anchors when attacking right (x: 0=own goal, 1=opp goal)
    slots: [
      { rx: 0.04, ry: 0.5, role: 'GK' },
      { rx: 0.24, ry: 0.28, role: 'DF' },
      { rx: 0.24, ry: 0.72, role: 'DF' },
      { rx: 0.48, ry: 0.5, role: 'MF' },
      { rx: 0.72, ry: 0.26, role: 'FW' },
      { rx: 0.74, ry: 0.72, role: 'FW' },
    ],
    pressLine: 0.56,
    aggression: 0.52,
  },
  press: {
    id: 'press',
    label: '1-2-2 PRESS',
    key: '2',
    slots: [
      { rx: 0.04, ry: 0.5, role: 'GK' },
      { rx: 0.28, ry: 0.5, role: 'DF' },
      { rx: 0.52, ry: 0.26, role: 'MF' },
      { rx: 0.52, ry: 0.74, role: 'MF' },
      { rx: 0.78, ry: 0.30, role: 'FW' },
      { rx: 0.78, ry: 0.70, role: 'FW' },
    ],
    pressLine: 0.74,
    aggression: 0.85,
  },
  counter: {
    id: 'counter',
    label: '2-2-1 COUNTER',
    key: '3',
    slots: [
      { rx: 0.04, ry: 0.5, role: 'GK' },
      { rx: 0.20, ry: 0.30, role: 'DF' },
      { rx: 0.20, ry: 0.70, role: 'DF' },
      { rx: 0.42, ry: 0.28, role: 'MF' },
      { rx: 0.42, ry: 0.72, role: 'MF' },
      { rx: 0.74, ry: 0.50, role: 'FW' },
    ],
    pressLine: 0.44,
    aggression: 0.42,
  },
};

export function createTeamPlayers(teamIndex, club, formationId = 'build') {
  const form = FORMATIONS[formationId] ?? FORMATIONS.build;
  return club.squad.map((member, idx) => {
    const slot = form.slots[idx];
    const rx = teamIndex === 0 ? slot.rx * 0.46 : 1 - slot.rx * 0.46;
    const x = PITCH.left + rx * PITCH.fieldW;
    const y = PITCH.top + slot.ry * PITCH.fieldH;
    return {
      id: `${teamIndex}-${idx}`,
      team: teamIndex,
      slotIdx: idx,
      num: member.num,
      name: member.name,
      role: slot.role,
      hair: member.hair,
      skin: member.skin,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: teamIndex === 0 ? 0 : Math.PI,
      stridePhase: idx * 1.1,
      stamina: 100,
      fatigued: false,
      kickAnim: 0,
      slideTimer: 0,
      slideVx: 0,
      slideVy: 0,
      diveTimer: 0,
      diveDirY: 0,
      stunTimer: 0,
      makingRun: false,
      runTargetX: x,
      runTargetY: y,
      isPressing: false,
      holdTimer: 0,
    };
  });
}

export function resetKickoffPositions(players, kickoffTeam) {
  const form = FORMATIONS.build;
  for (const p of players) {
    const slot = form.slots[p.slotIdx];
    const baseRx = slot.rx * 0.44;
    const rx = p.team === 0 ? baseRx : 1 - baseRx;
    p.x = PITCH.left + rx * PITCH.fieldW;
    p.y = PITCH.top + slot.ry * PITCH.fieldH;
    if (p.slotIdx === 5 && p.team === kickoffTeam) {
      p.x = PITCH.cx + (p.team === 0 ? -18 : 18);
      p.y = PITCH.cy;
    } else if (p.slotIdx === 4 && p.team === kickoffTeam) {
      p.x = PITCH.cx + (p.team === 0 ? -56 : 56);
      p.y = PITCH.cy - 42;
    }
    p.vx = 0;
    p.vy = 0;
    p.facing = p.team === 0 ? 0 : Math.PI;
    p.kickAnim = 0;
    p.slideTimer = 0;
    p.diveTimer = 0;
    p.stunTimer = 0;
    p.makingRun = false;
    p.isPressing = false;
  }
}

export function pointToSegmentDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function findBestPassTarget(passer, aimX, aimY, players) {
  const mates = players.filter((p) => p.team === passer.team && p.id !== passer.id);
  const foes = players.filter((p) => p.team !== passer.team);
  let best = null;
  let bestScore = -Infinity;

  for (const m of mates) {
    const dx = m.x - passer.x;
    const dy = m.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 28 || dist > 560) continue;
    const align = (dx * aimX + dy * aimY) / dist;
    if (align < 0.22) continue;

    // Penalize blocked passing lanes
    let laneClearance = 1;
    for (const f of foes) {
      const d = pointToSegmentDist(f.x, f.y, passer.x, passer.y, m.x, m.y);
      if (d < 34) laneClearance -= (34 - d) / 34 * 0.55;
    }
    const distScore = 1 - Math.abs(dist - 210) / 420;
    const score = align * 1.45 + laneClearance * 0.65 + distScore * 0.35 + (m.makingRun ? 0.25 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export function computeDynamicAnchor(player, ball, formationId, hasPossession) {
  const form = FORMATIONS[formationId] ?? FORMATIONS.build;
  const slot = form.slots[player.slotIdx];
  const ballNormX = (ball.x - PITCH.left) / PITCH.fieldW;
  const ballNormY = (ball.y - PITCH.top) / PITCH.fieldH;

  let rx = slot.rx;
  const shift = (ballNormX - 0.5) * 0.34;
  if (player.team === 0) {
    rx = Math.max(0.11, Math.min(0.92, rx + shift + (hasPossession ? 0.06 : -0.05)));
  } else {
    rx = Math.max(0.08, Math.min(0.89, 1 - rx + shift + (hasPossession ? -0.06 : 0.05)));
  }

  let ry = slot.ry + (ballNormY - 0.5) * 0.24;
  ry = Math.max(0.12, Math.min(0.88, ry));

  return {
    x: PITCH.left + rx * PITCH.fieldW,
    y: PITCH.top + ry * PITCH.fieldH,
  };
}

export function stepGoalkeeperAI(gk, ball, players, dt, actions) {
  const homeSide = gk.team === 0;
  const goalX = homeSide ? PITCH.left + 22 : PITCH.right - 22;

  // Distribute ball cleanly after brief hold so keepers never get stuck!
  if (ball.ownerId === gk.id) {
    gk.holdTimer = (gk.holdTimer || 0) + dt;
    gk.vx *= 0.75;
    gk.vy *= 0.75;
    gk.facing = homeSide ? 0 : Math.PI;
    if (gk.holdTimer >= 0.55) {
      gk.holdTimer = 0;
      const forwardX = homeSide ? 1 : -1;
      const target = findBestPassTarget(gk, forwardX, 0, players);
      if (target && actions?.onAIPass) {
        const dx = target.x - gk.x;
        const dy = target.y - gk.y;
        const len = Math.hypot(dx, dy) || 1;
        actions.onAIPass(gk, target, dx / len, dy / len);
      } else if (actions?.onAIPass) {
        actions.onAIPass(gk, null, forwardX, (PITCH.cy - gk.y) * 0.002);
      }
    }
    return;
  }
  gk.holdTimer = 0;

  if (gk.diveTimer > 0) {
    gk.diveTimer = Math.max(0, gk.diveTimer - dt);
    gk.y = Math.max(PITCH.goalTop + 10, Math.min(PITCH.goalBottom - 10, gk.y + gk.diveDirY * 225 * dt));
    gk.vx = 0;
    gk.vy = gk.diveDirY * 140;
    return;
  }

  // Trigger dramatic full-stretch dive if a fast shot is heading toward goal mouth
  const approaching = homeSide ? ball.vx < -240 : ball.vx > 240;
  const distX = Math.abs(ball.x - goalX);
  if (ball.ownerId === null && approaching && distX < 250 && distX > 18) {
    const tHit = distX / Math.max(120, Math.abs(ball.vx));
    const predY = ball.y + ball.vy * tHit;
    if (predY > PITCH.goalTop - 16 && predY < PITCH.goalBottom + 16) {
      const dy = predY - gk.y;
      if (Math.abs(dy) > 20 && Math.abs(dy) < 92) {
        gk.diveTimer = 0.44;
        gk.diveDirY = Math.sign(dy);
        gk.facing = homeSide ? 0 : Math.PI;
        return;
      }
    }
  }

  // Track ball angle across goal mouth
  const targetY = Math.max(
    PITCH.goalTop + 16,
    Math.min(PITCH.goalBottom - 16, PITCH.cy + (ball.y - PITCH.cy) * 0.42),
  );
  const targetX = goalX + (homeSide ? 1 : -1) * Math.min(26, Math.max(0, 26 - distX * 0.04));

  const dx = targetX - gk.x;
  const dy = targetY - gk.y;
  const dist = Math.hypot(dx, dy);
  const speed = 152;
  if (dist > 3) {
    gk.vx = (dx / dist) * Math.min(speed, dist * 7);
    gk.vy = (dy / dist) * Math.min(speed, dist * 7);
    gk.x += gk.vx * dt;
    gk.y += gk.vy * dt;
    gk.stridePhase += Math.hypot(gk.vx, gk.vy) * dt * 0.085;
  } else {
    gk.vx *= 0.8;
    gk.vy *= 0.8;
  }
  gk.facing = Math.atan2(ball.y - gk.y, ball.x - gk.x);
  stepPlayerStamina(gk, dt, false, false, dist > 6);
}

export function stepOutfieldAI(player, state, ball, players, dt, actions) {
  const { formations, secondManPressId } = state;
  const team = player.team;
  const formationId = formations[team];
  const form = FORMATIONS[formationId] ?? FORMATIONS.build;
  const owner = players.find((p) => p.id === ball.ownerId) ?? null;
  const teamHasBall = owner ? owner.team === team : ball.lastTouchTeam === team;

  player.isPressing = false;
  player.makingRun = false;

  if (player.stunTimer > 0) {
    player.stunTimer = Math.max(0, player.stunTimer - dt);
    player.vx *= 0.86;
    player.vy *= 0.86;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    return;
  }

  // If this AI player has the ball (CPU team, or briefly before auto-switch)
  if (owner && owner.id === player.id) {
    const attackDir = team === 0 ? 1 : -1;
    const oppGoalX = team === 0 ? PITCH.right : PITCH.left;
    const distGoal = Math.hypot(oppGoalX - player.x, PITCH.cy - player.y);

    // Shoot if within range and reasonably aligned
    if (distGoal < 275 && Math.abs(player.y - PITCH.cy) < 165) {
      const aimY = PITCH.cy + (player.y < PITCH.cy ? 32 : -32);
      const dx = oppGoalX - player.x;
      const dy = aimY - player.y;
      const len = Math.hypot(dx, dy) || 1;
      actions.onAIShoot(player, dx / len, dy / len, 0.58 + Math.min(0.32, (275 - distGoal) / 500));
      return;
    }

    // Look for a forward pass when pressured
    const nearestFoe = players
      .filter((p) => p.team !== team)
      .reduce((best, f) => {
        const d = Math.hypot(f.x - player.x, f.y - player.y);
        return d < best.d ? { p: f, d } : best;
      }, { p: null, d: Infinity });

    if (nearestFoe.d < 92) {
      const target = findBestPassTarget(player, attackDir, (PITCH.cy - player.y) * 0.002, players);
      if (target) {
        const dx = target.x - player.x;
        const dy = target.y - player.y;
        const len = Math.hypot(dx, dy) || 1;
        actions.onAIPass(player, target, dx / len, dy / len);
        return;
      }
    }

    // Dribble toward goal with gentle diagonal weave
    const tx = oppGoalX - attackDir * 115;
    const ty = PITCH.cy + Math.sin(state.elapsed * 1.4 + player.slotIdx) * 95;
    movePlayerToward(player, tx, ty, dt, false, false);
    return;
  }

  // Defending or loose ball chase
  const isClosestToBall = isClosestTeammateToBall(player, players, ball, state.controlledId);
  const isSecondMan = secondManPressId === player.id;

  if (!teamHasBall && (isClosestToBall || isSecondMan)) {
    player.isPressing = true;
    // Press carrier or intercept loose ball
    const tx = ball.x + ball.vx * 0.14;
    const ty = ball.y + ball.vy * 0.14;
    const wantsSprint = !player.fatigued && Math.hypot(tx - player.x, ty - player.y) > 48;
    movePlayerToward(player, tx, ty, dt, wantsSprint, true);
    return;
  }

  // Off-ball attacking support triangle & diagonal channel runs
  const anchor = computeDynamicAnchor(player, ball, formationId, teamHasBall);
  let targetX = anchor.x;
  let targetY = anchor.y;

  if (teamHasBall && owner && owner.id !== player.id) {
    const attackDir = team === 0 ? 1 : -1;
    if (player.role === 'FW') {
      // Diagonal run into space behind defenders
      const forwardX = Math.max(PITCH.left + 85, Math.min(PITCH.right - 85, owner.x + attackDir * 210));
      const laneY = owner.y < PITCH.cy ? PITCH.cy + 88 : PITCH.cy - 88;
      targetX = forwardX;
      targetY = player.slotIdx === 5 ? laneY : anchor.y;
      player.makingRun = Math.hypot(targetX - player.x, targetY - player.y) > 26;
    } else if (player.role === 'MF') {
      // Offer clean passing triangle ~175px from carrier
      targetX = Math.max(PITCH.left + 120, Math.min(PITCH.right - 120, owner.x - attackDir * 60 + attackDir * 95));
      targetY = Math.max(PITCH.top + 60, Math.min(PITCH.bottom - 60, owner.y + (owner.y > PITCH.cy ? -115 : 115)));
    }
  } else if (!teamHasBall && owner) {
    // Cut passing lanes rather than blindly swarming the ball
    targetX = anchor.x * 0.72 + ball.x * 0.28;
    targetY = anchor.y * 0.76 + ball.y * 0.24;
  }

  const sprintForRun = player.makingRun && !player.fatigued && form.aggression > 0.45;
  movePlayerToward(player, targetX, targetY, dt, sprintForRun, false);
}

function isClosestTeammateToBall(player, players, ball, controlledId) {
  let bestId = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (p.team !== player.team || p.role === 'GK' || p.id === controlledId) continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestDist) {
      bestDist = d;
      bestId = p.id;
    }
  }
  return bestId === player.id;
}

export function movePlayerToward(player, tx, ty, dt, sprint, pressing) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  const fatigue = getFatiguePenalty(player);
  const baseSpeed = sprint ? 214 : 158;
  const maxSpeed = baseSpeed * fatigue.speedMult;

  if (dist > 6) {
    const nx = dx / dist;
    const ny = dy / dist;
    const desiredVx = nx * Math.min(maxSpeed, dist * 5.5);
    const desiredVy = ny * Math.min(maxSpeed, dist * 5.5);
    const accel = 8.5 * fatigue.turnMult;
    player.vx += (desiredVx - player.vx) * Math.min(1, accel * dt);
    player.vy += (desiredVy - player.vy) * Math.min(1, accel * dt);
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.facing = Math.atan2(player.vy, player.vx);
    player.stridePhase += Math.hypot(player.vx, player.vy) * dt * 0.088;
  } else {
    player.vx *= 0.82;
    player.vy *= 0.82;
  }

  player.x = Math.max(PITCH.left + 12, Math.min(PITCH.right - 12, player.x));
  player.y = Math.max(PITCH.top + 14, Math.min(PITCH.bottom - 14, player.y));
  stepPlayerStamina(player, dt, sprint && dist > 16, pressing, dist > 10);
}
