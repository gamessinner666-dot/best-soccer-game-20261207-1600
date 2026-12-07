// 4-tier North Stand architecture, 300+ deterministic wool-coat spectators,
// scarf-waving goal eruptions, and 1974 paper ticker-tape confetti.

import { PITCH } from './clubsData.js';

function seededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const COAT_COLORS = [
  '#D8C9B0', '#4A5D73', '#B84233', '#3F5B48',
  '#C89B3C', '#6B4C3E', '#E8DEC8', '#2E3A47',
];
const SKIN_TONES = ['#E6BE9E', '#D8A682', '#C58D68', '#ECCAB0'];

export function createStadiumCrowd(homeClub, awayClub) {
  const rng = seededRng(740519);
  const spectators = [];
  const tiers = 4;
  const aisles = [220, 640, 1060];

  for (let tier = 0; tier < tiers; tier++) {
    const baseY = 38 + tier * 28;
    const count = 78;
    for (let i = 0; i < count; i++) {
      const x = 14 + (i / count) * (PITCH.width - 28) + (rng() - 0.5) * 8;
      // Leave clean stair aisles
      if (aisles.some((ax) => Math.abs(x - ax) < 15)) continue;
      // Leave clean space behind the integrated flip-board scoreboard fascia
      if (tier <= 1 && x > 382 && x < 898) continue;

      const isHomeSection = x < PITCH.cx + 120;
      const club = isHomeSection ? homeClub : awayClub;
      const wearsClubColor = rng() < 0.34;
      spectators.push({
        x,
        y: baseY + (rng() - 0.5) * 4,
        tier,
        homeFan: isHomeSection,
        coat: wearsClubColor ? club.scarfA : COAT_COLORS[Math.floor(rng() * COAT_COLORS.length)],
        scarfA: club.scarfA,
        scarfB: club.scarfB,
        hasScarf: rng() < 0.42,
        skin: SKIN_TONES[Math.floor(rng() * SKIN_TONES.length)],
        phase: rng() * Math.PI * 2,
        scale: 0.9 + tier * 0.055,
      });
    }
  }

  return {
    spectators,
    excitement: 0.12,
    goalRoarTimer: 0,
    scoringTeam: 0,
    confetti: [],
    flareWisps: [],
  };
}

export function triggerGoalEruption(crowd, scoringTeam, homeClub, awayClub, goalSideX) {
  crowd.goalRoarTimer = 3.1;
  crowd.excitement = 1;
  crowd.scoringTeam = scoringTeam;
  const club = scoringTeam === 0 ? homeClub : awayClub;
  const palette = ['#F7EFE0', club.scarfA, club.scarfB, '#EAB942', '#6DA34D'];

  crowd.confetti = [];
  const rng = seededRng(Math.floor(goalSideX * 13 + scoringTeam * 997));
  for (let i = 0; i < 220; i++) {
    const fromStand = i < 120;
    const cx = fromStand
      ? 60 + rng() * (PITCH.width - 120)
      : Math.max(120, Math.min(PITCH.width - 36, goalSideX - 140 + (rng() - 0.5) * 380));
    const cy = fromStand ? 26 + rng() * 124 : PITCH.cy + (rng() - 0.5) * 260;
    crowd.confetti.push({
      x: cx,
      y: cy,
      vx: (rng() - 0.5) * 105,
      vy: 35 + rng() * 90,
      rot: rng() * Math.PI * 2,
      vrot: (rng() - 0.5) * 9,
      w: 5.5 + rng() * 5,
      h: 3 + rng() * 2.6,
      color: palette[i % palette.length],
      life: 2.8 + rng() * 1.4,
    });
  }

  crowd.flareWisps = [];
  for (let i = 0; i < 5; i++) {
    crowd.flareWisps.push({
      x: (scoringTeam === 0 ? 180 : 940) + i * 52,
      y: 128 - (i % 2) * 18,
      r: 18 + i * 5,
      vy: -14 - i * 2,
      color: i % 2 === 0 ? club.scarfA : '#F4EAD5',
      alpha: 0.28,
    });
  }
}

export function stepCrowdReaction(crowd, dt, ball, phase) {
  const inBoxDanger =
    ball.x < PITCH.left + PITCH.penaltyW + 40 || ball.x > PITCH.right - PITCH.penaltyW - 40;
  const targetExcitement = phase === 'goal' ? 1 : inBoxDanger ? 0.62 : 0.16;
  crowd.excitement += (targetExcitement - crowd.excitement) * Math.min(1, dt * 4.5);

  if (crowd.goalRoarTimer > 0) {
    crowd.goalRoarTimer = Math.max(0, crowd.goalRoarTimer - dt);
  }

  for (let i = crowd.confetti.length - 1; i >= 0; i--) {
    const c = crowd.confetti[i];
    c.x += c.vx * dt + Math.sin(c.rot * 2) * 18 * dt;
    c.y += c.vy * dt;
    c.rot += c.vrot * dt;
    c.life -= dt;
    if (c.life <= 0 || c.y > PITCH.bottom + 30) crowd.confetti.splice(i, 1);
  }

  for (const w of crowd.flareWisps) {
    w.y += w.vy * dt;
    w.r += 11 * dt;
    w.alpha = Math.max(0, w.alpha - dt * 0.085);
  }
}

