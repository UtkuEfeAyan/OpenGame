/**
 * Placeholder asset generator for my-game (top-down car game)
 * Uses the `canvas` package already in devDependencies.
 * Run from the my-game directory: node scripts/generate-placeholder-assets.js
 */
import { createCanvas } from 'canvas';
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

function save(canvas, relPath) {
  const fullPath = join(ROOT, relPath);
  writeFileSync(fullPath, canvas.toBuffer('image/png'));
  console.log('✅', relPath);
}

// ── title_bg 1152×768 ─────────────────────────────────────────────────────────
{
  const c = createCanvas(1152, 768);
  const ctx = c.getContext('2d');
  // Dark asphalt background
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, 0, 1152, 768);
  // Road markings
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.setLineDash([60, 40]);
  ctx.beginPath();
  ctx.moveTo(576, 0);
  ctx.lineTo(576, 768);
  ctx.stroke();
  ctx.setLineDash([]);
  // Side lines
  ctx.strokeStyle = '#ffdd00';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(100, 0);
  ctx.lineTo(100, 768);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1052, 0);
  ctx.lineTo(1052, 768);
  ctx.stroke();
  // Title text
  ctx.fillStyle = '#ff8800';
  ctx.font = 'bold 96px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAR GAME', 576, 340);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText('PRESS ENTER TO START', 576, 430);
  save(c, 'assets/images/title_bg.png');
}

// ── player car 64×64 (orange, top-down) ──────────────────────────────────────
function drawCar(ctx, bodyColor, windowColor, w, h) {
  const cx = w / 2,
    cy = h / 2;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(cx + 3, cy + 3, w * 0.35, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.32, cy - h * 0.44, w * 0.64, h * 0.88, 6);
  ctx.fill();
  // Windshield
  ctx.fillStyle = windowColor;
  ctx.fillRect(cx - w * 0.2, cy - h * 0.3, w * 0.4, h * 0.22);
  // Rear window
  ctx.fillRect(cx - w * 0.18, cy + h * 0.1, w * 0.36, h * 0.18);
  // Wheels
  ctx.fillStyle = '#111';
  const wheelW = w * 0.14,
    wheelH = h * 0.18;
  ctx.fillRect(cx - w * 0.46, cy - h * 0.38, wheelW, wheelH);
  ctx.fillRect(cx + w * 0.32, cy - h * 0.38, wheelW, wheelH);
  ctx.fillRect(cx - w * 0.46, cy + h * 0.18, wheelW, wheelH);
  ctx.fillRect(cx + w * 0.32, cy + h * 0.18, wheelW, wheelH);
  // Headlights
  ctx.fillStyle = '#ffffaa';
  ctx.fillRect(cx - w * 0.22, cy - h * 0.46, w * 0.12, h * 0.06);
  ctx.fillRect(cx + w * 0.1, cy - h * 0.46, w * 0.12, h * 0.06);
}

{
  const c = createCanvas(64, 64);
  drawCar(c.getContext('2d'), '#ff8800', '#aaddff', 64, 64);
  save(c, 'assets/images/player_idle_front.png');
  save(c, 'assets/images/player_idle_frame1.png');
}

// ── enemy car 64×64 (red) ────────────────────────────────────────────────────
{
  const c = createCanvas(64, 64);
  drawCar(c.getContext('2d'), '#cc2200', '#ffaaaa', 64, 64);
  save(c, 'assets/images/enemy_idle_frame1.png');
}

// ── supply_crate 48×48 ───────────────────────────────────────────────────────
{
  const c = createCanvas(48, 48);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8B6914';
  ctx.fillRect(4, 4, 40, 40);
  ctx.strokeStyle = '#5a4008';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 40, 40);
  // Cross straps
  ctx.beginPath();
  ctx.moveTo(4, 4);
  ctx.lineTo(44, 44);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(44, 4);
  ctx.lineTo(4, 44);
  ctx.stroke();
  ctx.strokeRect(18, 4, 12, 40);
  ctx.strokeRect(4, 18, 40, 12);
  save(c, 'assets/images/supply_crate.png');
}

// ── barrel 48×48 ─────────────────────────────────────────────────────────────
{
  const c = createCanvas(48, 48);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#888888';
  ctx.beginPath();
  ctx.ellipse(24, 24, 18, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#444444';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Barrel rings
  ctx.beginPath();
  ctx.ellipse(24, 12, 18, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(24, 24, 18, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(24, 36, 18, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Top cap
  ctx.fillStyle = '#666666';
  ctx.beginPath();
  ctx.ellipse(24, 8, 16, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  save(c, 'assets/images/barrel.png');
}

// ── theme_floor tileset 448×448 (7×7 grid of 64px tiles) ────────────────────
{
  const TILE = 64,
    COLS = 7;
  const c = createCanvas(TILE * COLS, TILE * COLS);
  const ctx = c.getContext('2d');
  const floorColors = [
    '#2a2a2a',
    '#252525',
    '#2d2d2d',
    '#303030',
    '#282828',
    '#272727',
    '#2b2b2b',
  ];
  for (let row = 0; row < COLS; row++) {
    for (let col = 0; col < COLS; col++) {
      const x = col * TILE,
        y = row * TILE;
      ctx.fillStyle = floorColors[(row + col) % floorColors.length];
      ctx.fillRect(x, y, TILE, TILE);
      // Road grain lines
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(x, y + i * 16);
        ctx.lineTo(x + TILE, y + i * 16);
        ctx.stroke();
      }
      // Tile 1 (col=1 row=0): centre dashed white line
      if (row === 0 && col === 1) {
        ctx.setLineDash([12, 8]);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + TILE / 2, y);
        ctx.lineTo(x + TILE / 2, y + TILE);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Tile (col=2 row=0): yellow edge line
      if (row === 0 && col === 2) {
        ctx.strokeStyle = '#ffdd00';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x + 4, y);
        ctx.lineTo(x + 4, y + TILE);
        ctx.stroke();
      }
    }
  }
  save(c, 'assets/tilesets/theme_floor.png');
}

// ── theme_walls tileset 448×448 ──────────────────────────────────────────────
{
  const TILE = 64,
    COLS = 7;
  const c = createCanvas(TILE * COLS, TILE * COLS);
  const ctx = c.getContext('2d');
  // All tiles transparent by default (canvas is already transparent)
  // Tile index 1 (col=1, row=0): dark wall block
  {
    const x = TILE,
      y = 0;
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
    // Brick lines
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + 32);
    ctx.lineTo(x + TILE, y + 32);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 32, y);
    ctx.lineTo(x + 32, y + 32);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 32);
    ctx.lineTo(x + 16, y + TILE);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 48, y + 32);
    ctx.lineTo(x + 48, y + TILE);
    ctx.stroke();
  }
  // Tile index 2 (col=2, row=0): dirt/barrier
  {
    const x = TILE * 2,
      y = 0;
    ctx.fillStyle = '#4a3728';
    ctx.fillRect(x, y, TILE, TILE);
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
  }
  save(c, 'assets/tilesets/theme_walls.png');
}

console.log('\n🎉 All placeholder assets generated for my-game!');
