// Integrated North-Stand brass/slate flip-board scoreboard, ultra-minimal bottom tactical strip,
// GOAL! broadcast marquee & scorer chyron, and Full-Time 1974 Matchday Broadsheet + Cup Bracket.

import { PITCH } from './clubsData.js';
import { formatBroadcastClock, getHalfLabel, getPossessionPct } from './matchRules.js';
import { FORMATIONS } from './tacticsAI.js';

export function drawFlipScoreboard(ctx, state, flow) {
  const x = 376;
  const y = 10;
  const w = 528;
  const h = 56;
  const isGoal = state.phase === 'goal';

  // Cast shadow on North Stand behind scoreboard
  ctx.fillStyle = 'rgba(17, 22, 26, 0.45)';
  ctx.fillRect(x + 4, y + 5, w, h);

  // Dark slate metal casing + double warm brass bezel
  ctx.fillStyle = '#1B2228';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#C79B46';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.strokeStyle = '#8A6626';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);

  // Top brass micro-plate
  ctx.fillStyle = '#C79B46';
  ctx.fillRect(x + w / 2 - 74, y - 4, 148, 12);
  ctx.fillStyle = '#1B2228';
  ctx.font = '700 8.5px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    isGoal ? '★  GOAL SCORED  ★' : `VELVET TERRACE '74 · ${state.cup.round}`,
    x + w / 2,
    y + 2,
  );

  // Home crest swatch + code
  drawTeamPlate(ctx, x + 16, y + 14, state.homeClub, true);
  // Away crest swatch + code
  drawTeamPlate(ctx, x + w - 126, y + 14, state.awayClub, false);

  // Split-flap score tiles
  drawFlipTile(ctx, x + 132, y + 12, 42, 34, String(state.score[0]), '#F5EBD6', 24);
  drawFlipTile(ctx, x + w - 174, y + 12, 42, 34, String(state.score[1]), '#F5EBD6', 24);

  // Center split-flap clock tile + half label
  const clockStr = state.phase === 'fulltime' ? '90:00' : formatBroadcastClock(state.clockSec);
  drawFlipTile(ctx, x + w / 2 - 58, y + 12, 116, 26, clockStr, '#F0B94A', 17);

  // Sub-row: Half indicator + Move Flow pips (tangible passing-triangle meter!)
  ctx.fillStyle = '#C9C0AE';
  ctx.font = '700 8.5px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    state.phase === 'fulltime' ? 'FULL TIME' : getHalfLabel(state.clockSec),
    x + w / 2 - 56,
    y + 45.5,
  );

  // 5 brass Move Flow pips
  const pipStart = x + w / 2 + 8;
  for (let i = 0; i < 5; i++) {
    const lit = flow.team === 0 && i < flow.chain;
    ctx.fillStyle = lit ? '#F0C14B' : '#313B44';
    ctx.fillRect(pipStart + i * 10, y + 42.5, 7, 5.5);
  }
}

function drawTeamPlate(ctx, x, y, club, alignLeft) {
  // Club kit color vertical stripe badge
  const bx = alignLeft ? x : x + 92;
  ctx.fillStyle = club.primary;
  ctx.fillRect(bx, y, 16, 28);
  ctx.fillStyle = club.secondary;
  ctx.fillRect(bx + 8, y, 8, 28);
  ctx.strokeStyle = '#C79B46';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(bx, y, 16, 28);

  ctx.fillStyle = '#F5EBD6';
  ctx.font = '700 18px "Georgia", "Palatino Linotype", serif';
  ctx.textAlign = alignLeft ? 'left' : 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(club.short, alignLeft ? bx + 24 : bx - 8, y + 15);
}

function drawFlipTile(ctx, x, y, w, h, text, color, fontSize) {
  ctx.fillStyle = '#252E36';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#11161A';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = color;
  ctx.font = `700 ${fontSize}px "Consolas", "Courier New", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);

  // Signature 1974 split-flap horizontal hinge line
  ctx.fillStyle = 'rgba(17, 22, 26, 0.72)';
  ctx.fillRect(x, y + h / 2, w, 1.3);
}

