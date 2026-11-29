# EMBER CLASH

An original two-player fighting game built for the make.fun bounty
[Make the best two-player fighting game](https://make.fun/c/best-two-player-fighting-game-20261129-1200).

![make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)
![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/hrd04-ai/fighting-game-20261129b/rank.svg)
![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/hrd04-ai/fighting-game-20261129b/reward.svg)

Bounty page: https://make.fun/c/best-two-player-fighting-game-20261129-1200

## The game

Two original fighters duel on a floating ember island at dusk:

- **BRIX** — a stocky ember brawler. Fast, short-range punches and a heavy kick.
- **VESS** — a tall wind duelist. Longer reach, quicker feet, lighter hits.

Modes: **1P vs CPU** or **2P local** on one keyboard. Best of 3 rounds,
60-second rounds, health and meter bars, hit-stop, screen shake, hit sparks,
block with chip damage, a meter bolt projectile, K.O. and TIME UP finishes,
synthesized WebAudio sound effects, pause and mute. Pure Canvas 2D with no
external assets — every fighter, spark and sound is drawn or synthesized by
the game's own code, and the game runs offline from static files.

## Controls

| Action | Player 1 (BRIX) | Player 2 (VESS) |
| --- | --- | --- |
| Move | A / D | Left / Right arrows |
| Jump | W | Up arrow |
| Block (hold) | S | Down arrow |
| Punch | F | K |
| Kick | G | L |
| Bolt (25 meter) | H | ; (semicolon) |

Menu: keys 1 / 2 or click a button. Pause: P. Mute: M. Rematch: Enter.
Back to menu: Esc.

## Run it

Play in a desktop browser (no build step, no network):

```sh
node serve.ts
# open http://localhost:8080
```

Hand the entry in the way the grader runs it:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory
and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
Two runs write identical bytes.

## Layout

- `main.ts` — the hand-in program
- `serve.ts` — a tiny local static server for `game/`
- `game/` — the playable game (`index.html`, `style.css`, `src/*.js`)
- `screenshots/` — four real renders of the game (see `shots.json`)
- `vendor/makefun-game.ts` — the kit library, copied unchanged

License: MIT (see `LICENSE`).
