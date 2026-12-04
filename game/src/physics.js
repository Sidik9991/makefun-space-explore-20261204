// Ship motion: thrust, drag, gravity from the star and the worlds, and the
// collisions that hurt. Pure numbers in, pure numbers out — no canvas here.
import { GRAVITY, SHIP, STAR, SYSTEM_W, SYSTEM_H } from './config.js';

/** Acceleration on a body at (x, y) from the star and every world. */
export function gravityAt(x, y, worlds) {
  let ax = 0;
  let ay = 0;
  const dxs = STAR.x - x;
  const dys = STAR.y - y;
  const ds2 = dxs * dxs + dys * dys;
  const ds = Math.sqrt(ds2) || 1;
  const starPull = GRAVITY.star / Math.max(ds2, STAR.radius * STAR.radius);
  ax += (dxs / ds) * starPull;
  ay += (dys / ds) * starPull;
  for (const w of worlds) {
    const dx = w.x - x;
    const dy = w.y - y;
    const d2 = dx * dx + dy * dy;
    const d = Math.sqrt(d2) || 1;
    if (d > GRAVITY.planetReach) continue;
    const pull = GRAVITY.planet / Math.max(d2, w.size * w.size);
    ax += (dx / d) * pull;
    ay += (dy / d) * pull;
  }
  return { ax, ay };
}

/** One fixed step of the ship. `thrust` is {x, y} unit thrust, or null. */
export function stepShip(ship, thrust, dt, worlds, upgrades) {
  const burn = upgrades.has('engine') ? 0.65 : 1;
  if (thrust && ship.fuel > 0) {
    ship.vx += thrust.x * SHIP.thrust * dt;
    ship.vy += thrust.y * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * burn * dt);
    ship.thrusting = true;
  } else {
    ship.thrusting = false;
  }
  const g = gravityAt(ship.x, ship.y, worlds);
  ship.vx += g.ax * dt;
  ship.vy += g.ay * dt;
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The system edge is a soft wall: bounce back in, it costs a little hull.
  let hitEdge = false;
  if (ship.x < 60) { ship.x = 60; ship.vx = Math.abs(ship.vx) * 0.5; hitEdge = true; }
  if (ship.x > SYSTEM_W - 60) { ship.x = SYSTEM_W - 60; ship.vx = -Math.abs(ship.vx) * 0.5; hitEdge = true; }
  if (ship.y < 60) { ship.y = 60; ship.vy = Math.abs(ship.vy) * 0.5; hitEdge = true; }
  if (ship.y > SYSTEM_H - 60) { ship.y = SYSTEM_H - 60; ship.vy = -Math.abs(ship.vy) * 0.5; hitEdge = true; }
  if (hitEdge) ship.edgeHit = true;
  // Facing follows the thrust, or the velocity when coasting.
  if (thrust) ship.angle = Math.atan2(thrust.y, thrust.x);
  else if (speed > 20) ship.angle = Math.atan2(ship.vy, ship.vx);
  return speed;
}

/** Bounce off a world's surface. Returns the impact speed, or 0. */
export function collideWorld(ship, world) {
  const dx = ship.x - world.x;
  const dy = ship.y - world.y;
  const d = Math.hypot(dx, dy);
  const min = world.size + SHIP.radius;
  if (d >= min || d === 0) return 0;
  const nx = dx / d;
  const ny = dy / d;
  ship.x = world.x + nx * min;
  ship.y = world.y + ny * min;
  const into = ship.vx * nx + ship.vy * ny;
  const impact = Math.abs(into);
  if (into < 0) {
    ship.vx -= 1.6 * into * nx;
    ship.vy -= 1.6 * into * ny;
  }
  return impact;
}

/** Bounce off the star. Returns the impact speed, or 0. */
export function collideStar(ship) {
  const dx = ship.x - STAR.x;
  const dy = ship.y - STAR.y;
  const d = Math.hypot(dx, dy);
  const min = STAR.radius + SHIP.radius;
  if (d >= min || d === 0) return 0;
  const nx = dx / d;
  const ny = dy / d;
  ship.x = STAR.x + nx * min;
  ship.y = STAR.y + ny * min;
  const into = ship.vx * nx + ship.vy * ny;
  if (into < 0) {
    ship.vx -= 1.6 * into * nx;
    ship.vy -= 1.6 * into * ny;
  }
  return Math.abs(into);
}