export function drawBottomTacticalStrip(ctx, state, players, flow, isMuted) {
  const y = 756;
  const h = 44;
  ctx.fillStyle = '#1B2228';
  ctx.fillRect(0, y, PITCH.width, h);

  // Brass top rule
  ctx.fillStyle = '#C79B46';
  ctx.fillRect(0, y, PITCH.width, 2);

  const controlled = players.find((p) => p.id === state.controlledId) ?? players[5];

  // Left: Selected player kit badge + surname + crisp stamina bar + Flow badge
  ctx.fillStyle = state.homeClub.secondary;
  ctx.fillRect(18, y + 10, 26, 24);
  ctx.strokeStyle = '#F5EBD6';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(18, y + 10, 26, 24);

  ctx.fillStyle = '#F7EFE0';
  ctx.font = '700 13px "Consolas", "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(controlled.num), 31, y + 22.5);

  ctx.textAlign = 'left';
  ctx.font = '700 13px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = '#F5EBD6';
  ctx.fillText(controlled.name, 54, y + 17);

  // Compact stamina gauge
  ctx.fillStyle = '#2B353E';
  ctx.fillRect(54, y + 26, 98, 7);
  const stamPct = Math.max(0, Math.min(1, controlled.stamina / 100));
  ctx.fillStyle = stamPct > 0.5 ? '#78D654' : stamPct > 0.34 ? '#F0B94A' : '#D63829';
  ctx.fillRect(54, y + 26, 98 * stamPct, 7);

  // Move Flow badge
  const flowCount = flow.team === 0 ? flow.chain : 0;
  ctx.fillStyle = flowCount >= 2 ? '#F0C14B' : '#95A0A8';
  ctx.font = '700 11px "Consolas", "Courier New", monospace';
  ctx.fillText(`FLOW ×${flowCount}`, 164, y + 23);

  // Hairline divider
  ctx.fillStyle = '#343F49';
  ctx.fillRect(244, y + 10, 1, 24);

  // Formation selector pills (1:BUILD / 2:PRESS / 3:COUNTER)
  const formList = [FORMATIONS.build, FORMATIONS.press, FORMATIONS.counter];
  let fx = 258;
  for (const f of formList) {
    const active = state.formations[0] === f.id;
    const label = `${f.key}:${f.id.toUpperCase()}`;
    ctx.fillStyle = active ? '#C79B46' : '#252E36';
    ctx.fillRect(fx, y + 11, 78, 22);
    ctx.fillStyle = active ? '#1B2228' : '#C9C0AE';
    ctx.font = '700 10.5px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, fx + 39, y + 22.5);
    fx += 84;
  }

  ctx.fillStyle = '#343F49';
  ctx.fillRect(516, y + 10, 1, 24);

  // Center-right concise control legend (generous clearance before right status glyphs)
  ctx.fillStyle = '#C9C0AE';
  ctx.font = '700 10.5px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    'WASD Move  •  CLICK/J Pass  •  Q/K Lob  •  SPACE/R-CLICK Shoot  •  E Press  •  SHIFT Sprint',
    528,
    y + 22.5,
  );

  // Rightmost status glyphs
  ctx.textAlign = 'right';
  ctx.fillStyle = '#F0B94A';
  ctx.font = '700 11px "Consolas", "Courier New", monospace';
  ctx.fillText(`[P] PAUSE  [M] ${isMuted ? 'MUTED' : 'SOUND'}`, PITCH.width - 18, y + 22.5);
}

