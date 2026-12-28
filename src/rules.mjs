import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_RULES_PATH = path.resolve(__dirname, '..', 'world-rules.json');

export const DEFAULT_WORLD_RULES = {
  realmName: process.env.MINECRAFT_REALM_NAME || 'MyBedrockRealm',
  ownerGamertag: process.env.OWNER_GAMERTAG || 'Player1',
  strictBuildZoneOnly: true,
  neverBreakExistingStructures: true,
  minWildWoodBufferBlocks: 25,
  allowedBuilds: [
    'steve_base',
    'starter_shelter',
    'cozy_cabin',
    'blacksmith_workshop',
    'watchtower_keep',
    'storage_module',
    'enchanting_room',
    'nether_portal',
    'brictora_autofarm',
    'brictora_autofarm_tier2',
    'sugarcane_autofarm',
    'survival_outpost',
    'watch_post',
    'campfire_lounge',
    'mini_storage_barn',
    'animal_pen',
    'bridge_span',
    'beacon_monument',
  ],
  protectedZones: [],
  approvedBuildZones: [],
  storageChests: [],
  supplyChests: [],
  craftingTables: [],
  steveBase: null,
};

function pointInBox(pos, box) {
  return (
    pos.x >= box.min.x && pos.x <= box.max.x &&
    pos.y >= box.min.y && pos.y <= box.max.y &&
    pos.z >= box.min.z && pos.z <= box.max.z
  );
}