export function drawNorthStandAndCrowd(ctx, crowd, elapsed, ball) {
  // Base concrete stand backdrop (y = 0..148)
  ctx.fillStyle = '#8E8678';
  ctx.fillRect(0, 18, PITCH.width, 130);

  // 4 concrete & timber terrace tiers
  for (let tier = 0; tier < 4; tier++) {
    const ty = 22 + tier * 31;
    ctx.fillStyle = tier % 2 === 0 ? '#B8B0A0' : '#ADA494';
    ctx.fillRect(0, ty, PITCH.width, 22);
    // Timber bench slat
    ctx.fillStyle = '#9C6B3F';
    ctx.fillRect(0, ty + 14, PITCH.width, 5);
    ctx.fillStyle = '#734C2B';
    ctx.fillRect(0, ty + 19, PITCH.width, 3);
    // Riser shadow
    ctx.fillStyle = '#6E675C';
    ctx.fillRect(0, ty + 22, PITCH.width, 9);
  }

  // Concrete stair aisles
  for (const ax of [220, 640, 1060]) {
    ctx.fillStyle = '#7D766A';
    ctx.fillRect(ax - 13, 18, 26, 130);
    ctx.fillStyle = '#C7C0B2';
    for (let sy = 22; sy < 146; sy += 9) {
      ctx.fillRect(ax - 11, sy, 22, 3);
    }
  }

  // Draw 300+ deterministic spectators with sway, danger lean, and goal eruption
  const erupting = crowd.goalRoarTimer > 0;
  const lookBias = ((ball?.x ?? PITCH.cx) - PITCH.cx) / PITCH.fieldW;

  for (const s of crowd.spectators) {
    const wave = Math.sin(elapsed * (erupting ? 12.5 : 2.8) + s.phase + s.x * 0.015);
    const jump = erupting
      ? Math.abs(wave) * (s.homeFan === (crowd.scoringTeam === 0) ? 10.5 : 5.5)
      : crowd.excitement > 0.45
        ? Math.max(0, wave) * 2.8
        : 0;

    const px = s.x + lookBias * 1.8;
    const py = s.y - jump;
    const sc = s.scale;

    // Torso (chunky gouache wool coat silhouette)
    ctx.fillStyle = s.coat;
    ctx.fillRect(px - 4.8 * sc, py - 3 * sc, 9.6 * sc, 9.5 * sc);
    ctx.strokeStyle = '#1F2429';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(px - 4.8 * sc, py - 3 * sc, 9.6 * sc, 9.5 * sc);

    // Raised cheering arms & waving scarves on goal eruption
    if (erupting) {
      ctx.strokeStyle = s.coat;
      ctx.lineWidth = 2.1 * sc;
      ctx.beginPath();
      ctx.moveTo(px - 4 * sc, py - 1 * sc);
      ctx.lineTo(px - 7.5 * sc, py - 9.5 * sc + wave * 2);
      ctx.moveTo(px + 4 * sc, py - 1 * sc);
      ctx.lineTo(px + 7.5 * sc, py - 9.5 * sc - wave * 2);
      ctx.stroke();

      if (s.hasScarf || s.homeFan === (crowd.scoringTeam === 0)) {
        // Bold horizontal scarf wave clearly legible even at 256px thumbnail scale!
        ctx.strokeStyle = s.scarfA;
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(px - 10 * sc, py - 10.5 * sc + wave * 2);
        ctx.lineTo(px + 10 * sc, py - 10.5 * sc - wave * 2);
        ctx.stroke();
        ctx.strokeStyle = s.scarfB;
        ctx.lineWidth = 2.0;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px - 9 * sc, py - 10.5 * sc + wave * 2);
        ctx.lineTo(px + 9 * sc, py - 10.5 * sc - wave * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (s.hasScarf) {
      ctx.fillStyle = s.scarfA;
      ctx.fillRect(px - 3.5 * sc, py - 3.2 * sc, 7 * sc, 2.2 * sc);
    }

    // Head
    ctx.fillStyle = s.skin;
    ctx.beginPath();
    ctx.arc(px, py - 5.6 * sc, 3.1 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1F2429';
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }

  // Gouache flare-smoke wisps rising behind the stands on goal
  for (const w of crowd.flareWisps) {
    if (w.alpha <= 0.01) continue;
    ctx.save();
    ctx.globalAlpha = w.alpha;
    ctx.fillStyle = w.color;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Dark-iron crush barriers across front of North Stand
  ctx.strokeStyle = '#2B333A';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 146);
  ctx.lineTo(PITCH.width, 146);
  ctx.stroke();

  // Two draped vintage cloth terrace banners over North Stand front lip
  drawTerraceBanner(ctx, 250, 134, 154, 14, '#B8382A', '#F7EFE0', 'FORZA VALDORA');
  drawTerraceBanner(ctx, 876, 134, 166, 14, '#1F4A8A', '#EAB942', "BRUCKENSTADT '74");

  // Cantilevered stadium roof lip & steel truss overhang (y = 0..18)
  ctx.fillStyle = '#2B333A';
  ctx.fillRect(0, 0, PITCH.width, 18);
  ctx.strokeStyle = '#45505A';
  ctx.lineWidth = 1.5;
  for (let rx = 24; rx < PITCH.width; rx += 64) {
    ctx.beginPath();
    ctx.moveTo(rx, 0);
    ctx.lineTo(rx + 18, 18);
    ctx.stroke();
  }
  ctx.fillStyle = '#1B2228';
  ctx.fillRect(0, 17, PITCH.width, 3);
}

export function drawGoalConfetti(ctx, crowd) {
  if (!crowd.confetti.length) return;
  for (const c of crowd.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.restore();
  }
}

function drawTerraceBanner(ctx, x, y, w, h, bg, fg, text) {
  ctx.fillStyle = 'rgba(17, 22, 26, 0.36)';
  ctx.fillRect(x + 2, y + 2, w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = fg;
  ctx.font = '700 8.5px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 0.5);
}