export function drawGoalBroadcastOverlay(ctx, state) {
  if (state.phase !== 'goal' || !state.lastGoal) return;
  const g = state.lastGoal;
  const club = g.team === 0 ? state.homeClub : state.awayClub;

  // Full-width vintage slate & brass GOAL! marquee banner (y = 224..298)
  ctx.fillStyle = 'rgba(27, 34, 40, 0.90)';
  ctx.fillRect(0, 224, PITCH.width, 74);
  ctx.fillStyle = '#C79B46';
  ctx.fillRect(0, 224, PITCH.width, 2.5);
  ctx.fillRect(0, 229, PITCH.width, 1);
  ctx.fillRect(0, 294, PITCH.width, 1);
  ctx.fillRect(0, 296, PITCH.width, 2.5);

  // Flanking club crest shields inside GOAL! broadcast marquee
  drawClubShield(ctx, 292, 261, 22, club);
  drawClubShield(ctx, PITCH.width - 292, 261, 22, club);

  // Serif GOAL! display typography with vintage offset shadow + club/minute sub-kicker
  ctx.font = '700 50px "Georgia", "Palatino Linotype", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = club.secondary;
  ctx.fillText('GOAL!', PITCH.cx + 3, 255);
  ctx.fillStyle = '#F7EFE0';
  ctx.fillText('GOAL!', PITCH.cx, 252);

  ctx.fillStyle = '#F0B94A';
  ctx.font = '700 11px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(`${club.name}  ·  ${g.minute}'`, PITCH.cx, 283);

  // Lower-third scorer chyron slab (x = 36, y = 666, w = 446, h = 68)
  const cx = 36;
  const cy = 666;
  const cw = 446;
  const ch = 68;
  ctx.fillStyle = 'rgba(27, 34, 40, 0.94)';
  ctx.fillRect(cx, cy, cw, ch);
  ctx.fillStyle = club.secondary;
  ctx.fillRect(cx, cy, 6, ch);
  ctx.strokeStyle = '#C79B46';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(cx, cy, cw, ch);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#F0B94A';
  ctx.font = '700 12.5px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(
    `${g.minute}'   ${club.name}   ${state.score[0]} – ${state.score[1]}`,
    cx + 20,
    cy + 22,
  );

  ctx.fillStyle = '#F7EFE0';
  ctx.font = '700 18.5px "Georgia", "Palatino Linotype", serif';
  const assistText = g.assistName ? `   (Assist: ${g.assistNum} ${g.assistName})` : '';
  ctx.fillText(`${g.scorerNum}  ${g.scorerName}${assistText}`, cx + 20, cy + 48, cw - 34);
}

export function drawTitleRibbon(ctx, state) {
  // Compact, non-blocking vintage brass-and-slate title plate over center-bottom
  // so the full sunlit pitch, both goals, and both 6v6 teams stay 100% visible!
  const w = 520;
  const h = 152;
  const x = PITCH.cx - w / 2;
  const y = PITCH.cy - h / 2 + 12;

  ctx.fillStyle = 'rgba(20, 26, 31, 0.90)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#C79B46';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = '#8A6626';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F0B94A';
  ctx.font = '700 11.5px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('1974 EUROPEAN CUP BROADCAST · 6v6 TACTICAL FOOTBALL', PITCH.cx, y + 26);

  ctx.fillStyle = '#F7EFE0';
  ctx.font = '700 34px "Georgia", "Palatino Linotype", serif';
  ctx.fillText("VELVET TERRACE '74", PITCH.cx, y + 60);

  ctx.fillStyle = '#D9CEB8';
  ctx.font = '600 13px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(
    'Shape the move with crisp triangles, press the lane, and bend rising strikes.',
    PITCH.cx,
    y + 92,
  );

  // Brass lithograph CTA button
  const btn = { x: PITCH.cx - 115, y: y + 109, w: 230, h: 32 };
  ctx.fillStyle = '#C79B46';
  ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
  ctx.strokeStyle = '#1B2228';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);

  ctx.fillStyle = '#1B2228';
  ctx.font = '700 13.5px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('KICK OFF  [ENTER / CLICK]', PITCH.cx, btn.y + 16.5);

  return { startBtn: btn };
}

