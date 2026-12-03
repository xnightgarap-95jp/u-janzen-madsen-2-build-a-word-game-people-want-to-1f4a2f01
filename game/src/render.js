// Everything the player sees, painted on one canvas: the title screen with the rules, the
// round in progress, the pause screen and the end of a round. Every line of text is placed
// inside its own panel with room to spare — nothing is drawn over another panel's edge.

import { COLORS, LAYOUT, ROUND_SECONDS, TARGET_SCORE, TILE, VIEW } from './config.js';
import { LETTER_VALUES } from './config.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './game.js';

const TITLE_FONT = '700 58px system-ui, sans-serif';
const HEADING_FONT = '700 34px system-ui, sans-serif';
const BODY_FONT = '400 19px system-ui, sans-serif';
const SMALL_FONT = '400 15px system-ui, sans-serif';
const TILE_FONT = '700 30px system-ui, sans-serif';
const VALUE_FONT = '700 12px system-ui, sans-serif';
const HUD_FONT = '700 22px system-ui, sans-serif';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function centreText(ctx, text, x, y) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function formatTime(seconds) {
  const left = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function paintBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    gradient.addColorStop(0, COLORS.skyTop);
    gradient.addColorStop(1, COLORS.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function paintTile(tile) {
    const half = TILE / 2;
    const x = tile.x - half;
    const y = tile.y - half;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    roundRect(ctx, x + 2, y + 3, TILE, TILE, 9);
    ctx.fill();
    ctx.fillStyle = tile.golden ? COLORS.tileGolden : COLORS.tile;
    roundRect(ctx, x, y, TILE, TILE, 9);
    ctx.fill();
    ctx.strokeStyle = tile.golden ? COLORS.tileGoldenEdge : COLORS.tileEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    ctx.font = TILE_FONT;
    centreText(ctx, tile.letter, tile.x, tile.y + 1);
    const value = (LETTER_VALUES[tile.letter] ?? 1) * (tile.golden ? 2 : 1);
    ctx.font = VALUE_FONT;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(String(value), x + TILE - 6, y + TILE - 5);
  }

  function paintHud(state) {
    ctx.fillStyle = COLORS.hud;
    ctx.fillRect(0, 0, VIEW.width, LAYOUT.hudHeight);
    ctx.fillStyle = COLORS.accent;
    ctx.font = HUD_FONT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LETTERFALL', 20, LAYOUT.hudHeight / 2);
    ctx.fillStyle = COLORS.bright;
    centreText(ctx, `SCORE ${state.score} / ${TARGET_SCORE}`, VIEW.width / 2, LAYOUT.hudHeight / 2);
    const low = state.timeLeft <= 10;
    ctx.fillStyle = low ? COLORS.bad : COLORS.bright;
    ctx.textAlign = 'right';
    ctx.fillText(formatTime(state.timeLeft), VIEW.width - 20, LAYOUT.hudHeight / 2);
  }

  function paintField(state, letters) {
    // Falling letters live below the HUD bar: clip them there so one never paints
    // over the score or the timer as it slides in from the top.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, LAYOUT.hudHeight, VIEW.width, LAYOUT.floorY - LAYOUT.hudHeight + 2);
    ctx.clip();
    for (const tile of letters.field.falling) paintTile(tile);
    ctx.restore();
    ctx.fillStyle = COLORS.floor;
    ctx.fillRect(0, LAYOUT.floorY, VIEW.width, 2);
  }

  function paintFeedback(state) {
    let text = '';
    let good = true;
    if (state.feedback !== '' && state.elapsed - state.feedbackAt < 5) {
      text = state.feedback;
      good = state.feedbackGood;
    } else if (state.lastLetter !== '') {
      text = `Chain: next word starts with ${state.lastLetter.toUpperCase()} for +8`;
      good = true;
    }
    if (text === '') return;
    ctx.font = '700 18px system-ui, sans-serif';
    const width = Math.min(ctx.measureText(text).width + 36, VIEW.width - 40);
    const x = (VIEW.width - width) / 2;
    const y = LAYOUT.hudHeight + 14;
    ctx.fillStyle = 'rgba(6, 24, 33, 0.85)';
    roundRect(ctx, x, y, width, 34, 17);
    ctx.fill();
    ctx.fillStyle = good ? COLORS.good : COLORS.bad;
    centreText(ctx, text, VIEW.width / 2, y + 18);
  }

  function paintTray(game) {
    const state = game.state;
    const slots = game.traySlots();
    ctx.fillStyle = COLORS.floor;
    ctx.fillRect(0, LAYOUT.trayY - 8, VIEW.width, LAYOUT.trayHeight + 8);
    // Empty slots, so the player sees the tray's size before catching anything.
    const slotWidth = TILE + LAYOUT.trayGap;
    const rowWidth = 8 * TILE + 7 * LAYOUT.trayGap;
    const startX = (VIEW.width - rowWidth) / 2;
    for (let index = 0; index < 8; index += 1) {
      const x = startX + index * slotWidth;
      const y = LAYOUT.trayY + 10;
      ctx.strokeStyle = 'rgba(159, 195, 207, 0.35)';
      ctx.lineWidth = 1.5;
      roundRect(ctx, x, y, TILE, TILE, 9);
      ctx.stroke();
    }
    for (const slot of slots) {
      const tile = slot.tile;
      ctx.fillStyle = tile.golden ? COLORS.tileGolden : COLORS.tile;
      roundRect(ctx, slot.x, slot.y, TILE, TILE, 9);
      ctx.fill();
      ctx.strokeStyle = tile.golden ? COLORS.tileGoldenEdge : COLORS.tileEdge;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = COLORS.ink;
      ctx.font = TILE_FONT;
      centreText(ctx, tile.letter, slot.x + TILE / 2, slot.y + TILE / 2 + 1);
    }
    // Submit button.
    const button = LAYOUT.submit;
    const ready = state.tray.length >= 3;
    ctx.fillStyle = ready ? COLORS.accent : 'rgba(159, 195, 207, 0.35)';
    roundRect(ctx, button.x, button.y, button.width, button.height, 10);
    ctx.fill();
    ctx.fillStyle = ready ? COLORS.ink : COLORS.muted;
    ctx.font = '700 20px system-ui, sans-serif';
    centreText(ctx, 'SUBMIT ⏎', button.x + button.width / 2, button.y + button.height / 2 + 1);
    // What the tray spells, and the shortest word it could still become.
    const word = game.trayWord();
    if (word !== '') {
      const hint = game.trayHint();
      const line = hint !== null && hint !== word
        ? `${word.toUpperCase()} … could become ${hint.toUpperCase()}`
        : word.toUpperCase();
      ctx.fillStyle = COLORS.muted;
      ctx.font = SMALL_FONT;
      centreText(ctx, line, VIEW.width / 2, LAYOUT.trayY + LAYOUT.trayHeight - 12);
    }
  }

  function paintTitle(state, best) {
    paintBackground();
    ctx.fillStyle = COLORS.accent;
    ctx.font = TITLE_FONT;
    centreText(ctx, 'LETTERFALL', VIEW.width / 2, 92);
    ctx.fillStyle = COLORS.bright;
    ctx.font = '400 22px system-ui, sans-serif';
    centreText(ctx, 'Catch falling letters. Spell real words. Chain them.', VIEW.width / 2, 132);
    // Rules panel.
    const panel = { x: 120, y: 164, width: 720, height: 300 };
    ctx.fillStyle = 'rgba(6, 24, 33, 0.72)';
    roundRect(ctx, panel.x, panel.y, panel.width, panel.height, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(159, 195, 207, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = COLORS.bright;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const lines = [
      ['HOW TO PLAY', COLORS.accent],
      ['Letters rain from the sky. Click one — or press its key — to catch it.', COLORS.bright],
      ['Catch letters in order to spell a real word, then Enter or SUBMIT.', COLORS.bright],
      ['THE TWIST — THE CHAIN: start your next word with the last letter', COLORS.chain],
      ['of your last word and earn +8. Chain again and again.', COLORS.chain],
      ['Gold letters score double. Long words pay more:', COLORS.bright],
      ['5+ letters +5, 7+ letters +10.', COLORS.bright],
      ['90 seconds. Reach 60 points to win. Letters that hit the floor are gone.', COLORS.bright],
    ];
    let y = panel.y + 30;
    for (const [line, color] of lines) {
      ctx.fillStyle = color;
      ctx.fillText(line, panel.x + 28, y);
      y += 34;
    }
    ctx.fillStyle = COLORS.muted;
    ctx.font = SMALL_FONT;
    centreText(ctx, 'Mouse: click letters and SUBMIT  ·  Keyboard: letter keys catch, Enter submits,', VIEW.width / 2, 496);
    centreText(ctx, 'Backspace drops the last letter, P pauses', VIEW.width / 2, 518);
    ctx.fillStyle = COLORS.bright;
    ctx.font = '700 22px system-ui, sans-serif';
    centreText(ctx, 'Press Space or click to play', VIEW.width / 2, 566);
    if (best > 0) {
      ctx.fillStyle = COLORS.muted;
      ctx.font = SMALL_FONT;
      centreText(ctx, `Best score: ${best}`, VIEW.width / 2, 598);
    }
  }

  function paintPaused() {
    ctx.fillStyle = 'rgba(6, 24, 33, 0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = COLORS.bright;
    ctx.font = HEADING_FONT;
    centreText(ctx, 'PAUSED', VIEW.width / 2, VIEW.height / 2 - 24);
    ctx.fillStyle = COLORS.muted;
    ctx.font = BODY_FONT;
    centreText(ctx, 'Press P or Space to keep playing', VIEW.width / 2, VIEW.height / 2 + 24);
  }

  function paintOver(state, best) {
    paintBackground();
    const panel = { x: 180, y: 84, width: 600, height: 472 };
    ctx.fillStyle = 'rgba(6, 24, 33, 0.85)';
    roundRect(ctx, panel.x, panel.y, panel.width, panel.height, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(159, 195, 207, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const won = state.won;
    ctx.fillStyle = won ? COLORS.good : COLORS.accent;
    ctx.font = HEADING_FONT;
    centreText(ctx, won ? 'YOU WIN!' : "TIME'S UP", VIEW.width / 2, panel.y + 48);
    ctx.fillStyle = COLORS.bright;
    ctx.font = '700 24px system-ui, sans-serif';
    centreText(
      ctx,
      won
        ? `You reached ${state.score} points — target ${TARGET_SCORE}`
        : `You scored ${state.score} of ${TARGET_SCORE} points`,
      VIEW.width / 2,
      panel.y + 92,
    );
    ctx.fillStyle = COLORS.muted;
    ctx.font = BODY_FONT;
    const bestLine = state.bestWord === ''
      ? 'No word banked this round.'
      : `Best word: ${state.bestWord.toUpperCase()} (+${state.bestPoints})`;
    centreText(ctx, bestLine, VIEW.width / 2, panel.y + 128);
    centreText(ctx, `Words found: ${state.words.length}  ·  Best score: ${Math.max(best, state.score)}`, VIEW.width / 2, panel.y + 158);
    // The words found, two columns, six rows at most.
    ctx.font = '400 18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const shown = state.words.slice(0, 12);
    for (let index = 0; index < shown.length; index += 1) {
      const entry = shown[index];
      const column = Math.floor(index / 6);
      const row = index % 6;
      const x = panel.x + 60 + column * 300;
      const y = panel.y + 196 + row * 30;
      ctx.fillStyle = entry.chained ? COLORS.chain : COLORS.bright;
      ctx.fillText(`${entry.word.toUpperCase()}${entry.chained ? ' (chain)' : ''}`, x, y);
      ctx.fillStyle = COLORS.muted;
      ctx.textAlign = 'right';
      ctx.fillText(`+${entry.points}`, panel.x + 270 + column * 300, y);
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = COLORS.bright;
    ctx.font = '700 22px system-ui, sans-serif';
    centreText(ctx, 'Press Space or click to play again', VIEW.width / 2, panel.y + 424);
  }

  function draw(game, screen, best) {
    const state = game.state;
    if (screen === SCREEN_TITLE) {
      paintTitle(state, best);
      return;
    }
    paintBackground();
    paintHud(state);
    paintField(state, game.letters);
    paintFeedback(state);
    paintTray(game);
    if (screen === SCREEN_PAUSED) paintPaused();
    else if (screen === SCREEN_OVER) paintOver(state, best);
  }

  return { draw };
}
