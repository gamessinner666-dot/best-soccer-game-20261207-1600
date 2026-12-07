// Stamina economy & Move Flow tempo chain.
// Punishes mindless sprint-chasing and rewards shaping a move through passing triangles.

export const STAMINA_CONFIG = {
  max: 100,
  sprintDrainPerSec: 23,
  pressDrainPerSec: 17,
  jogDrainPerSec: 2.2,
  recoverPerSec: 15,
  fatigueThreshold: 34,
  passRefund: 7,
  flowWindowSec: 2.9,
  maxFlow: 5,
};

export function createFlowState() {
  return {
    team: -1,
    chain: 0,
    timer: 0,
    lastPasserId: null,
    bestChainHome: 0,
    bestChainAway: 0,
  };
}

export function stepPlayerStamina(player, dt, isSprinting, isPressing, isMoving) {
  let drain = 0;
  if (isSprinting && isMoving) {
    drain = STAMINA_CONFIG.sprintDrainPerSec;
  } else if (isPressing && isMoving) {
    drain = STAMINA_CONFIG.pressDrainPerSec;
  } else if (isMoving) {
    drain = STAMINA_CONFIG.jogDrainPerSec;
  }

  if (drain > 0) {
    player.stamina = Math.max(0, player.stamina - drain * dt);
  } else {
    player.stamina = Math.min(STAMINA_CONFIG.max, player.stamina + STAMINA_CONFIG.recoverPerSec * dt);
  }
  player.fatigued = player.stamina < STAMINA_CONFIG.fatigueThreshold;
}

export function getFatiguePenalty(player) {
  if (player.stamina >= STAMINA_CONFIG.fatigueThreshold) {
    return { speedMult: 1, turnMult: 1, accuracySpreadRad: 0.02, touchBounce: 0 };
  }
  const ratio = 1 - player.stamina / STAMINA_CONFIG.fatigueThreshold;
  return {
    speedMult: 1 - 0.28 * ratio,
    turnMult: 1 - 0.24 * ratio,
    accuracySpreadRad: 0.02 + 0.14 * ratio,
    touchBounce: 0.25 * ratio,
  };
}

export function recordCompletedPass(flow, team, passer, receiver) {
  if (flow.team === team && flow.timer > 0 && flow.lastPasserId !== receiver.id) {
    flow.chain = Math.min(STAMINA_CONFIG.maxFlow, flow.chain + 1);
  } else {
    flow.team = team;
    flow.chain = 1;
  }
  flow.timer = STAMINA_CONFIG.flowWindowSec;
  flow.lastPasserId = receiver.id;

  // Reward letting the ball do the work: refund stamina on clean connections
  if (passer) {
    passer.stamina = Math.min(STAMINA_CONFIG.max, passer.stamina + STAMINA_CONFIG.passRefund);
  }
  if (receiver) {
    receiver.stamina = Math.min(STAMINA_CONFIG.max, receiver.stamina + 3.5);
  }

  if (team === 0 && flow.chain > flow.bestChainHome) flow.bestChainHome = flow.chain;
  if (team === 1 && flow.chain > flow.bestChainAway) flow.bestChainAway = flow.chain;
  return flow.chain;
}

export function stepMoveFlow(flow, dt, possessionTeam) {
  if (flow.chain <= 0) return;
  if (possessionTeam !== -1 && possessionTeam !== flow.team) {
    flow.chain = 0;
    flow.timer = 0;
    flow.team = -1;
    flow.lastPasserId = null;
    return;
  }
  flow.timer -= dt;
  if (flow.timer <= 0) {
    flow.chain = 0;
    flow.timer = 0;
    flow.lastPasserId = null;
  }
}

export function getFlowShotBonus(flow, team) {
  if (flow.team !== team || flow.chain < 2) {
    return { powerMult: 1, accuracyMult: 1, curveMult: 1, passSpeedMult: 1 };
  }
  const tier = Math.min(3, flow.chain - 1);
  return {
    powerMult: 1 + tier * 0.055,
    accuracyMult: 1 - tier * 0.22,
    curveMult: 1 + tier * 0.18,
    passSpeedMult: 1 + tier * 0.05,
  };
}