export function drawFullTimeBroadsheet(ctx, state, flow) {
  // Warm sepia-slate scrim over frozen celebrating stadium
  ctx.fillStyle = 'rgba(20, 26, 31, 0.72)';
  ctx.fillRect(0, 0, PITCH.width, PITCH.height);

  const bx = 180;
  const by = 104;
  const bw = 920;
  const bh = 574;

  // Paper shadow
  ctx.fillStyle = 'rgba(10, 14, 18, 0.55)';
  ctx.fillRect(bx + 8, by + 10, bw, bh);

  // Top dark slate broadcast header (112px)
  ctx.fillStyle = '#1B2228';
  ctx.fillRect(bx, by, bw, 112);

  // Warm newsprint cream body (462px)
  ctx.fillStyle = '#F4ECD8';
  ctx.fillRect(bx, by + 112, bw, bh - 112);

  // Double brass border
  ctx.strokeStyle = '#C79B46';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.strokeStyle = '#8A6626';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 5, by + 5, bw - 10, bh - 10);

  // Header contents
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F0B94A';
  ctx.font = '700 12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(
    `FULL-TIME MATCH REPORT  ·  ${state.stadium.name}  ·  ${state.cup.round}`,
    PITCH.cx,
    by + 24,
  );

  // Flanking club crest shields in Full-Time header (generous clearance from club names)
  drawClubShield(ctx, bx + 46, by + 64, 21, state.homeClub);
  drawClubShield(ctx, bx + bw - 46, by + 64, 21, state.awayClub);

  ctx.fillStyle = '#F7EFE0';
  ctx.font = '700 28px "Georgia", "Palatino Linotype", serif';
  ctx.fillText(
    `${state.homeClub.name}   ${state.score[0]} – ${state.score[1]}   ${state.awayClub.name}`,
    PITCH.cx,
    by + 68,
  );

  // Vertical rule separating Left (Stats & Scorers) and Right (1974 Cup Bracket)
  ctx.fillStyle = '#C79B46';
  ctx.fillRect(bx + 468, by + 132, 1.5, 412);

  // LEFT COLUMN: Match Statistics & Scorer Timeline
  const lx = bx + 32;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1B2228';
  ctx.font = '700 14px "Georgia", "Palatino Linotype", serif';
  ctx.fillText('MATCH STATISTICS', lx, by + 144);
  ctx.fillStyle = '#C79B46';
  ctx.fillRect(lx, by + 156, 404, 1.5);

  // Team color legend above stat bars
  ctx.font = '700 10px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = state.homeClub.secondary;
  ctx.fillText(state.homeClub.name, lx, by + 168);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1F4A8A';
  ctx.fillText(state.awayClub.name, lx + 404, by + 168);

  const [possH, possA] = getPossessionPct(state.stats);
  const passPctH = state.stats.passes[0]
    ? Math.min(100, Math.round((state.stats.passSuccess[0] / state.stats.passes[0]) * 100))
    : 0;
  const passPctA = state.stats.passes[1]
    ? Math.min(100, Math.round((state.stats.passSuccess[1] / state.stats.passes[1]) * 100))
    : 0;

  const statRows = [
    ['POSSESSION', `${possH}%`, `${possA}%`, possH / 100],
    ['SHOTS (ON TARGET)', `${state.stats.shots[0]} (${state.stats.onTarget[0]})`, `${state.stats.shots[1]} (${state.stats.onTarget[1]})`, ratio(state.stats.shots[0], state.stats.shots[1])],
    ['PASS ACCURACY', `${passPctH}%`, `${passPctA}%`, ratio(passPctH, passPctA)],
    ['BEST MOVE FLOW', `×${flow.bestChainHome}`, `×${flow.bestChainAway}`, ratio(flow.bestChainHome, flow.bestChainAway)],
    ['PRESS TURNOVERS', String(state.stats.pressWins[0]), String(state.stats.pressWins[1]), ratio(state.stats.pressWins[0], state.stats.pressWins[1])],
  ];

  statRows.forEach(([label, vh, va, frac], idx) => {
    const ry = by + 184 + idx * 42;
    ctx.fillStyle = '#1B2228';
    ctx.font = '700 11.5px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(vh, lx, ry);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#524B42';
    ctx.fillText(label, lx + 202, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#1B2228';
    ctx.fillText(va, lx + 404, ry);

    // Dual color bar
    const barY = ry + 11;
    ctx.fillStyle = '#D9CEB8';
    ctx.fillRect(lx, barY, 404, 9);
    ctx.fillStyle = state.homeClub.secondary;
    ctx.fillRect(lx, barY, 404 * frac, 9);
    ctx.fillStyle = state.awayClub.primary === '#F4ECD8' ? state.awayClub.secondary : state.awayClub.primary;
    ctx.fillRect(lx + 404 * frac, barY, 404 * (1 - frac), 9);
  });

  // Scorer Timeline
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1B2228';
  ctx.font = '700 13px "Georgia", "Palatino Linotype", serif';
  ctx.fillText('SCORERS', lx, by + 406);
  ctx.fillStyle = '#C79B46';
  ctx.fillRect(lx, by + 418, 404, 1);

  const logs = state.goalLog.slice(-4);
  if (logs.length === 0) {
    ctx.fillStyle = '#5C544A';
    ctx.font = '600 12px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.fillText('Goalless tactical battle decided on Move Flow.', lx, by + 440);
  } else {
    logs.forEach((g, idx) => {
      const club = g.team === 0 ? state.homeClub : state.awayClub;
      ctx.fillStyle = g.team === 0 ? state.homeClub.secondary : '#1F4A8A';
      ctx.font = '700 12px "Consolas", "Courier New", monospace';
      ctx.fillText(`${g.minute}'`, lx, by + 438 + idx * 20);
      ctx.fillStyle = '#1B2228';
      ctx.font = '700 12px "Trebuchet MS", "Segoe UI", sans-serif';
      ctx.fillText(`${club.short}  #${g.scorerNum} ${g.scorerName}`, lx + 36, by + 438 + idx * 20);
    });
  }

  // RIGHT COLUMN: 1974 European Cup Knockout Bracket
  const rx = bx + 498;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1B2228';
  ctx.font = '700 14px "Georgia", "Palatino Linotype", serif';
  ctx.fillText("EUROPA CUP '74 KNOCKOUT BRACKET", rx, by + 144);
  ctx.fillStyle = '#C79B46';
  ctx.fillRect(rx, by + 156, 390, 1.5);

  // Semi-Final A
  drawBracketBox(
    ctx,
    rx,
    by + 180,
    182,
    66,
    'SEMI-FINAL A',
    `${state.cup.semiA.home.short}  ${state.cup.semiA.scoreH ?? '-'}`,
    `${state.cup.semiA.away.short}  ${state.cup.semiA.scoreA ?? '-'}`,
    true,
  );
  // Semi-Final B
  drawBracketBox(
    ctx,
    rx,
    by + 286,
    182,
    66,
    'SEMI-FINAL B',
    `${state.cup.semiB.home.short}  ${state.cup.semiB.scoreH}`,
    `${state.cup.semiB.away.short}  ${state.cup.semiB.scoreA}`,
    false,
  );

  // Crisp right-angle brass bracket connectors
  ctx.strokeStyle = '#8A6626';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rx + 182, by + 213);
  ctx.lineTo(rx + 206, by + 213);
  ctx.lineTo(rx + 206, by + 319);
  ctx.lineTo(rx + 182, by + 319);
  ctx.moveTo(rx + 206, by + 266);
  ctx.lineTo(rx + 226, by + 266);
  ctx.stroke();

  // Final box
  drawBracketBox(
    ctx,
    rx + 226,
    by + 233,
    164,
    66,
    'EUROPA FINAL',
    `${state.cup.final.home ? state.cup.final.home.short : 'TBD'}  ${state.cup.final.scoreH ?? '-'}`,
    `${state.cup.final.away.short}  ${state.cup.final.scoreA ?? '-'}`,
    state.cup.round === 'FINAL' || state.cup.round === 'CHAMPION',
  );

  // Sculpted 1974 Brass Cup Trophy Emblem + Man of the Match Editorial Strip
  drawTrophyEmblem(ctx, rx + 62, by + 392, state.cup.round === 'CHAMPION');

  // Compact editorial MAN OF THE MATCH card filling right-column balance
  const motmX = rx + 114;
  const motmY = by + 356;
  ctx.fillStyle = '#EAE0C9';
  ctx.fillRect(motmX, motmY, 276, 68);
  ctx.fillStyle = state.homeClub.secondary;
  ctx.fillRect(motmX, motmY, 5, 68);
  ctx.strokeStyle = '#C79B46';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(motmX, motmY, 276, 68);

  const hero = state.goalLog.find((g) => g.team === 0) ?? { scorerNum: 9, scorerName: state.homeClub.squad[5].name };
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8A6626';
  ctx.font = '700 9.5px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('★  MAN OF THE MATCH', motmX + 14, motmY + 17);
  ctx.fillStyle = '#1B2228';
  ctx.font = '700 15px "Georgia", "Palatino Linotype", serif';
  ctx.fillText(`#${hero.scorerNum} ${hero.scorerName}`, motmX + 14, motmY + 38);
  ctx.fillStyle = '#524B42';
  ctx.font = '700 10.5px "Consolas", "Courier New", monospace';
  ctx.fillText(`FLOW ×${flow.bestChainHome}  ·  RATING 8.9`, motmX + 14, motmY + 56);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1B2228';
  ctx.font = '700 12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(
    state.cup.round === 'CHAMPION'
      ? `${state.homeClub.name} LIFT THE '74 CUP!`
      : state.score[0] >= state.score[1]
        ? `${state.homeClub.name} ADVANCE TO THE FINAL`
        : 'REMATCH OR START A NEW CUP RUN',
    rx + 195,
    by + 462,
  );

  ctx.fillStyle = '#524B42';
  ctx.font = '700 9.5px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    '6v6 FULL LAWS  ·  THROW-INS  ·  CORNERS  ·  FREE KICK WALLS  ·  6 CLUBS  ·  3 STADIUMS',
    lx,
    by + 534,
  );

  // Bottom CTA buttons
  const primaryLabel =
    state.cup.round === 'SEMI-FINAL' && state.score[0] >= state.score[1]
      ? 'ADVANCE TO FINAL  [ENTER]'
      : 'PLAY NEW CUP  [ENTER]';
  const primaryBtn = { x: bx + 498, y: by + 510, w: 242, h: 40 };
  const rematchBtn = { x: bx + 754, y: by + 510, w: 134, h: 40 };

  ctx.fillStyle = '#1B2228';
  ctx.fillRect(primaryBtn.x, primaryBtn.y, primaryBtn.w, primaryBtn.h);
  ctx.strokeStyle = '#C79B46';
  ctx.lineWidth = 2;
  ctx.strokeRect(primaryBtn.x, primaryBtn.y, primaryBtn.w, primaryBtn.h);
  ctx.fillStyle = '#F7EFE0';
  ctx.font = '700 13px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(primaryLabel, primaryBtn.x + primaryBtn.w / 2, primaryBtn.y + 21);

  ctx.fillStyle = '#E6DBC3';
  ctx.fillRect(rematchBtn.x, rematchBtn.y, rematchBtn.w, rematchBtn.h);
  ctx.strokeStyle = '#1B2228';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(rematchBtn.x, rematchBtn.y, rematchBtn.w, rematchBtn.h);
  ctx.fillStyle = '#1B2228';
  ctx.fillText('REMATCH [R]', rematchBtn.x + rematchBtn.w / 2, rematchBtn.y + 21);

  return { primaryBtn, rematchBtn };
}

