# EMBER DASH

[![make.fun](https://img.shields.io/badge/make.fun-bounty-blue)](https://make.fun)
[![make.fun](https://img.shields.io/badge/make.fun-arcade_game-orange)](https://make.fun)
[![make.fun](https://img.shields.io/badge/make.fun-ember_dash-red)](https://make.fun)

**One last ember against the frozen night.** You are the final ember in a dark
arena. **Dash through the frozen wisps to burn them.** Touch one without
dashing and you lose a life. Your ember cools on its own — burn to stay lit.

An original arcade game built for the make.fun **"Make the best arcade game"**
bounty. Vanilla JavaScript + Canvas 2D, no libraries, no external assets, no
network requests. All art is drawn in code; all sound is synthesised WebAudio.

## How to play

| Input | Action |
|---|---|
| WASD / Arrow keys | Move (8 directions) |
| Mouse | Move — the ember follows your cursor |
| Space / Click / Shift | **Dash** (through wisps to burn them) |
| Enter / Click | Start from the title screen |
| R | Instant restart (from game over or mid-game) |
| P / Esc | Pause |
| M | Mute |

## The rules in ten seconds

- **Dash through a frozen wisp → it burns.** +100 points × multiplier.
- **Burn again within 2 seconds → the chain rises** (×2 … ×8). The chain bar
  under the score shows the window shrinking.
- **Graze** a wisp (pass within 24 px without touching): +25 and a little heat.
- **Heat drains constantly** — burn wisps (or grab a Spark) to stay lit.
  Heat at 0 costs a life; the ember fading with no lives left ends the run.
- **Every 5th wave the Frost Herald wakes**: a giant boss that takes 5 dash
  hits. Each hit freezes it, fires a radial burst of ice shards, and throws
  you back — ramming it head-on will kill you first.
- **Power-ups**: Spark (full heat, +150), Ember Shield (survive one touch),
  Overburn (10 s of double points).
- **Wave clear** pays 100 × wave; leftover lives pay 500 each at game over.
  Best score is saved locally.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots are deterministic renders of the game itself:
`?shot=cover`, `?shot=title`, `?shot=boss`, `?shot=gameover`.

## Hand in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
node <kit>/cli/makefun.mjs check
```

## License

MIT — see [LICENSE](LICENSE).
