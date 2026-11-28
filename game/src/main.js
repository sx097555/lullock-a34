// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The session moves from play
// to a breathing close to good night, with no score, no timer and no fail state.
//
// ?seed=N fixes the dealt slots. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { STEP } from './config.js';
import { createWorld } from './world.js';
import { PHASE_BREATH, PHASE_DONE, stepWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const input = createInput(canvas, world);

function screenFor(worldState) {
  if (worldState.phase === PHASE_BREATH) return SCREEN_BREATH;
  if (worldState.phase === PHASE_DONE) return SCREEN_DONE;
  return SCREEN_PLAY;
}

function announce(worldState) {
  const left = worldState.pieces.length - worldState.settledCount;
  if (worldState.phase === PHASE_DONE) status.textContent = 'Good night. The session is complete.';
  else if (worldState.phase === PHASE_BREATH) status.textContent = 'Every piece is home. Breathe in, breathe out.';
  else status.textContent = `${left} pieces still finding their place. Turn the ring slowly.`;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    announce(world);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) {
  runShot(shot);
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    acc += elapsed;
    while (acc >= STEP) {
      const { drag, turn } = input.read();
      stepWorld(world, STEP, turn, drag);
      acc -= STEP;
    }
    renderer.draw(world, screenFor(world));
    announce(world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