export class WorldRules {
  constructor(filePath = DEFAULT_RULES_PATH) {
    this.filePath = filePath;
    this.data = this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_WORLD_RULES,
          ...parsed,
          protectedZones: Array.isArray(parsed.protectedZones)
            ? parsed.protectedZones
            : DEFAULT_WORLD_RULES.protectedZones,
          approvedBuildZones: Array.isArray(parsed.approvedBuildZones)
            ? parsed.approvedBuildZones
            : [],
          storageChests: Array.isArray(parsed.storageChests)
            ? parsed.storageChests
            : [],
          supplyChests: Array.isArray(parsed.supplyChests)
            ? parsed.supplyChests
            : [],
          craftingTables: Array.isArray(parsed.craftingTables)
            ? parsed.craftingTables
            : [],
          steveBase: parsed.steveBase && typeof parsed.steveBase === 'object'
            ? parsed.steveBase
            : null,
        };
      }
    } catch (err) {
      console.error(`[world-rules] Failed to load ${this.filePath}, using defaults:`, err?.message || err);
    }
    const fresh = structuredClone(DEFAULT_WORLD_RULES);
    this.save(fresh);
    return fresh;
  }

  save(data = this.data) {
    this.data = data;
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2) + '\n', 'utf8');
    return this.data;
  }

  getSummary() {
    return this.data;
  }

  addProtectedZone({ name, center, radius = 25, minY = 0, maxY = 256, description = '' }) {
    const zone = {
      name: String(name || 'ProtectedArea'),
      description: description || `Protected area around (${Math.round(center.x)}, ${Math.round(center.y)}, ${Math.round(center.z)}) r=${radius}`,
      min: {
        x: Math.floor(center.x - radius),
        y: Math.floor(minY),
        z: Math.floor(center.z - radius),
      },
      max: {
        x: Math.ceil(center.x + radius),
        y: Math.ceil(maxY),
        z: Math.ceil(center.z + radius),
      },
    };
    this.data.protectedZones = this.data.protectedZones.filter(
      (z) => z.name.toLowerCase() !== zone.name.toLowerCase()
    );
    this.data.protectedZones.push(zone);
    this.save();
    return zone;
  }

  addBuildZone({ name, center, radius = 20, minY, maxY, description = '' }) {
    const cy = Math.floor(center.y);
    const zone = {
      name: String(name || 'OpenPlains'),
      description: description || `Approved empty plains build zone around (${Math.round(center.x)}, ${cy}, ${Math.round(center.z)}) r=${radius}`,
      min: {
        x: Math.floor(center.x - radius),
        y: minY != null ? Math.floor(minY) : cy - 4,
        z: Math.floor(center.z - radius),
      },
      max: {
        x: Math.ceil(center.x + radius),
        y: maxY != null ? Math.ceil(maxY) : cy + 25,
        z: Math.ceil(center.z + radius),
      },
    };

    // Refuse overlapping a protected zone
    const overlap = this.data.protectedZones.find((pz) =>
      zone.min.x <= pz.max.x && zone.max.x >= pz.min.x &&
      zone.min.z <= pz.max.z && zone.max.z >= pz.min.z
    );
    if (overlap) {
      throw new Error(
        `Build zone "${zone.name}" overlaps protected zone "${overlap.name}" (X:${overlap.min.x}..${overlap.max.x}, Z:${overlap.min.z}..${overlap.max.z}). Move further into open plains first!`
      );
    }

    this.data.approvedBuildZones = this.data.approvedBuildZones.filter(
      (z) => z.name.toLowerCase() !== zone.name.toLowerCase()
    );
    this.data.approvedBuildZones.push(zone);
    this.save();
    return zone;
  }

  checkProtected(pos, extraBuffer = 0) {
    for (const zone of this.data.protectedZones) {
      if (
        pos.x >= zone.min.x - extraBuffer && pos.x <= zone.max.x + extraBuffer &&
        pos.y >= zone.min.y - extraBuffer && pos.y <= zone.max.y + extraBuffer &&
        pos.z >= zone.min.z - extraBuffer && pos.z <= zone.max.z + extraBuffer
      ) {
        return zone;
      }
    }
    return null;
  }

  isSafeForWildWoodHarvest(pos) {
    const buffer = Number(this.data.minWildWoodBufferBlocks ?? 25);
    const tooClose = this.checkProtected(pos, buffer);
    return {
      safe: !tooClose,
      reason: tooClose
        ? `Too close to protected zone "${tooClose.name}" (must be at least ${buffer} blocks beyond "${tooClose.name}" so Steve never chops trees or wood near existing builds!)`
        : 'Safe wilderness distance from all protected structures',
    };
  }

  checkApprovedBuild(pos) {
    for (const zone of this.data.approvedBuildZones) {
      if (pointInBox(pos, zone)) return zone;
    }
    return null;
  }

  addStorageChest({ name = 'LootChest', x, y, z, dimension = 'overworld' }) {
    const chest = {
      name: String(name || 'LootChest'),
      x: Math.floor(x),
      y: Math.floor(y),
      z: Math.floor(z),
      dimension: String(dimension || 'overworld'),
    };
    if (!Array.isArray(this.data.storageChests)) this.data.storageChests = [];
    // Deduplicate by name OR exact same coordinates
    this.data.storageChests = this.data.storageChests.filter(
      (c) =>
        c.name.toLowerCase() !== chest.name.toLowerCase() &&
        !(c.x === chest.x && c.y === chest.y && c.z === chest.z)
    );
    this.data.storageChests.push(chest);
    this.save();
    return chest;
  }

  getNearestChest(pos, maxDistance = 64) {
    const list = Array.isArray(this.data.storageChests) ? this.data.storageChests : [];
    if (!list.length || !pos) return null;
    let best = null;
    let bestDist = Infinity;
    for (const c of list) {
      const d = Math.hypot((pos.x ?? 0) - c.x, (pos.y ?? 0) - c.y, (pos.z ?? 0) - c.z);
      if (d <= maxDistance && d < bestDist) {
        bestDist = d;
        best = { ...c, distance: Number(d.toFixed(1)) };
      }
    }
    return best;
  }

  /**
   * Register a Supply Chest (e.g. inside Homebase!) that Steve is allowed to open and
   * withdraw building materials, wood, tools, and food from (without breaking any blocks!).
   */
  addSupplyChest({ name = 'HomeSupplyChest', x, y, z, dimension = 'overworld' }) {
    const chest = {
      name: String(name || 'HomeSupplyChest'),
      x: Math.floor(x),
      y: Math.floor(y),
      z: Math.floor(z),
      dimension: String(dimension || 'overworld'),
    };
    if (!Array.isArray(this.data.supplyChests)) this.data.supplyChests = [];
    this.data.supplyChests = this.data.supplyChests.filter(
      (c) =>
        c.name.toLowerCase() !== chest.name.toLowerCase() &&
        !(c.x === chest.x && c.y === chest.y && c.z === chest.z)
    );
    this.data.supplyChests.push(chest);
    this.save();
    return chest;
  }

  getNearestSupplyChest(pos, maxDistance = 260, { includeStorageFallback = true } = {}) {
    const supplies = Array.isArray(this.data.supplyChests) ? this.data.supplyChests : [];
    const fallback = includeStorageFallback && !supplies.length && Array.isArray(this.data.storageChests)
      ? this.data.storageChests
      : [];
    const list = supplies.length ? supplies : fallback;
    if (!list.length || !pos) return null;
    let best = null;
    let bestDist = Infinity;
    for (const c of list) {
      const d = Math.hypot((pos.x ?? 0) - c.x, (pos.y ?? 0) - c.y, (pos.z ?? 0) - c.z);
      if (d <= maxDistance && d < bestDist) {
        bestDist = d;
        best = { ...c, distance: Number(d.toFixed(1)) };
      }
    }
    return best;
  }

  addCraftingTable({ name = 'CraftingTable', x, y, z, dimension = 'overworld' }) {
    const table = {
      name: String(name || 'CraftingTable'),
      x: Math.floor(x),
      y: Math.floor(y),
      z: Math.floor(z),
      dimension: String(dimension || 'overworld'),
    };
    if (!Array.isArray(this.data.craftingTables)) this.data.craftingTables = [];
    this.data.craftingTables = this.data.craftingTables.filter(
      (t) => !(t.x === table.x && t.y === table.y && t.z === table.z)
    );
    this.data.craftingTables.push(table);
    this.save();
    return table;
  }

  getNearestCraftingTable(pos, maxDistance = 20) {
    const list = Array.isArray(this.data.craftingTables) ? this.data.craftingTables : [];
    if (!list.length || !pos) return null;
    let best = null;
    let bestDist = Infinity;
    for (const t of list) {
      const d = Math.hypot((pos.x ?? 0) - t.x, (pos.y ?? 0) - t.y, (pos.z ?? 0) - t.z);
      if (d <= maxDistance && d < bestDist) {
        bestDist = d;
        best = { ...t, distance: Number(d.toFixed(1)) };
      }
    }
    return best;
  }

  getSteveBase() {
    return this.data.steveBase || null;
  }

  setSteveBase(baseObj) {
    this.data.steveBase = baseObj ? { ...baseObj } : null;
    this.save();
    return this.data.steveBase;
  }

  /**
   * Hard safety check invoked before EVERY place_block or dig_block call.
   * Throws an error if forbidden so neither MCP nor the AI brain can grief Homebase.
   */
  assertCanModifyBlock(pos, action = 'place') {
    const p = { x: Math.floor(pos.x), y: Math.floor(pos.y), z: Math.floor(pos.z) };
    const protectedHit = this.checkProtected(p);
    if (protectedHit) {
      throw new Error(
        `BLOCKED BY SAFETY RULE: Cannot ${action} block at (${p.x}, ${p.y}, ${p.z}) — inside protected zone "${protectedHit.name}"! Steve never modifies existing Realm structures.`
      );
    }
    if (action === 'dig') {
      const wildCheck = this.isSafeForWildWoodHarvest(p);
      if (!wildCheck.safe) {
        throw new Error(`BLOCKED BY SAFETY RULE: ${wildCheck.reason}`);
      }
    }
    if (this.data.strictBuildZoneOnly && action === 'place') {
      const approved = this.checkApprovedBuild(p);
      if (!approved) {
        const list = this.data.approvedBuildZones.length
          ? this.data.approvedBuildZones.map((z) => `${z.name} (X:${z.min.x}..${z.max.x}, Z:${z.min.z}..${z.max.z})`).join('; ')
          : 'none set yet';
        throw new Error(
          `BLOCKED BY SAFETY RULE: Cannot place block at (${p.x}, ${p.y}, ${p.z}) — outside approved empty-plains build zones (${list}). Walk Steve to open plains and type "!buildzone OpenPlains 20" in chat first!`
        );
      }
    }
    return { allowed: true, position: p };
  }
}
