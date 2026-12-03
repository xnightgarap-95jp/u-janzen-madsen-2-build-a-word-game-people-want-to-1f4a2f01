// The falling letters: spawning, drifting down, being caught, and dropping off the floor.
// Pure state in, pure state out — no DOM here, so a whole round can be simulated in Node.

import {
  DRIFT_MAX, FALL_SPEED_MAX, FALL_SPEED_MIN, GOLDEN_CHANCE, LAYOUT, MAX_FALLING,
  SPAWN_INTERVAL, TILE, VIEW,
} from './config.js';
import { letterFrequencies } from './words.js';

const { bag, sum } = letterFrequencies();

/** Draw one letter from the dictionary's own letter frequencies. */
export function sampleLetter(random) {
  let pick = random() * sum;
  for (const [letter, weight] of bag) {
    pick -= weight;
    if (pick <= 0) return letter;
  }
  return bag[bag.length - 1][0];
}

export function createLetterField(random) {
  const field = {
    falling: [],
    spawnIn: 0.4,
    lost: 0,
    nextId: 1,
  };

  function spawn() {
    const letter = sampleLetter(random);
    const golden = random() < GOLDEN_CHANCE;
    const x = TILE / 2 + random() * (VIEW.width - TILE);
    field.falling.push({
      id: field.nextId++,
      letter,
      golden,
      x,
      y: -TILE,
      speed: FALL_SPEED_MIN + random() * (FALL_SPEED_MAX - FALL_SPEED_MIN),
      drift: (random() * 2 - 1) * DRIFT_MAX,
      wobble: random() * Math.PI * 2,
    });
  }

  return {
    field,
    /** Advance the field one step; returns how many letters hit the floor this step. */
    step(dt) {
      field.spawnIn -= dt;
      if (field.spawnIn <= 0 && field.falling.length < MAX_FALLING) {
        spawn();
        field.spawnIn = SPAWN_INTERVAL * (0.8 + random() * 0.4);
      }
      let dropped = 0;
      for (const tile of field.falling) {
        tile.y += tile.speed * dt;
        tile.x += tile.drift * dt + Math.sin(tile.wobble + tile.y / 60) * 6 * dt;
        if (tile.x < TILE / 2) tile.x = TILE / 2;
        if (tile.x > VIEW.width - TILE / 2) tile.x = VIEW.width - TILE / 2;
      }
      field.falling = field.falling.filter((tile) => {
        if (tile.y - TILE / 2 > LAYOUT.floorY) {
          dropped += 1;
          return false;
        }
        return true;
      });
      field.lost += dropped;
      return dropped;
    },
    /** The falling tile whose centre is nearest (x, y), within one tile, or null. */
    tileAt(x, y) {
      let best = null;
      let bestDistance = Infinity;
      for (const tile of field.falling) {
        const distance = Math.hypot(tile.x - x, tile.y - y);
        if (distance < TILE * 0.75 && distance < bestDistance) {
          best = tile;
          bestDistance = distance;
        }
      }
      return best;
    },
    /** The lowest falling tile showing `letter`, or null. */
    lowestTile(letter) {
      let best = null;
      for (const tile of field.falling) {
        if (tile.letter === letter && (best === null || tile.y > best.y)) best = tile;
      }
      return best;
    },
    /** Take a tile out of the field (it was caught). */
    take(tile) {
      field.falling = field.falling.filter((other) => other.id !== tile.id);
    },
    reset() {
      field.falling = [];
      field.spawnIn = 0.4;
      field.lost = 0;
      field.nextId = 1;
    },
  };
}
