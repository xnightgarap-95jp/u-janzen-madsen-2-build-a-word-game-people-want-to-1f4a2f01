# LETTERFALL — catch falling letters, spell words, chain them

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xnightgarap-95jp/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xnightgarap-95jp/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A small, complete word game for the [make.fun bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01). Letters rain from the sky; catch them in order to spell real words before they hit the floor.

## The twist — the chain

Every word you bank ends on a letter. Start your next word with that same letter and you earn a **+8 chain bonus** — and the chain keeps rolling as long as you keep linking. A word that cannot start with the chain letter still scores, but the chain resets, so the interesting decision on every word is: take the quick word now, or wait for the letter that keeps the chain alive?

## How to play

- Letters rain from the sky. **Click one — or press its key** — to catch it into your tray (8 slots).
- Catch letters in order to spell a real English word (3–8 letters, from the game's own 2,767-word list), then press **Enter** or the **SUBMIT** button.
- **Gold letters score double.** Long words pay more: 5+ letters +5, 7+ letters +10.
- The tray shows the shortest word your letters could still become. If no word starts with your letters, the game says so — click a tray letter (or press Backspace) to drop it.
- **90 seconds. Reach 60 points to win.** Letters that hit the floor are gone.

## Controls

| Input | Does |
| --- | --- |
| Mouse click on a falling letter | Catch it |
| Mouse click on a tray letter | Drop it |
| Mouse click on SUBMIT | Submit the word |
| Letter keys (A–Z) | Catch the lowest falling tile of that letter |
| Enter | Submit the word |
| Backspace | Drop the last tray letter |
| Space | Start / restart |
| P or Esc | Pause |

## Run it

Static files, no build step, no network. Serve `game/` and open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

```
main.ts            hand-in: copies game/ + screenshots/ to /output, writes dossier.json
serve.ts           tiny static server for local play
shots.json         the four screenshot scenes (?shot=start|play|chain|end)
game/
  index.html       the page
  src/
    config.js      every tunable: timing, scoring, layout, colours
    words.js       the 2,767-word dictionary + prefix lookup
    random.js      seeded RNG (mulberry32)
    letters.js     the falling letters: spawn, drift, catch, floor
    game.js        the rules: tray, scoring, chain, screens
    input.js       keyboard + pointer, queued as events
    render.js      everything the player sees, on one canvas
    shots.js       screenshot staging: an autopilot that plays the real rules
    main.js        boot, the fixed-step loop, screenshot mode
vendor/
  makefun-game.ts  the dossier library, copied unchanged from the kit
screenshots/      1-title, 2-play, 3-chain, 4-end — real renders of this code
```

## License

MIT — see `LICENSE`.
