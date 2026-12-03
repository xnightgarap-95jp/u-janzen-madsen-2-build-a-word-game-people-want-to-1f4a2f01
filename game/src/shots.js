// The screenshot scenes behind ?shot=start|play|chain|end. Each one plays the real rules
// forward from a fresh game for a fixed stretch, steered by an autopilot that catches any
// falling letter that keeps the tray a prefix of a real word, so every frame is what a
// short game really looks like and the same seed always gives the same frame.

import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './game.js';
import { isWord, shortestWordWithPrefix } from './words.js';

// The tray the autopilot last acted on, and when: if it makes no progress for a while
// (a word whose next letter is too rare to fall, like BREE waiting on Z for BREEZE),
// it drops the last letter and tries another path, the way a person would. And if one
// word eats more than a dozen seconds — ENERGY waiting on Y — it gives the whole word
// up and starts fresh instead of starving the round.
let lastTray = '';
let lastProgressAt = 0;
let wordStartedAt = 0;

const SAMPLE = STEP;

/**
 * One autopilot move: catch a falling letter that keeps the tray a prefix of a real
 * word, and submit the moment the tray spells one. It plays opportunistically, the way
 * a person scans the sky — any falling letter that continues a word is fair game — and
 * once a chain is going it only starts words with the chain letter. Returns true when
 * a word was just submitted.
 */
function autopilot(game) {
  const state = game.state;
  if (state.screen !== SCREEN_PLAY) return false;
  const tray = game.trayWord();
  if (tray !== lastTray) {
    if (lastTray === '' && tray !== '') wordStartedAt = state.elapsed;
    lastTray = tray;
    lastProgressAt = state.elapsed;
  } else if (tray !== '' && state.elapsed - lastProgressAt > 8) {
    // Stuck on a rare next letter: drop it and look for another word.
    game.dropTray(tray.length - 1);
    lastTray = game.trayWord();
    lastProgressAt = state.elapsed;
    return false;
  } else if (tray !== '' && state.elapsed - wordStartedAt > 12) {
    // One slow word is starving the round: give it up and start fresh.
    while (game.state.tray.length > 0) game.dropTray(game.state.tray.length - 1);
    lastTray = '';
    lastProgressAt = state.elapsed;
    return false;
  }
  // First pass: keep the chain going (a fresh word must start with the last letter of
  // the last word). Second pass: if no chain letter is falling, start any word instead
  // of waiting — a broken chain scores less, but a stalled round scores nothing.
  for (const chainedOnly of [true, false]) {
    let best = null;
    for (const tile of game.letters.field.falling) {
      const next = tray + tile.letter.toLowerCase();
      if (tray.length === 0 && state.lastLetter !== '' && chainedOnly && next[0] !== state.lastLetter) continue;
      const shortest = shortestWordWithPrefix(next);
      if (shortest === null) continue;
      if (isWord(next)) {
        best = { tile, completes: true, shortest: shortest.length };
        break;
      }
      if (best === null || shortest.length < best.shortest) best = { tile, completes: false, shortest: shortest.length };
    }
    if (best === null) continue;
    if (game.catchTile(best.tile) && (best.completes || isWord(game.trayWord()))) {
      game.submitWord();
      return true;
    }
    return false;
  }
  return false;
}

/**
 * Set `game` to the named scene (start, play, chain or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'chain' && name !== 'end') {
    // Title: let a few letters fall behind the rules panel, as an attract mode.
    game.startRound();
    game.state.screen = SCREEN_TITLE;
    for (let index = 0; index < 4 / SAMPLE; index += 1) game.letters.step(SAMPLE);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  game.startRound();
  if (name === 'play') {
    // One word banked, then two letters of the next word caught: a round mid-flow.
    for (let index = 0; index < 40 / SAMPLE; index += 1) {
      if (game.state.screen !== SCREEN_PLAY) break;
      autopilot(game);
      if (game.state.submitted >= 1 && game.state.tray.length >= 2) break;
      game.step(SAMPLE);
    }
    // Let the sky fill again before the frame: the autopilot has just caught
    // everything that was falling, and an empty sky is not what play looks like.
    // Four seconds still leaves the last feedback on screen.
    for (let index = 0; index < 4 / SAMPLE; index += 1) {
      if (game.state.screen !== SCREEN_PLAY) break;
      game.step(SAMPLE);
    }
    return { screen: SCREEN_PLAY, best: game.state.score };
  }
  if (name === 'chain') {
    // Play until the chain bonus fires a second word, then stop on the feedback.
    for (let index = 0; index < 60 / SAMPLE; index += 1) {
      if (game.state.screen !== SCREEN_PLAY) break;
      if (autopilot(game) && game.state.chain >= 1) break;
      game.step(SAMPLE);
    }
    return { screen: SCREEN_PLAY, best: game.state.score };
  }
  // End: play the whole round out, win or lose, and show the end screen.
  for (let index = 0; index < 120 / SAMPLE; index += 1) {
    if (game.state.screen === SCREEN_OVER) break;
    autopilot(game);
    game.step(SAMPLE);
  }
  return { screen: SCREEN_OVER, best: game.state.score };
}
