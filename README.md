# Brass Dial — twelve notches, one candle at a time

A brass dial with twelve notches turns at a walking pace; every notch wakes a candle, and the room grows darker as they gather.

A Lullock entry for make.fun: one slow rotating puzzle that dims and quiets,
then ends on a short breathing cue. No score, no timer, no fail state — a calm
wind-down for an adult switching off before sleep.

## How to open it

Serve `game/` with any static HTTP server and open `index.html` in desktop Chrome:

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080/index.html
```

## How to play

Turn the brass dial one slow notch at a time — each notch lights a candle. Arrow keys turn the ring slowly too. When every piece is home,
the room goes dark and quiet, and a breathing circle closes the session:
breathe in as it grows, breathe out as it shrinks, three slow breaths, then
good night.

Sound is a soft hum made live with WebAudio — no audio files — and it fades
as the room dims. It starts only after your first click or key press.

## Screenshots

`?shot=start`, `?shot=play` and `?shot=end` (with `&seed=1`) stage the three
scenes deterministically for screenshots.
