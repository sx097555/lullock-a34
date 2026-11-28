// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world for a fixed amount, steered by a slow autopilot that
// turns the ring toward the nearest unsettled piece, so the frame is what a short
// session really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { PHASE_BREATH, PHASE_DONE, createWorld, nextTargetAngle, resetWorld, stepWorld, turnToward } from './world.js';
import { SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY } from './render.js';

const START_SECONDS = 4;
const PLAY_FRACTION = 0.55;
const SAMPLE = STEP;

/** Run the autopilot for `seconds`, turning gently toward the next piece home. */
function autopilotFor(world, seconds) {
  const steps = Math.round(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (world.phase !== 'play') break;
    const target = nextTargetAngle(world);
    if (target === null) break;
    turnToward(world, target, SAMPLE);
    stepWorld(world, SAMPLE, 0, 0);
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  resetWorld(world, world.seed);
  if (name !== 'play' && name !== 'end') {
    autopilotFor(world, START_SECONDS);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'play') {
    // Turn until just over half the pieces are home: the room half-dimmed.
    let guard = 0;
    while (world.settledCount / world.pieces.length < PLAY_FRACTION && guard < 6000) {
      const target = nextTargetAngle(world);
      if (target === null) break;
      turnToward(world, target, SAMPLE);
      stepWorld(world, SAMPLE, 0, 0);
      guard += 1;
    }
    return { screen: SCREEN_PLAY };
  }
  // End: turn until every piece is home, then breathe to the middle of an inhale.
  let guard = 0;
  while (world.phase === 'play' && guard < 12000) {
    const target = nextTargetAngle(world);
    if (target === null) break;
    turnToward(world, target, SAMPLE);
    stepWorld(world, SAMPLE, 0, 0);
    guard += 1;
  }
  if (world.phase === PHASE_BREATH) {
    const inhaleHalf = 2;
    for (let i = 0; i < Math.round(inhaleHalf / SAMPLE); i += 1) stepWorld(world, SAMPLE, 0, 0);
    return { screen: SCREEN_BREATH };
  }
  return { screen: SCREEN_DONE };
}

export { createWorld };
