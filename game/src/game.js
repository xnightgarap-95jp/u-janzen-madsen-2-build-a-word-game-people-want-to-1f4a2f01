// LETTERFALL's rules, as pure state: the screens, the tray, the scoring and the chain.
// Nothing here touches the DOM or the canvas, so a full round can be played in Node.

import {
  CHAIN_BONUS, LAYOUT, LENGTH_BONUS_5, LENGTH_BONUS_7, LETTER_VALUES, MIN_WORD,
  ROUND_SECONDS, STEP, TARGET_SCORE, TILE, TRAY_MAX, VIEW,
} from './config.js';
import { createLetterField } from './letters.js';
import { createRandom } from './random.js';
import { isPrefix, isWord, shortestWordWithPrefix } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;

/** Points for one word: letter values, a length bonus, and the chain bonus when it applies. */
export function scoreWord(word, chained) {
  let points = 0;
  for (const ch of word.toUpperCase()) points += LETTER_VALUES[ch] ?? 1;
  if (word.length >= 7) points += LENGTH_BONUS_7;
  else if (word.length >= 5) points += LENGTH_BONUS_5;
  if (chained) points += CHAIN_BONUS;
  return points;
}

export function createGame(seed) {
  const random = createRandom(seed);
  const letters = createLetterField(random);
  const state = {
    screen: SCREEN_TITLE,
    score: 0,
    chain: 0,
    lastLetter: '',
    tray: [],
    words: [],
    timeLeft: ROUND_SECONDS,
    bestWord: '',
    bestPoints: 0,
    feedback: '',
    feedbackGood: true,
    feedbackAt: 0,
    elapsed: 0,
    won: false,
    submitted: 0,
  };

  function setFeedback(text, good) {
    state.feedback = text;
    state.feedbackGood = good;
    state.feedbackAt = state.elapsed;
  }

  function startRound() {
    letters.reset();
    state.screen = SCREEN_PLAY;
    state.score = 0;
    state.chain = 0;
    state.lastLetter = '';
    state.tray = [];
    state.words = [];
    state.timeLeft = ROUND_SECONDS;
    state.bestWord = '';
    state.bestPoints = 0;
    state.feedback = '';
    state.elapsed = 0;
    state.won = false;
    state.submitted = 0;
  }

  function endRound() {
    state.screen = SCREEN_OVER;
    state.won = state.score >= TARGET_SCORE;
  }

  /** Catch a falling tile into the tray; false when the tray is full. */
  function catchTile(tile) {
    if (state.tray.length >= TRAY_MAX) {
      setFeedback('Tray is full — submit a word first', false);
      return false;
    }
    letters.take(tile);
    state.tray.push(tile);
    // Say so at once when the tray can no longer become any word, so the player
    // drops a letter instead of waiting for one that can never complete it.
    if (!isPrefix(trayWord())) {
      setFeedback(`No word starts with ${trayWord().toUpperCase()} — click a letter to drop it`, false);
    }
    return true;
  }

  /** Catch the lowest falling tile showing `letter` (keyboard play). */
  function catchLetter(letter) {
    const tile = letters.lowestTile(letter);
    if (tile === null) return false;
    return catchTile(tile);
  }

  /** Drop the tray letter at `index` (click it again to take it out). */
  function dropTray(index) {
    if (index < 0 || index >= state.tray.length) return false;
    state.tray.splice(index, 1);
    return true;
  }

  function trayWord() {
    return state.tray.map((tile) => tile.letter.toLowerCase()).join('');
  }

  /** The shortest word the tray could still become, or null when it cannot become one. */
  function trayHint() {
    const word = trayWord();
    if (word === '') return null;
    return shortestWordWithPrefix(word);
  }

  /**
   * Submit the tray as a word. A real word banks its points; a chained word (starting
   * with the last letter of the previous word) adds the chain bonus. Anything else
   * leaves the tray untouched and says so.
   */
  function submitWord() {
    const word = trayWord();
    if (word.length < MIN_WORD) {
      setFeedback(`Too short — words need at least ${MIN_WORD} letters`, false);
      return { ok: false, points: 0, word };
    }
    if (!isWord(word)) {
      setFeedback(`"${word.toUpperCase()}" is not in the word list`, false);
      return { ok: false, points: 0, word };
    }
    const chained = state.lastLetter !== '' && word[0] === state.lastLetter;
    const points = scoreWord(word, chained);
    state.score += points;
    state.chain = chained ? state.chain + 1 : 0;
    state.lastLetter = word[word.length - 1];
    state.words.push({ word, points, chained });
    state.submitted += 1;
    if (points > state.bestPoints) {
      state.bestPoints = points;
      state.bestWord = word;
    }
    state.tray = [];
    setFeedback(
      chained
        ? `CHAIN x${state.chain + 1}! ${word.toUpperCase()} +${points}`
        : `${word.toUpperCase()} +${points}`,
      true,
    );
    return { ok: true, points, word, chained };
  }

  /** Where a click lands: a falling tile, a tray slot, the submit button, or nothing. */
  function hitTest(x, y) {
    if (state.screen !== SCREEN_PLAY) return { kind: 'none' };
    const tile = letters.tileAt(x, y);
    if (tile !== null) return { kind: 'tile', tile };
    const submit = LAYOUT.submit;
    if (x >= submit.x && x <= submit.x + submit.width && y >= submit.y && y <= submit.y + submit.height) {
      return { kind: 'submit' };
    }
    if (y >= LAYOUT.trayY && y <= LAYOUT.trayY + LAYOUT.trayHeight) {
      const slots = traySlots();
      for (let index = 0; index < slots.length; index += 1) {
        const slot = slots[index];
        if (x >= slot.x && x <= slot.x + slot.width) return { kind: 'tray', index };
      }
    }
    return { kind: 'none' };
  }

  /** The tray slots' on-screen boxes, centred under the field. */
  function traySlots() {
    const total = TRAY_MAX * (TILE + LAYOUT.trayGap) - LAYOUT.trayGap;
    const startX = (VIEW.width - total) / 2;
    return state.tray.map((tile, index) => ({
      tile,
      x: startX + index * (TILE + LAYOUT.trayGap),
      y: LAYOUT.trayY + 10,
      width: TILE,
      height: TILE,
    }));
  }

  function step(dt) {
    if (state.screen !== SCREEN_PLAY) return EVENT_NONE;
    state.elapsed += dt;
    state.timeLeft -= dt;
    letters.step(dt);
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      endRound();
      return EVENT_OVER;
    }
    return EVENT_NONE;
  }

  return {
    state,
    letters,
    startRound,
    endRound,
    catchTile,
    catchLetter,
    dropTray,
    submitWord,
    trayWord,
    trayHint,
    traySlots,
    hitTest,
    step,
    /** Advance in fixed steps, as the browser loop does. */
    stepFixed(dt) {
      let events = EVENT_NONE;
      let left = dt;
      while (left >= STEP) {
        events |= step(STEP);
        left -= STEP;
        if (state.screen !== SCREEN_PLAY) break;
      }
      return events;
    },
  };
}
