// The game's rules and state, with no drawing and no browser in it: the
// carrot player, its bullets, the falling pests, the particles, spawning,
// collisions, score, lives and waves. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react (sound, game
// over) without the world knowing about screens or sound.
//
// Two ways to lose a life: a pest touches the carrot, or a beetle reaches the
// garden soil and eats it. Aphids and mites that slip past just fly away.

import { BEETLE_TOUGH_WAVE, BULLET, FIELD, LIVES, PEST, PLAYER, SPAWN, WAVE } from './config.js';

export const KIND_APHID = 'aphid';
export const KIND_MITE = 'mite';
export const KIND_BEETLE = 'beetle';

export const EVENT_HIT = 1;
export const EVENT_KILL = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;

function rectsOverlap(a, b) {
  return a.x - a.w / 2 < b.x + b.w / 2 && a.x + a.w / 2 > b.x - b.w / 2
    && a.y - a.h / 2 < b.y + b.h / 2 && a.y + a.h / 2 > b.y - b.h / 2;
}

export function createWorld(random) {
  const player = {
    x: FIELD.width / 2, y: PLAYER.y, w: PLAYER.width, h: PLAYER.height,
    invulnerable: 0, cooldown: 0,
  };
  const state = {
    player,
    bullets: [],
    pests: [],
    particles: [],
    stars: [],
    score: 0,
    lives: LIVES,
    wave: 1,
    elapsed: 0,
    spawnTimer: 0,
    kills: 0,
    /** Kind of the most recent pest killed, for the kill sound; null when none yet. */
    lastKillKind: null,
  };

  function reset() {
    player.x = FIELD.width / 2;
    player.invulnerable = 0;
    player.cooldown = 0;
    state.bullets.length = 0;
    state.pests.length = 0;
    state.particles.length = 0;
    state.stars.length = 0;
    for (let index = 0; index < 64; index += 1) {
      state.stars.push({
        x: random() * FIELD.width,
        y: random() * (FIELD.groundY - 60),
        size: 1 + random() * 2,
        speed: 8 + random() * 22,
      });
    }
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.elapsed = 0;
    state.spawnTimer = 0.7;
    state.kills = 0;
    state.lastKillKind = null;
  }

  function pickKind() {
    const roll = random();
    const weights = SPAWN.weights;
    if (roll < weights[0]) return KIND_APHID;
    if (roll < weights[0] + weights[1]) return KIND_MITE;
    return KIND_BEETLE;
  }

  function spawnPest() {
    const kind = pickKind();
    const spec = PEST[kind];
    const tough = kind === KIND_BEETLE && state.wave >= BEETLE_TOUGH_WAVE;
    state.pests.push({
      kind,
      x: spec.radius + random() * (FIELD.width - spec.radius * 2),
      y: -spec.radius,
      w: spec.radius * 2,
      h: spec.radius * 2,
      radius: spec.radius,
      speed: spec.speed + spec.speedPerWave * (state.wave - 1) + random() * 40,
      wobble: random() * Math.PI * 2,
      wobbleSpeed: 1.5 + random() * 1.5,
      hp: tough ? 2 : spec.hp,
      maxHp: tough ? 2 : spec.hp,
    });
  }

  function spawnInterval() {
    return Math.max(SPAWN.minInterval, SPAWN.interval * SPAWN.intervalScale ** (state.wave - 1));
  }

  function burst(x, y, color, count) {
    for (let index = 0; index < count; index += 1) {
      state.particles.push({
        x, y,
        vx: (random() - 0.5) * 260,
        vy: (random() - 0.5) * 260,
        life: 0.35 + random() * 0.25,
        maxLife: 0.6,
        size: 3 + random() * 3,
        color,
      });
    }
  }

  function loseLife(events) {
    state.lives -= 1;
    burst(player.x, player.y, '#ff5d73', 18);
    if (state.lives <= 0) return events | EVENT_HIT | EVENT_OVER;
    return events | EVENT_HIT;
  }

  /**
   * One fixed step. `direction` is -1, 0 or 1 from the keys; when no key is
   * held, `targetX` (the pointer, or null) steers the carrot instead. With
   * `harmless` set (the title screen's backdrop) things fall but nothing
   * touches the player and nothing scores.
   */
  function step(dt, direction, targetX, firing, harmless) {
    let events = 0;
    state.elapsed += dt;
    const wave = Math.min(WAVE.max, 1 + Math.floor(state.elapsed / WAVE.seconds));
    if (wave !== state.wave) {
      state.wave = wave;
      if (!harmless) {
        state.score += WAVE.surviveBonus;
        events |= EVENT_WAVE;
      }
    }

    // Move: keys win over the pointer; otherwise glide toward the pointer.
    if (direction !== 0) {
      player.x += direction * PLAYER.speed * dt;
    } else if (targetX !== null && targetX !== undefined) {
      const gap = targetX - player.x;
      const move = Math.max(-PLAYER.speed * 1.2 * dt, Math.min(PLAYER.speed * 1.2 * dt, gap));
      player.x += move;
    }
    player.x = Math.min(FIELD.width - player.w / 2, Math.max(player.w / 2, player.x));
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (player.cooldown > 0) player.cooldown -= dt;

    if (firing && player.cooldown <= 0 && !harmless) {
      state.bullets.push({ x: player.x, y: player.y - player.h / 2 - 6, w: BULLET.width, h: BULLET.height });
      player.cooldown = PLAYER.fireCooldown;
    }

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnPest();
      state.spawnTimer += spawnInterval() * (0.8 + random() * 0.4);
    }

    for (const star of state.stars) {
      star.y += star.speed * dt;
      if (star.y > FIELD.groundY - 60) star.y = 0;
    }

    for (const pest of state.pests) {
      pest.y += pest.speed * dt;
      pest.x += Math.sin(state.elapsed * pest.wobbleSpeed + pest.wobble) * PEST[pest.kind].wobble * dt;
    }
    for (const bullet of state.bullets) bullet.y -= BULLET.speed * dt;
    state.bullets = state.bullets.filter((bullet) => bullet.y + bullet.h / 2 > 0);

    // Bullets vs pests.
    for (const bullet of state.bullets) {
      if (bullet.dead) continue;
      for (const pest of state.pests) {
        if (pest.dead) continue;
        if (!rectsOverlap(bullet, pest)) continue;
        bullet.dead = true;
        pest.hp -= 1;
        burst(bullet.x, bullet.y, '#fde047', 6);
        if (pest.hp > 0) break;
        pest.dead = true;
        state.kills += 1;
        state.lastKillKind = pest.kind;
        if (!harmless) {
          state.score += PEST[pest.kind].points;
          events |= EVENT_KILL;
        }
        burst(pest.x, pest.y, pest.kind === KIND_BEETLE ? '#c084fc' : '#a3e635', 14);
        break;
      }
    }
    state.bullets = state.bullets.filter((bullet) => !bullet.dead);
    state.pests = state.pests.filter((pest) => !pest.dead);

    // Pests vs the carrot, and pests reaching the garden.
    if (!harmless) {
      for (const pest of state.pests) {
        if (pest.dead) continue;
        if (pest.y + pest.radius >= FIELD.groundY) {
          pest.dead = true;
          if (pest.kind === KIND_BEETLE) {
            events = loseLife(events);
            if (events & EVENT_OVER) break;
          }
          continue;
        }
        if (player.invulnerable === 0 && rectsOverlap(pest, player)) {
          pest.dead = true;
          player.invulnerable = PLAYER.invulnerable;
          events = loseLife(events);
          if (events & EVENT_OVER) break;
        }
      }
      state.pests = state.pests.filter((pest) => !pest.dead);
    } else {
      state.pests = state.pests.filter((pest) => pest.y - pest.radius < FIELD.groundY);
    }

    for (const particle of state.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.life -= dt;
    }
    state.particles = state.particles.filter((particle) => particle.life > 0);

    return events;
  }

  reset();
  return { state, reset, step };
}
