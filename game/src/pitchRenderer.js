// Offscreen-baked sunlit 1974 European gouache turf, timber matchday hoardings,
// cantilevered roof shadows, corner flags, and 3D stanchion goals with spring-mesh nets.

import { PITCH } from './clubsData.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function bakePitchCanvas(stadium) {
  const off = document.createElement('canvas');
  off.width = PITCH.width;
  off.height = PITCH.height;
  const ctx = off.getContext('2d');
  const rng = mulberry32(19740615);

  // 1. Stadium apron, 360-degree West/East end-zone terraces & cinder track surround (y = 148..756)
  ctx.fillStyle = stadium.apron;
  ctx.fillRect(0, 148, PITCH.width, 608);

  // Subtle cinder track border hugging pitch + warm-ochre curved track lane lines
  ctx.fillStyle = stadium.cinder;
  ctx.fillRect(32, 178, PITCH.width - 64, 566);

  // Subtle curved cinder lane markings in end-zones
  ctx.strokeStyle = 'rgba(222, 206, 178, 0.22)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(40, 185, PITCH.width - 80, 552);
  ctx.strokeRect(48, 193, PITCH.width - 96, 536);

  // Stone curb lip framing the grass
  ctx.strokeStyle = '#9E9789';
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 178, PITCH.width - 64, 566);

  // West & East End-Zone Terraces (packed 1974 standing-room curves behind both goals!)
  drawEndZoneTerrace(ctx, rng, 0, 30, '#D63829', '#F7EFE0');
  drawEndZoneTerrace(ctx, rng, PITCH.width - 30, 30, '#1F4A8A', '#EAB942');

  // Muted low-contrast pitchside photographers & ball-boys behind each end-zone
  drawEndZoneCrew(ctx, 56, 275);
  drawEndZoneCrew(ctx, 56, 642);
  drawEndZoneCrew(ctx, 1222, 275);
  drawEndZoneCrew(ctx, 1222, 642);

  // Handcrafted 1974 pitched-roof team dugouts + seated subs + standing manager
  drawDugout(ctx, 246, 178, 134, 21, '#D63829', '#F7EFE0');
  drawDugout(ctx, 900, 178, 134, 21, '#1F4A8A', '#EAB942');

  // 2. Mowed sunlit turf stripes (12 vertical bands)
  const stripes = 12;
  const stripeW = PITCH.fieldW / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? stadium.turfA : stadium.turfB;
    ctx.fillRect(PITCH.left + i * stripeW, PITCH.top, stripeW + 0.5, PITCH.fieldH);
  }

  // Subtle horizontal cross-mow sheen
  for (let r = 0; r < 8; r++) {
    ctx.fillStyle = r % 2 === 0 ? 'rgba(255,248,220,0.032)' : 'rgba(18,38,24,0.032)';
    ctx.fillRect(PITCH.left, PITCH.top + (r * PITCH.fieldH) / 8, PITCH.fieldW, PITCH.fieldH / 8);
  }

  // 3. Directional grass blade micro-grain (14,000 seeded strokes)
  ctx.save();
  ctx.beginPath();
  ctx.rect(PITCH.left, PITCH.top, PITCH.fieldW, PITCH.fieldH);
  ctx.clip();
  for (let i = 0; i < 14000; i++) {
    const gx = PITCH.left + rng() * PITCH.fieldW;
    const gy = PITCH.top + rng() * PITCH.fieldH;
    const light = rng() > 0.48;
    ctx.fillStyle = light ? 'rgba(138, 186, 92, 0.11)' : 'rgba(40, 74, 34, 0.10)';
    ctx.fillRect(gx, gy, 1.3 + rng() * 1.4, 2.4 + rng() * 2.2);
  }

  // 4. Worn loam goalmouths, penalty spots & center spot
  drawWornLoam(ctx, rng, PITCH.left + 26, PITCH.cy, 44, 72, 42);
  drawWornLoam(ctx, rng, PITCH.right - 26, PITCH.cy, 44, 72, 42);
  drawWornLoam(ctx, rng, PITCH.left + 114, PITCH.cy, 15, 13, 14);
  drawWornLoam(ctx, rng, PITCH.right - 114, PITCH.cy, 15, 13, 14);
  drawWornLoam(ctx, rng, PITCH.cx, PITCH.cy, 22, 18, 16);

  // 5. Eroded lime-chalk pitch markings
  drawChalkMarkings(ctx, rng);

  // 6. Cantilevered North Stand diagonal roof-truss shadow across upper pitch
  const roofShadow = ctx.createLinearGradient(0, 178, 0, 310);
  roofShadow.addColorStop(0, stadium.shadowTint);
  roofShadow.addColorStop(0.75, 'rgba(24, 42, 52, 0.16)');
  roofShadow.addColorStop(1, 'rgba(24, 42, 52, 0)');

  ctx.beginPath();
  ctx.moveTo(PITCH.left, PITCH.top);
  ctx.lineTo(PITCH.right, PITCH.top);
  ctx.lineTo(PITCH.right, PITCH.top + 56);
  // Subtle scalloped truss shadow edge sloping gently toward upper-left
  for (let sx = PITCH.right; sx >= PITCH.left; sx -= 92) {
    const t = (PITCH.right - sx) / PITCH.fieldW;
    const baseEdge = PITCH.top + 54 + t * 52;
    ctx.lineTo(sx - 46, baseEdge + 6);
    ctx.lineTo(sx - 92, baseEdge);
  }
  ctx.closePath();
  ctx.fillStyle = roofShadow;
  ctx.fill();

  // Warm Kodak Ektachrome golden-afternoon sunlight wash + subtle diagonal sunbeams
  const sunWash = ctx.createLinearGradient(PITCH.right, PITCH.bottom, PITCH.left, PITCH.top);
  sunWash.addColorStop(0, stadium.sunTint);
  sunWash.addColorStop(0.55, 'rgba(255, 240, 196, 0.03)');
  sunWash.addColorStop(1, 'rgba(255, 240, 196, 0)');
  ctx.fillStyle = sunWash;
  ctx.fillRect(PITCH.left, PITCH.top, PITCH.fieldW, PITCH.fieldH);

  // Three soft diagonal late-afternoon sunbeams across the pitch
  ctx.fillStyle = 'rgba(255, 242, 200, 0.045)';
  for (const bx of [260, 620, 960]) {
    ctx.beginPath();
    ctx.moveTo(bx, PITCH.top);
    ctx.lineTo(bx + 115, PITCH.top);
    ctx.lineTo(bx - 65, PITCH.bottom);
    ctx.lineTo(bx - 180, PITCH.bottom);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle lithograph paper-tooth grain
  for (let i = 0; i < 4200; i++) {
    const px = PITCH.left + rng() * PITCH.fieldW;
    const py = PITCH.top + rng() * PITCH.fieldH;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(247,239,224,0.035)' : 'rgba(27,34,40,0.03)';
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.restore();

  // 7. Timber Matchday Hoardings along North touchline (y = 148..176)
  drawTimberHoardings(ctx, stadium.boards);

  return off;
}

function drawDugout(ctx, x, y, w, h, primary, secondary) {
  // White chalk technical-area box in front of dugout
  ctx.strokeStyle = 'rgba(243, 236, 216, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x - 10, y + 4, w + 20, h + 3);

  // Shelter shadow & recessed timber interior
  ctx.fillStyle = 'rgba(18, 24, 28, 0.42)';
  ctx.fillRect(x + 3, y + 3, w, h);
  ctx.fillStyle = '#252E36';
  ctx.fillRect(x, y, w, h);

  // Seated substitute silhouettes in club tracksuits
  for (let i = 0; i < 4; i++) {
    const sx = x + 16 + i * 24;
    ctx.fillStyle = i % 2 === 0 ? primary : secondary;
    ctx.fillRect(sx - 4, y + 8, 8, 9);
    ctx.fillStyle = '#DFB694';
    ctx.beginPath();
    ctx.arc(sx, y + 6.5, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pitched slate shelter roof overhang + warm brass trim
  ctx.fillStyle = '#36404A';
  ctx.fillRect(x - 2, y, w + 4, 5.5);
  ctx.fillStyle = '#C79B46';
  ctx.fillRect(x - 2, y + 5, w + 4, 1.8);
  ctx.strokeStyle = '#1B2228';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(x, y, w, h);

  // Standing manager in 1974 wool trench coat beside dugout
  const mx = x + w + 4;
  const my = y + 14;
  ctx.fillStyle = '#5C4D3C';
  ctx.fillRect(mx - 3.5, my - 4, 7, 10);
  ctx.fillStyle = '#E2B896';
  ctx.beginPath();
  ctx.arc(mx, my - 6.5, 2.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawEndZoneTerrace(ctx, rng, x, w, scarfA, scarfB) {
  // Two stepped vertical concrete terrace strips + dense crowd dots + iron crush rail
  ctx.fillStyle = '#9C9486';
  ctx.fillRect(x, 176, w, 574);
  ctx.fillStyle = '#7E776B';
  ctx.fillRect(x === 0 ? x + 15 : x, 176, 15, 574);

  const coats = ['#D8C9B0', '#4A5D73', scarfA, '#3F5B48', scarfB, '#6B4C3E'];
  for (let row = 0; row < 2; row++) {
    const cx = x + 7 + row * 14;
    for (let cy = 190; cy < 738; cy += 13) {
      const coat = coats[Math.floor(rng() * coats.length)];
      ctx.fillStyle = coat;
      ctx.fillRect(cx - 4, cy - 3, 8, 7);
      ctx.fillStyle = '#DFB694';
      ctx.beginPath();
      ctx.arc(cx, cy - 5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crush barrier rail separating terrace from cinder track
  const railX = x === 0 ? x + w - 1 : x + 1;
  ctx.strokeStyle = '#2B333A';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(railX, 176);
  ctx.lineTo(railX, 750);
  ctx.stroke();
}

function drawEndZoneCrew(ctx, x, y) {
  // Low-contrast pitchside photographer / ball-boy silhouette + tripod camera
  ctx.fillStyle = 'rgba(28, 34, 40, 0.62)';
  ctx.fillRect(x - 4, y - 3, 8, 9);
  ctx.fillStyle = 'rgba(204, 174, 148, 0.72)';
  ctx.beginPath();
  ctx.arc(x, y - 6, 2.8, 0, Math.PI * 2);
  ctx.fill();
  // Tripod lens pointing toward pitch
  ctx.strokeStyle = 'rgba(34, 40, 46, 0.55)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x + (x < 640 ? 6 : -6), y - 2);
  ctx.lineTo(x + (x < 640 ? 11 : -11), y - 2);
  ctx.stroke();
}

function drawWornLoam(ctx, rng, cx, cy, rx, ry, count) {
  for (let i = 0; i < count; i++) {
    const ox = (rng() - 0.5) * rx * 1.15;
    const oy = (rng() - 0.5) * ry * 1.15;
    const erx = 5 + rng() * (rx * 0.42);
    const ery = 4 + rng() * (ry * 0.34);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(143, 104, 61, 0.085)' : 'rgba(181, 139, 88, 0.075)';
    ctx.beginPath();
    ctx.ellipse(cx + ox, cy + oy, erx, ery, (rng() - 0.5) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawChalkMarkings(ctx, rng) {
  const { left, right, top, bottom, cx, cy, fieldW, fieldH, penaltyW, penaltyH, sixYardW, sixYardH, centerR } = PITCH;

  const strokePaths = (lineW, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';

    // Outer boundary & halfway line
    ctx.strokeRect(left, top, fieldW, fieldH);
    ctx.beginPath();
    ctx.moveTo(cx, top);
    ctx.lineTo(cx, bottom);
    ctx.stroke();

    // Center circle
    ctx.beginPath();
    ctx.arc(cx, cy, centerR, 0, Math.PI * 2);
    ctx.stroke();

    // Left & Right penalty boxes
    ctx.strokeRect(left, cy - penaltyH / 2, penaltyW, penaltyH);
    ctx.strokeRect(right - penaltyW, cy - penaltyH / 2, penaltyW, penaltyH);

    // Left & Right 6-yard boxes
    ctx.strokeRect(left, cy - sixYardH / 2, sixYardW, sixYardH);
    ctx.strokeRect(right - sixYardW, cy - sixYardH / 2, sixYardW, sixYardH);

    // Penalty D-arcs
    ctx.beginPath();
    ctx.arc(left + 114, cy, 58, -0.92, 0.92);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(right - 114, cy, 58, Math.PI - 0.92, Math.PI + 0.92);
    ctx.stroke();

    // Corner quadrants
    const cr = 16;
    ctx.beginPath();
    ctx.arc(left, top, cr, 0, Math.PI * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(right, top, cr, Math.PI * 0.5, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(left, bottom, cr, -Math.PI * 0.5, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(right, bottom, cr, Math.PI, Math.PI * 1.5);
    ctx.stroke();
  };

  // Soft chalk halo then crisp warm lime-chalk core
  strokePaths(5.2, 'rgba(243, 236, 216, 0.16)');
  strokePaths(2.5, 'rgba(243, 236, 216, 0.88)');

  // Center & penalty spots
  ctx.fillStyle = 'rgba(243, 236, 216, 0.92)';
  for (const [sx, sy, r] of [[cx, cy, 4.2], [left + 114, cy, 3.2], [right - 114, cy, 3.2]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle turf speckles eroding chalk lines so they look painted onto real grass
  ctx.fillStyle = 'rgba(88, 140, 62, 0.36)';
  for (let i = 0; i < 420; i++) {
    const edge = i % 4;
    let x = left;
    let y = top;
    if (edge === 0) { x = left + rng() * fieldW; y = top + (rng() - 0.5) * 3; }
    else if (edge === 1) { x = left + rng() * fieldW; y = bottom + (rng() - 0.5) * 3; }
    else if (edge === 2) { x = cx + (rng() - 0.5) * 3; y = top + rng() * fieldH; }
    else {
      const a = rng() * Math.PI * 2;
      x = cx + Math.cos(a) * centerR;
      y = cy + Math.sin(a) * centerR;
    }
    ctx.fillRect(x, y, 2, 2);
  }
}

function drawTimberHoardings(ctx, boards) {
  const y = 148;
  const h = 23;
  const count = 8;
  const w = PITCH.width / count;

  // Cast shadow onto apron beneath boards
  ctx.fillStyle = 'rgba(20, 28, 34, 0.34)';
  ctx.fillRect(0, y + h, PITCH.width, 6);

  for (let i = 0; i < count; i++) {
    const b = boards[i % boards.length];
    const x = i * w;
    ctx.fillStyle = '#5C3D24';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = b.bg;
    ctx.fillRect(x + 3, y + 3, w - 6, h - 6);

    ctx.fillStyle = b.fg;
    ctx.font = '700 10.5px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.text, x + w / 2, y + h / 2 + 0.5);
  }
}

export function drawCornerFlags(ctx, elapsed) {
  const corners = [
    [PITCH.left, PITCH.top],
    [PITCH.right, PITCH.top],
    [PITCH.left, PITCH.bottom],
    [PITCH.right, PITCH.bottom],
  ];
  corners.forEach(([cx, cy], idx) => {
    const flutter = Math.sin(elapsed * 7.2 + idx * 1.7) * 3.5;
    // Shadow
    ctx.strokeStyle = 'rgba(18, 32, 24, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 12, cy + 7);
    ctx.stroke();

    // Pole
    ctx.strokeStyle = '#F4EFE2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - 22);
    ctx.stroke();

    // Triangular pennant
    ctx.fillStyle = idx % 2 === 0 ? '#D63829' : '#EAB942';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22);
    ctx.lineTo(cx + 13, cy - 18 + flutter * 0.5);
    ctx.lineTo(cx, cy - 13);
    ctx.closePath();
    ctx.fill();
  });
}

export function drawGoalStructure(ctx, net, layer = 'full') {
  const { side, cols, rows, xFront, xBack, nodes } = net;
  const gTop = PITCH.goalTop;
  const gBot = PITCH.goalBottom;
  const gH = PITCH.goalHeight * 0.88;
  const dir = side === 0 ? -1 : 1;

  const projectNode = (n) => ({
    sx: n.x,
    sy: n.y - n.z * 0.88,
  });

  if (layer === 'back' || layer === 'full') {
    // Ground shadow inside goal pocket
    ctx.fillStyle = 'rgba(20, 32, 26, 0.24)';
    ctx.fillRect(
      side === 0 ? xBack : xFront,
      gTop,
      PITCH.goalDepth,
      gBot - gTop,
    );

    // Back steel stanchions
    ctx.strokeStyle = '#B8C0C4';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(xBack, gTop);
    ctx.lineTo(xBack, gTop - gH);
    ctx.moveTo(xBack, gBot);
    ctx.lineTo(xBack, gBot - gH);
    ctx.moveTo(xBack, gTop - gH);
    ctx.lineTo(xBack, gBot - gH);
    ctx.stroke();

    // Spring-mesh back net (7x4 grid)
    ctx.strokeStyle = 'rgba(245, 240, 228, 0.72)';
    ctx.lineWidth = 1.05;
    for (let r = 0; r < rows; r++) {
      ctx.beginPath();
      for (let c = 0; c < cols; c++) {
        const pt = projectNode(nodes[r * cols + c]);
        if (c === 0) ctx.moveTo(pt.sx, pt.sy);
        else ctx.lineTo(pt.sx, pt.sy);
      }
      ctx.stroke();
    }
    for (let c = 0; c < cols; c++) {
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        const pt = projectNode(nodes[r * cols + c]);
        if (r === 0) ctx.moveTo(pt.sx, pt.sy);
        else ctx.lineTo(pt.sx, pt.sy);
      }
      ctx.stroke();
    }

    // Side & roof mesh lines connecting front posts to back stanchions
    ctx.strokeStyle = 'rgba(245, 240, 228, 0.52)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const f = i / 5;
      const ny = gTop + f * (gBot - gTop);
      ctx.beginPath();
      ctx.moveTo(xFront, ny - gH);
      ctx.lineTo(xBack, ny - gH);
      ctx.stroke();
    }
    for (let i = 1; i <= 3; i++) {
      const f = i / 4;
      const sx = xFront + dir * PITCH.goalDepth * f;
      ctx.beginPath();
      ctx.moveTo(sx, gTop - gH);
      ctx.lineTo(sx, gBot - gH);
      ctx.stroke();
      // Top/bottom side mesh verticals
      ctx.beginPath();
      ctx.moveTo(sx, gTop);
      ctx.lineTo(sx, gTop - gH);
      ctx.moveTo(sx, gBot);
      ctx.lineTo(sx, gBot - gH);
      ctx.stroke();
    }
  }

  if (layer === 'front' || layer === 'full') {
    // Diagonal ground shadows cast from posts
    ctx.strokeStyle = 'rgba(18, 32, 24, 0.34)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(xFront, gTop);
    ctx.lineTo(xFront + 18, gTop + 10);
    ctx.moveTo(xFront, gBot);
    ctx.lineTo(xFront + 18, gBot + 10);
    ctx.stroke();

    // Crisp white painted 3D goalposts + crossbar with dark-ink outline
    const strokeFrame = (lw, col) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(xFront, gTop);
      ctx.lineTo(xFront, gTop - gH);
      ctx.lineTo(xFront, gBot - gH);
      ctx.lineTo(xFront, gBot);
      ctx.stroke();

      // Top side-bars to back stanchions
      ctx.beginPath();
      ctx.moveTo(xFront, gTop - gH);
      ctx.lineTo(xBack, gTop - gH);
      ctx.moveTo(xFront, gBot - gH);
      ctx.lineTo(xBack, gBot - gH);
      ctx.stroke();
    };
    strokeFrame(6.2, '#1F2429');
    strokeFrame(3.8, '#F4EFE2');
  }
}
