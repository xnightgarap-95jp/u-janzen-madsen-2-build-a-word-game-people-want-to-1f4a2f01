// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the falling pattern. ?shot=start|play|chain|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { STEP, VIEW } from './config.js';
import { createGame, EVENT_OVER, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './game.js';
import {
  createInput, EVENT_BACK, EVENT_CLICK, EVENT_CONFIRM, EVENT_LETTER, EVENT_PAUSE,
  EVENT_SUBMIT,
} from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'letterfall-best';
/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const status = document.getElementById('status');
const game = createGame(seed);
const renderer = createRenderer(canvas);

// Any script error is collected here so a screenshot run can report it in its title.
window.__errors = [];
window.addEventListener('error', (event) => {
  window.__errors.push(String(event.message ?? event.error ?? 'error'));
});

// Fit the 960x640 game into the window without stretching it.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      const resources = performance.getEntriesByType('resource').map((entry) => entry.name);
      document.title = JSON.stringify({
        shot: name,
        screen: scene.screen,
        score: game.state.score,
        words: game.state.words.map((entry) => entry.word),
        errors: window.__errors,
        resources,
      });
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    game.startRound();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Catch falling letters, spell a word, press Enter to submit.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (game.state.score > best) {
      best = game.state.score;
      saveBest(best);
    }
    announce(
      game.state.won
        ? `You win. Score ${game.state.score}. Best ${best}.`
        : `Time up. Score ${game.state.score}. Best ${best}.`,
    );
  }

  function handleEvents() {
    for (const event of input.takeEvents()) {
      if (event.type === EVENT_CONFIRM || (event.type === EVENT_SUBMIT && screen !== SCREEN_PLAY)) {
        if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
        else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      } else if (event.type === EVENT_PAUSE) {
        if (screen === SCREEN_PLAY) {
          screen = SCREEN_PAUSED;
          announce('Paused.');
        } else if (screen === SCREEN_PAUSED) {
          screen = SCREEN_PLAY;
          announce('Playing.');
        }
      } else if (screen === SCREEN_PLAY) {
        if (event.type === EVENT_LETTER) game.catchLetter(event.letter);
        else if (event.type === EVENT_SUBMIT) game.submitWord();
        else if (event.type === EVENT_BACK) game.dropTray(game.state.tray.length - 1);
        else if (event.type === EVENT_CLICK) {
          const hit = game.hitTest(event.x, event.y);
          if (hit.kind === 'tile') game.catchTile(hit.tile);
          else if (hit.kind === 'tray') game.dropTray(hit.index);
          else if (hit.kind === 'submit') game.submitWord();
        }
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleEvents();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        if (screen === SCREEN_TITLE) {
          // Attract mode: letters fall behind the title while nobody plays.
          game.letters.step(STEP);
          accumulator -= STEP;
        } else {
          const events = game.step(STEP);
          accumulator -= STEP;
          if (events & EVENT_OVER) endGame();
        }
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(game, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting letters fall unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Letterfall. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