function drawBracketBox(ctx, x, y, w, h, title, lineA, lineB, highlight) {
  ctx.fillStyle = highlight ? '#1B2228' : '#EAE0C9';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = highlight ? '#C79B46' : '#8A6626';
  ctx.lineWidth = highlight ? 2 : 1.3;
  ctx.strokeRect(x, y, w, h);

  ctx.textAlign = 'left';
  ctx.fillStyle = highlight ? '#F0B94A' : '#6E5A36';
  ctx.font = '700 9.5px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(title, x + 10, y + 14);

  ctx.fillStyle = highlight ? '#F7EFE0' : '#1B2228';
  ctx.font = '700 13.5px "Consolas", "Courier New", monospace';
  ctx.fillText(lineA, x + 10, y + 35);
  ctx.fillText(lineB, x + 10, y + 54);
}

function drawClubShield(ctx, cx, cy, size, club) {
  const s = size;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(-s * 0.72, -s * 0.85);
  ctx.lineTo(s * 0.72, -s * 0.85);
  ctx.lineTo(s * 0.72, s * 0.15);
  ctx.quadraticCurveTo(s * 0.55, s * 0.75, 0, s * 0.96);
  ctx.quadraticCurveTo(-s * 0.55, s * 0.75, -s * 0.72, s * 0.15);
  ctx.closePath();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = club.primary;
  ctx.fillRect(-s, -s, s * 2, s * 2);
  ctx.fillStyle = club.secondary;
  ctx.fillRect(-s * 0.28, -s, s * 0.56, s * 2);
  ctx.restore();

  ctx.strokeStyle = '#C79B46';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();
}

