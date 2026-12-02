// Drawing only: the world's state and the current screen in, pixels out. The
// 960x640 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Flat shapes and canvas text for the HUD and the
// panels; the carrot, the three pest kinds and the life icons are all drawn
// from paths, so the game needs no image files at all.

import { FIELD, FONT, LIVES, PALETTE } from './config.js';
import { KIND_BEETLE, KIND_MITE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines. */
const PANEL = { width: 620, top: 150, line: 32, bottom: 76 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const waveLabel = cachedLabel('WAVE ');
  const finalLabel = cachedLabel('FINAL SCORE ');
  const bestLabel = cachedLabel('BEST ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Client (pointer) coordinates back into playfield coordinates. */
  function clientToField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const ratio = (window.devicePixelRatio || 1);
    const x = (clientX - rect.left) * ratio;
    const y = (clientY - rect.top) * ratio;
    return { x: (x - view.x) / view.scale, y: (y - view.y) / view.scale };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight ?? ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ?? ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  /** The carrot, centred on (x, y): green leaves, orange body, two eyes. */
  function drawCarrot(x, y, scale) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.fillStyle = PALETTE.leaf;
    context.beginPath();
    context.moveTo(-13, -16);
    context.quadraticCurveTo(-24, -42, -6, -30);
    context.quadraticCurveTo(0, -46, 5, -30);
    context.quadraticCurveTo(22, -42, 12, -16);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.carrot;
    context.beginPath();
    context.moveTo(-17, -16);
    context.quadraticCurveTo(-19, 14, 0, 27);
    context.quadraticCurveTo(19, 14, 17, -16);
    context.quadraticCurveTo(0, -23, -17, -16);
    context.fill();
    context.strokeStyle = PALETTE.carrotDark;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-10, -4);
    context.lineTo(8, -4);
    context.moveTo(-8, 7);
    context.lineTo(6, 7);
    context.stroke();
    context.fillStyle = '#1a1000';
    context.beginPath();
    context.arc(-6, -11, 2.6, 0, Math.PI * 2);
    context.arc(6, -11, 2.6, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawPest(pest) {
    const r = pest.radius;
    context.save();
    context.translate(pest.x, pest.y);
    if (pest.kind === KIND_BEETLE) {
      context.fillStyle = PALETTE.beetle;
      context.beginPath();
      context.arc(0, 0, r, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = PALETTE.beetleDark;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(0, -r);
      context.lineTo(0, r);
      context.stroke();
      context.fillStyle = PALETTE.beetleDark;
      context.beginPath();
      context.arc(-8, -7, 4, 0, Math.PI * 2);
      context.arc(8, -7, 4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#fff';
      context.beginPath();
      context.arc(-8, -7, 1.8, 0, Math.PI * 2);
      context.arc(8, -7, 1.8, 0, Math.PI * 2);
      context.fill();
    } else if (pest.kind === KIND_MITE) {
      context.fillStyle = PALETTE.mite;
      context.beginPath();
      context.arc(0, 0, r, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = PALETTE.miteDark;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(-5, -r);
      context.lineTo(-9, -r - 7);
      context.moveTo(5, -r);
      context.lineTo(9, -r - 7);
      context.stroke();
      context.fillStyle = '#1a1000';
      context.beginPath();
      context.arc(-4, -3, 2, 0, Math.PI * 2);
      context.arc(4, -3, 2, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = PALETTE.aphid;
      context.beginPath();
      context.arc(0, 0, r, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = PALETTE.aphidDark;
      context.lineWidth = 3;
      for (let leg = -1; leg <= 1; leg += 1) {
        context.beginPath();
        context.moveTo(leg * 8, r * 0.4);
        context.lineTo(leg * 12, r + 6);
        context.stroke();
      }
      context.fillStyle = '#1a2e05';
      context.beginPath();
      context.arc(-6, -4, 2.6, 0, Math.PI * 2);
      context.arc(6, -4, 2.6, 0, Math.PI * 2);
      context.fill();
    }
    if (pest.maxHp > 1) {
      text('x2', 0, -r - 8, 13, '#ffffff', 'center', 'bold');
    }
    context.restore();
  }

  function drawField(state) {
    context.fillStyle = PALETTE.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    context.fillStyle = '#e8ecf7';
    for (const star of state.stars) {
      context.globalAlpha = 0.5;
      context.fillRect(star.x, star.y, star.size, star.size);
    }
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.soil;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.soilTop;
    context.fillRect(0, FIELD.groundY, FIELD.width, 6);
    context.fillStyle = PALETTE.grassDark;
    for (let x = 14; x < FIELD.width; x += 52) {
      context.fillRect(x, FIELD.groundY + 14, 26, 7);
    }

    for (const bullet of state.bullets) {
      context.fillStyle = PALETTE.bullet;
      context.fillRect(bullet.x - bullet.w / 2, bullet.y - bullet.h / 2, bullet.w, bullet.h);
      context.fillStyle = '#ffffff';
      context.fillRect(bullet.x - 1, bullet.y - bullet.h / 2, 2, bullet.h);
    }
    for (const pest of state.pests) drawPest(pest);

    const player = state.player;
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) {
      drawCarrot(player.x, player.y, 1);
    }

    for (const particle of state.particles) {
      context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      context.fillStyle = particle.color;
      context.fillRect(particle.x, particle.y, particle.size, particle.size);
    }
    context.globalAlpha = 1;
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 22, 18, 30, PALETTE.gold, 'left', 'bold');
    text(waveLabel(state.wave), FIELD.width / 2, 18, 30, '#7ee2ff', 'center', 'bold');
    const icon = 34;
    const gap = 10;
    const first = FIELD.width - 22 - LIVES * (icon + gap) + gap;
    for (let life = 0; life < LIVES; life += 1) {
      context.globalAlpha = life < state.lives ? 1 : 0.25;
      drawCarrot(first + life * (icon + gap) + icon / 2, 36, 0.42);
    }
    context.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x + 1, y + 1, PANEL.width - 2, height - 2);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 82, 52, accent ?? PALETTE.gold, 'center', 'bold');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 24, PALETTE.gold, 'center', 'bold');
  }

  const TITLE_LINES = [
    'One carrot. A sky full of pests. Hold the garden.',
    'Move with ← → or A D, or point with the mouse.',
    'Space or click to shoot · Aphid 20 · Mite 10 · Beetle 30',
    'A beetle that reaches the soil eats the garden — 1 life.',
    '',
  ];
  const PAUSED_LINES = ['The pests will wait for you.'];
  const OVER_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('CARROT DEFENDER', TITLE_LINES, 'Press Space or click to start');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    } else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      OVER_LINES[2] = `You held the garden through wave ${state.wave}.`;
      drawPanel('GAME OVER', OVER_LINES, 'Press Space or click to play again', PALETTE.danger);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, clientToField };
}
