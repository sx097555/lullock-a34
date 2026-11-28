// The puzzle's state: one slow ring of pieces, each with a slot to settle into.
// Dragging or the arrow keys turn the ring; a piece settles when it meets its slot.
// Settled pieces stay put and glow. When every piece is home, the session breathes.
import { BREATHE, LAYOUT, PIECE_COUNT, SETTLE_TOLERANCE, STEP, TURN_SPEED } from './config.js';
import { chime, setQuiet } from './audio.js';

export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_DONE = 'done';

/** Smallest signed angle from a to b, in (-PI, PI]. */
export function angleDiff(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/** A tiny seeded generator, so ?seed=N always deals the same slots. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Slot angles and ring offsets for this entry's layout. */
export function layoutSlots(rng) {
  const slots = [];
  const count = PIECE_COUNT;
  for (let i = 0; i < count; i += 1) {
    let slot;
    let radius;
    if (LAYOUT === 'arc') {
      // A low arc across the top: slots spread over the upper half only.
      slot = -Math.PI / 2 + (i + 0.5) * (Math.PI * 0.9) / count;
      radius = 150;
    } else if (LAYOUT === 'spiral') {
      slot = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.5;
      radius = 96 + (i / Math.max(1, count - 1)) * 74;
    } else if (LAYOUT === 'orbit') {
      slot = (i / count) * Math.PI * 2;
      radius = 148 + (i % 2) * 22;
    } else {
      slot = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      radius = 150;
    }
    slots.push({ slot, radius });
  }
  return slots;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const slots = layoutSlots(rng);
  const pieces = slots.map((s, i) => ({
    index: i,
    // Each piece starts scattered: its ring offset is its slot plus a shuffle.
    offset: s.slot + (rng() - 0.5) * 2.4 + (i % 2 === 0 ? 0.9 : -0.9),
    slot: s.slot,
    radius: s.radius,
    settled: false,
    glow: 0,
  }));
  return {
    seed,
    ringAngle: 0,
    pieces,
    phase: PHASE_PLAY,
    breathTime: 0,
    breathCycle: 0,
    settledCount: 0,
    // How dark the room has grown, 0 (bright) to 1 (night).
    dim: 0,
  };
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
}

/** Where a piece sits on screen right now: settled pieces rest in their slot. */
export function pieceAngle(world, piece) {
  return piece.settled ? piece.slot : world.ringAngle + piece.offset;
}

export function progress(world) {
  return world.settledCount / world.pieces.length;
}

/** The ring angle that would settle the nearest unsettled piece, or null. */
export function nextTargetAngle(world) {
  let best = null;
  let bestDist = Infinity;
  for (const piece of world.pieces) {
    if (piece.settled) continue;
    const want = piece.slot - piece.offset;
    const d = Math.abs(angleDiff(world.ringAngle, want));
    if (d < bestDist) { bestDist = d; best = want; }
  }
  return best;
}

/** Turn the ring toward `target` at the gentle speed, for one step. */
export function turnToward(world, target, dt) {
  const d = angleDiff(world.ringAngle, target);
  const maxStep = TURN_SPEED * dt;
  world.ringAngle += Math.max(-maxStep, Math.min(maxStep, d));
}

function checkSettles(world, silent) {
  for (const piece of world.pieces) {
    if (piece.settled) continue;
    if (Math.abs(angleDiff(pieceAngle(world, piece), piece.slot)) < SETTLE_TOLERANCE) {
      piece.settled = true;
      piece.glow = 1;
      world.settledCount += 1;
      world.dim = progress(world) * 0.62;
      if (!silent) {
        chime();
        setQuiet(progress(world));
      }
    }
  }
  if (world.settledCount === world.pieces.length && world.phase === PHASE_PLAY) {
    world.phase = PHASE_BREATH;
    world.breathTime = 0;
    world.breathCycle = 0;
    setQuiet(1);
  }
}

/**
 * Advance the world one fixed step. `turn` is -1, 0 or 1 (keys or autopilot);
 * `drag` is a radian delta from a pointer drag, applied directly.
 * Returns true while the session is still going.
 */
export function stepWorld(world, dt, turn, drag) {
  if (world.phase === PHASE_PLAY) {
    if (drag) world.ringAngle += drag;
    else if (turn !== 0) world.ringAngle += turn * TURN_SPEED * dt;
    else world.ringAngle += TURN_SPEED * 0.08 * dt; // a slow drift, so the ring never feels dead
    checkSettles(world, false);
    for (const piece of world.pieces) if (piece.glow > 0) piece.glow = Math.max(0, piece.glow - dt * 0.25);
    return true;
  }
  if (world.phase === PHASE_BREATH) {
    world.breathTime += dt;
    const cycle = BREATHE.inhale + BREATHE.exhale;
    world.breathCycle = Math.floor(world.breathTime / cycle);
    world.dim = Math.min(0.85, 0.62 + world.breathTime * 0.004);
    if (world.breathCycle >= BREATHE.cycles) world.phase = PHASE_DONE;
    return true;
  }
  return false;
}

/** One breath's phase: 0..1 in, then 0..1 out; and which word the cue shows. */
export function breathState(world) {
  const cycle = BREATHE.inhale + BREATHE.exhale;
  const t = world.breathTime % cycle;
  if (t < BREATHE.inhale) return { word: 'breathe in…', amount: t / BREATHE.inhale, inhale: true };
  return { word: 'breathe out…', amount: (t - BREATHE.inhale) / BREATHE.exhale, inhale: false };
}

export { STEP };
