// STARLIGHT SURVEY — survey skiff charting the Vesper Reach.
// config.js: every constant and every piece of content data. One job: the numbers
// and names the rest of the game reads. Nothing here touches the canvas or the DOM.
export const STEP = 1 / 60;
export const VIEW_W = 1280;
export const VIEW_H = 720;

// The system is 7600 x 7600 world units; the star Vesper sits at its heart.
export const SYSTEM_W = 7600;
export const SYSTEM_H = 7600;
export const STAR = { x: 3800, y: 3800, radius: 190, name: 'Vesper' };

// Mission: 12 sols, one sol is 50 real seconds. Survey all 48 anomalies to win.
export const SOL_SECONDS = 50;
export const MISSION_SOLS = 12;

// Ship tuning.
export const SHIP = {
  radius: 14,
  thrust: 260,
  brake: 320,
  drag: 0.12,
  maxSpeed: 780,
  fuelMax: 200,
  fuelBurn: 3.5,
  hullMax: 100,
};

// Scanning: hold E (or click a world) inside scan range; each finished scan
// reveals the world's next anomaly.
export const SCAN = {
  range: 260,
  seconds: 2.5,
  anomalyScore: 25,
  worldBonus: 100,
};

// Gravity: the star pulls hard, worlds pull a little — a close pass bends your
// course for free, which is the whole fuel economy of the game.
export const GRAVITY = { star: 260000, planet: 26000, planetReach: 520 };

// Resources: four kinds, one per world family.
export const RESOURCES = ['Ferrite', 'Helium-3', 'Ice', 'Relic Data'];

// The twelve worlds of the Vesper Reach. orbit = distance from Vesper, angle =
// starting bearing, speed = radians per second, size = drawn radius.
export const WORLDS = [
  {
    name: 'Pyra', orbit: 520, angle: 0.4, speed: 0.020, size: 42,
    colors: ['#ff5a2a', '#ffb347', '#7a1e00'], biome: 'molten plains',
    resource: 'Ferrite',
    anomalies: ['Magma Vent Choir', 'Obsidian Spire Field', 'Sulfur Sea', 'Core Echo'],
  },
  {
    name: 'Cinderfall', orbit: 760, angle: 2.6, speed: 0.016, size: 36,
    colors: ['#b5651d', '#d9a066', '#5c2e0e'], biome: 'ash desert',
    resource: 'Ferrite',
    anomalies: ['Glass Dune Sea', 'Buried Furnace', 'Ashfall Monolith', 'Ember Caves'],
  },
  {
    name: 'Aqualis', orbit: 1000, angle: 4.4, speed: 0.013, size: 48,
    colors: ['#1e90d6', '#7fd4ff', '#0b3d66'], biome: 'open ocean',
    resource: 'Ice',
    anomalies: ['Trench Choir', 'Coral Spires', 'Sunken Bell', 'Abyssal Bloom'],
  },
  {
    name: 'Thistledown', orbit: 1240, angle: 1.2, speed: 0.011, size: 40,
    colors: ['#e8e0ff', '#b9a8e8', '#6b5b95'], biome: 'cloud decks',
    resource: 'Helium-3',
    anomalies: ['Storm Eye', 'Floating Reef', 'Lightning Loom', 'Silent Balloon'],
  },
  {
    name: 'Halcyon', orbit: 1560, angle: 5.5, speed: 0.009, size: 78,
    colors: ['#e8c87a', '#c98f4e', '#8a5a2b'], biome: 'ringed giant',
    resource: 'Helium-3', rings: true,
    anomalies: ['Ring Shepherds', 'Storm of Six Eyes', 'Amber Lightning', 'Lost Barge'],
  },
  {
    name: 'Mote', orbit: 1720, angle: 5.9, speed: 0.0085, size: 22,
    colors: ['#c9c9c9', '#8f8f8f', '#555555'], biome: 'cratered moon',
    resource: 'Ferrite',
    anomalies: ['Glass Crater', 'Old Footfalls', 'Buried Beacon', 'Dust Organ'],
  },
  {
    name: 'Glaciem', orbit: 1980, angle: 3.1, speed: 0.0075, size: 52,
    colors: ['#cfeeff', '#8fd0f0', '#3d7ea6'], biome: 'ice sheets',
    resource: 'Ice',
    anomalies: ['Blue Crevasse', 'Frozen Choir', 'Pressure Ridge', 'Under-Ice Sea'],
  },
  {
    name: 'Obsidian', orbit: 2240, angle: 0.1, speed: 0.0065, size: 38,
    colors: ['#2b2b33', '#55555f', '#101014'], biome: 'dark basalt',
    resource: 'Relic Data',
    anomalies: ['Black Mirror', 'Silent Array', 'Hollow Mountain', 'Star Map Vault'],
  },
  {
    name: 'Viridis', orbit: 2500, angle: 2.1, speed: 0.0058, size: 56,
    colors: ['#3fae5a', '#a8e063', '#14532d'], biome: 'jungle canopy',
    resource: 'Relic Data',
    anomalies: ['Canopy Cities', 'Spore Aurora', 'Root Network', 'Singing Falls'],
  },
  {
    name: 'Emberdeep', orbit: 2760, angle: 4.9, speed: 0.0052, size: 46,
    colors: ['#ff7a3c', '#c22e2e', '#4a0e0e'], biome: 'volcanic rifts',
    resource: 'Ferrite',
    anomalies: ['Rift Choir', 'Lava Falls', 'Ashen Cathedral', 'Magma Lens'],
  },
  {
    name: 'Frostmere', orbit: 3020, angle: 1.7, speed: 0.0047, size: 50,
    colors: ['#a8d8ea', '#e8f6ff', '#5b8ca6'], biome: 'frozen ocean',
    resource: 'Ice',
    anomalies: ['Iceberg Fleet', 'Frozen Tide', 'Aurora Well', 'Deep Listening Post'],
  },
  {
    name: 'Terminus', orbit: 3300, angle: 3.8, speed: 0.0042, size: 30,
    colors: ['#9b8ec4', '#6b5b95', '#3a2f5b'], biome: 'distant dwarf',
    resource: 'Relic Data',
    anomalies: ['Last Lighthouse', 'Cold Archive', 'Orbit of Echoes', 'The Long Door'],
  },
];

