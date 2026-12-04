// The game state and its rules: where the worlds are, what a scan finds, what a
// discovery pays, what a flare costs, what a feat is worth. No canvas here.
import {
  BELT, CREDITS_PER_ANOMALY, DEPOTS, FLARE, MISSION_SOLS, RESOURCE_PER_ANOMALY,
  RESOURCES, SCAN, SCORE, SHIP, SOL_SECONDS, STAR, SYSTEM_W, SYSTEM_H, UPGRADES,
  FEATS, WORLDS,
} from './config.js';
import { collideStar, collideWorld, stepShip } from './physics.js';

export const EVENT_OVER = 1;
export const EVENT_DISCOVERY = 2;
export const EVENT_FEAT = 4;
export const EVENT_HIT = 8;

export function createWorld(random) {
  const state = {
    time: 0,
    sol: 1,
    score: 0,
    credits: 0,
    resources: { Ferrite: 0, 'Helium-3': 0, Ice: 0, 'Relic Data': 0 },
    anomaliesFound: 0,
    worldsVisited: new Set(),
    worldsDone: new Set(),
    upgrades: new Set(),
    feats: new Set(),
    log: [],
    particles: [],
    pings: [],
    over: false,
    overReason: '',
    docked: null,
    flare: 'calm',
    flareTimer: FLARE.firstAt,
    flareClock: 0,
    scanTarget: null,
    scanProgress: 0,
    waypoint: null,
    targetWorld: null,
    ship: {
      x: 2900, y: 1500, vx: 0, vy: 0, angle: -0.6,
      fuel: SHIP.fuelMax, hull: SHIP.hullMax, thrusting: false, edgeHit: false,
    },
    worlds: [],
    asteroids: [],
    maxSpeed: 0,
    coastTimer: 0,
    driftTimer: 0,
    scansThisSol: 0,
    beltCrossedClean: true,
    wasInBelt: false,
    flareSurvived: false,
    dockedBoth: new Set(),
    message: '',
    messageTimer: 0,
  };

  function log(text) {
    state.log.push({ sol: state.sol, text });
    if (state.log.length > 40) state.log.shift();
  }

  function announce(text, seconds = 4) {
    state.message = text;
    state.messageTimer = seconds;
  }

  function addFeat(id) {
    if (state.feats.has(id)) return false;
    const feat = FEATS.find((f) => f.id === id);
    if (!feat) return false;
    state.feats.add(id);
    state.score += SCORE.feat;
    log(`Feat — ${feat.name} (+${SCORE.feat})`);
    announce(`Feat unlocked: ${feat.name}`);
    return true;
  }

  function buildSystem() {
    state.worlds = WORLDS.map((def) => ({
      ...def,
      found: 0,
      x: STAR.x + Math.cos(def.angle) * def.orbit,
      y: STAR.y + Math.sin(def.angle) * def.orbit,
      seed: random.next() * 1000,
    }));
    state.asteroids = [];
    for (let i = 0; i < BELT.count; i += 1) {
      const a = random.range(0, Math.PI * 2);
      const r = random.range(BELT.inner, BELT.outer);
      state.asteroids.push({
        x: STAR.x + Math.cos(a) * r,
        y: STAR.y + Math.sin(a) * r,
        size: random.range(6, 20),
        spin: random.range(-1, 1),
        angle: random.range(0, Math.PI * 2),
      });
    }
  }

  function reset() {
    state.time = 0;
    state.sol = 1;
    state.score = 0;
    state.credits = 0;
    state.resources = { Ferrite: 0, 'Helium-3': 0, Ice: 0, 'Relic Data': 0 };
    state.anomaliesFound = 0;
    state.worldsVisited = new Set();
    state.worldsDone = new Set();
    state.upgrades = new Set();
    state.feats = new Set();
    state.log = [];
    state.particles = [];
    state.pings = [];
    state.over = false;
    state.overReason = '';
    state.docked = null;
    state.flare = 'calm';
    state.flareTimer = FLARE.firstAt;
    state.flareClock = 0;
    state.scanTarget = null;
    state.scanProgress = 0;
    state.waypoint = null;
    state.targetWorld = null;
    state.ship = {
      x: 2900, y: 1500, vx: 0, vy: 0, angle: -0.6,
      fuel: SHIP.fuelMax, hull: SHIP.hullMax, thrusting: false, edgeHit: false,
    };
    state.maxSpeed = 0;
    state.coastTimer = 0;
    state.driftTimer = 0;
    state.scansThisSol = 0;
    state.beltCrossedClean = true;
    state.wasInBelt = false;
    state.flareSurvived = false;
    state.dockedBoth = new Set();
    state.message = '';
    state.messageTimer = 0;
    buildSystem();
    log('Sol 1 — Kestrel launched from Waystation Gull. Survey the Reach.');
    log('Fuel is life: thrust burns it, slingshots are free.');
  }

  function distanceToWorld(world) {
    return Math.hypot(state.ship.x - world.x, state.ship.y - world.y);
  }

  function scanRange() {
    return SCAN.range + (state.upgrades.has('scanner') ? 120 : 0);
  }

  function scanSeconds() {
    return SCAN.seconds / (state.upgrades.has('rapid') ? 2 : 1);
  }

  /** Finish one scan of a world: reveal its next anomaly, pay out, log it. */
  function completeScan(world) {
    if (world.found >= world.anomalies.length) return false;
    const name = world.anomalies[world.found];
    world.found += 1;
    state.anomaliesFound += 1;
    state.scansThisSol += 1;
    const yieldMul = state.upgrades.has('cargo') ? 1.5 : 1;
    const res = Math.round(RESOURCE_PER_ANOMALY * yieldMul);
    state.resources[world.resource] += res;
    state.credits += CREDITS_PER_ANOMALY;
    state.score += SCORE.anomaly;
    log(`${world.name} — ${name}: +${res} ${world.resource}, +${CREDITS_PER_ANOMALY} cr`);
    state.pings.push({ x: world.x, y: world.y, r: world.size, life: 1.2, max: 1.2 });
    if (world.found === world.anomalies.length) {
      state.worldsDone.add(world.name);
      state.score += SCORE.worldBonus;
      log(`${world.name} fully surveyed! +${SCORE.worldBonus} survey points`);
      announce(`${world.name} fully surveyed — +${SCORE.worldBonus}`);
    } else {
      announce(`Discovery: ${name} (${world.name})`);
    }
    if (state.scansThisSol >= 3) addFeat('scan-3');
    checkFeats();
    return true;
  }

  function hurt(amount, cause) {
    const mul = state.upgrades.has('shield') ? 0.5 : 1;
    const dmg = amount * mul;
    state.ship.hull = Math.max(0, state.ship.hull - dmg);
    if (cause) log(`Hull −${Math.round(dmg)} — ${cause}`);
    if (state.ship.hull <= 0) {
      state.over = true;
      state.overReason = cause || 'Hull lost';
      return EVENT_OVER;
    }
    return 0;
  }

  function checkFeats() {
    if (state.anomaliesFound >= 1) addFeat('first-scan');
    if (state.worldsDone.size >= 1) addFeat('first-world');
    if (state.anomaliesFound >= 10) addFeat('anomalies-10');
    if (state.anomaliesFound >= 25) addFeat('anomalies-25');
    if (state.anomaliesFound >= 40) addFeat('anomalies-40');
    if (state.anomaliesFound >= 48) addFeat('survey-done');
    if (state.worldsVisited.size >= 6) addFeat('worlds-6');
    if (state.worldsVisited.size >= 12) addFeat('worlds-12');
    if (state.maxSpeed >= 700) addFeat('speed-700');
    if (state.upgrades.size >= 1) addFeat('upgrade-1');
    if (state.upgrades.size >= 3) addFeat('upgrade-3');
    if (state.upgrades.size >= 9) addFeat('upgrade-9');
    if (state.credits >= 200) addFeat('credits-200');
    if (RESOURCES.some((r) => state.resources[r] >= 50)) addFeat('resource-50');
    if (state.score >= 500) addFeat('score-500');
    if (state.dockedBoth.size >= 3) addFeat('docked-3');
    if (state.ship.hull > 0 && state.ship.hull < 20) addFeat('hull-20');
  }

  function buyUpgrade(id) {
    if (!state.docked) return 'Dock at a depot to refit.';
    const up = UPGRADES.find((u) => u.id === id);
    if (!up) return 'No such upgrade.';
    if (state.upgrades.has(id)) return `${up.name} already installed.`;
    if (state.credits < up.cost) return `Need ${up.cost} credits for ${up.name}.`;
    state.credits -= up.cost;
    state.upgrades.add(id);
    if (id === 'tank') state.ship.fuel = Math.min(fuelMax(), state.ship.fuel + 60);
    log(`Refit — ${up.name} installed (−${up.cost} cr)`);
    announce(`${up.name} installed`);
    checkFeats();
    return `${up.name} installed.`;
  }

  function fuelMax() {
    return SHIP.fuelMax + (state.upgrades.has('tank') ? 60 : 0);
  }

  function dockedDepot() {
    for (const d of DEPOTS) {
      if (Math.hypot(state.ship.x - d.x, state.ship.y - d.y) < 90) return d;
    }
    return null;
  }

  function inBeltBand() {
    const radial = Math.hypot(state.ship.x - STAR.x, state.ship.y - STAR.y);
    return radial >= BELT.inner && radial <= BELT.outer;
  }

  /** Steer toward the waypoint or target world; returns a thrust vector or null.
   * A PD controller: desired speed grows with distance, so the ship brakes in
   * time, and it steers away from any world that is not the target. */
  function autopilot() {
    // A flare is coming, the hull is bare, and the ship has no orders: fly to
    // the nearest world and shelter in its shadow. A pilot with a destination
    // keeps their course — the warning banner is their problem, not the helm's.
    if ((state.flare === 'warn' || state.flare === 'flare') && !state.upgrades.has('plating')
      && !state.targetWorld && !state.waypoint) {
      const sheltered = state.worlds.some((w) => distanceToWorld(w) < w.size + FLARE.shelter);
      if (!sheltered) {
        let near = null;
        let nd = Infinity;
        for (const w of state.worlds) {
          const d = distanceToWorld(w);
          if (d < nd) {
            nd = d;
            near = w;
          }
        }
        if (near) {
          state.targetWorld = near;
          state.waypoint = null;
        }
      }
    }
    // Steer clear of Vesper itself: a straight line across the system would
    // otherwise fly the ship straight into the star.
    const sdx = state.ship.x - STAR.x;
    const sdy = state.ship.y - STAR.y;
    const sd = Math.hypot(sdx, sdy);
    if (sd < STAR.radius + 260 && sd > 0) return { x: sdx / sd, y: sdy / sd };
    for (const w of state.worlds) {
      if (w === state.targetWorld) continue;
      const dx = state.ship.x - w.x;
      const dy = state.ship.y - w.y;
      const d = Math.hypot(dx, dy);
      if (d < w.size + 140 && d > 0) return { x: dx / d, y: dy / d };
    }
    // Dodge the nearest rock in the belt: slide sideways around it.
    let nearest = null;
    let nd = 130;
    for (const a of state.asteroids) {
      const d = Math.hypot(state.ship.x - a.x, state.ship.y - a.y);
      if (d < nd) {
        nd = d;
        nearest = a;
      }
    }
    if (nearest) {
      const dx = (state.ship.x - nearest.x) / (nd || 1);
      const dy = (state.ship.y - nearest.y) / (nd || 1);
      return { x: dx * 0.7 - dy * 0.7, y: dy * 0.7 + dx * 0.7 };
    }
    let tx = null;
    let ty = null;
    let stopAt = 30;
    if (state.targetWorld) {
      const w = state.targetWorld;
      tx = w.x;
      ty = w.y;
      stopAt = Math.min(w.size + 200, scanRange() - 30);
    } else if (state.waypoint) {
      tx = state.waypoint.x;
      ty = state.waypoint.y;
    }
    if (tx === null) return null;
    const dx = tx - state.ship.x;
    const dy = ty - state.ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < stopAt) {
      const speed = Math.hypot(state.ship.vx, state.ship.vy);
      if (speed < 25) return null;
      return { x: -state.ship.vx / speed, y: -state.ship.vy / speed };
    }
    const desired = Math.min(420, dist * 0.9, inBeltBand() ? 180 : 420);
    const dvx = (dx / dist) * desired - state.ship.vx;
    const dvy = (dy / dist) * desired - state.ship.vy;
    const len = Math.hypot(dvx, dvy);
    if (len < 20) return null;
    return { x: dvx / len, y: dvy / len };
  }

  function step(dt, keys, scanning) {
    if (state.over) return EVENT_OVER;
    let events = 0;
    state.time += dt;
    const sol = Math.min(MISSION_SOLS, Math.floor(state.time / SOL_SECONDS) + 1);
    if (sol !== state.sol) {
      state.sol = sol;
      state.scansThisSol = 0;
      log(`Sol ${sol} — ${MISSION_SOLS - sol} sols left in the mission.`);
    }
    if (state.time >= MISSION_SOLS * SOL_SECONDS) {
      state.over = true;
      state.overReason = state.anomaliesFound >= 48 ? 'Survey complete' : 'Mission window closed';
      return EVENT_OVER;
    }

    // Worlds drift along their orbits.
    for (const w of state.worlds) {
      w.angle += w.speed * dt;
      w.x = STAR.x + Math.cos(w.angle) * w.orbit;
      w.y = STAR.y + Math.sin(w.angle) * w.orbit;
    }

    // Flare cycle: calm → warning → flare → calm.
    state.flareTimer -= dt;
    if (state.flare === 'calm' && state.flareTimer <= 0) {
      state.flare = 'warn';
      state.flareClock = FLARE.warnSeconds;
      state.flareTimer = FLARE.warnSeconds;
      announce('SOLAR FLARE INCOMING — shelter near a world!');
      log('Warning — solar flare incoming. Shelter within 320 of a world.');
    } else if (state.flare === 'warn' && state.flareTimer <= 0) {
      state.flare = 'flare';
      state.flareClock = FLARE.flareSeconds;
      state.flareTimer = FLARE.flareSeconds;
    } else if (state.flare === 'flare') {
      state.flareClock = Math.max(0, state.flareTimer);
      if (!state.upgrades.has('plating')) {
        const sheltered = state.worlds.some((w) => distanceToWorld(w) < w.size + FLARE.shelter);
        if (!sheltered) events |= hurt(FLARE.dps * dt, 'solar flare');
      }
      if (state.flareTimer <= 0) {
        state.flare = 'calm';
        state.flareTimer = FLARE.period;
        state.flareSurvived = true;
        addFeat('flare-survive');
        log('Flare passed. The Reach is quiet again.');
      }
    }

    // Thrust: keys win over the autopilot; braking is Space.
    let thrust = null;
    if (keys) {
      const kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        thrust = { x: kx / len, y: ky / len };
        state.waypoint = null;
        state.targetWorld = null;
      } else if (keys.brake) {
        const speed = Math.hypot(state.ship.vx, state.ship.vy);
        if (speed > 5) thrust = { x: -state.ship.vx / speed, y: -state.ship.vy / speed };
      }
    }
    if (!thrust) thrust = autopilot();

    const speed = stepShip(state.ship, thrust, dt, state.worlds, state.upgrades);
    state.maxSpeed = Math.max(state.maxSpeed, speed);
    if (thrust) state.coastTimer = 0;
    else {
      state.coastTimer += dt;
      if (state.coastTimer >= 20) addFeat('no-thrust');
    }
    if (state.ship.edgeHit) {
      state.ship.edgeHit = false;
      events |= hurt(4, 'system edge');
    }

    // World visits, collisions, slingshots.
    for (const w of state.worlds) {
      const d = distanceToWorld(w);
      if (d < w.size + 260 && !state.worldsVisited.has(w.name)) {
        state.worldsVisited.add(w.name);
        log(`Arrived — ${w.name}, ${w.biome}. ${w.resource} here.`);
        checkFeats();
      }
      const impact = collideWorld(state.ship, w);
      if (impact > 120) {
        events |= hurt(impact * 0.06, `impact on ${w.name}`);
        events |= EVENT_HIT;
        burst(state.ship.x, state.ship.y, 14, '#ffb347');
      }
      if (d < w.size + 90 && speed > 500) addFeat('first-sling');
    }
    const starImpact = collideStar(state.ship);
    if (starImpact > 120) {
      events |= hurt(starImpact * 0.08, 'grazed Vesper');
      events |= EVENT_HIT;
      burst(state.ship.x, state.ship.y, 18, '#ff5a2a');
    }
    const starDist = Math.hypot(state.ship.x - STAR.x, state.ship.y - STAR.y);
    if (starDist < STAR.radius + 400) addFeat('star-close');

    // Asteroids: bounce off, hull pays for speed.
    for (const a of state.asteroids) {
      a.angle += a.spin * dt * 0.2;
      const dx = state.ship.x - a.x;
      const dy = state.ship.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < a.size + 14 && d > 0) {
        const nx = dx / d;
        const ny = dy / d;
        state.ship.x = a.x + nx * (a.size + 14);
        state.ship.y = a.y + ny * (a.size + 14);
        const into = state.ship.vx * nx + state.ship.vy * ny;
        if (into < 0) {
          state.ship.vx -= 1.6 * into * nx;
          state.ship.vy -= 1.6 * into * ny;
        }
        const impact = Math.abs(into);
        if (impact > 80) {
          state.beltCrossedClean = false;
          events |= hurt(impact * 0.05, 'asteroid strike');
          events |= EVENT_HIT;
          burst(state.ship.x, state.ship.y, 10, '#c9c9c9');
        }
      }
    }
    // Belt crossing: only counts once the ship has actually been inside the
    // band (radius between BELT.inner and BELT.outer) and left it unharmed.
    const radial = Math.hypot(state.ship.x - STAR.x, state.ship.y - STAR.y);
    if (radial >= BELT.inner && radial <= BELT.outer) state.wasInBelt = true;
    else if (state.wasInBelt && state.beltCrossedClean) {
      addFeat('belt-cross');
      state.wasInBelt = false;
    }

    // Docking: slow and close to a depot refuels and opens the refit shop.
    const depot = dockedDepot();
    const wasDocked = state.docked;
    if (depot && speed < 60) {
      state.docked = depot;
      if (!wasDocked) {
        state.dockedBoth.add(depot.name);
        addFeat('first-dock');
        log(`Docked — ${depot.name}. Fuel topped up, refits available (U).`);
        announce(`Docked at ${depot.name} — press U for refits`);
      }
      state.ship.fuel = Math.min(fuelMax(), state.ship.fuel + 40 * dt);
    } else {
      state.docked = null;
    }

    // Scanning: hold E (or an auto-scan on a targeted world) inside range.
    const target = state.targetWorld;
    if (scanning && target && target.found < target.anomalies.length) {
      if (distanceToWorld(target) <= scanRange()) {
        state.scanTarget = target;
        state.scanProgress += dt / scanSeconds();
        if (state.scanProgress >= 1) {
          state.scanProgress = 0;
          if (completeScan(target)) events |= EVENT_DISCOVERY;
        }
      } else {
        state.scanTarget = null;
        state.scanProgress = 0;
      }
    } else if (state.upgrades.has('drone')) {
      // The survey drone slowly scans any world in range on its own.
      const near = state.worlds.find((w) => w.found < w.anomalies.length && distanceToWorld(w) <= scanRange());
      if (near) {
        state.scanTarget = near;
        state.scanProgress += dt / (scanSeconds() * 3);
        if (state.scanProgress >= 1) {
          state.scanProgress = 0;
          if (completeScan(near)) events |= EVENT_DISCOVERY;
        }
      } else {
        state.scanTarget = null;
        state.scanProgress = 0;
      }
    } else {
      state.scanTarget = null;
      state.scanProgress = 0;
    }

    // Particles and pings age out.
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const p of state.pings) p.life -= dt;
    state.pings = state.pings.filter((p) => p.life > 0);
    if (state.messageTimer > 0) state.messageTimer -= dt;

    // Fuel out, far from help: the ship drifts. Gravity or a depot can still
    // save it — only a full 10 seconds adrift ends the mission.
    if (state.ship.fuel <= 0 && speed < 15 && !state.docked) {
      state.driftTimer += dt;
      if (state.driftTimer > 2) announce('DRIFTING — no fuel! Find a slingshot or a depot.');
      if (state.driftTimer >= 10) {
        state.over = true;
        state.overReason = 'Stranded — fuel exhausted';
        return EVENT_OVER;
      }
    } else {
      state.driftTimer = 0;
    }
    if (state.anomaliesFound >= 48) {
      state.over = true;
      state.overReason = 'Survey complete — all 48 anomalies logged';
      return EVENT_OVER;
    }
    return events;
  }

  function burst(x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + state.time;
      const s = 40 + (i % 5) * 22;
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.6, color });
    }
  }

  reset();
  return {
    state,
    reset,
    step,
    completeScan,
    buyUpgrade,
    fuelMax,
    scanRange,
    distanceToWorld,
    dockedDepot,
    log,
    announce,
    addFeat,
  };
}
