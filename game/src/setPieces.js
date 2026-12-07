// Full Laws of Football: Throw-ins, Corner Kicks, Goal Kicks, Free Kicks with Defensive Wall,
// and Knockout Penalty Shootouts.

import { PITCH } from './clubsData.js';

export function createSetPieceState() {
  return {
    active: false,
    type: null, // 'throwin' | 'corner' | 'goalkick' | 'freekick' | 'penalty'
    team: 0,
    takerId: null,
    x: PITCH.cx,
    y: PITCH.cy,
    timer: 0,
    wallIds: [],
  };
}

export function triggerSetPiece(sp, type, team, x, y, players, ball, state) {
  sp.active = true;
  sp.type = type;
  sp.team = team;
  sp.x = Math.max(PITCH.left + 4, Math.min(PITCH.right - 4, x));
  sp.y = Math.max(PITCH.top + 4, Math.min(PITCH.bottom - 4, y));
  sp.timer = team === 0 ? 0 : 0.75; // CPU auto-executes after brief telegraph
  sp.wallIds = [];

  // Choose taker (GK for goal kick, nearest outfielder otherwise)
  const candidates = players.filter((p) => p.team === team && (type === 'goalkick' ? p.role === 'GK' : p.role !== 'GK'));
  candidates.sort((a, b) => Math.hypot(a.x - sp.x, a.y - sp.y) - Math.hypot(b.x - sp.x, b.y - sp.y));
  const taker = candidates[0] ?? players[team === 0 ? 5 : 11];
  sp.takerId = taker.id;

  taker.x = sp.x;
  taker.y = sp.y;
  taker.vx = 0;
  taker.vy = 0;
  taker.facing = team === 0 ? 0 : Math.PI;

  ball.ownerId = taker.id;
  ball.x = sp.x;
  ball.y = sp.y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.trail = [];
  ball.pickupLock = 0.2;

  if (team === 0 && taker.role !== 'GK') {
    state.controlledId = taker.id;
  }

  // Position a 2-man defensive wall on attacking free kicks
  if (type === 'freekick') {
    const goalX = team === 0 ? PITCH.right : PITCH.left;
    const dx = goalX - sp.x;
    const dy = PITCH.cy - sp.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    const wallX = sp.x + nx * 72;
    const wallY = sp.y + ny * 72;
    const defenders = players
      .filter((p) => p.team !== team && p.role !== 'GK')
      .sort((a, b) => Math.hypot(a.x - wallX, a.y - wallY) - Math.hypot(b.x - wallX, b.y - wallY))
      .slice(0, 2);

    defenders.forEach((d, idx) => {
      const offset = (idx - 0.5) * 18;
      d.x = wallX - ny * offset;
      d.y = wallY + nx * offset;
      d.vx = 0;
      d.vy = 0;
      d.facing = Math.atan2(sp.y - d.y, sp.x - d.x);
      sp.wallIds.push(d.id);
    });
  } else {
    // Push opponents back to respectful distance on corners / throw-ins
    for (const foe of players) {
      if (foe.team === team || foe.role === 'GK') continue;
      const d = Math.hypot(foe.x - sp.x, foe.y - sp.y);
      if (d < 68) {
        const ang = Math.atan2(foe.y - sp.y, foe.x - sp.x);
        foe.x = Math.max(PITCH.left + 16, Math.min(PITCH.right - 16, sp.x + Math.cos(ang) * 72));
        foe.y = Math.max(PITCH.top + 16, Math.min(PITCH.bottom - 16, sp.y + Math.sin(ang) * 72));
      }
    }
  }
}

export function clearSetPiece(sp) {
  sp.active = false;
  sp.type = null;
  sp.wallIds = [];
  sp.timer = 0;
}

export function stepSetPieceAI(sp, dt, players, aiActions) {
  if (!sp.active) return;
  if (sp.team === 0) return; // User controls their own set piece
  sp.timer -= dt;
  if (sp.timer <= 0) {
    const taker = players.find((p) => p.id === sp.takerId);
    if (taker) {
      const goalX = sp.team === 0 ? PITCH.right : PITCH.left;
      const dx = goalX - taker.x;
      const dy = PITCH.cy - taker.y;
      const len = Math.hypot(dx, dy) || 1;
      if (sp.type === 'freekick' && len < 310) {
        aiActions.onAIShoot(taker, dx / len, dy / len, 0.72);
      } else {
        aiActions.onAIPass(taker, null, dx / len, dy / len);
      }
    }
    clearSetPiece(sp);
  }
}

export function drawSetPieceBadge(ctx, sp) {
  if (!sp.active) return;
  const labels = {
    throwin: 'THROW-IN',
    corner: 'CORNER KICK',
    goalkick: 'GOAL KICK',
    freekick: 'FREE KICK · BEND AROUND THE WALL',
    penalty: 'PENALTY KICK',
  };
  const text = labels[sp.type] ?? 'SET PIECE';
  const bx = PITCH.cx - 135;
  const by = 180;
  ctx.fillStyle = 'rgba(27, 34, 40, 0.92)';
  ctx.fillRect(bx, by, 270, 22);
  ctx.strokeStyle = '#C79B46';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(bx, by, 270, 22);
  ctx.fillStyle = '#F0B94A';
  ctx.font = '700 10.5px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, PITCH.cx, by + 11.5);
}