function drawTrophyEmblem(ctx, cx, cy, lit) {
  ctx.save();
  ctx.translate(cx, cy);
  const goldA = lit ? '#F2C94C' : '#D9AD4B';
  const goldB = '#9C7324';

  // Curved twin chalice handles
  ctx.strokeStyle = goldA;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.arc(-18, -14, 11, Math.PI * 0.65, Math.PI * 1.48);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(18, -14, 11, -Math.PI * 0.48, Math.PI * 0.35);
  ctx.stroke();

  // Sculpted brass bowl with metallic gradient
  const grad = ctx.createLinearGradient(-20, -28, 20, 8);
  grad.addColorStop(0, '#F7E09E');
  grad.addColorStop(0.45, goldA);
  grad.addColorStop(1, goldB);
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#1B2228';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-21, -28);
  ctx.lineTo(21, -28);
  ctx.quadraticCurveTo(19, 0, 0, 8);
  ctx.quadraticCurveTo(-19, 0, -21, -28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rim highlight & fluted stem
  ctx.fillStyle = '#F7EFE0';
  ctx.fillRect(-19, -27, 38, 2.5);
  ctx.fillStyle = goldA;
  ctx.fillRect(-4.5, 8, 9, 13);
  ctx.strokeRect(-4.5, 8, 9, 13);

  // Tiered walnut plinth with engraved brass plate
  ctx.fillStyle = '#4A311E';
  ctx.fillRect(-16, 21, 32, 6);
  ctx.strokeRect(-16, 21, 32, 6);
  ctx.fillStyle = '#2B1B10';
  ctx.fillRect(-20, 27, 40, 8);
  ctx.strokeRect(-20, 27, 40, 8);
  ctx.fillStyle = '#C79B46';
  ctx.fillRect(-10, 29.5, 20, 3);
  ctx.restore();
}

function ratio(a, b) {
  const sum = a + b;
  if (sum <= 0) return 0.5;
  return Math.max(0.15, Math.min(0.85, a / sum));
}
