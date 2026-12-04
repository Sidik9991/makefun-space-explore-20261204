// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// four screens: title, play, paused and game over.
//
// ?seed=N fixes the system layout. ?shot=cover|scan|depot|belt (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DISCOVERY, EVENT_FEAT, EVENT_HIT, EVENT_OVER } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_REFITS, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';
import { DEPOTS, SYSTEM_H, SYSTEM_W, UPGRADES } from './config.js';

const BEST_KEY_NAME = 'starlight-survey-best';
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);

// The starfield: three parallax layers, seeded so a seed always looks the same.
const stars = [0, 1, 2].map(() => {
  const layer = [];
  for (let i = 0; i < 140; i += 1) {
    layer.push({ x: random.range(0, SYSTEM_W), y: random.range(0, SYSTEM_H) });
  }
  return layer;
});
const renderer = createRenderer(canvas, stars);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY_NAME) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY_NAME, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, { showRefits: scene.showRefits, best: scene.best });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let showRefits = false;
  let accumulator = 0;
  let last = performance.now();
  let prevDocked = null;
  let prevFlare = 'calm';

  function announce(message) {
    status.textContent = message;
  }

  // Clicks: on the title/over screens anything starts; in play a click on a
  // world targets it, a click on a depot flies there, anywhere else is a
  // waypoint. A click on a refit row buys that upgrade.
  function onClick(sx, sy) {
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const state = world.state;
    if (state.docked && showRefits) {
      const px = 640 - 260;
      const py = 150;
      if (sx >= px && sx <= px + 520 && sy >= py + 36 && sy <= py + 44 + UPGRADES.length * 26) {
        const index = Math.floor((sy - py - 48) / 26);
        if (index >= 0 && index < UPGRADES.length) {
          announce(world.buyUpgrade(UPGRADES[index].id));
          return;
        }
      }
    }
    const cam = renderer.cameraOf(state);
    const wx = sx + cam.x;
    const wy = sy + cam.y;
    for (const w of state.worlds) {
      if (Math.hypot(wx - w.x, wy - w.y) < w.size + 40) {
        state.targetWorld = w;
        state.waypoint = null;
        announce(`Target: ${w.name}. Fly in and hold E to scan.`);
        return;
      }
    }
    for (const d of DEPOTS) {
      if (Math.hypot(wx - d.x, wy - d.y) < 70) {
        state.targetWorld = null;
        state.waypoint = { x: d.x, y: d.y };
        announce(`Flying to ${d.name}.`);
        return;
      }
    }
    state.targetWorld = null;
    state.waypoint = { x: wx, y: wy };
  }

  const input = createInput(canvas, onClick);

  function startGame() {
    world.reset();
    accumulator = 0;
    showRefits = false;
    screen = SCREEN_PLAY;
    announce('Playing. Survey the Reach — 12 worlds, 48 anomalies.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.stopHum();
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Mission over. Score ${world.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.setMuted(!audio.isMuted());
      announce(audio.isMuted() ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopHum();
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_REFITS && screen === SCREEN_PLAY && world.state.docked) {
      showRefits = !showRefits;
    }
    // Number keys buy refits while the panel is open.
    if (showRefits && screen === SCREEN_PLAY && world.state.docked) {
      for (let i = 0; i < UPGRADES.length; i += 1) {
        if (input.keys[`Digit${i + 1}`]) {
          announce(world.buyUpgrade(UPGRADES[i].id));
          input.keys[`Digit${i + 1}`] = false;
        }
      }
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, null, false);
      return;
    }
    const state = world.state;
    const autoScan = state.targetWorld
      && state.targetWorld.found < state.targetWorld.anomalies.length
      && world.distanceToWorld(state.targetWorld) <= world.scanRange();
    const events = world.step(STEP, input.keys, input.held.scan || autoScan);
    if (state.ship.thrusting) audio.startHum();
    else audio.stopHum();
    if (events & EVENT_DISCOVERY) audio.discovery();
    if (events & EVENT_FEAT) audio.feat();
    if (events & EVENT_HIT) audio.thud();
    if (state.docked && !prevDocked) audio.dock();
    if (state.flare === 'warn' && prevFlare !== 'warn') audio.alarm();
    prevDocked = state.docked;
    prevFlare = state.flare;
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) announce(`Hull ${Math.round(state.ship.hull)}%.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, { showRefits, best });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopHum();
      announce('Paused.');
    }
  });

  announce('STARLIGHT SURVEY. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
