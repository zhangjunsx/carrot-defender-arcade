// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (look ahead each way the carrot could move, keep clear of
// pests, drift under the lowest pest and shoot at it), so the frame is what a
// short game really looks like and the same seed always gives the same frame.

import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks each way it could move: the
 * play scene's pilot looks well ahead and keeps its lives; the end scene's
 * looks only a moment ahead, so it is caught out once the pests speed up, as
 * a hurried player is.
 */
const HORIZON_PLAY = 0.7;
const HORIZON_END = 0.25;
const SAMPLE = 1 / 30;
const DIRECTIONS = [0, -1, 1];
/** Extra room, each side, it keeps between the carrot and a pest. */
const MARGIN = 12;

/** Seconds until moving in `direction` (-1, 0, 1) runs the carrot into a pest; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(
      FIELD.width - player.w / 2,
      Math.max(player.w / 2, player.x + direction * PLAYER.speed * t),
    );
    for (let index = 0; index < state.pests.length; index += 1) {
      const pest = state.pests[index];
      const y = pest.y + pest.speed * t;
      if (y + pest.radius > player.y - player.h / 2 && y - pest.radius < player.y + player.h / 2
        && pest.x < x + player.w / 2 + MARGIN && pest.x + pest.radius > x - player.w / 2 - MARGIN) {
        return t;
      }
    }
  }
  return Infinity;
}

/** True when a pest is roughly above the carrot and worth shooting at. */
function shouldFire(state) {
  const player = state.player;
  for (const pest of state.pests) {
    if (Math.abs(pest.x - player.x) < 48 && pest.y < player.y - 40) return true;
  }
  return false;
}

/**
 * Of the safe ways to move, the one toward the lowest pest (so the shots land);
 * else the one that is hit last.
 */
function autopilot(state, horizon) {
  const player = state.player;
  let lowest = null;
  for (const pest of state.pests) {
    if (lowest === null || pest.y > lowest.y) lowest = pest;
  }
  const target = lowest === null ? FIELD.width / 2 : lowest.x;
  const wanted = target > player.x + 8 ? 1 : target < player.x - 8 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(state, wanted, horizon);
  for (let index = 0; index < DIRECTIONS.length && bestTime !== Infinity; index += 1) {
    const time = timeToHit(state, DIRECTIONS[index], horizon);
    if (time > bestTime) {
      bestTime = time;
      best = DIRECTIONS[index];
    }
  }
  return best;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, 0, null, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    const direction = autopilot(world.state, horizon);
    const firing = shouldFire(world.state);
    if (world.step(STEP, direction, null, firing, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
