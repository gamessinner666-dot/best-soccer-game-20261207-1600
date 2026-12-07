// Articulated 2.5D broadcast players, heritage striped/sashed kits, diegetic tactical overlays,
// and true 3D Telstar ball with dual-track elevated flight ribbon + detached turf shadow.

import { BALL_RADIUS } from './ballPhysics.js';
import { PITCH } from './clubsData.js';

export function drawTacticalOverlays(ctx, state, players, ball, passTarget, aimVec) {
  const controlled = players.find((p) => p.id === state.controlledId);
  if (!controlled) return;
  const owner = players.find((p) => p.id === ball.ownerId);

  // 1. Off-ball diagonal run arrows (diegetic brass dashed channel indicator!)
  for (const m of players) {
    if (m.team !== 0 || !m.makingRun || m.id === state.controlledId) continue;
    const ang = m.facing;
    const sx = m.x + Math.cos(ang) * 18;
    const sy = m.y + Math.sin(ang) * 12;
    const ex = m.x + Math.cos(ang) * 58;
    const ey = m.y + Math.sin(ang) * 38;
    ctx.save();
    ctx.strokeStyle = 'rgba(240, 193, 75, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(ex - Math.cos(ang - 0.55) * 8, ey - Math.sin(ang - 0.55) * 8);
    ctx.lineTo(ex, ey);
    ctx.lineTo(ex - Math.cos(ang + 0.55) * 8, ey - Math.sin(ang + 0.55) * 8);
    ctx.stroke();
    ctx.restore();
  }

  // 1b. Passing-lane preview & receiver target ring when user's team has possession
  if (owner && owner.team === 0 && passTarget) {
    ctx.save();
    ctx.strokeStyle = 'rgba(247, 232, 184, 0.42)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(owner.x, owner.y);
    ctx.lineTo(passTarget.x, passTarget.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Receiver dashed cream ring
    ctx.strokeStyle = 'rgba(247, 239, 224, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(passTarget.x, passTarget.y + 4, 14, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Forward lead chevron if teammate is making a diagonal run
    if (passTarget.makingRun) {
      const ang = passTarget.facing;
      const cx = passTarget.x + Math.cos(ang) * 20;
      const cy = passTarget.y + Math.sin(ang) * 14;
      ctx.strokeStyle = '#F0C14B';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(ang - 0.6) * 7, cy - Math.sin(ang - 0.6) * 7);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx - Math.cos(ang + 0.6) * 7, cy - Math.sin(ang + 0.6) * 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Pressing cover-shadow wedge & 2nd-man press tether when defending
  if (owner && owner.team === 1) {
    // Subtle cover-shadow wedge behind controlled defender showing blocked passing lane
    const ang = Math.atan2(controlled.y - owner.y, controlled.x - owner.x);
    ctx.save();
    ctx.fillStyle = 'rgba(240, 193, 75, 0.12)';
    ctx.beginPath();
    ctx.moveTo(controlled.x, controlled.y + 3);
    ctx.arc(controlled.x, controlled.y + 3, 76, ang - 0.34, ang + 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (state.secondManPressId) {
      const presser = players.find((p) => p.id === state.secondManPressId);
      if (presser) {
        ctx.save();
        ctx.strokeStyle = 'rgba(240, 193, 75, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(presser.x, presser.y + 3);
        ctx.lineTo(owner.x, owner.y + 3);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }
  }

  // 3. Controlled player diegetic foot ring, stamina arc, and shot-power charge arc
  ctx.save();
  ctx.strokeStyle = '#F0C14B';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(controlled.x, controlled.y + 4, 15, 8.2, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Compact diegetic stamina arc hugging the rear edge of the ring
  const stamFrac = Math.max(0, Math.min(1, controlled.stamina / 100));
  const stamColor = stamFrac > 0.5 ? '#78D654' : stamFrac > 0.32 ? '#F0B94A' : '#D63829';
  ctx.strokeStyle = stamColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(
    controlled.x,
    controlled.y + 4,
    18.5,
    10.4,
    0,
    Math.PI * 0.68,
    Math.PI * 0.68 + Math.PI * 0.64 * stamFrac,
  );
  ctx.stroke();

  // Aim direction chevron
  if (aimVec) {
    const ax = controlled.x + aimVec.x * 21;
    const ay = controlled.y + 4 + aimVec.y * 12;
    ctx.fillStyle = '#F0C14B';
    ctx.beginPath();
    ctx.arc(ax, ay, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shot-charge power & loft gauge arc when charging a rising strike
  if (state.shotCharge > 0.04) {
    const ch = Math.min(1, state.shotCharge);
    const chCol = ch < 0.45 ? '#F5EBD6' : ch < 0.8 ? '#E89E30' : '#D63829';
    ctx.strokeStyle = 'rgba(27, 34, 40, 0.72)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(controlled.x, controlled.y + 4, 22, 12.5, 0, -Math.PI * 0.82, -Math.PI * 0.18);
    ctx.stroke();

    ctx.strokeStyle = chCol;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(
      controlled.x,
      controlled.y + 4,
      22,
      12.5,
      0,
      -Math.PI * 0.82,
      -Math.PI * 0.82 + Math.PI * 0.64 * ch,
    );
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBallAndPlayersSorted(ctx, state, players, ball) {
  // Draw turf kick-spray particles first
  for (const sp of ball.kickSpray) {
    const alpha = Math.max(0, sp.life / sp.maxLife);
    ctx.fillStyle = sp.chalk
      ? `rgba(243, 236, 216, ${alpha * 0.8})`
      : `rgba(116, 152, 74, ${alpha * 0.85})`;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw ball trajectory ribbon BEFORE entities so players/ball pop cleanly on top
  drawBallFlightRibbon(ctx, ball);

  // Strict Y-depth sorting of all 12 players + the ball
  const items = players.map((p) => ({ kind: 'player', y: p.y, data: p }));
  items.push({ kind: 'ball', y: ball.y + 1, data: ball });
  items.sort((a, b) => a.y - b.y);

  for (const item of items) {
    if (item.kind === 'player') {
      const club = item.data.team === 0 ? state.homeClub : state.awayClub;
      drawPlayerFigure(ctx, item.data, club, item.data.id === state.controlledId);
    } else {
      drawBall3D(ctx, item.data);
    }
  }
}

export function drawBallFlightRibbon(ctx, ball) {
  if (ball.trail.length < 2) return;
  const isRising = ball.z > 6 || ball.trail.some((pt) => pt.z > 8);

  // 1. Dark dashed turf shadow trajectory (anchors 3D elevation visually in still shots!)
  if (isRising) {
    ctx.save();
    ctx.strokeStyle = 'rgba(18, 32, 24, 0.34)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ball.trail.forEach((pt, idx) => {
      const gx = pt.x + pt.z * 0.28;
      const gy = pt.y + pt.z * 0.14;
      if (idx === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 2. Elevated warm ivory-gold air ribbon tapering from ball back to origin (high 256px punch!)
  for (let i = 1; i < ball.trail.length; i++) {
    const a = ball.trail[i - 1];
    const b = ball.trail[i];
    const t = i / ball.trail.length;
    const ay = a.y - a.z * 0.92;
    const by = b.y - b.z * 0.92;
    ctx.lineCap = 'round';
    if (ball.kind === 'shot') {
      ctx.strokeStyle = `rgba(234, 185, 66, ${t * 0.62})`;
      ctx.lineWidth = 3.2 + t * 8.2;
      ctx.beginPath();
      ctx.moveTo(a.x, ay);
      ctx.lineTo(b.x, by);
      ctx.stroke();

      ctx.strokeStyle = `rgba(250, 244, 230, ${t * 0.88})`;
      ctx.lineWidth = 1.4 + t * 4.2;
      ctx.beginPath();
      ctx.moveTo(a.x, ay);
      ctx.lineTo(b.x, by);
      ctx.stroke();
    } else {
      ctx.strokeStyle = `rgba(247, 239, 224, ${t * 0.72})`;
      ctx.lineWidth = 2.0 + t * 5.2;
      ctx.beginPath();
      ctx.moveTo(a.x, ay);
      ctx.lineTo(b.x, by);
      ctx.stroke();
    }
  }
}

export function drawBall3D(ctx, ball) {
  const z = Math.max(0, ball.z);
  const scale = 1 + Math.min(0.46, z / 235);
  const r = BALL_RADIUS * scale;
  const sx = ball.x;
  const sy = ball.y - z * 0.92;

  // Detached ground drop shadow (shrinks & softens as ball rises!)
  const shX = ball.x + 3.5 + z * 0.30;
  const shY = ball.y + 3.5 + z * 0.14;
  const shRx = BALL_RADIUS * Math.max(0.45, 1 - z / 210) * 1.15;
  const shRy = shRx * 0.56;
  const shAlpha = Math.max(0.16, 0.42 - z / 290);

  ctx.fillStyle = `rgba(18, 32, 24, ${shAlpha})`;
  ctx.beginPath();
  ctx.ellipse(shX, shY, shRx, shRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Classic 1974 Telstar ivory leather sphere
  ctx.save();
  ctx.translate(sx, sy);

  const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.32, r * 0.12, 0, 0, r);
  grad.addColorStop(0, '#FAF4E6');
  grad.addColorStop(0.75, '#EAE0CB');
  grad.addColorStop(1, '#CFC3AB');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Rotating Telstar black pentagon panels clipped to ball
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#23272C';
  const a0 = ball.rollAngle;
  drawPentagon(ctx, Math.cos(a0) * r * 0.25, Math.sin(a0) * r * 0.22, r * 0.34, a0);
  for (let i = 0; i < 4; i++) {
    const ang = a0 + (i * Math.PI) / 2;
    drawPentagon(ctx, Math.cos(ang) * r * 0.92, Math.sin(ang) * r * 0.92, r * 0.30, ang);
  }
  ctx.restore();

  // Crisp dark-ink rim outline so ball reads instantaneously at speed & 250px thumbnail
  ctx.strokeStyle = '#14191E';
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawPentagon(ctx, cx, cy, rad, rot) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * Math.PI * 2) / 5;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export function drawPlayerFigure(ctx, p, club, isControlled) {
  const isGK = p.role === 'GK';
  const speed = Math.hypot(p.vx, p.vy);
  const swing = speed > 12 ? Math.sin(p.stridePhase) : 0;
  const leanX = Math.cos(p.facing) * Math.min(3.2, speed * 0.016);

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1.12, 1.12);

  // 1. Contact drop shadow along golden-hour sun vector
  ctx.fillStyle = 'rgba(18, 32, 24, 0.36)';
  ctx.beginPath();
  ctx.ellipse(5, 4.5, p.diveTimer > 0 ? 18 : 11, p.diveTimer > 0 ? 6 : 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Special full-stretch horizontal dive pose for Goalkeepers + motion streaks!
  if (isGK && p.diveTimer > 0) {
    const dir = p.diveDirY >= 0 ? 1 : -1;
    // Crisp motion-speed streaks behind diving keeper so 256px thumbnails read the stretch
    ctx.strokeStyle = 'rgba(247, 239, 224, 0.55)';
    ctx.lineWidth = 2;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(-4 + k * 5, -dir * 8);
      ctx.lineTo(-4 + k * 5, -dir * 26);
      ctx.stroke();
    }
    ctx.rotate(dir * 1.18);
    drawTorsoAndLimbs(ctx, p, club, true, 0.8, 0, true);
    ctx.restore();
    return;
  }

  // Special slide-tackle lean
  if (p.slideTimer > 0) {
    ctx.rotate(Math.cos(p.facing) >= 0 ? -0.65 : 0.65);
    drawTorsoAndLimbs(ctx, p, club, isGK, 1, 0, false);
    ctx.restore();
    return;
  }

  drawTorsoAndLimbs(ctx, p, club, isGK, swing, leanX, false);
  ctx.restore();
}

function drawTorsoAndLimbs(ctx, p, club, isGK, swing, leanX, outstretched) {
  const jerseyA = isGK ? club.gkPrimary : club.primary;
  const jerseyB = isGK ? club.gkPrimary : club.secondary;
  const shorts = isGK ? club.gkShorts : club.shorts;
  const kickExt = p.kickAnim > 0 ? 5.5 : 0;

  // Back & front legs with striped socks + dark leather boots
  const leftLegY = -2 + swing * 4.5;
  const rightLegY = -2 - swing * 4.5 - kickExt;
  const drawLeg = (lx, ly) => {
    // Calf / skin
    ctx.fillStyle = p.skin;
    ctx.fillRect(lx - 2.3, ly - 5, 4.6, 4.5);
    // Sock
    ctx.fillStyle = club.socks;
    ctx.fillRect(lx - 2.4, ly - 1.5, 4.8, 5.2);
    ctx.fillStyle = club.sockCuff;
    ctx.fillRect(lx - 2.4, ly - 1.5, 4.8, 1.5);
    // Leather boot
    ctx.fillStyle = '#1E1B18';
    ctx.fillRect(lx - 2.6, ly + 3.2, 5.8, 3);
  };
  drawLeg(-4.2, leftLegY);
  drawLeg(3.6, rightLegY);

  // Shorts
  ctx.fillStyle = shorts;
  ctx.strokeStyle = '#1F2429';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-7.5 + leanX * 0.3, -11.5, 15, 7.5, 2.5);
  ctx.fill();
  ctx.stroke();

  // Arms (swinging or outstretched goalkeeper gloves)
  ctx.strokeStyle = '#1F2429';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  const armReach = outstretched ? -26 : -12;
  ctx.beginPath();
  ctx.moveTo(-8 + leanX * 0.6, -20);
  ctx.lineTo(-11 + leanX * 0.8, armReach - swing * 3);
  ctx.moveTo(8 + leanX * 0.6, -20);
  ctx.lineTo(11 + leanX * 0.8, armReach + swing * 3);
  ctx.stroke();

  ctx.strokeStyle = isGK ? jerseyA : p.skin;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-8 + leanX * 0.6, -20);
  ctx.lineTo(-11 + leanX * 0.8, armReach - swing * 3);
  ctx.moveTo(8 + leanX * 0.6, -20);
  ctx.lineTo(11 + leanX * 0.8, armReach + swing * 3);
  ctx.stroke();

  if (isGK) {
    // White keeper gloves
    ctx.fillStyle = '#F2E8D5';
    ctx.strokeStyle = '#1F2429';
    ctx.lineWidth = 1.1;
    for (const [gx, gy] of [[-11 + leanX * 0.8, armReach - swing * 3], [11 + leanX * 0.8, armReach + swing * 3]]) {
      ctx.beginPath();
      ctx.arc(gx, gy, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Sculpted jersey torso with heritage pattern (stripes / sash / hoops / halves)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-8.5 + leanX * 0.7, -23.5, 17, 13.5, 4);
  ctx.fillStyle = jerseyA;
  ctx.fill();

  if (!isGK) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = jerseyB;
    if (club.kitPattern === 'stripes') {
      ctx.fillRect(-5.5 + leanX * 0.7, -24, 3.4, 15);
      ctx.fillRect(2.1 + leanX * 0.7, -24, 3.4, 15);
    } else if (club.kitPattern === 'sash') {
      ctx.beginPath();
      ctx.moveTo(-9 + leanX * 0.7, -24);
      ctx.lineTo(-3 + leanX * 0.7, -24);
      ctx.lineTo(10 + leanX * 0.7, -10);
      ctx.lineTo(4 + leanX * 0.7, -10);
      ctx.closePath();
      ctx.fill();
    } else if (club.kitPattern === 'hoops') {
      ctx.fillRect(-9 + leanX * 0.7, -20.5, 18, 3.2);
      ctx.fillRect(-9 + leanX * 0.7, -14.5, 18, 3.2);
    } else {
      ctx.fillRect(leanX * 0.7, -24, 9, 15);
    }
    ctx.restore();
  }

  ctx.strokeStyle = '#1F2429';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Crisp shirt numeral with clean contrast backing for striped kits
  ctx.fillStyle = isGK || club.kitPattern === 'sash' ? 'rgba(27, 34, 40, 0.45)' : 'rgba(247, 239, 224, 0.82)';
  ctx.fillRect(-4.6 + leanX * 0.7, -20.5, 9.2, 8.2);
  ctx.fillStyle = isGK || club.kitPattern === 'sash' ? '#F7EFE0' : '#1B2228';
  ctx.font = '700 8px "Consolas", "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), leanX * 0.7, -16.2);

  // Head + hair cap
  const hx = leanX * 0.9;
  const hy = -28.5;
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(hx, hy, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.arc(hx, hy - 1.1, 5.0, Math.PI * 1.05, Math.PI * 1.98);
  ctx.fill();
  ctx.strokeStyle = '#1F2429';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(hx, hy, 5.2, 0, Math.PI * 2);
  ctx.stroke();
}
