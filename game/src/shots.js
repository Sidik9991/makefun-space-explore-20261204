// The screenshot scenes behind ?shot=cover|scan|depot|belt. Each one plays the
// real rules forward from a fresh world — real scans through completeScan, real
// docking through step, real gravity bending the ship — so every frame is what a
// short game really looks like, and the same seed always gives the same frame.
// Every scene stays in live play: no title, no pause, no debrief.
import { STEP } from './config.js';
import { SCREEN_PLAY } from './render.js';

function worldByName(world, name) {
  return world.state.worlds.find((w) => w.name === name);
}

/** Scan a world n times through the real scan path. */
function survey(world, name, n) {
  const w = worldByName(world, name);
  for (let i = 0; i < n; i += 1) world.completeScan(w);
  return w;
}

/** Step the real simulation forward, scanning the target when in range. */
function fly(world, seconds, scanning) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    world.step(STEP, null, scanning);
    if (world.state.over) break;
  }
}

/** Slingshot past ringed Halcyon, mid-scan, log already full of finds. */
function stageCover(world) {
  world.reset();
  survey(world, 'Pyra', 2);
  survey(world, 'Aqualis', 2);
  survey(world, 'Thistledown', 1);
  const halcyon = worldByName(world, 'Halcyon');
  const s = world.state.ship;
  // Park the skiff just off Halcyon's shoulder, fast and sideways, so gravity
  // bends the course through the frame while the scan runs. No autopilot here:
  // the target is set after the fly so nothing steers into the planet. The
  // offset keeps the ship clear of the asteroid belt's inner edge, and puts
  // Halcyon low in the frame so its label clears the HUD.
  s.x = halcyon.x - 200;
  s.y = halcyon.y - 120;
  // Sideways, perpendicular to the offset, so the distance holds and the
  // planet stays in frame with the ship inside scan range.
  s.vx = 180;
  s.vy = -300;
  s.angle = Math.atan2(s.vy, s.vx);
  fly(world, 0.3, false);
  world.state.targetWorld = halcyon;
  world.state.scanTarget = halcyon;
  world.state.scanProgress = 0.45;
  world.state.message = 'Discovery: Ring Shepherds (Halcyon)';
  world.state.messageTimer = 4;
  return { screen: SCREEN_PLAY, showRefits: false, best: world.state.score };
}

/** Mid-scan on the ice world Glaciem, scan ring two-thirds full. */
function stageScan(world) {
  world.reset();
  survey(world, 'Pyra', 2);
  survey(world, 'Aqualis', 1);
  const glaciem = survey(world, 'Glaciem', 1);
  const s = world.state.ship;
  s.x = glaciem.x + 190;
  s.y = glaciem.y + 90;
  s.vx = 20;
  s.vy = -30;
  s.angle = Math.atan2(s.vy, s.vx);
  fly(world, 1.6, false);
  world.state.targetWorld = glaciem;
  world.state.scanProgress = 0.62;
  world.state.scanTarget = glaciem;
  return { screen: SCREEN_PLAY, showRefits: false, best: world.state.score };
}

/** Docked at Waystation Gull with the refit shop open and credits to spend. */
function stageDepot(world) {
  world.reset();
  survey(world, 'Pyra', 4);
  survey(world, 'Aqualis', 4);
  survey(world, 'Thistledown', 2);
  const s = world.state.ship;
  s.x = 2350;
  s.y = 1350;
  s.vx = 0;
  s.vy = 0;
  world.state.targetWorld = null;
  fly(world, 0.5, false);
  world.buyUpgrade('tank');
  world.buyUpgrade('scanner');
  world.state.message = 'Docked at Waystation Gull — refits available (U)';
  world.state.messageTimer = 4;
  return { screen: SCREEN_PLAY, showRefits: true, best: world.state.score };
}

/** Threading the asteroid belt as a solar flare warning sounds. */
function stageBelt(world) {
  world.reset();
  survey(world, 'Pyra', 2);
  survey(world, 'Emberdeep', 1);
  survey(world, 'Glaciem', 1);
  const glaciem = worldByName(world, 'Glaciem');
  const s = world.state.ship;
  // Inside the belt proper (radius 1900 from Vesper), just above Glaciem's
  // orbit, drifting down toward the ice world with rock all around. The
  // target is set after the fly so the autopilot never steers into Glaciem.
  s.x = 3800 + Math.cos(3.25) * 1900;
  s.y = 3800 + Math.sin(3.25) * 1900;
  s.vx = -20;
  s.vy = 180;
  s.angle = Math.atan2(s.vy, s.vx);
  s.hull = 82;
  world.state.flare = 'warn';
  world.state.flareTimer = 4;
  world.state.flareClock = 4;
  fly(world, 0.6, false);
  world.state.targetWorld = glaciem;
  world.state.flare = 'warn';
  world.state.flareTimer = 4;
  return { screen: SCREEN_PLAY, showRefits: false, best: world.state.score };
}

export function stageShot(name, world) {
  if (name === 'scan') return stageScan(world);
  if (name === 'depot') return stageDepot(world);
  if (name === 'belt') return stageBelt(world);
  return stageCover(world);
}
