// The renderer: one canvas, one camera, everything the player sees. It reads
// state and paints it — it never changes the rules.
import { DEPOTS, FLARE, MISSION_SOLS, RESOURCES, SOL_SECONDS, STAR, SYSTEM_W, SYSTEM_H, UPGRADES, VIEW_H, VIEW_W } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = 'rgba(6, 14, 30, 0.78)';
const EDGE = '#2a4a6b';
const INK = '#d7ecff';
const DIM = '#8fb3d1';
const ACCENT = '#6fd3ff';
const GOLD = '#ffd166';

export function createRenderer(canvas, stars) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;

  function camera(state) {
    const s = state.ship;
    const x = Math.max(VIEW_W / 2, Math.min(SYSTEM_W - VIEW_W / 2, s.x));
    const y = Math.max(VIEW_H / 2, Math.min(SYSTEM_H - VIEW_H / 2, s.y));
    return { x: x - VIEW_W / 2, y: y - VIEW_H / 2 };
  }

  function toScreen(cam, x, y) {
    return { x: x - cam.x, y: y - cam.y };
  }

  function drawBackground(cam) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, '#04060f');
    g.addColorStop(0.6, '#070b1a');
    g.addColorStop(1, '#0a0f24');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Three parallax star layers, wrapped so the field never runs out.
    for (let layer = 0; layer < 3; layer += 1) {
      const depth = 0.25 + layer * 0.25;
      ctx.fillStyle = layer === 0 ? '#5a7ba6' : layer === 1 ? '#9db8d6' : '#ffffff';
      for (const s of stars[layer]) {
        const x = (((s.x - cam.x * depth) % SYSTEM_W) + SYSTEM_W) % SYSTEM_W;
        const y = (((s.y - cam.y * depth) % SYSTEM_H) + SYSTEM_H) % SYSTEM_H;
        const sx = (x / SYSTEM_W) * VIEW_W;
        const sy = (y / SYSTEM_H) * VIEW_H;
        const size = layer === 2 ? 2 : 1;
        ctx.fillRect(sx, sy, size, size);
      }
    }
  }

  function drawStar(cam) {
    const p = toScreen(cam, STAR.x, STAR.y);
    const glow = ctx.createRadialGradient(p.x, p.y, STAR.radius * 0.4, p.x, p.y, STAR.radius * 2.2);
    glow.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
    glow.addColorStop(0.5, 'rgba(255, 120, 40, 0.18)');
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, STAR.radius * 2.2, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createRadialGradient(p.x - 40, p.y - 40, 20, p.x, p.y, STAR.radius);
    body.addColorStop(0, '#fff3c4');
    body.addColorStop(0.55, '#ffb347');
    body.addColorStop(1, '#ff5a2a');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, STAR.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = 'bold 15px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('VESPER', p.x, p.y + STAR.radius + 22);
  }

  function drawWorld(cam, state, w) {
    const p = toScreen(cam, w.x, w.y);
    if (p.x < -w.size - 120 || p.x > VIEW_W + w.size + 120 || p.y < -w.size - 120 || p.y > VIEW_H + w.size + 120) return;
    // Orbit lane.
    ctx.strokeStyle = 'rgba(111, 211, 255, 0.10)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(STAR.x - cam.x, STAR.y - cam.y, w.orbit, 0, Math.PI * 2);
    ctx.stroke();
    // Gravity lane for the slingshot computer.
    if (state.upgrades.has('sling')) {
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.25)';
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, w.size + 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (w.rings) {
      ctx.strokeStyle = 'rgba(232, 200, 122, 0.55)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, w.size * 1.7, w.size * 0.5, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(232, 200, 122, 0.3)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, w.size * 2.0, w.size * 0.62, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    const body = ctx.createRadialGradient(p.x - w.size * 0.35, p.y - w.size * 0.35, w.size * 0.1, p.x, p.y, w.size);
    body.addColorStop(0, w.colors[1]);
    body.addColorStop(0.7, w.colors[0]);
    body.addColorStop(1, w.colors[2]);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, w.size, 0, Math.PI * 2);
    ctx.fill();
    // Surface marks, seeded per world so they never jump around.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let i = 0; i < 5; i += 1) {
      const a = w.seed + i * 1.7;
      const r = w.size * (0.25 + ((a * 37) % 10) / 22);
      const mx = p.x + Math.cos(a) * w.size * 0.45;
      const my = p.y + Math.sin(a * 1.3) * w.size * 0.45;
      ctx.beginPath();
      ctx.arc(mx, my, Math.max(3, r * 0.28), 0, Math.PI * 2);
      ctx.fill();
    }
    // Survey progress ring.
    if (w.found > 0) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, w.size + 8, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * w.found) / w.anomalies.length);
      ctx.stroke();
    }
    // Label: name, biome, anomalies found. When the planet rides high enough
    // that the label would hide under the HUD, the label goes below it instead.
    const labelBelow = p.y - w.size - 26 < 72;
    const ly1 = labelBelow ? p.y + w.size + 14 : p.y - w.size - 26;
    const ly2 = labelBelow ? p.y + w.size + 28 : p.y - w.size - 12;
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = INK;
    ctx.fillText(w.name.toUpperCase(), p.x, ly1);
    ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = DIM;
    ctx.fillText(`${w.biome} · ${w.found}/4 anomalies`, p.x, ly2);
    if (w.found === w.anomalies.length) {
      ctx.fillStyle = GOLD;
      ctx.fillText('SURVEYED', p.x, p.y + w.size + (labelBelow ? 42 : 20));
    }
  }

  function drawDepot(cam, depot) {
    const p = toScreen(cam, depot.x, depot.y);
    if (p.x < -80 || p.x > VIEW_W + 80 || p.y < -80 || p.y > VIEW_H + 80) return;
    ctx.strokeStyle = '#8fd0f0';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x - 26, p.y - 10, 52, 20);
    ctx.beginPath();
    ctx.moveTo(p.x - 26, p.y);
    ctx.lineTo(p.x - 40, p.y);
    ctx.moveTo(p.x + 26, p.y);
    ctx.lineTo(p.x + 40, p.y);
    ctx.stroke();
    ctx.fillStyle = '#8fd0f0';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.fillText(depot.name.toUpperCase(), p.x, p.y - 22);
    ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = DIM;
    ctx.fillText('DEPOT · refuel + refits', p.x, p.y + 26);
  }

  function drawAsteroids(cam, state) {
    ctx.fillStyle = '#8f8f9a';
    for (const a of state.asteroids) {
      const p = toScreen(cam, a.x, a.y);
      if (p.x < -30 || p.x > VIEW_W + 30 || p.y < -30 || p.y > VIEW_H + 30) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(a.angle);
      ctx.fillRect(-a.size / 2, -a.size / 2, a.size, a.size * 0.7);
      ctx.restore();
    }
  }

  function drawShip(cam, state) {
    const s = state.ship;
    const p = toScreen(cam, s.x, s.y);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(s.angle);
    if (s.thrusting) {
      const flick = 14 + Math.sin(state.time * 40) * 5;
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.moveTo(-12, -6);
      ctx.lineTo(-12 - flick, 0);
      ctx.lineTo(-12, 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#e8f4ff';
    ctx.strokeStyle = '#2a4a6b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -10);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ACCENT;
    ctx.beginPath();
    ctx.arc(4, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Scan beam to the target world.
    if (state.scanTarget) {
      const t = toScreen(cam, state.scanTarget.x, state.scanTarget.y);
      ctx.strokeStyle = 'rgba(111, 211, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(t.x, t.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(t.x, t.y, state.scanTarget.size + 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.scanProgress);
      ctx.stroke();
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      const labelBelow = t.y - state.scanTarget.size - 26 < 72;
      ctx.fillText(`SCANNING ${Math.round(state.scanProgress * 100)}%`, t.x, t.y + state.scanTarget.size + (labelBelow ? 48 : 34));
    }
    for (const ping of state.pings) {
      const q = toScreen(cam, ping.x, ping.y);
      const k = 1 - ping.life / ping.max;
      ctx.strokeStyle = `rgba(255, 209, 102, ${1 - k})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(q.x, q.y, ping.r + k * 90, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const pt of state.particles) {
      const q = toScreen(cam, pt.x, pt.y);
      ctx.globalAlpha = Math.max(0, pt.life / 0.6);
      ctx.fillStyle = pt.color;
      ctx.fillRect(q.x - 2, q.y - 2, 4, 4);
      ctx.globalAlpha = 1;
    }
  }

  function bar(x, y, w, h, frac, fill, label, text) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = INK;
    ctx.font = 'bold 11px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 4, y + h - 4);
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 4, y + h - 4);
  }

  function drawHud(state, ui) {
    // Top bar.
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, 0, VIEW_W, 64);
    ctx.strokeStyle = EDGE;
    ctx.beginPath();
    ctx.moveTo(0, 64);
    ctx.lineTo(VIEW_W, 64);
    ctx.stroke();
    const fuelMax = state.upgrades.has('tank') ? 260 : 200;
    bar(12, 10, 220, 18, state.ship.fuel / fuelMax, '#3fae5a', 'FUEL', `${Math.round(state.ship.fuel)}/${fuelMax}`);
    bar(12, 34, 220, 18, state.ship.hull / 100, state.ship.hull < 30 ? '#e04a3c' : '#d6a23c', 'HULL', `${Math.round(state.ship.hull)}%`);
    ctx.fillStyle = INK;
    ctx.font = 'bold 14px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${state.score}`, 250, 24);
    ctx.fillStyle = DIM;
    ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(`SOL ${state.sol}/${MISSION_SOLS} · ${Math.max(0, Math.ceil(MISSION_SOLS * SOL_SECONDS - state.time))}s left`, 250, 44);
    // Resources.
    let rx = 470;
    ctx.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
    for (const r of RESOURCES) {
      ctx.fillStyle = DIM;
      ctx.fillText(r.toUpperCase(), rx, 24);
      ctx.fillStyle = INK;
      ctx.fillText(String(state.resources[r]), rx, 44);
      rx += 108;
    }
    ctx.fillStyle = GOLD;
    ctx.fillText('CREDITS', rx, 24);
    ctx.fillStyle = INK;
    ctx.fillText(String(state.credits), rx, 44);
    // Worlds / anomalies.
    ctx.textAlign = 'right';
    ctx.fillStyle = INK;
    ctx.font = 'bold 14px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(`WORLDS ${state.worldsDone.size}/12`, VIEW_W - 12, 24);
    ctx.fillStyle = state.anomaliesFound >= 48 ? GOLD : DIM;
    ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(`ANOMALIES ${state.anomaliesFound}/48 · FEATS ${state.feats.size}/24`, VIEW_W - 12, 44);

    // Discovery log, bottom left. Its bottom sits 26 px above the frame so the
    // controls hint below it never overlaps the last line.
    const entries = state.log.slice(-6);
    const lh = 17;
    const logH = entries.length * lh + 26;
    ctx.fillStyle = PANEL;
    ctx.fillRect(12, VIEW_H - 26 - logH, 470, logH);
    ctx.strokeStyle = EDGE;
    ctx.strokeRect(12, VIEW_H - 26 - logH, 470, logH);
    ctx.fillStyle = ACCENT;
    ctx.font = 'bold 11px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('DISCOVERY LOG', 22, VIEW_H - logH - 10);
    ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
    entries.forEach((e, i) => {
      ctx.fillStyle = i === entries.length - 1 ? INK : DIM;
      ctx.fillText(`S${e.sol} ${e.text}`, 22, VIEW_H - logH + 8 + i * lh);
    });

    // Minimap, bottom right.
    const mw = 230;
    const mh = 150;
    const mx = VIEW_W - mw - 12;
    const my = VIEW_H - mh - 26;
    ctx.fillStyle = PANEL;
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = EDGE;
    ctx.strokeRect(mx, my, mw, mh);
    const sx = mw / SYSTEM_W;
    const sy = mh / SYSTEM_H;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(mx + STAR.x * sx, my + STAR.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    for (const w of state.worlds) {
      ctx.fillStyle = w.found === w.anomalies.length ? GOLD : w.colors[0];
      ctx.beginPath();
      ctx.arc(mx + w.x * sx, my + w.y * sy, w.found === w.anomalies.length ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const d of DEPOTS) {
      ctx.fillStyle = '#8fd0f0';
      ctx.fillRect(mx + d.x * sx - 2, my + d.y * sy - 2, 4, 4);
    }
    ctx.strokeStyle = 'rgba(215, 236, 255, 0.6)';
    ctx.strokeRect(mx + (state.ship.x - VIEW_W / 2) * sx, my + (state.ship.y - VIEW_H / 2) * sy, VIEW_W * sx, VIEW_H * sy);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mx + state.ship.x * sx, my + state.ship.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = DIM;
    ctx.font = '10px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('VESPER REACH — SYSTEM MAP', mx + 6, my + 12);

    // Target panel, right side under the top bar.
    const target = state.targetWorld;
    if (target) {
      const px = VIEW_W - 262;
      const py = 76;
      ctx.fillStyle = PANEL;
      ctx.fillRect(px, py, 250, 96);
      ctx.strokeStyle = EDGE;
      ctx.strokeRect(px, py, 250, 96);
      ctx.fillStyle = ACCENT;
      ctx.font = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`TARGET — ${target.name.toUpperCase()}`, px + 10, py + 20);
      ctx.fillStyle = DIM;
      ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillText(`${target.biome} · ${target.resource}`, px + 10, py + 40);
      ctx.fillText(`Anomalies ${target.found}/4 · ${Math.round(Math.hypot(state.ship.x - target.x, state.ship.y - target.y))}u away`, px + 10, py + 60);
      ctx.fillStyle = state.scanTarget ? GOLD : INK;
      ctx.fillText(state.scanTarget ? 'SCANNING…' : 'Hold E in range to scan', px + 10, py + 82);
    }

    // Flare banner.
    if (state.flare === 'warn' || state.flare === 'flare') {
      const warn = state.flare === 'warn';
      ctx.fillStyle = warn ? 'rgba(214, 162, 60, 0.9)' : 'rgba(224, 74, 60, 0.9)';
      ctx.fillRect(VIEW_W / 2 - 260, 116, 520, 30);
      ctx.fillStyle = '#0a0f24';
      ctx.font = 'bold 14px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        warn ? `SOLAR FLARE IN ${Math.ceil(state.flareTimer)}s — SHELTER NEAR A WORLD`
          : 'SOLAR FLARE — HULL BURNING UNLESS SHELTERED',
        VIEW_W / 2, 136,
      );
    }

    // Message banner.
    if (state.messageTimer > 0 && state.message) {
      ctx.fillStyle = 'rgba(6, 14, 30, 0.85)';
      const w = ctx.measureText(state.message).width + 32;
      ctx.fillRect(VIEW_W / 2 - w / 2, 76, w, 28);
      ctx.strokeStyle = EDGE;
      ctx.strokeRect(VIEW_W / 2 - w / 2, 76, w, 28);
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, VIEW_W / 2, 95);
    }

    // Docked refit panel.
    if (state.docked && ui.showRefits) {
      const px = VIEW_W / 2 - 260;
      const py = 150;
      const ph = 44 + UPGRADES.length * 26;
      ctx.fillStyle = 'rgba(6, 14, 30, 0.94)';
      ctx.fillRect(px, py, 520, ph);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, 520, ph);
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 14px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`REFITS — ${state.docked.name.toUpperCase()} · ${state.credits} credits`, px + 14, py + 24);
      ctx.font = '12px ui-monospace, Menlo, Consolas, monospace';
      UPGRADES.forEach((u, i) => {
        const y = py + 48 + i * 26;
        const owned = state.upgrades.has(u.id);
        ctx.fillStyle = owned ? '#3fae5a' : INK;
        ctx.fillText(`${i + 1}. ${u.name}`, px + 14, y);
        ctx.fillStyle = DIM;
        ctx.fillText(u.desc, px + 220, y);
        ctx.fillStyle = owned ? '#3fae5a' : GOLD;
        ctx.textAlign = 'right';
        ctx.fillText(owned ? 'INSTALLED' : `${u.cost} cr`, px + 506, y);
        ctx.textAlign = 'left';
      });
    } else if (state.docked) {
      ctx.fillStyle = INK;
      ctx.font = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`DOCKED AT ${state.docked.name.toUpperCase()} — FUEL REFILLING · PRESS U FOR REFITS`, VIEW_W / 2, VIEW_H - 180);
    }

    // Controls hint, bottom centre, below the log and the minimap.
    ctx.fillStyle = DIM;
    ctx.font = '11px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / arrows thrust · Space brake · Click: fly there / target world · E scan · U refits at depot · P pause · M mute', VIEW_W / 2, VIEW_H - 8);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = ACCENT;
    ctx.font = 'bold 52px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('STARLIGHT SURVEY', VIEW_W / 2, 180);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 18px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('Chart 12 worlds · 48 anomalies · 9 refits · 24 feats', VIEW_W / 2, 218);
    ctx.fillStyle = INK;
    ctx.font = '15px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('Pilot the survey skiff Kestrel across the Vesper Reach.', VIEW_W / 2, 268);
    ctx.fillText('Scan every world, log every anomaly, and let gravity pay your fuel bill:', VIEW_W / 2, 294);
    ctx.fillText('slingshot past a planet and the turn is free.', VIEW_W / 2, 320);
    ctx.fillStyle = DIM;
    ctx.font = '14px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('WASD / arrows — thrust    Space — brake    Click — fly there / target a world', VIEW_W / 2, 380);
    ctx.fillText('E — scan (hold, in range)    U — refits at a depot    P — pause    M — mute', VIEW_W / 2, 406);
    ctx.fillText('Solar flares burn an unsheltered hull. Fuel out, far from a depot, is the end.', VIEW_W / 2, 432);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 18px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', VIEW_W / 2, 500);
    if (best > 0) {
      ctx.fillStyle = DIM;
      ctx.font = '13px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillText(`Best survey so far: ${best} points`, VIEW_W / 2, 540);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.66)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = INK;
    ctx.font = 'bold 34px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
    ctx.fillStyle = DIM;
    ctx.font = '15px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('Press P or Space to keep flying.', VIEW_W / 2, VIEW_H / 2 + 24);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = state.anomaliesFound >= 48 ? GOLD : INK;
    ctx.font = 'bold 40px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(state.anomaliesFound >= 48 ? 'SURVEY COMPLETE' : 'MISSION OVER', VIEW_W / 2, 200);
    ctx.fillStyle = INK;
    ctx.font = '17px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(state.overReason, VIEW_W / 2, 244);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 22px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(`Final score: ${state.score} points`, VIEW_W / 2, 300);
    ctx.fillStyle = INK;
    ctx.font = '15px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(`Anomalies ${state.anomaliesFound}/48 · Worlds surveyed ${state.worldsDone.size}/12 · Feats ${state.feats.size}/24`, VIEW_W / 2, 340);
    ctx.fillText(`Resources — Ferrite ${state.resources.Ferrite} · Helium-3 ${state.resources['Helium-3']} · Ice ${state.resources.Ice} · Relic Data ${state.resources['Relic Data']}`, VIEW_W / 2, 368);
    ctx.fillStyle = DIM;
    ctx.font = '14px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(`Best survey: ${best} points`, VIEW_W / 2, 410);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 17px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('PRESS SPACE TO FLY AGAIN', VIEW_W / 2, 470);
  }

  function draw(state, screen, ui) {
    const cam = camera(state);
    drawBackground(cam);
    if (screen === SCREEN_TITLE) {
      // Title floats over a live drifting view of the system.
      drawStar(cam);
      for (const w of state.worlds) drawWorld(cam, state, w);
      for (const d of DEPOTS) drawDepot(cam, d);
      drawAsteroids(cam, state);
      drawShip(cam, state);
      drawTitle(state, ui.best);
      return;
    }
    drawStar(cam);
    for (const w of state.worlds) drawWorld(cam, state, w);
    for (const d of DEPOTS) drawDepot(cam, d);
    drawAsteroids(cam, state);
    drawShip(cam, state);
    drawHud(state, ui);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, ui.best);
  }

  return { draw, cameraOf: camera };
}
