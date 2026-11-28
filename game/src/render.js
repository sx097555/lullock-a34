// Painting only: the canvas, the ring, the pieces, the dimming and the breathing cue.
// Nothing here changes the world; main.js owns the loop and shots.js owns the scenes.
import { BREATHE, HEIGHT, PALETTE, SHAPE, TITLE, WIDTH } from './config.js';
import { PHASE_BREATH, PHASE_DONE, breathState, pieceAngle, progress } from './world.js';

export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_DONE = 'done';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draw one piece of this entry's shape at (x, y), size r, turned by `angle`. */
function drawPiece(ctx, x, y, r, angle, lit) {
    // A brass notch: a small dial tooth with a candle dot that lights when set.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.piece;
    ctx.globalAlpha = 0.9;
    roundRect(ctx, -r * 0.5, -r * 0.9, r, r * 1.8, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(0, -r * 1.35, lit ? r * 0.55 : r * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = lit ? PALETTE.glow : 'rgba(0,0,0,0.45)';
    ctx.fill();
    ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  function drawBackground(world) {
    const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    grad.addColorStop(0, PALETTE.bgTop);
    grad.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    // Faint stars, fixed so every frame (and every screenshot) agrees.
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 40; i += 1) {
      const sx = (i * 317) % WIDTH;
      const sy = (i * 173) % 200 + 12;
      ctx.globalAlpha = 0.12 + ((i * 7) % 10) / 40;
      ctx.beginPath(); ctx.arc(sx, sy, 1.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawCenter(world) {
    const cx = WIDTH / 2, cy = HEIGHT / 2;
    // The sleeping moon (or a single candle) at the heart of the ring.
    const moonGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
    moonGrad.addColorStop(0, PALETTE.glow);
    moonGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.glow;
    ctx.globalAlpha = 0.92;
    ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // Closed eyes: two quiet arcs, so the moon looks asleep.
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx - 11, cy - 2, 6, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 11, cy - 2, 6, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }

  function drawRing(world) {
    const cx = WIDTH / 2, cy = HEIGHT / 2;
    ctx.strokeStyle = PALETTE.slot;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 150, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    for (const piece of world.pieces) {
      // The slot: a faint outline where the piece belongs.
      const sx = cx + Math.cos(piece.slot) * piece.radius;
      const sy = cy + Math.sin(piece.slot) * piece.radius;
      ctx.strokeStyle = PALETTE.slot;
      ctx.globalAlpha = piece.settled ? 0.15 : 0.55;
      ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.arc(sx, sy, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      const a = pieceAngle(world, piece);
      const px = cx + Math.cos(a) * piece.radius;
      const py = cy + Math.sin(a) * piece.radius;
      drawPiece(ctx, px, py, 24, a, piece.settled);
    }
  }

  function drawDim(world) {
    // Night falls gradually: a dark veil that deepens with progress, never a jump.
    const alpha = Math.max(0, Math.min(0.72, world.dim));
    ctx.fillStyle = `rgba(4, 6, 18, ${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawText(world, screen) {
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.font = '600 26px Georgia, serif';
    ctx.globalAlpha = 0.95;
    ctx.fillText(TITLE, WIDTH / 2, 44);
    ctx.font = '16px Georgia, serif';
    ctx.globalAlpha = 0.75;
    if (screen === SCREEN_PLAY) {
      ctx.fillText('Drag slowly, or use the arrow keys — no rush, no score, no timer.', WIDTH / 2, 74);
    } else if (screen === SCREEN_BREATH) {
      ctx.fillText('Every piece is home. The room is dark and quiet now.', WIDTH / 2, 74);
    } else {
      ctx.fillText('Good night. The lanterns will keep a little light for you.', WIDTH / 2, 74);
    }
    // Settled pieces as soft dots — a quiet record of the session, not a score.
    const p = progress(world);
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < world.pieces.length; i += 1) {
      ctx.beginPath();
      ctx.arc(WIDTH / 2 - ((world.pieces.length - 1) * 16) / 2 + i * 16, HEIGHT - 30, 5, 0, Math.PI * 2);
      ctx.fillStyle = i < world.settledCount ? PALETTE.glow : 'rgba(255,255,255,0.25)';
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    void p;
  }

  function drawBreath(world) {
    const state = breathState(world);
    const cx = WIDTH / 2, cy = HEIGHT / 2;
    const base = 70;
    const breathe = state.inhale ? state.amount : 1 - state.amount;
    const radius = base + breathe * 46;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 1.5);
    grad.addColorStop(0, PALETTE.glow);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.5 + breathe * 0.3;
    ctx.beginPath(); ctx.arc(cx, cy, radius * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = PALETTE.text;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.word, cx, cy + 8);
    ctx.font = '15px Georgia, serif';
    ctx.globalAlpha = 0.8;
    ctx.fillText(`Breath ${Math.min(world.breathCycle + 1, BREATHE.cycles)} of ${BREATHE.cycles} — slow in, slower out`, cx, cy + radius + 34);
    ctx.globalAlpha = 1;
  }

  function draw(world, screen) {
    drawBackground(world);
    drawCenter(world);
    drawRing(world);
    drawDim(world);
    if (screen === SCREEN_BREATH || screen === SCREEN_DONE) drawBreath(world);
    drawText(world, screen);
  }

  return { draw };
}