// The three refuel depots, fixed in the system: inner, middle, outer.
export const DEPOTS = [
  { name: 'Waystation Gull', x: 2350, y: 1350 },
  { name: 'Depot Anselm', x: 4900, y: 3450 },
  { name: 'Outpost Terminus', x: 1400, y: 2100 },
];

// The asteroid belt: a ring of rock between Mote and Glaciem.
export const BELT = { inner: 1800, outer: 1960, count: 110 };

// Solar flares: a warning, then the flare. Shelter is within 320 of any world.
export const FLARE = { firstAt: 40, period: 55, warnSeconds: 5, flareSeconds: 6, shelter: 320, dps: 4 };

// Nine ship upgrades, bought with credits at a depot while docked.
export const UPGRADES = [
  { id: 'tank', name: 'Extended Tank', cost: 40, desc: '+60 max fuel' },
  { id: 'engine', name: 'Efficient Thrusters', cost: 60, desc: '−35% fuel burn' },
  { id: 'scanner', name: 'Long-Range Scanner', cost: 50, desc: '+120 scan range' },
  { id: 'rapid', name: 'Rapid Scanner', cost: 70, desc: 'scan twice as fast' },
  { id: 'shield', name: 'Ablative Shield', cost: 55, desc: '−50% hull damage' },
  { id: 'cargo', name: 'Cargo Racks', cost: 65, desc: '+50% resource yield' },
  { id: 'sling', name: 'Slingshot Computer', cost: 80, desc: 'shows gravity lanes' },
  { id: 'plating', name: 'Flare Plating', cost: 90, desc: 'immune to flares' },
  { id: 'drone', name: 'Survey Drone', cost: 120, desc: 'auto-scans nearby worlds' },
];

// Twenty-four feats. Each is checked against the live state in world.js.
export const FEATS = [
  { id: 'first-scan', name: 'First Light', desc: 'Scan your first anomaly' },
  { id: 'first-world', name: 'World Complete', desc: 'Survey all 4 anomalies of one world' },
  { id: 'first-dock', name: 'Safe Harbour', desc: 'Dock at a depot' },
  { id: 'first-sling', name: 'Free Ride', desc: 'Slingshot past a world above 500 speed' },
  { id: 'anomalies-10', name: 'Ten Finds', desc: 'Log 10 anomalies' },
  { id: 'anomalies-25', name: 'Half the Sky', desc: 'Log 25 anomalies' },
  { id: 'anomalies-40', name: 'Nearly There', desc: 'Log 40 anomalies' },
  { id: 'worlds-6', name: 'Six Worlds', desc: 'Visit 6 different worlds' },
  { id: 'worlds-12', name: 'Every Shore', desc: 'Visit all 12 worlds' },
  { id: 'speed-700', name: 'Comet Run', desc: 'Reach 700 speed' },
  { id: 'flare-survive', name: 'Sunproof', desc: 'Ride out a solar flare' },
  { id: 'hull-20', name: 'Held Together', desc: 'Survive with hull under 20%' },
  { id: 'upgrade-1', name: 'First Refit', desc: 'Buy your first upgrade' },
  { id: 'upgrade-3', name: 'Well Equipped', desc: 'Own 3 upgrades' },
  { id: 'upgrade-9', name: 'Full Refit', desc: 'Own all 9 upgrades' },
  { id: 'credits-200', name: 'Rich Vein', desc: 'Hold 200 credits at once' },
  { id: 'resource-50', name: 'Full Holds', desc: 'Hold 50 of any one resource' },
  { id: 'belt-cross', name: 'Thread the Needle', desc: 'Cross the asteroid belt unharmed' },
  { id: 'star-close', name: 'Sun Diver', desc: 'Fly within 400 of Vesper' },
  { id: 'no-thrust', name: 'Silent Running', desc: 'Coast 20 seconds without thrust' },
  { id: 'scan-3', name: 'Triple Scan', desc: 'Scan 3 anomalies in one sol' },
  { id: 'docked-3', name: 'Regular', desc: 'Dock at all 3 depots' },
  { id: 'score-500', name: 'Five Hundred', desc: 'Reach 500 survey points' },
  { id: 'survey-done', name: 'Survey Complete', desc: 'Log all 48 anomalies' },
];

export const SCORE = { anomaly: 25, worldBonus: 100, feat: 15 };
export const CREDITS_PER_ANOMALY = 12;
export const RESOURCE_PER_ANOMALY = 6;
