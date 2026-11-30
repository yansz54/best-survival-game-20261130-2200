# ASHFALL VALE: 2D survival — 13 items, 8 recipes, 5 stats, day-night wolf hunts, 4 zones, weather, campfire + shelter, 5 quests, minimap

[![best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/yansz54/best-survival-game-20261130-2200/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/yansz54/best-survival-game-20261130-2200/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

A complete 2D top-down survival game that runs offline in a desktop browser from
static files — no network, no build step, no libraries. You are Rook, a forager
stranded in a seeded vale. Gather wood, stone, fiber and berries, craft an axe,
a torch and a spear, build a campfire and a shelter before dark — and hold the
fire when the wolves come out at night.

## The game

- **Survive the numbers:** Health, Hunger, Thirst, Warmth and Stamina, each with
  a readout on the HUD. Hunger and thirst drain all day; warmth drains at night
  and in the rain; a lit campfire or a shelter gives it back. Eat berries raw,
  cook meat at the fire, bandage your wounds.
- **Gather → craft → answer a danger:** chop pines, mine boulders, pick berries,
  pull flax. 8 recipes: Stone Axe (chop 3× faster), Torch (light + warmth),
  Stone Knife (+1 yield), Spear (26 damage, long reach), Campfire (cook + warm +
  ward wolves), Shelter (sleep the night away), Bandage (+25 health),
  Cooked Meat (needs a lit campfire).
- **A day that changes what is safe:** 180-second days — dawn, noon, dusk, then
  a long dark night. Wolves spawn after dark and circle the firelight but never
  walk into it. Rain soaks warmth away; fog rolls over the vale.
- **A world with a mood of its own:** 4 zones (meadow, pinewood, shore, rocky
  east ridge), a cold lake, weather, firelight that pushes the dark back, and
  creatures you can tell apart — grey wolves with amber eyes, snowhares that
  bolt at a footstep.
- **Goals that pull you forward:** 5 quests (gather 5 wood, craft an axe, build
  a campfire, cook a meal, survive to Day 3), a live minimap with wolf dots, a
  score, and synthesized sound (axe thock, pickup blip, wolf howl, fire
  crackle) made with WebAudio — no audio files.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| Shift | Sprint (drains stamina) |
| Mouse click | Gather / strike toward the cursor |
| E | Eat the selected food, use a bandage, place a campfire / shelter |
| 1–5 | Hotbar |
| Q | Crafting panel (↑↓ select, Enter craft) |
| M | Mute |
| R | Restart after death |

## Play it

```sh
# serve game/ from any static server, then open it in a desktop browser
python3 -m http.server 8080 --directory game
# → http://localhost:8080/
```

Screenshots are staged renders of the game's own code:
`?shot=cover|gather|craft|night&seed=7` — the same seed always stages the
same scene.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with `buildDossier` from
`vendor/makefun-game.ts` (the kit's copy, unchanged):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

```
main.ts                  the hand-in program
vendor/makefun-game.ts   the kit's dossier library, unchanged
game/
  index.html             the page (module script, no network)
  style.css              page chrome
  src/config.js          tuning, items, recipes, quests
  src/random.js          seeded RNG (mulberry32)
  src/world.js           vale generation: biomes, resources, spawn
  src/player.js          movement, stats, gathering, fighting, eating
  src/creatures.js       wolves (hunt at night) and hares (flee)
  src/inventory.js       bag + hotbar
  src/crafting.js        the 8 recipes
  src/time.js            day/night clock + weather
  src/audio.js           synthesized WebAudio sound
  src/input.js           keyboard + mouse
  src/render.js          world, entities, light, HUD, minimap, panels
  src/shots.js           staged screenshot scenes (?shot=…)
  src/main.js            boot + game loop
screenshots/            4 renders of the game (1280×480, cover first)
```

## License

MIT — see [LICENSE](LICENSE).
