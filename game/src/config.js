// Brass Dial — twelve notches, one candle at a time: the one place this entry's look, feel and pace are set.
// Change a number here and the whole session — ring, dimming, breathing — follows.
export const TITLE = "Brass Dial \u2014 twelve notches, one candle at a time";
export const HINT = "Turn the brass dial one slow notch at a time \u2014 each notch lights a candle.";
export const SHAPE = "notch";
export const LAYOUT = "ring";
export const PIECE_COUNT = 12;
export const CENTER = "candle";
export const PALETTE = {
  bgTop: "#1c2420", bgBottom: "#0d120f",
  accent: "#c9a86a", glow: "#e8d49a",
  piece: "#c9a86a", slot: "#4d5a4a", text: "#e9e2c8",
};
export const BREATHE = { inhale: 3, exhale: 5, cycles: 3 };
/** How far a piece may sit from its slot (radians) and still count as settled. */
export const SETTLE_TOLERANCE = 0.09;
/** The ring's gentle turning speed, radians per second, under the autopilot and keys. */
export const TURN_SPEED = 0.22;
/** Fixed-step seconds the world advances per step; the loop and the shots share it. */
export const STEP = 1 / 60;
export const WIDTH = 1280;
export const HEIGHT = 480;
