import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { DEFAULT_SKIN_PATH, loadBedrockSkinData } from './skin.mjs';

const require = createRequire(import.meta.url);
const bedrock = require('bedrock-protocol');
const { Authflow, Titles } = require('prismarine-auth');
const { RealmAPI } = require('prismarine-realms');
const { CURRENT_VERSION } = require('bedrock-protocol/src/options');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_PROFILES_FOLDER = path.resolve(__dirname, '..', 'auth-cache');

const FACE_MAP = {
  down: 0,
  up: 1,
  north: 2,
  south: 3,
  west: 4,
  east: 5,
};

const FACE_VECTORS = {
  0: { x: 0, y: -1, z: 0 },
  1: { x: 0, y: 1, z: 0 },
  2: { x: 0, y: 0, z: -1 },
  3: { x: 0, y: 0, z: 1 },
  4: { x: -1, y: 0, z: 0 },
  5: { x: 1, y: 0, z: 0 },
};

const EMPTY_ITEM = {
  network_id: 0,
  count: 0,
  metadata: 0,
  has_stack_id: false,
  block_runtime_id: 0,
  extra: { has_nbt: false, can_place_on: [], can_destroy: [] },
};

const EDIBLE_FOOD_REGEX = /:(cooked_beef|beef|cooked_porkchop|porkchop|cooked_chicken|chicken|cooked_mutton|mutton|cooked_rabbit|rabbit|cooked_cod|cod|cooked_salmon|salmon|bread|apple|golden_apple|enchanted_golden_apple|golden_carrot|carrot|baked_potato|potato|pumpkin_pie|cookie|melon_slice|sweet_berries|glow_berries|beetroot|beetroot_soup|mushroom_stew|rabbit_stew|suspicious_stew|dried_kelp|honey_bottle|rotten_flesh|spider_eye|tropical_fish|chorus_fruit)$/;
const PRO_BUILDING_BLOCK_REGEX = /:(stone_bricks|mossy_stone_bricks|cracked_stone_bricks|cobblestone|stone|andesite|diorite|granite|deepslate|cobbled_deepslate|polished_deepslate|deepslate_bricks|oak_planks|spruce_planks|birch_planks|jungle_planks|acacia_planks|dark_oak_planks|mangrove_planks|cherry_planks|planks|oak_log|spruce_log|birch_log|dark_oak_log|stripped_spruce_log|stripped_oak_log|log|log2|bricks|sandstone|oak_fence|spruce_fence)$/;
const BUILDING_BLOCK_REGEX = /:(cobblestone|stone_bricks|mossy_stone_bricks|cracked_stone_bricks|stone|andesite|diorite|granite|deepslate|cobbled_deepslate|polished_deepslate|deepslate_bricks|oak_planks|spruce_planks|birch_planks|jungle_planks|acacia_planks|dark_oak_planks|mangrove_planks|cherry_planks|planks|oak_log|spruce_log|birch_log|dark_oak_log|stripped_spruce_log|stripped_oak_log|log|log2|bricks|sandstone|dirt|grass_block|glass|oak_fence|spruce_fence|torch|lantern)$/;
const FURNITURE_STATION_REGEX = /:(crafting_table|furnace|blast_furnace|smoker|chest|barrel|bed|torch|lantern|glass|glass_pane|wooden_door|spruce_door|oak_door)$/;
const SUPPLY_RESOURCE_REGEX = /:(cobblestone|stone_bricks|stone|cobbled_deepslate|oak_planks|spruce_planks|birch_planks|dark_oak_planks|planks|oak_log|spruce_log|birch_log|dark_oak_log|log|log2|dirt|glass|glass_pane|torch|lantern|chest|barrel|crafting_table|furnace|wooden_door|spruce_door|oak_door|bed|cooked_beef|cooked_porkchop|cooked_chicken|bread|apple|baked_potato|golden_carrot|iron_pickaxe|diamond_pickaxe|stone_pickaxe|iron_axe|diamond_axe|stone_axe|iron_sword|diamond_sword)$/;

export function sanitizeMinecraftAscii(text) {
  return String(text || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    // Strip ALL non-ASCII (emojis, variation selectors, fancy symbols) so Bedrock stays in classic Mojangles font!
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function toNumber(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeAngle(deg) {
  let a = deg % 360;
  if (a > 180) a -= 360;
  if (a < -180) a += 360;
  return a;
}

function dist3(a, b) {
  return Math.hypot((a.x ?? 0) - (b.x ?? 0), (a.y ?? 0) - (b.y ?? 0), (a.z ?? 0) - (b.z ?? 0));
}

export class BedrockRealmBot {
  constructor(options = {}) {
    this.configuredUsername = options.username || process.env.MINECRAFT_USERNAME || 'BedrockAIBot';
    this.profilesFolder = options.profilesFolder || process.env.MINECRAFT_AUTH_CACHE || DEFAULT_PROFILES_FOLDER;
    this.skinPath = options.skinPath || process.env.MINECRAFT_SKIN_PATH || DEFAULT_SKIN_PATH;
    this.log = options.onLog || ((msg) => console.error(`[bedrock-mcp] ${msg}`));
    this.rules = options.rules || null;
    this.onChat = options.onChat || null;
    this.onHealthChange = options.onHealthChange || null;
    this.onRespawn = options.onRespawn || null;

    this.client = null;
    this.state = 'disconnected'; // disconnected | connecting | spawned
    this.lastError = null;
    this.lastMsaPrompt = null;
    this.connectedTarget = null;

    this.profile = null;
    this.runtimeEntityId = 0n;
    this.uniqueEntityId = 0n;
    this.gamemode = 'unknown';
    this.worldGamemode = 'unknown';
    this.dimension = 'overworld';

    this.position = { x: 0, y: 64, z: 0 };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.rotation = { pitch: 0, yaw: 0 };
    this.onGround = true;
    this.tick = 0n;
    this.tickAnchor = 0n;
    this.tickAnchorMs = Date.now();
    this.loadingAckSent = false;
    this.pendingTeleportAck = false;
    this.health = null;
    this.hunger = null;
    this.isDead = false;
    this.lastRespawnPosition = null;
    this.lastRespawnAttemptAt = 0;

    // Item registry, recipe index, block runtime cache & inventory tracking
    this.itemIdToName = new Map();
    this.recipesByOutput = new Map(); // output item name -> [{ networkId, type, width, height, inputs, outputCount, block }]
    this.craftDisabledUntil = 0; // circuit breaker so a rejected craft packet NEVER causes a disconnect loop
    this.knownBlockRuntimeIds = new Map(); // "x,y,z" -> block_runtime_id (from update_block)
    this.inventorySlots = new Array(36).fill(null); // 0..8 hotbar, 9..35 main inventory
    this.armorSlots = new Array(4).fill(null); // 0=helmet, 1=chestplate, 2=leggings, 3=boots
    this.offhandSlot = null;
    this.selectedHotbarSlot = 0;

    // Active movement / control state driven by 20Hz player_auth_input loop
    this.tickTimer = null;
    this.pendingTickActions = []; // one-shot block_action / transaction payloads for next player_auth_input tick
    this.moveControl = {
      forward: 0,
      strafe: 0,
      sprint: false,
      jumpQueued: false,
      sneaking: false,
      prevSneaking: false,
      prevSprinting: false,
      moveUntilMs: 0,
      walkTarget: null,
      followPlayer: null, // { name, stopRadius, sprint, lastPos, stuckTicks }
    };

    // Tracked world info
    this.playersByUuid = new Map();
    this.playersByRuntimeId = new Map();
    this.entitiesByRuntimeId = new Map(); // mobs & dropped items
    // Pending command, consume, container & stack-request resolvers
    this.chatLog = [];
    this.commandOutputs = [];
    this.pendingCommandResolvers = [];
    this.pendingConsumeResolvers = [];
    this.knownCakePositions = new Map(); // "x,y,z" -> { x, y, z, runtimeId }
    this.nextStackRequestId = -1;
    this.openContainer = null; // { window_id, window_type, coordinates, container_id, slots: [] }
    this.pendingContainerOpenResolvers = [];
    this.pendingContainerContentResolvers = [];
    this.pendingStackResponseResolvers = new Map(); // requestId -> resolve
  }

  createAuthflow() {
    return new Authflow(
      this.configuredUsername,
      this.profilesFolder,
      {
        authTitle: Titles.MinecraftNintendoSwitch,
        deviceType: 'Nintendo',
        flow: 'live',
      },
      (codeData) => {
        this.lastMsaPrompt = {
          verification_uri: codeData.verification_uri,
          user_code: codeData.user_code,
          message: codeData.message,
          timestamp: new Date().toISOString(),
        };
        this.log(
          `Microsoft login required! Open ${codeData.verification_uri} and enter code ${codeData.user_code}`
        );
      }
    );
  }

  resolveItemName(networkId) {
    if (!networkId) return 'minecraft:air';
    return this.itemIdToName.get(Number(networkId)) || `item#${networkId}`;
  }

  formatItem(raw) {
    if (!raw || !raw.network_id || !raw.count) return null;
    return {
      name: this.resolveItemName(raw.network_id),
      networkId: raw.network_id,
      count: raw.count,
      metadata: raw.metadata ?? 0,
      blockRuntimeId: raw.block_runtime_id ?? 0,
    };
  }

  async listRealms(inviteCode) {
    const authflow = this.createAuthflow();
    const version = CURRENT_VERSION.startsWith('1.') ? CURRENT_VERSION : `1.${CURRENT_VERSION}`;
    const api = RealmAPI.from(authflow, 'bedrock', { minecraftVersion: version });
    let accepted = null;
    if (inviteCode) {
      accepted = await api.getRealmFromInvite(inviteCode);
    }
    const realms = await api.getRealms();
    return {
      accepted: accepted
        ? { id: accepted.id, name: accepted.name, state: accepted.state, expired: accepted.expired }
        : null,
      realms: realms.map((r) => ({
        id: r.id,
        name: r.name,
        motd: r.motd || '',
        state: r.state,
        expired: Boolean(r.expired),
        owner: r.owner || '',
        maxPlayers: r.maxPlayers,
      })),
    };
  }

  async connect(params = {}) {
    if (this.client) {
      await this.disconnect();
    }

    this.state = 'connecting';
    this.lastError = null;
    this.lastMsaPrompt = null;
    this.playersByUuid.clear();
    this.playersByRuntimeId.clear();
    this.entitiesByRuntimeId.clear();
    this.inventorySlots = new Array(36).fill(null);
    this.pendingTickActions = [];

    let skinData = undefined;
    try {
      skinData = loadBedrockSkinData(this.skinPath);
      this.log(`Loaded custom Bedrock skin (${skinData.SkinId}, ${skinData.SkinImageWidth}x${skinData.SkinImageHeight})`);
    } catch (err) {
      this.log(`Custom skin load skipped (${err?.message || err}), using default skin`);
    }

    const clientOptions = {
      username: this.configuredUsername,
      profilesFolder: this.profilesFolder,
      raknetBackend: 'jsp-raknet',
      nethernet: { webrtcBackend: 'werift' },
      skinData,
      conLog: (msg) => this.log(String(msg)),
      onMsaCode: (codeData) => {
        this.lastMsaPrompt = {
          verification_uri: codeData.verification_uri,
          user_code: codeData.user_code,
          message: codeData.message,
          timestamp: new Date().toISOString(),
        };
        this.log(
          `Microsoft login required! Open ${codeData.verification_uri} and enter code ${codeData.user_code}`
        );
      },
    };

    if (params.host) {
      clientOptions.host = params.host;
      clientOptions.port = params.port || 19132;
      clientOptions.offline = Boolean(params.offline);
      this.connectedTarget = `${clientOptions.host}:${clientOptions.port}`;
    } else {
      const realmsOpt = {};
      if (params.realmId) {
        realmsOpt.realmId = String(params.realmId);
        this.connectedTarget = `Realm ID ${params.realmId}`;
      } else if (params.realmInvite) {
        realmsOpt.realmInvite = params.realmInvite;
        this.connectedTarget = `Realm Invite ${params.realmInvite}`;
      } else if (params.realmName) {
        const needle = params.realmName.toLowerCase();
        realmsOpt.pickRealm = (realms) => {
          const match = realms.find((r) => r.name?.toLowerCase().includes(needle));
          if (!match) {
            throw new Error(
              `No Realm matched "${params.realmName}". Available: ${realms.map((r) => `${r.name} (${r.id})`).join(', ')}`
            );
          }
          this.connectedTarget = `Realm "${match.name}" (${match.id})`;
          return match;
        };
      } else {
        realmsOpt.pickRealm = (realms) => {
          const active = realms.find((r) => !r.expired && r.state === 'OPEN') || realms[0];
          if (!active) throw new Error('No Bedrock Realms available for this account.');
          this.connectedTarget = `Realm "${active.name}" (${active.id})`;
          return active;
        };
      }
      clientOptions.realms = realmsOpt;
    }

    if (params.version) {
      clientOptions.version = params.version;
    }

    const timeoutMs = params.timeoutMs || 45000;

    return new Promise((resolve, reject) => {
      let settled = false;
      const done = (fn, val) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        fn(val);
      };

      const timer = setTimeout(() => {
        const extra = this.lastMsaPrompt
          ? ` (Waiting for Microsoft sign-in at ${this.lastMsaPrompt.verification_uri} with code ${this.lastMsaPrompt.user_code})`
          : '';
        done(reject, new Error(`Timed out after ${timeoutMs}ms waiting to spawn${extra}`));
      }, timeoutMs);

      const client = bedrock.createClient(clientOptions);
      this.client = client;

      client.on('session', (profile) => {
        this.profile = profile;
        this.log(`Authenticated as ${profile.name} (XUID: ${profile.xuid})`);
      });

      client.on('item_registry', (packet) => {
        const states = packet.itemstates || [];
        for (const s of states) {
          if (s && s.runtime_id != null && s.name) {
            this.itemIdToName.set(Number(s.runtime_id), String(s.name));
          }
        }
      });

      client.on('crafting_data', (packet) => {
        const indexList = (list, kind) => {
          for (const r of list || []) {
            if (!r || !Array.isArray(r.output) || !r.output.length) continue;
            const outName = this.resolveItemName(r.output[0]?.network_id);
            if (!outName || outName === 'minecraft:air') continue;
            if (!this.recipesByOutput.has(outName)) this.recipesByOutput.set(outName, []);
            const inputs = (r.input || []).filter((ing) => ing && ing.type === 'valid' && ing.descriptor_type !== 'empty' && (ing.count ?? 1) > 0);
            const width = kind === 'shaped' ? Number(r.width || 3) : Math.min(3, inputs.length);
            const height = kind === 'shaped' ? Number(r.height || 3) : 1;
            const fits2x2 = kind === 'shaped' ? width <= 2 && height <= 2 : inputs.length <= 4;
            this.recipesByOutput.get(outName).push({
              networkId: Number(r.network_id),
              recipeId: r.recipe_id || '',
              kind,
              block: r.block || 'crafting_table',
              width,
              height,
              fits2x2,
              inputs,
              outputCount: Number(r.output[0]?.count ?? 1),
            });
          }
        };
        indexList(packet.shaped_recipes, 'shaped');
        indexList(packet.shapeless_recipes, 'shapeless');
        // Legacy fallback if older protocol sends packet.recipes
        if (Array.isArray(packet.recipes)) {
          for (const entry of packet.recipes) {
            if (entry?.recipe) indexList([entry.recipe], entry.type || 'shaped');
          }
        }
        this.log(`Indexed ${this.recipesByOutput.size} unique craftable Bedrock recipes from Realm`);
      });

      client.on('start_game', (packet) => {
        this.runtimeEntityId = BigInt(packet.runtime_entity_id ?? 0);
        this.uniqueEntityId = BigInt(packet.entity_id ?? 0);
        this.gamemode = String(packet.player_gamemode ?? 'unknown');
        this.worldGamemode = String(packet.world_gamemode ?? 'unknown');
        this.dimension = String(packet.dimension ?? 'overworld');
        if (packet.itemstates) {
          for (const s of packet.itemstates) {
            if (s && s.runtime_id != null && s.name) {
              this.itemIdToName.set(Number(s.runtime_id), String(s.name));
            }
          }
        }
        if (packet.player_position) {
          this.position = {
            x: toNumber(packet.player_position.x),
            y: toNumber(packet.player_position.y),
            z: toNumber(packet.player_position.z),
          };
        }
        if (packet.rotation) {
          this.rotation = {
            pitch: toNumber(packet.rotation.x),
            yaw: toNumber(packet.rotation.z),
          };
        }
        if (packet.current_tick != null) {
          this.tick = BigInt(packet.current_tick);
          this.tickAnchor = this.tick;
          this.tickAnchorMs = Date.now();
        }
        this.loadingAckSent = false;
      });

      client.on('respawn', (packet) => {
        const py = packet.position ? toNumber(packet.position.y) : 99999;
        const validPos = packet.position && py < 32000 && py > -200;
        if (validPos) {
          this.lastRespawnPosition = {
            x: toNumber(packet.position.x),
            y: py,
            z: toNumber(packet.position.z),
          };
          this.position = { ...this.lastRespawnPosition };
        }
        this.log(`Received respawn packet (state=${packet.state}, pos=${validPos ? `${this.position.x.toFixed(1)},${this.position.y.toFixed(1)},${this.position.z.toFixed(1)}` : 'searching'})`);

        if (packet.state === 0 && this.state === 'spawned') {
          this.isDead = true;
          this.cancelWalkTarget();
          this.moveControl.followPlayer = null;
        } else if (packet.state === 1 && packet.position) {
          if (this.state !== 'spawned') {
            // Initial world join handshake
            client.queue('respawn', {
              position: packet.position,
              state: 2,
              runtime_entity_id: this.runtimeEntityId,
            });
          } else {
            // In-game death respawn! Wait briefly then press Respawn automatically!
            this.isDead = true;
            this.cancelWalkTarget();
            this.moveControl.followPlayer = null;
            setTimeout(() => {
              if (this.client === client && (this.isDead || (this.health != null && this.health <= 0))) {
                this.respawn();
              }
            }, 1000);
          }
        }
      });

      const sendLoadingScreenAck = () => {
        if (this.loadingAckSent) return;
        this.loadingAckSent = true;
        try {
          client.queue('serverbound_loading_screen', { type: 1 });
          client.queue('serverbound_loading_screen', { type: 2 });
          this.log('Sent serverbound_loading_screen (1, 2) so Realm simulates player');
        } catch (err) {
          this.log(`serverbound_loading_screen error: ${err?.message || err}`);
        }
      };

      client.on('play_status', (packet) => {
        if (packet.status === 'player_spawn') {
          sendLoadingScreenAck();
        }
      });

      const isPlayerInventoryWindow = (packet) => {
        const wid = packet.window_id;
        const cid = packet.container?.container_id;
        return (
          wid === 'inventory' ||
          wid === 0 ||
          wid === 'hotbar' ||
          wid === 122 ||
          cid === 'inventory' ||
          cid === 'hotbar' ||
          cid === 'hotbar_and_inventory' ||
          cid === 'combined_hotbar_and_inventory'
        );
      };

      client.on('inventory_content', (packet) => {
        const wid = packet.window_id;
        const cid = packet.container?.container_id;
        if (isPlayerInventoryWindow(packet)) {
          const items = packet.input || [];
          this.inventorySlots = new Array(Math.max(36, items.length)).fill(null);
          for (let i = 0; i < items.length; i++) {
            this.inventorySlots[i] = items[i]?.network_id ? items[i] : null;
          }
        } else if (wid === 'armor' || wid === 120 || cid === 'armor') {
          const items = packet.input || [];
          for (let i = 0; i < 4; i++) {
            this.armorSlots[i] = items[i]?.network_id ? items[i] : null;
          }
        } else if (wid === 'offhand' || wid === 119 || cid === 'offhand') {
          const items = packet.input || [];
          this.offhandSlot = items[0]?.network_id ? items[0] : null;
        } else if (this.openContainer && String(wid) === String(this.openContainer.window_id)) {
          const items = packet.input || [];
          const incomingCid = packet.container?.container_id;
          // Bedrock sends default 0 ('anvil_input') in inventory_content for regular chests — preserve 'container'!
          if (incomingCid && incomingCid !== 'anvil_input') {
            this.openContainer.container_id = incomingCid;
          } else if (!this.openContainer.container_id || this.openContainer.container_id === 'anvil_input') {
            this.openContainer.container_id = 'container';
          }
          this.openContainer.slots = items.map((it) => (it?.network_id ? it : null));
          while (this.pendingContainerContentResolvers.length) {
            const resolve = this.pendingContainerContentResolvers.shift();
            resolve(this.openContainer);
          }
        }
      });

      client.on('inventory_slot', (packet) => {
        const wid = packet.window_id;
        const cid = packet.container?.container_id;
        if (isPlayerInventoryWindow(packet)) {
          const slot = Number(packet.slot);
          if (slot >= 0 && slot < 64) {
            this.inventorySlots[slot] = packet.item?.network_id ? packet.item : null;
          }
        } else if (wid === 'armor' || wid === 120 || cid === 'armor') {
          const slot = Number(packet.slot);
          if (slot >= 0 && slot < 4) {
            this.armorSlots[slot] = packet.item?.network_id ? packet.item : null;
          }
        } else if (wid === 'offhand' || wid === 119 || cid === 'offhand') {
          this.offhandSlot = packet.item?.network_id ? packet.item : null;
        } else if (this.openContainer && String(wid) === String(this.openContainer.window_id)) {
          const slot = Number(packet.slot);
          if (slot >= 0 && slot < 128) {
            this.openContainer.slots[slot] = packet.item?.network_id ? packet.item : null;
          }
        }
      });

      client.on('container_open', (packet) => {
        this.openContainer = {
          window_id: packet.window_id,
          window_type: packet.window_type,
          coordinates: packet.coordinates,
          container_id: packet.window_type === 'container' ? 'container' : String(packet.window_type || 'container'),
          slots: null,
        };
        while (this.pendingContainerOpenResolvers.length) {
          const resolve = this.pendingContainerOpenResolvers.shift();
          resolve(this.openContainer);
        }
      });

      client.on('container_close', (packet) => {
        if (this.openContainer && String(packet.window_id) === String(this.openContainer.window_id)) {
          this.openContainer = null;
        }
      });

      client.on('item_stack_response', (packet) => {
        for (const resp of packet.responses || []) {
          const rid = Number(resp.request_id);
          const resolver = this.pendingStackResponseResolvers.get(rid);
          if (resolver) {
            this.pendingStackResponseResolvers.delete(rid);
            resolver(resp);
          }
        }
      });

      client.on('update_block', (packet) => {
        if (packet.position && packet.block_runtime_id != null) {
          const key = `${packet.position.x},${packet.position.y},${packet.position.z}`;
          this.knownBlockRuntimeIds.set(key, Number(packet.block_runtime_id));
          if (this.knownBlockRuntimeIds.size > 4000) {
            const firstKey = this.knownBlockRuntimeIds.keys().next().value;
            this.knownBlockRuntimeIds.delete(firstKey);
          }
        }
      });

      client.on('completed_using_item', (packet) => {
        while (this.pendingConsumeResolvers.length) {
          const resolve = this.pendingConsumeResolvers.shift();
          resolve(packet);
        }
      });

      client.on('player_hotbar', (packet) => {
        if (packet.selected_slot != null) {
          this.selectedHotbarSlot = Number(packet.selected_slot);
        }
      });

      client.on('update_attributes', (packet) => {
        if (String(packet.runtime_entity_id) !== String(this.runtimeEntityId)) return;
        for (const attr of packet.attributes || []) {
          if (attr.name === 'minecraft:health') {
            const prev = this.health;
            this.health = Number(attr.current);
            if (this.health <= 0) {
              const wasAlive = !this.isDead;
              this.isDead = true;
              this.cancelWalkTarget();
              this.moveControl.followPlayer = null;
              if (wasAlive) {
                this.log(`Steve died (hp=${this.health})! Scheduling auto-respawn...`);
                setTimeout(() => {
                  if (this.client === client && (this.isDead || (this.health != null && this.health <= 0))) {
                    this.respawn();
                  }
                }, 1200);
              }
            } else if (this.isDead && this.health > 0) {
              this.isDead = false;
              this.log(`Respawned back to life with ${this.health} HP at (${this.position.x.toFixed(1)}, ${this.position.y.toFixed(1)}, ${this.position.z.toFixed(1)})!`);
              if (this.onRespawn) {
                Promise.resolve(this.onRespawn({ position: { ...this.position }, health: this.health })).catch(() => {});
              }
            } else if (prev != null && this.health < prev && this.onHealthChange) {
              Promise.resolve(this.onHealthChange(prev, this.health)).catch(() => {});
            }
          }
          if (attr.name === 'minecraft:player.hunger') this.hunger = Number(attr.current);
        }
      });

      client.on('spawn', () => {
        sendLoadingScreenAck();
        this.state = 'spawned';
        this.log(
          `Spawned in ${this.connectedTarget} at (${this.position.x.toFixed(1)}, ${this.position.y.toFixed(1)}, ${this.position.z.toFixed(1)})`
        );
        this.startTickLoop();
        done(resolve, this.getStatus());
      });

      client.on('text', (packet) => {
        const entry = {
          time: new Date().toISOString(),
          type: packet.type || 'chat',
          sender: packet.source_name || 'system',
          message: packet.message || '',
        };
        if (entry.message) {
          this.chatLog.push(entry);
          if (this.chatLog.length > 100) this.chatLog.shift();
          if (this.onChat && (entry.type === 'chat' || entry.type === 'whisper')) {
            Promise.resolve(this.onChat(entry)).catch((err) =>
              this.log(`onChat handler error: ${err?.message || err}`)
            );
          }
        }
      });

      client.on('command_output', (packet) => {
        const lines = (packet.output || []).map(
          (o) =>
            o.raw_message ||
            (o.parameters?.length ? `${o.message_id} (${o.parameters.join(', ')})` : o.message_id)
        );
        const result = {
          time: new Date().toISOString(),
          successCount: packet.success_count ?? 0,
          outputType: packet.output_type,
          lines,
        };
        this.commandOutputs.push(result);
        if (this.commandOutputs.length > 30) this.commandOutputs.shift();
        const resolver = this.pendingCommandResolvers.shift();
        if (resolver) resolver(result);
      });

      client.on('player_list', (packet) => {
        const records = packet.records?.records || [];
        if (packet.records?.type === 'add') {
          for (const rec of records) {
            const existing = this.playersByUuid.get(rec.uuid) || {};
            this.playersByUuid.set(rec.uuid, {
              ...existing,
              uuid: rec.uuid,
              username: rec.username,
              xuid: rec.xbox_user_id,
              entityId: rec.entity_unique_id ? String(rec.entity_unique_id) : existing.entityId,
            });
          }
        } else if (packet.records?.type === 'remove') {
          for (const rec of records) {
            this.playersByUuid.delete(rec.uuid);
          }
        }
      });

      client.on('add_player', (packet) => {
        const rid = String(packet.runtime_id);
        const player = {
          uuid: packet.uuid,
          username: packet.username,
          runtimeId: rid,
          entityId: packet.unique_id != null ? String(packet.unique_id) : undefined,
          position: packet.position
            ? { x: toNumber(packet.position.x), y: toNumber(packet.position.y), z: toNumber(packet.position.z) }
            : null,
          pitch: toNumber(packet.pitch),
          yaw: toNumber(packet.yaw),
        };
        this.playersByRuntimeId.set(rid, player);
        if (packet.uuid) {
          const existing = this.playersByUuid.get(packet.uuid) || {};
          this.playersByUuid.set(packet.uuid, { ...existing, ...player });
        }
      });

      client.on('add_entity', (packet) => {
        const rid = String(packet.runtime_id);
        this.entitiesByRuntimeId.set(rid, {
          kind: 'entity',
          runtimeId: rid,
          uniqueId: String(packet.unique_id),
          type: String(packet.entity_type || 'unknown'),
          position: packet.position
            ? { x: toNumber(packet.position.x), y: toNumber(packet.position.y), z: toNumber(packet.position.z) }
            : { x: 0, y: 0, z: 0 },
        });
      });

      client.on('add_item_entity', (packet) => {
        const rid = String(packet.runtime_entity_id);
        const formatted = this.formatItem(packet.item);
        this.entitiesByRuntimeId.set(rid, {
          kind: 'item',
          runtimeId: rid,
          uniqueId: String(packet.entity_id_self),
          type: formatted ? formatted.name : 'minecraft:item',
          count: formatted?.count ?? 1,
          position: packet.position
            ? { x: toNumber(packet.position.x), y: toNumber(packet.position.y), z: toNumber(packet.position.z) }
            : { x: 0, y: 0, z: 0 },
        });
      });

      client.on('move_entity_absolute', (packet) => {
        const ent = this.entitiesByRuntimeId.get(String(packet.runtime_entity_id));
        if (ent && packet.position) {
          ent.position = {
            x: toNumber(packet.position.x),
            y: toNumber(packet.position.y),
            z: toNumber(packet.position.z),
          };
        }
      });

      client.on('move_entity_delta', (packet) => {
        const ent = this.entitiesByRuntimeId.get(String(packet.runtime_entity_id));
        if (ent) {
          if (packet.x != null) ent.position.x = toNumber(packet.x);
          if (packet.y != null) ent.position.y = toNumber(packet.y);
          if (packet.z != null) ent.position.z = toNumber(packet.z);
        }
      });

      client.on('remove_entity', (packet) => {
        const uid = String(packet.entity_id_self);
        for (const [rid, p] of this.playersByRuntimeId.entries()) {
          if (p.entityId === uid) this.playersByRuntimeId.delete(rid);
        }
        for (const [rid, e] of this.entitiesByRuntimeId.entries()) {
          if (e.uniqueId === uid || rid === uid) this.entitiesByRuntimeId.delete(rid);
        }
      });

      client.on('move_player', (packet) => {
        const rid = String(packet.runtime_id);
        if (rid === String(this.runtimeEntityId)) {
          if (packet.position) {
            this.position = {
              x: toNumber(packet.position.x),
              y: toNumber(packet.position.y),
              z: toNumber(packet.position.z),
            };
          }
          if (packet.pitch != null) this.rotation.pitch = toNumber(packet.pitch);
          if (packet.yaw != null) this.rotation.yaw = toNumber(packet.yaw);
          if (packet.on_ground != null) this.onGround = Boolean(packet.on_ground);
          if (packet.mode === 'teleport') this.pendingTeleportAck = true;
        } else {
          const other = this.playersByRuntimeId.get(rid);
          if (other && packet.position) {
            other.position = {
              x: toNumber(packet.position.x),
              y: toNumber(packet.position.y),
              z: toNumber(packet.position.z),
            };
            other.pitch = toNumber(packet.pitch);
            other.yaw = toNumber(packet.yaw);
            if (other.uuid && this.playersByUuid.has(other.uuid)) {
              this.playersByUuid.get(other.uuid).position = other.position;
            }
          }
        }
      });

      client.on('correct_player_move_prediction', (packet) => {
        if (packet.position) {
          this.position = {
            x: toNumber(packet.position.x),
            y: toNumber(packet.position.y),
            z: toNumber(packet.position.z),
          };
        }
        if (packet.delta) {
          this.velocity = {
            x: toNumber(packet.delta.x),
            y: toNumber(packet.delta.y),
            z: toNumber(packet.delta.z),
          };
        }
        if (packet.on_ground != null) {
          this.onGround = Boolean(packet.on_ground);
        }
        if (packet.tick != null) {
          this.tickAnchor = BigInt(packet.tick);
          this.tickAnchorMs = Date.now();
          if (this.tickAnchor > this.tick) this.tick = this.tickAnchor;
        }
      });

      client.on('kick', (packet) => {
        const reason = packet?.message || JSON.stringify(packet);
        this.lastError = `Kicked: ${reason}`;
        this.log(this.lastError);
        this.cleanupAfterClose();
        done(reject, new Error(this.lastError));
      });

      client.on('error', (err) => {
        const msg = err?.message || String(err);
        this.lastError = msg;
        this.log(`Client error: ${msg}`);
        if (!settled) {
          this.cleanupAfterClose();
          done(reject, err instanceof Error ? err : new Error(msg));
        }
      });

      client.on('close', () => {
        this.log('Connection closed');
        this.cleanupAfterClose();
        if (!settled) {
          done(reject, new Error(this.lastError || 'Connection closed before spawn'));
        }
      });
    });
  }

  cleanupAfterClose() {
    this.stopTickLoop();
    this.state = 'disconnected';
    this.client = null;
    this.openContainer = null;
    while (this.pendingCommandResolvers.length) {
      const resolve = this.pendingCommandResolvers.shift();
      resolve({ successCount: 0, lines: ['Connection closed before command output arrived'] });
    }
    while (this.pendingContainerOpenResolvers.length) {
      this.pendingContainerOpenResolvers.shift()(null);
    }
    while (this.pendingContainerContentResolvers.length) {
      this.pendingContainerContentResolvers.shift()(null);
    }
    for (const resolve of this.pendingStackResponseResolvers.values()) resolve(null);
    this.pendingStackResponseResolvers.clear();
  }

  async disconnect() {
    this.stopTickLoop();
    if (this.client) {
      try {
        this.client.disconnect?.('Leaving Realm');
        this.client.close?.();
      } catch {
        // ignore
      }
    }
    this.cleanupAfterClose();
    return { disconnected: true };
  }

  startTickLoop() {
    this.stopTickLoop();
    this.tickTimer = setInterval(() => this.sendAuthInputTick(), 50);
  }

  stopTickLoop() {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    this.cancelWalkTarget();
  }

  cancelWalkTarget() {
    const t = this.moveControl.walkTarget;
    if (t) {
      this.moveControl.walkTarget = null;
      if (t.fallbackTimer) clearTimeout(t.fallbackTimer);
      if (t.resolve) {
        const r = t.resolve;
        t.resolve = null;
        r({ arrived: false, cancelled: true, distanceRemaining: 999, position: { ...this.position } });
      }
    }
  }

  sendAuthInputTick() {
    if (!this.client || this.state !== 'spawned') return;

    const now = Date.now();
    let forward = 0;
    let strafe = 0;
    let sprint = false;

    if (this.moveControl.walkTarget) {
      const target = this.moveControl.walkTarget;
      const dx = target.x - this.position.x;
      const dz = target.z - this.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= target.stopRadius || now >= target.deadlineMs) {
        const resolve = target.resolve;
        if (target.fallbackTimer) clearTimeout(target.fallbackTimer);
        target.resolve = null;
        this.moveControl.walkTarget = null;
        if (resolve) {
          resolve({
            arrived: dist <= target.stopRadius,
            distanceRemaining: Number(dist.toFixed(2)),
            position: { ...this.position },
          });
        }
      } else {
        this.rotation.yaw = normalizeAngle((Math.atan2(-dx, dz) * 180) / Math.PI);
        forward = 1;
        sprint = Boolean(target.sprint);
        const moved = target.lastPos
          ? Math.hypot(this.position.x - target.lastPos.x, this.position.z - target.lastPos.z)
          : 1;
        if (moved < 0.06) target.stuckTicks = (target.stuckTicks || 0) + 1;
        else target.stuckTicks = 0;
        const climbingUp = target.y != null && target.y > this.position.y + 0.3;
        if ((target.stuckTicks >= 2 || climbingUp) && this.onGround) {
          this.moveControl.jumpQueued = true;
          target.stuckTicks = 0;
        }
        target.lastPos = { x: this.position.x, z: this.position.z };
      }
    } else if (this.moveControl.followPlayer) {
      const fp = this.moveControl.followPlayer;
      const found = this.findPlayer(fp.name);
      if (found && found.position) {
        const dx = found.position.x - this.position.x;
        const dy = found.position.y - this.position.y;
        const dz = found.position.z - this.position.z;
        const horiz = Math.hypot(dx, dz);
        this.rotation.yaw = normalizeAngle((Math.atan2(-dx, dz) * 180) / Math.PI);
        this.rotation.pitch = Math.max(-90, Math.min(90, (-Math.atan2(dy, Math.max(0.001, horiz)) * 180) / Math.PI));
        if (horiz > fp.stopRadius) {
          forward = 1;
          sprint = Boolean(fp.sprint) && horiz > fp.stopRadius + 2.5;
          // Auto-jump if player is higher up or if we appear blocked on a step
          const moved = fp.lastPos ? Math.hypot(this.position.x - fp.lastPos.x, this.position.z - fp.lastPos.z) : 1;
          if (moved < 0.03) fp.stuckTicks = (fp.stuckTicks || 0) + 1;
          else fp.stuckTicks = 0;
          if ((dy > 0.35 || fp.stuckTicks >= 4) && this.onGround) {
            this.moveControl.jumpQueued = true;
            fp.stuckTicks = 0;
          }
          fp.lastPos = { x: this.position.x, z: this.position.z };
        }
      }
    } else if (now < this.moveControl.moveUntilMs) {
      forward = this.moveControl.forward;
      strafe = this.moveControl.strafe;
      sprint = this.moveControl.sprint;
    }

    const inputData = ['block_breaking_delay_enabled'];
    if (this.pendingTeleportAck) {
      inputData.push('handled_teleport');
      this.pendingTeleportAck = false;
    }
    if (forward > 0) inputData.push('up');
    if (forward < 0) inputData.push('down');
    if (strafe > 0) inputData.push('left');
    if (strafe < 0) inputData.push('right');

    const jumping = this.moveControl.jumpQueued && this.onGround;
    if (jumping) {
      inputData.push('jumping', 'jump_down', 'start_jumping');
      this.moveControl.jumpQueued = false;
      this.velocity.y = 0.42;
      this.onGround = false;
    }

    if (this.moveControl.sneaking) {
      inputData.push('sneaking', 'sneak_down');
      if (!this.moveControl.prevSneaking) inputData.push('start_sneaking');
    } else if (this.moveControl.prevSneaking) {
      inputData.push('stop_sneaking');
    }
    this.moveControl.prevSneaking = this.moveControl.sneaking;

    if (sprint && forward > 0) {
      inputData.push('sprinting', 'sprint_down');
      if (!this.moveControl.prevSprinting) inputData.push('start_sprinting');
    } else if (this.moveControl.prevSprinting) {
      inputData.push('stop_sprinting');
    }
    this.moveControl.prevSprinting = sprint && forward > 0;

    const speedPerTick = this.moveControl.sneaking ? 0.065 : sprint ? 0.28 : 0.215;
    const yawRad = (this.rotation.yaw * Math.PI) / 180;
    const sinY = Math.sin(yawRad);
    const cosY = Math.cos(yawRad);
    const localX = strafe;
    const localZ = forward;
    const mag = Math.hypot(localX, localZ) || 1;
    const normStrafe = localX / mag;
    const normForward = localZ / mag;

    const dx = localX || localZ ? (-sinY * normForward + cosY * normStrafe) * speedPerTick : 0;
    const dz = localX || localZ ? (cosY * normForward + sinY * normStrafe) * speedPerTick : 0;
    if (!this.onGround && !jumping) {
      this.velocity.y = Math.max(-3.92, (this.velocity.y - 0.08) * 0.98);
    } else if (this.onGround) {
      this.velocity.y = 0;
    }
    const dy = this.velocity.y;

    this.position.x += dx;
    this.position.y += dy;
    this.position.z += dz;

    const pitchRad = (this.rotation.pitch * Math.PI) / 180;
    const camX = -Math.sin(yawRad) * Math.cos(pitchRad);
    const camY = -Math.sin(pitchRad);
    const camZ = Math.cos(yawRad) * Math.cos(pitchRad);

    const pending = this.pendingTickActions.shift();
    if (pending?.extraInputFlags) {
      for (const flag of pending.extraInputFlags) inputData.push(flag);
    }

    const estimatedTick = this.tickAnchor + BigInt(Math.round((now - this.tickAnchorMs) / 50));
    this.tick = estimatedTick > this.tick ? estimatedTick : this.tick + 1n;

    try {
      this.client.queue('player_auth_input', {
        pitch: this.rotation.pitch,
        yaw: this.rotation.yaw,
        position: { x: this.position.x, y: this.position.y, z: this.position.z },
        move_vector: { x: strafe, z: forward },
        head_yaw: this.rotation.yaw,
        input_data: inputData,
        input_mode: 'mouse',
        play_mode: 'normal',
        interaction_model: 'crosshair',
        interact_rotation: { x: this.rotation.pitch, z: this.rotation.yaw },
        tick: this.tick,
        delta: { x: dx, y: dy, z: dz },
        transaction: pending?.transaction ?? undefined,
        item_stack_request: undefined,
        block_action: pending?.block_action ?? undefined,
        vehicle_rotation: undefined,
        predicted_vehicle: undefined,
        analogue_move_vector: { x: strafe, z: forward },
        camera_orientation: { x: camX, y: camY, z: camZ },
        raw_move_vector: { x: strafe, z: forward },
      });
    } catch (err) {
      this.log(`player_auth_input send error: ${err?.message || err}`);
    }
  }

  /**
   * Press the Respawn button on Bedrock 1.26.x after dying (sends both respawn state=2 & player_action respawn).
   */
  respawn() {
    if (!this.client) return { sent: false, reason: 'Not connected' };
    this.lastRespawnAttemptAt = Date.now();
    this.cancelWalkTarget();
    this.moveControl.followPlayer = null;
    const pos = this.lastRespawnPosition || this.position || { x: 0, y: 64, z: 0 };
    try {
      this.client.queue('respawn', {
        position: { x: toNumber(pos.x), y: toNumber(pos.y), z: toNumber(pos.z) },
        state: 2,
        runtime_entity_id: this.runtimeEntityId,
      });
      this.client.queue('player_action', {
        runtime_entity_id: this.runtimeEntityId,
        action: 'respawn',
        position: { x: 0, y: 0, z: 0 },
        result_position: { x: 0, y: 0, z: 0 },
        face: -1,
      });
      this.log(`Sent auto-respawn (state=2 + player_action respawn) at (${toNumber(pos.x).toFixed(1)}, ${toNumber(pos.y).toFixed(1)}, ${toNumber(pos.z).toFixed(1)})`);
      return { sent: true, position: pos };
    } catch (err) {
      this.log(`respawn error: ${err?.message || err}`);
      return { sent: false, error: err?.message || String(err) };
    }
  }

  ensureSpawned() {
    if (!this.client || this.state !== 'spawned') {
      throw new Error(`Bot is not connected to a Realm (current state: ${this.state}). Call minecraft_connect first.`);
    }
  }

  getInventory() {
    this.ensureSpawned();
    const hotbar = [];
    const backpack = [];
    for (let i = 0; i < this.inventorySlots.length; i++) {
      const formatted = this.formatItem(this.inventorySlots[i]);
      if (!formatted) continue;
      const entry = { slot: i, ...formatted };
      if (i < 9) hotbar.push(entry);
      else backpack.push(entry);
    }
    const held = this.formatItem(this.inventorySlots[this.selectedHotbarSlot]);
    return {
      selectedHotbarSlot: this.selectedHotbarSlot,
      heldItem: held,
      hotbar,
      backpack,
      totalNonEmptySlots: hotbar.length + backpack.length,
    };
  }

  selectHotbarSlot(slot) {
    this.ensureSpawned();
    const s = Math.max(0, Math.min(8, Number(slot)));
    this.selectedHotbarSlot = s;
    const item = this.inventorySlots[s] || EMPTY_ITEM;
    this.client.queue('mob_equipment', {
      runtime_entity_id: this.runtimeEntityId,
      item,
      slot: s,
      selected_slot: s,
      window_id: 'inventory',
    });
    return {
      selectedHotbarSlot: s,
      heldItem: this.formatItem(item),
    };
  }

  async placeBlock({ x, y, z, face = 'up', slot }) {
    this.ensureSpawned();
    const bx = Math.floor(x);
    const by = Math.floor(y);
    const bz = Math.floor(z);
    const faceId = typeof face === 'number' ? face : (FACE_MAP[String(face).toLowerCase()] ?? 1);
    const dir = FACE_VECTORS[faceId] || FACE_VECTORS[1];
    const resultPos = { x: bx + dir.x, y: by + dir.y, z: bz + dir.z };

    if (this.rules) {
      // Enforce safety rules on BOTH the clicked reference block and the resulting placed block
      this.rules.assertCanModifyBlock(resultPos, 'place');
    }
    if (slot != null) {
      this.selectHotbarSlot(slot);
      await new Promise((r) => setTimeout(r, 80));
    }

    this.lookAt({ x: bx + 0.5, y: by + 0.5, z: bz + 0.5 });

    const heldRaw = this.inventorySlots[this.selectedHotbarSlot] || EMPTY_ITEM;
    const bp = { x: bx, y: by, z: bz };
    const bpKey = `${bx},${by},${bz}`;
    const clickPos = {
      x: 0.5 + dir.x * 0.5,
      y: 0.5 + dir.y * 0.5,
      z: 0.5 + dir.z * 0.5,
    };

    const sendPlaceAttempt = async (refRuntimeId) => {
      this.client.queue('player_action', {
        runtime_entity_id: this.runtimeEntityId,
        action: 'start_item_use_on',
        position: bp,
        result_position: resultPos,
        face: faceId,
      });

      this.client.queue('inventory_transaction', {
        transaction: {
          legacy: { legacy_request_id: 0 },
          transaction_type: 'item_use',
          actions: [],
          transaction_data: {
            action_type: 'click_block',
            trigger_type: 'player_input',
            block_position: bp,
            face: faceId,
            hotbar_slot: this.selectedHotbarSlot,
            hand: 'main_hand',
            held_item: this.inventorySlots[this.selectedHotbarSlot] || heldRaw,
            player_pos: { x: this.position.x, y: this.position.y, z: this.position.z },
            click_pos: clickPos,
            block_runtime_id: refRuntimeId,
            client_prediction: 'success',
            client_cooldown_state: 'off',
          },
        },
      });

      this.swingArm('main_hand');
      await new Promise((r) => setTimeout(r, 150));

      this.client.queue('player_action', {
        runtime_entity_id: this.runtimeEntityId,
        action: 'stop_item_use_on',
        position: resultPos,
        result_position: { x: 0, y: 0, z: 0 },
        face: 0,
      });
      await new Promise((r) => setTimeout(r, 140));
    };

    const countBefore = this.inventorySlots[this.selectedHotbarSlot]?.count ?? 0;
    let refRuntimeId = this.knownBlockRuntimeIds.get(bpKey) ?? 0;

    // If we don't know the clicked block's runtime_id yet, probe once so the server replies with update_block
    await sendPlaceAttempt(refRuntimeId);
    const countAfterFirst = this.inventorySlots[this.selectedHotbarSlot]?.count ?? 0;

    if (countAfterFirst === countBefore && countBefore > 0) {
      const discovered = this.knownBlockRuntimeIds.get(bpKey);
      if (discovered != null && discovered !== refRuntimeId) {
        refRuntimeId = discovered;
        await sendPlaceAttempt(refRuntimeId);
      }
    }

    const countFinal = this.inventorySlots[this.selectedHotbarSlot]?.count ?? 0;
    return {
      placed: countFinal < countBefore,
      placedAgainst: bp,
      placedAt: resultPos,
      face,
      refBlockRuntimeId: refRuntimeId,
      heldItem: this.formatItem(this.inventorySlots[this.selectedHotbarSlot]),
    };
  }

  computeExposedBlockFace(bx, by, bz) {
    const dx = this.position.x - (bx + 0.5);
    const dy = this.position.y - (by + 0.5);
    const dz = this.position.z - (bz + 0.5);
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    const az = Math.abs(dz);
    if (ax >= ay && ax >= az) return dx >= 0 ? FACE_MAP.east : FACE_MAP.west;
    if (az >= ax && az >= ay) return dz >= 0 ? FACE_MAP.south : FACE_MAP.north;
    return dy >= 0 ? FACE_MAP.up : FACE_MAP.down;
  }

  estimatePickaxeBreakMs() {
    const held = this.formatItem(this.inventorySlots[this.selectedHotbarSlot])?.name || '';
    if (held.includes('netherite_pickaxe') || held.includes('diamond_pickaxe')) return 650;
    if (held.includes('iron_pickaxe') || held.includes('golden_pickaxe')) return 900;
    if (held.includes('stone_pickaxe')) return 1200;
    if (held.includes('wooden_pickaxe')) return 1700;
    return 2400;
  }

  async digBlock({ x, y, z, face = 'auto', durationMs = null }) {
    this.ensureSpawned();
    const bx = Math.floor(x);
    const by = Math.floor(y);
    const bz = Math.floor(z);
    if (this.rules) {
      this.rules.assertCanModifyBlock({ x: bx, y: by, z: bz }, 'dig');
    }
    const faceId =
      typeof face === 'number'
        ? face
        : !face || String(face).toLowerCase() === 'auto'
          ? this.computeExposedBlockFace(bx, by, bz)
          : (FACE_MAP[String(face).toLowerCase()] ?? this.computeExposedBlockFace(bx, by, bz));
    const effectiveMs = durationMs != null ? Number(durationMs) : this.estimatePickaxeBreakMs();
    const clampedMs = Math.max(250, Math.min(8000, effectiveMs));
    this.lookAt({ x: bx + 0.5, y: by + 0.5, z: bz + 0.5 });

    const pos = { x: bx, y: by, z: bz };
    const bpKey = `${bx},${by},${bz}`;
    const runtimeId = this.knownBlockRuntimeIds.get(bpKey) ?? 0;

    // Tick 0: start_break on the exposed face pointing toward Steve
    this.pendingTickActions.push({
      extraInputFlags: ['block_action'],
      block_action: [{ action: 'start_break', position: pos, face: faceId }],
    });
    this.swingArm('main_hand');

    // Every 50ms tick: send continue_break + crack_break so BDS server-authoritative breaking advances smoothly!
    const steps = Math.max(4, Math.ceil(clampedMs / 50));
    for (let i = 0; i < steps; i++) {
      await new Promise((r) => setTimeout(r, 50));
      this.pendingTickActions.push({
        extraInputFlags: ['block_action'],
        block_action: [
          { action: 'continue_break', position: pos, face: faceId },
          { action: 'crack_break', position: pos, face: faceId },
        ],
      });
      if (i % 4 === 0) this.swingArm('main_hand');
    }

    // Final tick: predict_break BEFORE stop_break + item_interact break_block!
    const heldRaw = this.inventorySlots[this.selectedHotbarSlot] || EMPTY_ITEM;
    this.pendingTickActions.push({
      extraInputFlags: ['block_action', 'item_interact'],
      block_action: [
        { action: 'predict_break', position: pos, face: faceId },
        { action: 'stop_break', position: pos, face: faceId },
      ],
      transaction: {
        legacy: { legacy_request_id: 0 },
        actions: [],
        data: {
          action_type: 'break_block',
          trigger_type: 'player_input',
          block_position: pos,
          face: faceId,
          hotbar_slot: this.selectedHotbarSlot,
          hand: 'main_hand',
          held_item: heldRaw,
          player_pos: { x: this.position.x, y: this.position.y, z: this.position.z },
          click_pos: { x: 0.5, y: 0.5, z: 0.5 },
          block_runtime_id: runtimeId,
          client_prediction: 'success',
          client_cooldown_state: 'off',
        },
      },
    });
    this.swingArm('main_hand');
    await new Promise((r) => setTimeout(r, 180));
    return {
      dug: pos,
      faceId,
      durationMs: clampedMs,
      position: { ...this.position },
    };
  }

  getNearby({ maxDistance = 32 } = {}) {
    this.ensureSpawned();
    const limit = Math.max(1, Math.min(128, maxDistance));
    const items = [];
    const entities = [];
    for (const e of this.entitiesByRuntimeId.values()) {
      const d = dist3(this.position, e.position);
      if (d > limit) continue;
      const entry = {
        runtimeId: e.runtimeId,
        type: e.type,
        count: e.count,
        distance: Number(d.toFixed(1)),
        position: {
          x: Number(e.position.x.toFixed(1)),
          y: Number(e.position.y.toFixed(1)),
          z: Number(e.position.z.toFixed(1)),
        },
      };
      if (e.kind === 'item') items.push(entry);
      else entities.push(entry);
    }
    items.sort((a, b) => a.distance - b.distance);
    entities.sort((a, b) => a.distance - b.distance);

    const players = Array.from(this.playersByRuntimeId.values())
      .filter((p) => p.position)
      .map((p) => ({
        username: p.username,
        distance: Number(dist3(this.position, p.position).toFixed(1)),
        position: {
          x: Number(p.position.x.toFixed(1)),
          y: Number(p.position.y.toFixed(1)),
          z: Number(p.position.z.toFixed(1)),
        },
      }))
      .sort((a, b) => a.distance - b.distance);

    return {
      botPosition: {
        x: Number(this.position.x.toFixed(1)),
        y: Number(this.position.y.toFixed(1)),
        z: Number(this.position.z.toFixed(1)),
      },
      players,
      droppedItems: items.slice(0, 25),
      entities: entities.slice(0, 25),
    };
  }

  async collectNearbyItems({ maxDistance = 12, maxItems = 5 } = {}) {
    this.ensureSpawned();
    const nearby = this.getNearby({ maxDistance }).droppedItems.slice(0, maxItems);
    if (!nearby.length) {
      return { collected: 0, message: `No dropped items found within ${maxDistance} blocks.` };
    }
    const visited = [];
    for (const item of nearby) {
      const res = await this.walkTo({
        x: item.position.x,
        z: item.position.z,
        stopRadius: 0.8,
        maxDurationMs: 4000,
      });
      visited.push({ item: item.type, count: item.count, arrived: res.arrived });
      await new Promise((r) => setTimeout(r, 250));
    }
    return {
      attempted: visited,
      inventoryAfter: this.getInventory(),
    };
  }

  sendChat(message) {
    this.ensureSpawned();
    const clean = sanitizeMinecraftAscii(message).slice(0, 220);
    if (!clean) return { sent: false, message: '' };
    this.client.queue('text', {
      needs_translation: false,
      category: 'authored',
      type: 'chat',
      source_name: this.profile?.name || this.client.username || this.configuredUsername,
      message: clean,
      xuid: String(this.profile?.xuid ?? ''),
      platform_chat_id: '',
      has_filtered_message: false,
    });
    return { sent: true, message: clean };
  }

  readChat(limit = 20) {
    return this.chatLog.slice(-Math.max(1, Math.min(100, limit)));
  }

  async runCommand(command, timeoutMs = 4000) {
    this.ensureSpawned();
    const formatted = command.startsWith('/') ? command : `/${command}`;
    const resultPromise = new Promise((resolve) => {
      const timer = setTimeout(() => {
        const idx = this.pendingCommandResolvers.indexOf(onResult);
        if (idx >= 0) this.pendingCommandResolvers.splice(idx, 1);
        resolve({
          timedOut: true,
          lines: [],
          note: 'Command sent, but no command_output packet arrived (bot may lack Operator permissions or cheats may be off on this Realm).',
        });
      }, timeoutMs);
      const onResult = (res) => {
        clearTimeout(timer);
        resolve(res);
      };
      this.pendingCommandResolvers.push(onResult);
    });

    this.client.queue('command_request', {
      command: formatted,
      origin: {
        type: 'player',
        uuid: this.profile?.uuid || randomUUID(),
        request_id: '',
        player_entity_id: 0n,
      },
      internal: false,
      version: 'latest',
    });

    const output = await resultPromise;
    return { command: formatted, ...output };
  }

  lookAt({ x, y, z, player }) {
    this.ensureSpawned();
    let tx = x;
    let ty = y;
    let tz = z;
    if (player) {
      const found = this.findPlayer(player);
      if (!found || !found.position) {
        throw new Error(`Player "${player}" not found nearby (in render distance).`);
      }
      tx = found.position.x;
      ty = found.position.y;
      tz = found.position.z;
    }
    const dx = tx - this.position.x;
    const dy = ty - this.position.y;
    const dz = tz - this.position.z;
    const horiz = Math.hypot(dx, dz) || 0.0001;
    this.rotation.yaw = normalizeAngle((Math.atan2(-dx, dz) * 180) / Math.PI);
    this.rotation.pitch = Math.max(-90, Math.min(90, (-Math.atan2(dy, horiz) * 180) / Math.PI));
    return {
      lookingAt: { x: tx, y: ty, z: tz },
      yaw: Number(this.rotation.yaw.toFixed(1)),
      pitch: Number(this.rotation.pitch.toFixed(1)),
    };
  }

  async move({ direction = 'forward', durationMs = 1000, sprint = false, jump = false }) {
    this.ensureSpawned();
    const clampedMs = Math.max(100, Math.min(10000, durationMs));
    let forward = 0;
    let strafe = 0;
    switch (direction) {
      case 'forward': forward = 1; break;
      case 'backward': forward = -1; break;
      case 'left': strafe = 1; break;
      case 'right': strafe = -1; break;
      default: throw new Error(`Unknown direction: ${direction}`);
    }
    this.cancelWalkTarget();
    this.moveControl.followPlayer = null;
    this.moveControl.forward = forward;
    this.moveControl.strafe = strafe;
    this.moveControl.sprint = Boolean(sprint);
    this.moveControl.moveUntilMs = Date.now() + clampedMs;
    if (jump) {
      this.moveControl.jumpQueued = true;
    }
    await new Promise((r) => setTimeout(r, clampedMs + 60));
    return { moved: direction, durationMs: clampedMs, position: { ...this.position } };
  }

  async walkTo({ x, y = null, z, player, stopRadius = 2, sprint = false, maxDurationMs = 8000 }) {
    this.ensureSpawned();
    let tx = x;
    let ty = y;
    let tz = z;
    if (player) {
      const found = this.findPlayer(player);
      if (!found || !found.position) {
        throw new Error(`Player "${player}" not found nearby (in render distance).`);
      }
      tx = found.position.x;
      ty = found.position.y;
      tz = found.position.z;
    }
    if (tx == null || tz == null) {
      throw new Error('Provide either { x, z } coordinates or a nearby player name.');
    }
    const clampedMs = Math.max(500, Math.min(20000, maxDurationMs));
    this.cancelWalkTarget();
    return new Promise((resolve) => {
      let settled = false;
      const finish = (val) => {
        if (settled) return;
        settled = true;
        if (target.fallbackTimer) clearTimeout(target.fallbackTimer);
        if (this.moveControl.walkTarget === target) this.moveControl.walkTarget = null;
        resolve(val);
      };
      const target = {
        x: tx,
        y: ty,
        z: tz,
        stopRadius: Math.max(0.5, stopRadius),
        sprint: Boolean(sprint),
        deadlineMs: Date.now() + clampedMs,
        resolve: finish,
        fallbackTimer: setTimeout(() => {
          finish({
            arrived: false,
            timedOut: true,
            distanceRemaining: Number(Math.hypot(tx - this.position.x, tz - this.position.z).toFixed(2)),
            position: { ...this.position },
          });
        }, clampedMs + 1500),
      };
      this.moveControl.walkTarget = target;
    });
  }

  followPlayer({ player, stop = false, stopRadius = 2.2, sprint = false } = {}) {
    this.ensureSpawned();
    if (stop || !player) {
      this.moveControl.followPlayer = null;
      return { following: null };
    }
    this.cancelWalkTarget();
    this.moveControl.followPlayer = {
      name: String(player),
      stopRadius: Math.max(1.2, stopRadius),
      sprint: Boolean(sprint),
      lastPos: null,
      stuckTicks: 0,
    };
    return {
      following: String(player),
      stopRadius: this.moveControl.followPlayer.stopRadius,
      sprint: this.moveControl.followPlayer.sprint,
    };
  }

  jump() {
    this.ensureSpawned();
    this.moveControl.jumpQueued = true;
    return { jumped: true };
  }

  setSneaking(enabled) {
    this.ensureSpawned();
    this.moveControl.sneaking = Boolean(enabled);
    return { sneaking: this.moveControl.sneaking };
  }

  swingArm(hand = 'main_hand') {
    this.ensureSpawned();
    this.client.queue('animate', {
      action_id: 'swing_arm',
      runtime_entity_id: this.runtimeEntityId,
      data: 0,
      has_swing_source: false,
      hand: hand === 'off_hand' ? 'off_hand' : 'main_hand',
    });
    return { swung: true, hand };
  }

  equipBest(category = 'sword') {
    this.ensureSpawned();
    const inv = this.getInventory();
    const tiers = {
      sword: ['netherite_sword', 'diamond_sword', 'iron_sword', 'stone_sword', 'wooden_sword', 'golden_sword'],
      axe: ['netherite_axe', 'diamond_axe', 'iron_axe', 'stone_axe', 'wooden_axe', 'golden_axe'],
      pickaxe: ['netherite_pickaxe', 'diamond_pickaxe', 'iron_pickaxe', 'stone_pickaxe', 'wooden_pickaxe'],
      shovel: ['netherite_shovel', 'diamond_shovel', 'iron_shovel', 'stone_shovel', 'wooden_shovel'],
      hoe: ['netherite_hoe', 'diamond_hoe', 'iron_hoe', 'stone_hoe', 'wooden_hoe'],
      map: ['filled_map', 'empty_map'],
    };
    const key = String(category || 'sword').toLowerCase();
    let match = null;
    if (tiers[key]) {
      for (const name of tiers[key]) {
        match = inv.hotbar.find((i) => i.name.endsWith(`:${name}`));
        if (match) break;
      }
    } else if (key === 'blocks' || key === 'block') {
      match = inv.hotbar.find(
        (i) => i.blockRuntimeId > 0 || /stone_bricks|cobblestone|planks|log|dirt|stone/.test(i.name)
      );
    } else {
      match = inv.hotbar.find((i) => i.name.toLowerCase().includes(key));
    }
    if (!match) {
      return { equipped: false, category: key, note: `No matching "${key}" item found in hotbar slots 0-8.` };
    }
    const res = this.selectHotbarSlot(match.slot);
    return { equipped: true, category: key, ...res };
  }

  /**
   * Smart universal item/armor/offhand equipper (searches BOTH hotbar 0..8 AND backpack 9..35!):
   * Supports: helmet, chestplate, pants/leggings, boots, armor, shield, totem, sword, pickaxe, axe,
   * shovel, hoe, bow, golden_apple/gapple, food, torch, blocks, map, or any partial item name!
   */
  async equipItem(query = 'sword') {
    this.ensureSpawned();
    const rawQ = String(query || '').toLowerCase().trim();
    const q = rawQ.replace(/^your\s+|^my\s+|^a\s+|^an\s+|^the\s+/, '').trim();
    if (!q) return { equipped: false, reason: 'Tell me what item to equip!' };

    // 1. Specific armor pieces or full armor set
    if (/^(helmet|helm|hat|cap)$/.test(q) || q.includes('helmet')) {
      const res = await this.equipArmor({ onlyPart: 'helmet' });
      return {
        equipped: res.equippedCount > 0,
        kind: 'armor',
        item: res.equipped[0] || null,
        reason: res.equippedCount > 0 ? `equipped ${res.equipped[0]}!` : 'no helmet found in my inventory (or already wearing best helmet)!',
      };
    }
    if (/^(chestplate|chest\s*plate|tunic|shirt)$/.test(q) || q.includes('chestplate')) {
      const res = await this.equipArmor({ onlyPart: 'chestplate' });
      return {
        equipped: res.equippedCount > 0,
        kind: 'armor',
        item: res.equipped[0] || null,
        reason: res.equippedCount > 0 ? `equipped ${res.equipped[0]}!` : 'no chestplate found in my inventory (or already wearing best chestplate)!',
      };
    }
    if (/^(pants|leggings|legs|trousers|greaves)$/.test(q) || q.includes('legging') || q.includes('pant')) {
      const res = await this.equipArmor({ onlyPart: 'leggings' });
      return {
        equipped: res.equippedCount > 0,
        kind: 'armor',
        item: res.equipped[0] || null,
        reason: res.equippedCount > 0 ? `equipped ${res.equipped[0]}!` : 'no leggings/pants found in my inventory (or already wearing best pants)!',
      };
    }
    if (/^(boots|shoes|feet|boot)$/.test(q) || q.includes('boot')) {
      const res = await this.equipArmor({ onlyPart: 'boots' });
      return {
        equipped: res.equippedCount > 0,
        kind: 'armor',
        item: res.equipped[0] || null,
        reason: res.equippedCount > 0 ? `equipped ${res.equipped[0]}!` : 'no boots found in my inventory (or already wearing best boots)!',
      };
    }
    if (/^(armor|armour|full\s*armor|gear)$/.test(q)) {
      const res = await this.equipArmor();
      return {
        equipped: res.equippedCount > 0,
        kind: 'armor',
        item: res.equipped.join(', ') || null,
        reason: res.equippedCount > 0 ? `equipped armor: ${res.equipped.join(', ')}!` : 'already wearing my best armor (or none in inventory)!',
      };
    }

    // 2. Offhand items (shield / totem)
    if (q.includes('shield') || q.includes('totem')) {
      const res = await this.equipOffhand(q.includes('totem') ? 'totem' : 'shield');
      return {
        equipped: Boolean(res.equipped),
        kind: 'offhand',
        item: res.item || null,
        reason: res.equipped ? `equipped ${res.item} in my offhand!` : res.reason,
      };
    }

    // 3. Tiered tools & weapons (auto-pulls from backpack -> hotbar if needed!)
    const tiers = {
      sword: ['netherite_sword', 'diamond_sword', 'iron_sword', 'stone_sword', 'wooden_sword', 'golden_sword'],
      pickaxe: ['netherite_pickaxe', 'diamond_pickaxe', 'iron_pickaxe', 'stone_pickaxe', 'wooden_pickaxe', 'golden_pickaxe'],
      axe: ['netherite_axe', 'diamond_axe', 'iron_axe', 'stone_axe', 'wooden_axe', 'golden_axe'],
      shovel: ['netherite_shovel', 'diamond_shovel', 'iron_shovel', 'stone_shovel', 'wooden_shovel', 'golden_shovel'],
      hoe: ['netherite_hoe', 'diamond_hoe', 'iron_hoe', 'stone_hoe', 'wooden_hoe', 'golden_hoe'],
      bow: ['bow', 'crossbow'],
      map: ['filled_map', 'empty_map'],
    };
    const tierAliases = {
      pick: 'pickaxe',
      picks: 'pickaxe',
      pickaxes: 'pickaxe',
      swords: 'sword',
      blade: 'sword',
      axes: 'axe',
      shovels: 'shovel',
      spade: 'shovel',
      hoes: 'hoe',
    };
    const normTier = tierAliases[q] || q;
    if (tiers[normTier]) {
      for (const name of tiers[normTier]) {
        const found = await this.ensureHotbarHasMatchingItem(new RegExp(`:${name}$`));
        if (found.found) {
          const sel = this.selectHotbarSlot(found.slot);
          return {
            equipped: true,
            kind: 'hand',
            item: sel.heldItem?.name?.replace('minecraft:', '') || name,
            slot: found.slot,
            reason: `equipped ${sel.heldItem?.name?.replace('minecraft:', '') || name}!`,
          };
        }
      }
      return { equipped: false, reason: `no ${normTier} anywhere in my hotbar or backpack!` };
    }

    // 4. Golden apples / food / blocks / arbitrary item name across all 36 slots!
    let rx;
    if (/gapple|golden\s*apple|god\s*apple|notch\s*apple/.test(q)) {
      rx = /:(enchanted_golden_apple|golden_apple)$/;
    } else if (/^food$|^steak$|^meat$/.test(q)) {
      rx = q === 'steak' ? /:(cooked_beef|beef)$/ : EDIBLE_FOOD_REGEX;
    } else if (/^blocks?$|^building\s*blocks?$/.test(q)) {
      rx = PRO_BUILDING_BLOCK_REGEX;
    } else {
      // Normalize plurals ("apples" -> "apple", "torches" -> "torch", "golden apples" -> "golden_apple")
      const slug = q.replace(/\s+/g, '_').replace(/(ches|shes|xes|ses)$/, (m) => m.slice(0, -2)).replace(/s$/, '');
      const escaped = slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      rx = new RegExp(escaped, 'i');
    }

    const found = await this.ensureHotbarHasMatchingItem(rx);
    if (!found.found) {
      return { equipped: false, reason: `couldnt find "${q}" anywhere in my hotbar or backpack!` };
    }
    const sel = this.selectHotbarSlot(found.slot);
    const shortName = sel.heldItem?.name?.replace('minecraft:', '') || q;
    return {
      equipped: true,
      kind: 'hand',
      item: shortName,
      slot: found.slot,
      reason: `equipped ${shortName}!`,
    };
  }

  attackEntity(entityOrRuntimeId) {
    this.ensureSpawned();
    const rid = typeof entityOrRuntimeId === 'object' ? entityOrRuntimeId.runtimeId : String(entityOrRuntimeId);
    const ent = this.entitiesByRuntimeId.get(String(rid));
    if (!ent) {
      return { attacked: false, reason: `Entity ${rid} not found nearby.` };
    }
    const d = dist3(this.position, ent.position);
    if (d > 4.8) {
      return { attacked: false, distance: Number(d.toFixed(1)), reason: 'Target out of melee reach (>4.8 blocks).' };
    }
    this.lookAt({ x: ent.position.x, y: ent.position.y + 0.9, z: ent.position.z });
    const heldRaw = this.inventorySlots[this.selectedHotbarSlot] || EMPTY_ITEM;
    this.client.queue('inventory_transaction', {
      transaction: {
        legacy: { legacy_request_id: 0 },
        transaction_type: 'item_use_on_entity',
        actions: [],
        transaction_data: {
          entity_runtime_id: BigInt(ent.runtimeId),
          action_type: 'attack',
          hotbar_slot: this.selectedHotbarSlot,
          hand: 'main_hand',
          held_item: heldRaw,
          player_pos: { x: this.position.x, y: this.position.y, z: this.position.z },
          click_pos: { x: ent.position.x, y: ent.position.y + 0.9, z: ent.position.z },
        },
      },
    });
    this.swingArm('main_hand');
    return { attacked: true, target: ent.type, distance: Number(d.toFixed(1)) };
  }

  async crouchDance(cycles = 4) {
    this.ensureSpawned();
    const count = Math.max(1, Math.min(8, cycles));
    for (let i = 0; i < count; i++) {
      this.setSneaking(true);
      this.swingArm('main_hand');
      await new Promise((r) => setTimeout(r, 220));
      this.setSneaking(false);
      await new Promise((r) => setTimeout(r, 200));
    }
    return { danced: true, cycles: count };
  }

  async spinJump() {
    this.ensureSpawned();
    this.jump();
    for (let i = 0; i < 6; i++) {
      this.rotation.yaw = normalizeAngle(this.rotation.yaw + 60);
      await new Promise((r) => setTimeout(r, 90));
    }
    this.swingArm('main_hand');
    return { spun: true };
  }

  findEdibleHotbarSlot() {
    const inv = this.getInventory();
    return inv.hotbar.find((i) => EDIBLE_FOOD_REGEX.test(i.name)) || null;
  }

  findCakeHotbarSlot() {
    const inv = this.getInventory();
    return inv.hotbar.find((i) => i.name.endsWith(':cake')) || null;
  }

  /**
   * Select a harmless non-placeable hotbar slot (empty slot, map, or tool/sword)
   * so right-clicking a placed cake eats a slice instead of accidentally placing a block!
   */
  selectSafeInteractSlot() {
    for (let s = 0; s < 9; s++) {
      const item = this.inventorySlots[s];
      if (!item || !item.network_id) {
        this.selectHotbarSlot(s);
        return s;
      }
    }
    for (let s = 0; s < 9; s++) {
      const item = this.inventorySlots[s];
      if (item && !item.block_runtime_id) {
        this.selectHotbarSlot(s);
        return s;
      }
    }
    return this.selectedHotbarSlot;
  }

  /**
   * Eat a normal hand-held food item (steak, bread, apple, golden apple, pie, etc.)
   * Searches BOTH hotbar AND backpack (swapping to hotbar automatically!),
   * and allows eating Golden Apples / Enchanted Golden Apples even at 20/20 hunger!
   */
  async eatHandFood({ maxBites = 4, preferredQuery = null } = {}) {
    this.ensureSpawned();
    const pref = preferredQuery ? String(preferredQuery).toLowerCase().trim() : '';
    const wantsGapple = /gapple|golden\s*apple|god\s*apple|notch\s*apple/.test(pref);
    const alwaysEdibleRx = /:(golden_apple|enchanted_golden_apple|chorus_fruit|honey_bottle)$/;

    if (!wantsGapple && !pref && this.hunger != null && this.hunger >= 20) {
      return { ate: false, reason: 'Already at full hunger (20/20).', hunger: this.hunger, health: this.health };
    }

    let targetRx = EDIBLE_FOOD_REGEX;
    if (wantsGapple) {
      targetRx = /:(enchanted_golden_apple|golden_apple)$/;
    } else if (pref && !/^food$|^anything$/.test(pref)) {
      const slug = pref.replace(/\s+/g, '_').replace(/s$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      targetRx = new RegExp(slug, 'i');
    }

    let bites = 0;
    let lastFood = null;
    const biteLimit = wantsGapple ? 1 : maxBites;

    for (let i = 0; i < biteLimit; i++) {
      const pulled = await this.ensureHotbarHasMatchingItem(targetRx);
      if (!pulled.found) {
        if (bites === 0 && pref) {
          return { ate: false, reason: `No "${pref}" found in my hotbar or backpack!`, hunger: this.hunger, health: this.health };
        }
        break;
      }
      const foodItem = this.formatItem(this.inventorySlots[pulled.slot]);
      const isAlwaysEdible = foodItem && alwaysEdibleRx.test(foodItem.name);
      if (!isAlwaysEdible && this.hunger != null && this.hunger >= 20) {
        if (bites === 0) {
          return { ate: false, reason: 'Already at full hunger (20/20)!', hunger: this.hunger, health: this.health };
        }
        break;
      }

      lastFood = foodItem?.name || pref || 'food';
      this.selectHotbarSlot(pulled.slot);
      await new Promise((r) => setTimeout(r, 80));

      const heldRaw = this.inventorySlots[pulled.slot] || EMPTY_ITEM;
      const countBefore = heldRaw.count || 0;
      const hungerBefore = this.hunger;

      const completedPromise = new Promise((resolve) => {
        const timer = setTimeout(() => {
          const idx = this.pendingConsumeResolvers.indexOf(onDone);
          if (idx >= 0) this.pendingConsumeResolvers.splice(idx, 1);
          resolve(null);
        }, 2500);
        const onDone = (pkt) => {
          clearTimeout(timer);
          resolve(pkt);
        };
        this.pendingConsumeResolvers.push(onDone);
      });

      this.client.queue('inventory_transaction', {
        transaction: {
          legacy: { legacy_request_id: 0 },
          transaction_type: 'item_use',
          actions: [],
          transaction_data: {
            action_type: 'click_air',
            trigger_type: 'unknown',
            block_position: { x: 0, y: 0, z: 0 },
            face: 255,
            hotbar_slot: pulled.slot,
            hand: 'main_hand',
            held_item: heldRaw,
            player_pos: { x: this.position.x, y: this.position.y, z: this.position.z },
            click_pos: { x: 0, y: 0, z: 0 },
            block_runtime_id: 0,
            client_prediction: 'failure',
            client_cooldown_state: 'off',
          },
        },
      });

      const completed = await completedPromise;

      this.client.queue('inventory_transaction', {
        transaction: {
          legacy: { legacy_request_id: 0 },
          transaction_type: 'item_release',
          actions: [],
          transaction_data: {
            action_type: 'release',
            hotbar_slot: pulled.slot,
            held_item: this.inventorySlots[pulled.slot] || EMPTY_ITEM,
            head_pos: { x: this.position.x, y: this.position.y, z: this.position.z },
            hand: 'main_hand',
          },
        },
      });

      await new Promise((r) => setTimeout(r, 180));
      const countAfter = this.inventorySlots[pulled.slot]?.count || 0;
      if (completed || countAfter < countBefore || (this.hunger != null && hungerBefore != null && this.hunger > hungerBefore)) {
        bites++;
      } else {
        break;
      }
    }

    return {
      ate: bites > 0,
      bites,
      food: lastFood ? lastFood.replace('minecraft:', '') : null,
      hunger: this.hunger,
      health: this.health,
    };
  }

  /**
   * Right-click a block at (x, y, z) with a harmless non-block slot to eat a placed cake slice.
   * Returns true if hunger increased!
   */
  async tryClickCakeBlock(bx, by, bz) {
    this.ensureSpawned();
    if (this.moveControl.sneaking) {
      this.setSneaking(false);
      await new Promise((r) => setTimeout(r, 100));
    }
    const safeSlot = this.selectSafeInteractSlot();
    const heldRaw = this.inventorySlots[safeSlot] || EMPTY_ITEM;
    const bp = { x: Math.floor(bx), y: Math.floor(by), z: Math.floor(bz) };
    const bpKey = `${bp.x},${bp.y},${bp.z}`;
    const hungerBefore = this.hunger ?? 0;

    this.lookAt({ x: bp.x + 0.5, y: bp.y + 0.35, z: bp.z + 0.5 });

    const clickOnce = async (refRuntimeId) => {
      this.client.queue('player_action', {
        runtime_entity_id: this.runtimeEntityId,
        action: 'start_item_use_on',
        position: bp,
        result_position: { x: bp.x, y: bp.y + 1, z: bp.z },
        face: 1,
      });
      this.client.queue('inventory_transaction', {
        transaction: {
          legacy: { legacy_request_id: 0 },
          transaction_type: 'item_use',
          actions: [],
          transaction_data: {
            action_type: 'click_block',
            trigger_type: 'player_input',
            block_position: bp,
            face: 1,
            hotbar_slot: safeSlot,
            hand: 'main_hand',
            held_item: heldRaw,
            player_pos: { x: this.position.x, y: this.position.y, z: this.position.z },
            click_pos: { x: 0.5, y: 0.5, z: 0.5 },
            block_runtime_id: refRuntimeId,
            client_prediction: 'success',
            client_cooldown_state: 'off',
          },
        },
      });
      await new Promise((r) => setTimeout(r, 90));
      this.client.queue('player_action', {
        runtime_entity_id: this.runtimeEntityId,
        action: 'stop_item_use_on',
        position: { x: bp.x, y: bp.y + 1, z: bp.z },
        result_position: { x: 0, y: 0, z: 0 },
        face: 0,
      });
      await new Promise((r) => setTimeout(r, 80));
    };

    let rid = this.knownBlockRuntimeIds.get(bpKey) ?? 0;
    await clickOnce(rid);
    if ((this.hunger ?? 0) > hungerBefore) {
      this.swingArm('main_hand');
      return true;
    }

    // Retry once if probe discovered a new block_runtime_id at bp
    const discovered = this.knownBlockRuntimeIds.get(bpKey);
    if (discovered != null && discovered !== rid) {
      await clickOnce(discovered);
      if ((this.hunger ?? 0) > hungerBefore) {
        this.swingArm('main_hand');
        return true;
      }
    }
    return false;
  }

  /**
   * Scan right at and around Steve's feet for placed cakes and eat slices until full (20/20)!
   * If no placed cake is found nearby and Steve holds a cake in hotbar (and is in a safe build zone),
   * places the cake beside his feet and eats it!
   */
  async eatNearbyOrHeldCake() {
    this.ensureSpawned();
    if (this.hunger != null && this.hunger >= 20) {
      return { ate: false, reason: 'Already at full hunger (20/20).', hunger: this.hunger, health: this.health };
    }

    const fx = Math.floor(this.position.x);
    const fy = Math.floor(this.position.y - 1.62);
    const fz = Math.floor(this.position.z);

    // Search tight immediate area right at/next to feet (radius 1, dy 0..-1) so scanning is instant & quiet
    const candidates = [];
    for (const dy of [0, -1]) {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          const dist2 = dx * dx + dz * dz + dy * dy * 2;
          candidates.push({ x: fx + dx, y: fy + dy, z: fz + dz, dist2 });
        }
      }
    }
    candidates.sort((a, b) => a.dist2 - b.dist2);

    let slicesEaten = 0;
    let cakePos = null;

    for (const c of candidates) {
      if ((this.hunger ?? 0) >= 20) break;
      const ate = await this.tryClickCakeBlock(c.x, c.y, c.z);
      if (ate) {
        cakePos = { x: c.x, y: c.y, z: c.z };
        slicesEaten++;
        // Keep eating slices from this exact cake until full or cake is gone!
        for (let s = 0; s < 10 && (this.hunger ?? 0) < 20; s++) {
          const more = await this.tryClickCakeBlock(c.x, c.y, c.z);
          if (more) slicesEaten++;
          else break;
        }
        if ((this.hunger ?? 0) >= 20) break;
      }
    }

    // If still hungry and holding a cake in hotbar, place it safely beside feet (if allowed) and eat!
    if ((this.hunger ?? 0) < 20) {
      const cakeSlot = this.findCakeHotbarSlot();
      if (cakeSlot) {
        const placeTargets = [
          { x: fx + 1, y: fy - 1, z: fz },
          { x: fx - 1, y: fy - 1, z: fz },
          { x: fx, y: fy - 1, z: fz + 1 },
          { x: fx, y: fy - 1, z: fz - 1 },
        ];
        for (const t of placeTargets) {
          try {
            const placed = await this.placeBlock({ x: t.x, y: t.y, z: t.z, face: 'up', slot: cakeSlot.slot });
            if (placed.placed) {
              cakePos = placed.placedAt;
              for (let s = 0; s < 10 && (this.hunger ?? 0) < 20; s++) {
                const more = await this.tryClickCakeBlock(cakePos.x, cakePos.y, cakePos.z);
                if (more) slicesEaten++;
                else break;
              }
              break;
            }
          } catch {
            // Respect Protected Zones / Build Zone rules silently if blocked
          }
        }
      }
    }

    return {
      ate: slicesEaten > 0,
      slicesEaten,
      cakePos,
      hunger: this.hunger,
      health: this.health,
    };
  }

  /**
   * Smart all-in-one eat helper: eats hand food first (supports specific food like golden_apple!),
   * then placed cakes / hotbar cakes!
   */
  async eatAnyAvailableFood({ preferredQuery = null } = {}) {
    const handRes = await this.eatHandFood({ maxBites: 4, preferredQuery });
    if (preferredQuery) {
      return {
        method: handRes.ate ? 'hand_food' : 'none',
        ate: handRes.ate,
        food: handRes.food || preferredQuery,
        handBites: handRes.bites || 0,
        cakeSlices: 0,
        reason: handRes.reason || null,
        hunger: this.hunger,
        health: this.health,
      };
    }
    if ((this.hunger ?? 0) >= 20) return { method: 'hand_food', ...handRes };
    const cakeRes = await this.eatNearbyOrHeldCake();
    return {
      method: cakeRes.ate ? 'cake' : handRes.ate ? 'hand_food' : 'none',
      ate: handRes.ate || cakeRes.ate,
      food: handRes.food || (cakeRes.ate ? 'cake' : null),
      handBites: handRes.bites || 0,
      cakeSlices: cakeRes.slicesEaten || 0,
      cakePos: cakeRes.cakePos || null,
      hunger: this.hunger,
      health: this.health,
    };
  }

  /**
   * Classify which inventory slots are safe to stash into a chest vs essential gear to keep.
   * Keeps: best of each tool/weapon type, filled_map, edible food, cakes, and optionally 1 stack of build blocks.
   */
  getStashableSlots({ keepBuildBlocks = true } = {}) {
    const inv = this.getInventory();
    const all = [...inv.hotbar, ...inv.backpack];
    const keepSlots = new Set();

    // Always keep maps, edible food, cakes, totems, shields, torches/buckets, and base furniture stations
    for (const item of all) {
      if (
        EDIBLE_FOOD_REGEX.test(item.name) ||
        FURNITURE_STATION_REGEX.test(item.name) ||
        /:(filled_map|empty_map|cake|totem_of_undying|shield|water_bucket|bucket)$/.test(item.name)
      ) {
        keepSlots.add(item.slot);
      }
    }

    // Keep the single best tier of each tool/weapon type
    const toolGroups = [
      ['netherite_sword', 'diamond_sword', 'iron_sword', 'stone_sword', 'wooden_sword', 'golden_sword'],
      ['netherite_pickaxe', 'diamond_pickaxe', 'iron_pickaxe', 'stone_pickaxe', 'wooden_pickaxe', 'golden_pickaxe'],
      ['netherite_axe', 'diamond_axe', 'iron_axe', 'stone_axe', 'wooden_axe', 'golden_axe'],
      ['netherite_shovel', 'diamond_shovel', 'iron_shovel', 'stone_shovel', 'wooden_shovel', 'golden_shovel'],
      ['netherite_hoe', 'diamond_hoe', 'iron_hoe', 'stone_hoe', 'wooden_hoe', 'golden_hoe'],
    ];
    for (const group of toolGroups) {
      for (const name of group) {
        const found = all.find((i) => i.name.endsWith(`:${name}`));
        if (found) {
          keepSlots.add(found.slot);
          break;
        }
      }
    }

    // Optionally keep up to 3 stacks of building blocks in hotbar so Steve stays ready to build his own base!
    if (keepBuildBlocks) {
      let keptBlocks = 0;
      for (const item of inv.hotbar) {
        if (keptBlocks >= 3) break;
        if (!keepSlots.has(item.slot) && (BUILDING_BLOCK_REGEX.test(item.name) || item.blockRuntimeId > 0)) {
          keepSlots.add(item.slot);
          keptBlocks++;
        }
      }
    }

    return all.filter((i) => !keepSlots.has(i.slot));
  }

  /**
   * Attempt to open a container (chest / barrel) at (bx, by, bz) silently without arm-swing spam.
   * Returns the opened container descriptor { window_id, window_type, container_id, slots } or null.
   */
  async openContainerAt(bx, by, bz, timeoutMs = 1500) {
    this.ensureSpawned();
    if (this.moveControl.sneaking) {
      this.setSneaking(false);
      await new Promise((r) => setTimeout(r, 80));
    }
    if (this.openContainer) {
      await this.closeOpenContainer();
    }

    const bp = { x: Math.floor(bx), y: Math.floor(by), z: Math.floor(bz) };
    const bpKey = `${bp.x},${bp.y},${bp.z}`;
    const safeSlot = this.selectSafeInteractSlot();
    const heldRaw = this.inventorySlots[safeSlot] || EMPTY_ITEM;
    this.lookAt({ x: bp.x + 0.5, y: bp.y + 0.5, z: bp.z + 0.5 });

    const tryClickOpen = async (refRuntimeId) => {
      const openPromise = new Promise((resolve) => {
        const timer = setTimeout(() => {
          const idx = this.pendingContainerOpenResolvers.indexOf(onOpen);
          if (idx >= 0) this.pendingContainerOpenResolvers.splice(idx, 1);
          resolve(null);
        }, timeoutMs);
        const onOpen = (win) => {
          clearTimeout(timer);
          resolve(win);
        };
        this.pendingContainerOpenResolvers.push(onOpen);
      });

      this.client.queue('player_action', {
        runtime_entity_id: this.runtimeEntityId,
        action: 'start_item_use_on',
        position: bp,
        result_position: { x: bp.x, y: bp.y + 1, z: bp.z },
        face: 1,
      });
      this.client.queue('inventory_transaction', {
        transaction: {
          legacy: { legacy_request_id: 0 },
          transaction_type: 'item_use',
          actions: [],
          transaction_data: {
            action_type: 'click_block',
            trigger_type: 'player_input',
            block_position: bp,
            face: 1,
            hotbar_slot: safeSlot,
            hand: 'main_hand',
            held_item: heldRaw,
            player_pos: { x: this.position.x, y: this.position.y, z: this.position.z },
            click_pos: { x: 0.5, y: 0.5, z: 0.5 },
            block_runtime_id: refRuntimeId,
            client_prediction: 'success',
            client_cooldown_state: 'off',
          },
        },
      });
      await new Promise((r) => setTimeout(r, 80));
      this.client.queue('player_action', {
        runtime_entity_id: this.runtimeEntityId,
        action: 'stop_item_use_on',
        position: { x: bp.x, y: bp.y + 1, z: bp.z },
        result_position: { x: 0, y: 0, z: 0 },
        face: 0,
      });

      return openPromise;
    };

    let rid = this.knownBlockRuntimeIds.get(bpKey) ?? 0;
    let opened = await tryClickOpen(rid);
    if (!opened) {
      const discovered = this.knownBlockRuntimeIds.get(bpKey);
      if (discovered != null && discovered !== rid) {
        opened = await tryClickOpen(discovered);
      }
    }
    if (!opened) return null;

    // Wait briefly for inventory_content of the opened container if it hasn't arrived yet
    if (!Array.isArray(opened.slots)) {
      await new Promise((resolve) => {
        const timer = setTimeout(() => {
          const idx = this.pendingContainerContentResolvers.indexOf(onContent);
          if (idx >= 0) this.pendingContainerContentResolvers.splice(idx, 1);
          resolve(null);
        }, 1200);
        const onContent = (win) => {
          clearTimeout(timer);
          resolve(win);
        };
        this.pendingContainerContentResolvers.push(onContent);
      });
    }
    return this.openContainer;
  }

  async closeOpenContainer() {
    if (!this.openContainer || !this.client) return;
    const win = this.openContainer;
    this.openContainer = null;
    try {
      this.client.queue('container_close', {
        window_id: win.window_id,
        window_type: win.window_type,
        server: false,
      });
      await new Promise((r) => setTimeout(r, 120));
    } catch {
      // ignore
    }
  }

  /**
   * Send a single Bedrock 1.26.70 item_stack_request `place` action and wait for item_stack_response.
   */
  async sendStackPlaceAction({ srcContainerId, srcSlot, srcStackId, dstContainerId, dstSlot, dstStackId, count }) {
    const reqId = this.nextStackRequestId;
    this.nextStackRequestId -= 2; // Bedrock requires odd negative request IDs (-1, -3, -5, ...)
    const respPromise = new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pendingStackResponseResolvers.delete(reqId);
        resolve(null);
      }, 1500);
      this.pendingStackResponseResolvers.set(reqId, (resp) => {
        clearTimeout(timer);
        resolve(resp);
      });
    });

    this.client.queue('item_stack_request', {
      requests: [
        {
          request_id: reqId,
          actions: [
            {
              type_id: 'place',
              legacy_type_id: 1,
              count: Math.max(1, Math.min(64, Number(count))),
              source: {
                slot_type: { container_id: srcContainerId, dynamic_container_id: undefined },
                slot: Number(srcSlot),
                stack_id: Number(srcStackId || 0),
              },
              destination: {
                slot_type: { container_id: dstContainerId, dynamic_container_id: undefined },
                slot: Number(dstSlot),
                stack_id: Number(dstStackId || 0),
              },
            },
          ],
          custom_names: [],
          cause: 'chat_public',
        },
      ],
    });

    return respPromise;
  }

  /**
   * Send a Bedrock 1.26.70 item_stack_request `swap` action (swaps two inventory slots even when hotbar is full!).
   */
  async sendStackSwapAction({ srcContainerId, srcSlot, srcStackId, dstContainerId, dstSlot, dstStackId }) {
    const reqId = this.nextStackRequestId;
    this.nextStackRequestId -= 2;
    const respPromise = new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pendingStackResponseResolvers.delete(reqId);
        resolve(null);
      }, 1500);
      this.pendingStackResponseResolvers.set(reqId, (resp) => {
        clearTimeout(timer);
        resolve(resp);
      });
    });

    this.client.queue('item_stack_request', {
      requests: [
        {
          request_id: reqId,
          actions: [
            {
              type_id: 'swap',
              legacy_type_id: 2,
              source: {
                slot_type: { container_id: srcContainerId, dynamic_container_id: undefined },
                slot: Number(srcSlot),
                stack_id: Number(srcStackId || 0),
              },
              destination: {
                slot_type: { container_id: dstContainerId, dynamic_container_id: undefined },
                slot: Number(dstSlot),
                stack_id: Number(dstStackId || 0),
              },
            },
          ],
          custom_names: [],
          cause: 'chat_public',
        },
      ],
    });

    return respPromise;
  }

  /**
   * Scan the immediate 3x3x2 area around a center position (default: Steve's feet) to detect a real chest/barrel!
   * Immediately closes the chest after detection and returns its exact coordinates.
   */
  async findAdjacentChest(centerPos = null) {
    this.ensureSpawned();
    const pos = centerPos || this.position;
    const fx = Math.floor(pos.x);
    const fy = Math.floor(pos.y - 1.62);
    const fz = Math.floor(pos.z);

    // Walk close to centerPos first if > 3 blocks away
    if (Math.hypot(this.position.x - (fx + 0.5), this.position.z - (fz + 0.5)) > 3.0) {
      await this.walkTo({ x: fx + 0.5, z: fz + 0.5, stopRadius: 2.2, maxDurationMs: 5000 });
    }

    const candidates = [];
    for (const dy of [0, 1, -1]) {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          const d2 = dx * dx + dz * dz + dy * dy * 2;
          if (d2 > 5) continue;
          candidates.push({ x: fx + dx, y: fy + dy, z: fz + dz, d2 });
        }
      }
    }
    candidates.sort((a, b) => a.d2 - b.d2);

    for (const c of candidates) {
      const opened = await this.openContainerAt(c.x, c.y, c.z, 350);
      if (opened) {
        const coords = opened.coordinates || { x: c.x, y: c.y, z: c.z };
        await this.closeOpenContainer();
        return { x: Math.floor(coords.x), y: Math.floor(coords.y), z: Math.floor(coords.z), windowType: opened.window_type };
      }
    }
    return null;
  }

  /**
   * Walk to a chest (registered or explicit coordinates), open it, and deposit excess collected items!
   */
  async depositExcessToChest(chestPos, { keepBuildBlocks = true, maxStacks = 12 } = {}) {
    this.ensureSpawned();
    const stashable = this.getStashableSlots({ keepBuildBlocks }).slice(0, maxStacks);
    if (!stashable.length) {
      return { deposited: 0, items: [], reason: 'No excess items to stash (keeping tools, food, map & build blocks).' };
    }

    const cx = Math.floor(chestPos.x);
    const cy = Math.floor(chestPos.y);
    const cz = Math.floor(chestPos.z);

    // Walk within 3D reach of the chest (stop at ~2.4 blocks so we don't stand on top of it)
    const dist3d = Math.hypot(this.position.x - (cx + 0.5), this.position.y - (cy + 1.0), this.position.z - (cz + 0.5));
    if (dist3d > 4.2) {
      const tr = await this.travelTo({ x: cx + 0.5, y: cy + 1.0, z: cz + 0.5, stopRadius: 2.4, sprint: true, maxDurationMs: 22000 });
      const after3d = Math.hypot(this.position.x - (cx + 0.5), this.position.y - (cy + 1.0), this.position.z - (cz + 0.5));
      if (!tr.arrived && after3d > 4.8) {
        const dy = Math.round(cy - (this.position.y - 1.62));
        return {
          deposited: 0,
          opened: false,
          items: [],
          reason: `Could not reach chest "${chestPos.name || 'Chest'}" (${after3d.toFixed(1)}m away${dy > 2 ? `, it is ${dy} blocks higher than me!` : ', terrain blocked!'}).`,
        };
      }
    }

    const opened = await this.openContainerAt(cx, cy, cz, 1800);
    if (!opened) {
      this.log(`depositExcessToChest: failed to open chest "${chestPos.name || 'Chest'}" at (${cx},${cy},${cz}) from (${this.position.x.toFixed(1)},${this.position.y.toFixed(1)},${this.position.z.toFixed(1)})`);
      return {
        deposited: 0,
        opened: false,
        items: [],
        reason: `Could not open chest at (${cx}, ${cy}, ${cz}) — too far or blocked by terrain!`,
      };
    }

    const depositedItems = [];
    try {
      const chestSlots = Array.isArray(opened.slots) ? opened.slots : new Array(27).fill(null);
      const dstContainerId = opened.container_id && opened.container_id !== 'anvil_input' ? opened.container_id : 'container';
      this.log(`depositExcessToChest: opened "${chestPos.name || 'Chest'}" container_id=${dstContainerId} chestSlots=${chestSlots.length} stashable=${stashable.length}`);

      for (const item of stashable) {
        const rawSrc = this.inventorySlots[item.slot];
        if (!rawSrc || !rawSrc.network_id || !rawSrc.count) continue;

        // Find either a matching partial stack or an empty slot in the chest
        let dstSlot = chestSlots.findIndex(
          (s) => s && s.network_id === rawSrc.network_id && (s.metadata ?? 0) === (rawSrc.metadata ?? 0) && s.count + rawSrc.count <= 64
        );
        if (dstSlot < 0) {
          dstSlot = chestSlots.findIndex((s) => !s || !s.network_id || !s.count);
        }
        if (dstSlot < 0) break; // chest is full!

        const dstRaw = chestSlots[dstSlot];
        const srcStackId = rawSrc.has_stack_id ? Number(rawSrc.stack_id) : 0;
        const dstStackId = dstRaw?.has_stack_id ? Number(dstRaw.stack_id) : 0;

        // Try combined `hotbar_and_inventory` first; fallback to `hotbar` / `inventory` if server rejects
        let resp = await this.sendStackPlaceAction({
          srcContainerId: 'hotbar_and_inventory',
          srcSlot: item.slot,
          srcStackId,
          dstContainerId,
          dstSlot,
          dstStackId,
          count: rawSrc.count,
        });

        if (!resp || resp.status !== 'ok') {
          const fallbackContainer = item.slot < 9 ? 'hotbar' : 'inventory';
          resp = await this.sendStackPlaceAction({
            srcContainerId: fallbackContainer,
            srcSlot: item.slot,
            srcStackId,
            dstContainerId,
            dstSlot,
            dstStackId,
            count: rawSrc.count,
          });
        }

        if (resp && resp.status === 'ok') {
          depositedItems.push({ name: item.name.replace('minecraft:', ''), count: rawSrc.count });
          // Update local snapshots immediately so next loop iteration doesn't reuse the same chest slot
          chestSlots[dstSlot] = dstRaw
            ? { ...dstRaw, count: dstRaw.count + rawSrc.count }
            : { ...rawSrc };
          this.inventorySlots[item.slot] = null;
          await new Promise((r) => setTimeout(r, 90));
        } else {
          this.log(`depositExcessToChest: stack_request rejected for slot ${item.slot} (${item.name}) -> ${resp ? resp.status : 'timeout'}`);
        }
      }
    } finally {
      await this.closeOpenContainer();
    }

    this.log(`depositExcessToChest: finished deposited=${depositedItems.length} stacks into "${chestPos.name || 'Chest'}"`);

    const res = {
      deposited: depositedItems.length,
      items: depositedItems,
      chest: { x: cx, y: cy, z: cz, name: chestPos.name || 'Chest' },
    };
    return res;
  }

  /**
   * Multi-hop long-range walker with uphill jumping & wide detour arcs around cliffs/walls!
   */
  async travelTo({ x, y = null, z, stopRadius = 2.6, sprint = true, maxDurationMs = 30000 }) {
    this.ensureSpawned();
    this.followPlayer({ stop: true });
    const deadline = Date.now() + Math.max(4000, Math.min(60000, maxDurationMs));
    let stuckHops = 0;
    const detourAngles = [Math.PI / 3, -Math.PI / 3, (2 * Math.PI) / 3, (-2 * Math.PI) / 3];

    while (Date.now() < deadline) {
      const horizDist = Math.hypot(x - this.position.x, z - this.position.z);
      const vertGap = y != null ? Math.abs(y - this.position.y) : 0;
      if (horizDist <= stopRadius && vertGap <= 3.0) {
        return { arrived: true, distanceRemaining: Number(horizDist.toFixed(1)), position: { ...this.position } };
      }
      const startPos = { x: this.position.x, y: this.position.y, z: this.position.z };
      const hopMs = Math.min(3500, Math.max(1200, deadline - Date.now()));
      const res = await this.walkTo({ x, y, z, stopRadius, sprint: sprint && horizDist > 5, maxDurationMs: hopMs });
      if (res.arrived && (y == null || Math.abs(y - this.position.y) <= 3.0)) {
        return { arrived: true, distanceRemaining: res.distanceRemaining, position: { ...this.position } };
      }

      const moved = Math.hypot(this.position.x - startPos.x, this.position.z - startPos.z);
      const climbed = this.position.y - startPos.y;
      if (moved < 1.1 && climbed < 0.8) {
        // Detour wide around the cliff/wall instead of slamming straight into the same block!
        const baseAngle = Math.atan2(z - this.position.z, x - this.position.x);
        const offset = detourAngles[stuckHops % detourAngles.length];
        const detourDist = 6 + (stuckHops % 2) * 4;
        const dx = this.position.x + Math.cos(baseAngle + offset) * detourDist;
        const dz = this.position.z + Math.sin(baseAngle + offset) * detourDist;
        stuckHops++;
        await this.walkTo({ x: dx, y, z: dz, stopRadius: 1.5, sprint: true, maxDurationMs: 2400 });
        if (stuckHops >= 5) break;
      } else {
        stuckHops = 0;
      }
    }
    const remaining = Math.hypot(x - this.position.x, z - this.position.z);
    return {
      arrived: remaining <= stopRadius && (y == null || Math.abs(y - this.position.y) <= 3.0),
      distanceRemaining: Number(remaining.toFixed(1)),
      position: { ...this.position },
    };
  }

  /**
   * Count total placeable building blocks across hotbar + backpack.
   */
  countBuildingBlocks() {
    const inv = this.getInventory();
    const all = [...inv.hotbar, ...inv.backpack];
    let hotbarBlocks = 0;
    let totalBlocks = 0;
    for (const item of all) {
      const isBlock =
        BUILDING_BLOCK_REGEX.test(item.name) ||
        (item.blockRuntimeId > 0 && !/:(chest|crafting_table|furnace|cake|bed|sapling)$/.test(item.name));
      if (isBlock) {
        totalBlocks += item.count;
        if (item.slot < 9) hotbarBlocks += item.count;
      }
    }
    return { hotbarBlocks, totalBlocks };
  }

  /**
   * Ensure a specific item matching `regex` is in Steve's hotbar (0..8).
   * If it is already in hotbar, returns its slot immediately; if it is in backpack (9..35),
   * moves/swaps it into hotbar via item_stack_request!
   */
  async ensureHotbarHasMatchingItem(regex) {
    const inv = this.getInventory();
    const inHotbar = inv.hotbar.find((i) => regex.test(i.name));
    if (inHotbar) return { found: true, slot: inHotbar.slot, item: inHotbar };

    const inBackpack = inv.backpack.find((i) => regex.test(i.name));
    if (!inBackpack) return { found: false };

    const rawSrc = this.inventorySlots[inBackpack.slot];
    if (!rawSrc) return { found: false };

    let emptyHotbarSlot = -1;
    for (let s = 0; s < 9; s++) {
      if (!this.inventorySlots[s] || !this.inventorySlots[s].network_id) {
        emptyHotbarSlot = s;
        break;
      }
    }

    if (emptyHotbarSlot >= 0) {
      let resp = await this.sendStackPlaceAction({
        srcContainerId: 'hotbar_and_inventory',
        srcSlot: inBackpack.slot,
        srcStackId: rawSrc.has_stack_id ? Number(rawSrc.stack_id) : 0,
        dstContainerId: 'hotbar_and_inventory',
        dstSlot: emptyHotbarSlot,
        dstStackId: 0,
        count: rawSrc.count,
      });
      if (!resp || resp.status !== 'ok') {
        resp = await this.sendStackPlaceAction({
          srcContainerId: 'inventory',
          srcSlot: inBackpack.slot,
          srcStackId: rawSrc.has_stack_id ? Number(rawSrc.stack_id) : 0,
          dstContainerId: 'hotbar',
          dstSlot: emptyHotbarSlot,
          dstStackId: 0,
          count: rawSrc.count,
        });
      }
      if (resp && resp.status === 'ok') {
        this.inventorySlots[emptyHotbarSlot] = { ...rawSrc };
        this.inventorySlots[inBackpack.slot] = null;
        return { found: true, moved: true, slot: emptyHotbarSlot, item: this.formatItem(rawSrc) };
      }
    }

    // All 9 hotbar slots full -> swap with a non-sword/non-food hotbar slot (prefer dirt/junk/slot 8..0)
    let swapSlot = -1;
    for (let s = 8; s >= 0; s--) {
      const it = this.formatItem(this.inventorySlots[s]);
      if (!it) { swapSlot = s; break; }
      if (/:(dirt|gravel|seeds|stick|rotten_flesh|egg)$/.test(it.name)) { swapSlot = s; break; }
    }
    if (swapSlot < 0) {
      for (let s = 8; s >= 0; s--) {
        const it = this.formatItem(this.inventorySlots[s]);
        if (it && !/(sword|pickaxe|axe|shovel)$/.test(it.name) && !EDIBLE_FOOD_REGEX.test(it.name)) {
          swapSlot = s;
          break;
        }
      }
    }
    if (swapSlot < 0) swapSlot = 8;
    const rawDst = this.inventorySlots[swapSlot];
    let resp = await this.sendStackSwapAction({
      srcContainerId: 'hotbar_and_inventory',
      srcSlot: inBackpack.slot,
      srcStackId: rawSrc.has_stack_id ? Number(rawSrc.stack_id) : 0,
      dstContainerId: 'hotbar_and_inventory',
      dstSlot: swapSlot,
      dstStackId: rawDst?.has_stack_id ? Number(rawDst.stack_id) : 0,
    });
    if (!resp || resp.status !== 'ok') {
      resp = await this.sendStackSwapAction({
        srcContainerId: 'inventory',
        srcSlot: inBackpack.slot,
        srcStackId: rawSrc.has_stack_id ? Number(rawSrc.stack_id) : 0,
        dstContainerId: 'hotbar',
        dstSlot: swapSlot,
        dstStackId: rawDst?.has_stack_id ? Number(rawDst.stack_id) : 0,
      });
    }
    if (resp && resp.status === 'ok') {
      this.inventorySlots[swapSlot] = { ...rawSrc };
      this.inventorySlots[inBackpack.slot] = rawDst ? { ...rawDst } : null;
      return { found: true, swapped: true, slot: swapSlot, item: this.formatItem(rawSrc) };
    }
    return { found: false };
  }

  /**
   * If Steve has building blocks in his backpack (9..35) but none in his hotbar (0..8),
   * move OR swap a stack into his hotbar (preferring real stone/wood blocks over dirt!).
   */
  async ensureHotbarHasBuildingBlock() {
    const pro = await this.ensureHotbarHasMatchingItem(PRO_BUILDING_BLOCK_REGEX);
    if (pro.found) return { moved: Boolean(pro.moved || pro.swapped), slot: pro.slot, item: pro.item?.name };
    const any = await this.ensureHotbarHasMatchingItem(BUILDING_BLOCK_REGEX);
    if (any.found) return { moved: Boolean(any.moved || any.swapped), slot: any.slot, item: any.item?.name };
    return { moved: false, reason: 'No building blocks in inventory.' };
  }

  /**
   * Walk to a supply chest (including chests inside Homebase — NEVER breaks or places blocks!),
   * open it, and withdraw building blocks / wood / tools / food into Steve's inventory!
   */
  async withdrawResourcesFromChest(chestPos, { resourceRegex = SUPPLY_RESOURCE_REGEX, maxStacks = 6 } = {}) {
    this.ensureSpawned();
    const cx = Math.floor(chestPos.x);
    const cy = Math.floor(chestPos.y);
    const cz = Math.floor(chestPos.z);

    const dist3d = Math.hypot(this.position.x - (cx + 0.5), this.position.y - (cy + 1.0), this.position.z - (cz + 0.5));
    if (dist3d > 4.2) {
      const travel = await this.travelTo({ x: cx + 0.5, y: cy + 1.0, z: cz + 0.5, stopRadius: 2.4, sprint: true, maxDurationMs: 28000 });
      const after3d = Math.hypot(this.position.x - (cx + 0.5), this.position.y - (cy + 1.0), this.position.z - (cz + 0.5));
      if (!travel.arrived && after3d > 4.8) {
        const dy = Math.round(cy - (this.position.y - 1.62));
        return {
          taken: 0,
          opened: false,
          items: [],
          reason: `Could not reach chest "${chestPos.name || 'Chest'}" at (${cx},${cy},${cz}) (${after3d.toFixed(1)}m away${dy > 2 ? `, its ${dy} blocks higher than me!` : ', cliff/terrain blocked!'}).`,
        };
      }
    }

    const opened = await this.openContainerAt(cx, cy, cz, 2000);
    if (!opened) {
      this.log(`withdrawResourcesFromChest: failed to open chest at (${cx},${cy},${cz})`);
      return {
        taken: 0,
        opened: false,
        items: [],
        reason: `Could not open chest at (${cx}, ${cy}, ${cz}) — too far or blocked!`,
      };
    }

    const takenItems = [];
    try {
      const chestSlots = Array.isArray(opened.slots) ? opened.slots : [];
      const srcContainerId = opened.container_id && opened.container_id !== 'anvil_input' ? opened.container_id : 'container';
      const nonEmptyInChest = chestSlots.filter((s) => s && s.network_id && s.count).length;
      this.log(`withdrawResourcesFromChest: opened (${cx},${cy},${cz}) container_id=${srcContainerId} nonEmptySlots=${nonEmptyInChest}`);

      // Prioritize: 0 = pro stone/wood building blocks, 1 = stations/furniture (crafting table, furnace, chest, bed, torch), 2 = food/tools, 3 = dirt (last resort!)
      const matchingSlots = [];
      for (let i = 0; i < chestSlots.length; i++) {
        const raw = chestSlots[i];
        if (!raw || !raw.network_id || !raw.count) continue;
        const name = this.resolveItemName(raw.network_id);
        if (!resourceRegex.test(name)) continue;
        const priority = PRO_BUILDING_BLOCK_REGEX.test(name)
          ? 0
          : FURNITURE_STATION_REGEX.test(name)
            ? 1
            : /:dirt$/.test(name)
              ? 3
              : 2;
        matchingSlots.push({ slot: i, raw, name, priority });
      }
      matchingSlots.sort((a, b) => a.priority - b.priority);

      for (const entry of matchingSlots) {
        if (takenItems.length >= maxStacks) break;

        // Pick an empty slot in Steve's inventory (prefer hotbar 0..8 first so blocks are ready to place!)
        let dstSlot = -1;
        for (let s = 0; s < 36; s++) {
          if (!this.inventorySlots[s] || !this.inventorySlots[s].network_id) {
            dstSlot = s;
            break;
          }
        }
        if (dstSlot < 0) break; // Steve's inventory is full!

        const srcStackId = entry.raw.has_stack_id ? Number(entry.raw.stack_id) : 0;
        let resp = await this.sendStackPlaceAction({
          srcContainerId,
          srcSlot: entry.slot,
          srcStackId,
          dstContainerId: 'hotbar_and_inventory',
          dstSlot,
          dstStackId: 0,
          count: entry.raw.count,
        });
        if (!resp || resp.status !== 'ok') {
          const fallbackDst = dstSlot < 9 ? 'hotbar' : 'inventory';
          resp = await this.sendStackPlaceAction({
            srcContainerId,
            srcSlot: entry.slot,
            srcStackId,
            dstContainerId: fallbackDst,
            dstSlot,
            dstStackId: 0,
            count: entry.raw.count,
          });
        }
        if (resp && resp.status === 'ok') {
          takenItems.push({ name: entry.name.replace('minecraft:', ''), count: entry.raw.count });
          this.inventorySlots[dstSlot] = { ...entry.raw };
          chestSlots[entry.slot] = null;
          await new Promise((r) => setTimeout(r, 90));
        }
      }
    } finally {
      await this.closeOpenContainer();
    }

    return {
      taken: takenItems.length,
      items: takenItems,
      chest: { x: cx, y: cy, z: cz, name: chestPos.name || 'SupplyChest' },
    };
  }

  /**
   * Match an inventory item name against a Bedrock RecipeIngredient (supports `name` AND `item_tag`!).
   */
  itemMatchesIngredient(itemName, ing) {
    if (!itemName || !ing) return false;
    if (ing.descriptor_type === 'name' && ing.name) {
      return itemName === ing.name || itemName.endsWith(`:${ing.name.replace('minecraft:', '')}`);
    }
    if (ing.descriptor_type === 'item_tag' && ing.tag) {
      const tag = String(ing.tag).toLowerCase();
      if (tag.includes('planks')) return /_planks$|:planks$/.test(itemName);
      if (tag.includes('logs') || tag.includes('wood')) return /_(log|wood|stem)$|:log2?$/.test(itemName);
      if (tag.includes('stone_crafting_materials') || tag.includes('stone_tool_materials')) {
        return /:(cobblestone|cobbled_deepslate|blackstone)$/.test(itemName);
      }
      if (tag.includes('coals')) return /:(coal|charcoal)$/.test(itemName);
      if (tag.includes('wool')) return /wool$/.test(itemName);
      const tail = tag.replace(/^minecraft:/, '');
      return itemName.includes(tail);
    }
    return false;
  }

  /**
   * Scan adjacent blocks for an existing crafting table (`window_type === 'workbench'`).
   */
  async findAdjacentCraftingTable(centerPos = null) {
    this.ensureSpawned();
    const pos = centerPos || this.position;
    const fx = Math.floor(pos.x);
    const fy = Math.floor(pos.y - 1.62);
    const fz = Math.floor(pos.z);

    const candidates = [];
    for (const dy of [0, 1, -1]) {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          const d2 = dx * dx + dz * dz + dy * dy * 2;
          if (d2 > 5) continue;
          candidates.push({ x: fx + dx, y: fy + dy, z: fz + dz, d2 });
        }
      }
    }
    candidates.sort((a, b) => a.d2 - b.d2);

    for (const c of candidates) {
      const opened = await this.openContainerAt(c.x, c.y, c.z, 320);
      if (opened) {
        if (opened.window_type === 'workbench') {
          this.rules?.addCraftingTable({
            name: `CraftingTable_${c.x}_${c.z}`,
            x: c.x,
            y: c.y,
            z: c.z,
            dimension: this.dimension,
          });
          return { x: c.x, y: c.y, z: c.z, opened };
        }
        await this.closeOpenContainer();
      }
    }
    return null;
  }

  /**
   * Look for an existing Crafting Table within `maxRadius` (default 20 blocks).
   * If NONE exists within 20 blocks, automatically CRAFT one (converting logs -> planks -> crafting_table
   * in the 2x2 inventory grid if needed), PLACE it safely in the base / Approved Build Zone,
   * register it in world-rules.json, and open it!
   */
  async findOrMakeCraftingTable(maxRadius = 20) {
    this.ensureSpawned();

    // 1. Check already-registered crafting tables within 20 blocks!
    const known = this.rules?.getNearestCraftingTable(this.position, maxRadius);
    if (known) {
      if (Math.hypot(this.position.x - (known.x + 0.5), this.position.z - (known.z + 0.5)) > 3.5) {
        await this.travelTo({ x: known.x + 0.5, y: known.y + 1, z: known.z + 0.5, stopRadius: 2.2, sprint: true, maxDurationMs: 12000 });
      }
      const opened = await this.openContainerAt(known.x, known.y, known.z, 1200);
      if (opened && opened.window_type === 'workbench') {
        return { opened: true, source: 'saved', pos: known };
      }
      if (opened) await this.closeOpenContainer();
    }

    // 2. Scan immediately around Steve's current position
    const rightHere = await this.findAdjacentCraftingTable(this.position);
    if (rightHere) {
      return { opened: true, source: 'adjacent', pos: rightHere };
    }

    // 3. Check nearby landmarks within 20 blocks (Steve's base corner & nearby chests)
    const probes = [];
    const base = this.rules?.getSteveBase();
    if (base?.origin) {
      const d = Math.hypot(this.position.x - (base.origin.x + 2), this.position.z - (base.origin.z + 2));
      if (d <= maxRadius) probes.push({ x: base.origin.x + 2, y: base.origin.y + 1.62, z: base.origin.z + 2 });
    }
    const nearChest = this.rules?.getNearestChest(this.position, maxRadius) || this.rules?.getNearestSupplyChest(this.position, maxRadius);
    if (nearChest) {
      probes.push({ x: nearChest.x + 0.5, y: nearChest.y + 1.62, z: nearChest.z + 0.5 });
    }
    for (const p of probes) {
      await this.travelTo({ x: p.x, y: p.y, z: p.z, stopRadius: 2.2, sprint: true, maxDurationMs: 8000 });
      const found = await this.findAdjacentCraftingTable(this.position);
      if (found) {
        return { opened: true, source: 'scanned_within_20b', pos: found };
      }
    }

    // 4. NO crafting table found within 20 blocks -> CRAFT ONE ON THE SPOT & PLACE IT!
    let tableItem = await this.ensureHotbarHasMatchingItem(/:crafting_table$/);
    if (!tableItem.found) {
      // Count planks; if < 4 planks but Steve has wood logs, craft planks first!
      const invNow = this.getInventory();
      const allNow = [...invNow.hotbar, ...invNow.backpack];
      const plankCount = allNow.filter((i) => /_planks$|:planks$/.test(i.name)).reduce((s, i) => s + i.count, 0);
      const hasLogs = allNow.some((i) => /_log$|:log$|:log2$|_wood$/.test(i.name));
      if (plankCount < 4 && hasLogs) {
        await this.craftItem('planks', 2);
      }
      const craftedTable = await this.craftItem('crafting_table', 1);
      if (!craftedTable.crafted) {
        return {
          opened: false,
          reason: `No crafting table within ${maxRadius} blocks, and couldn't craft one (${craftedTable.reason || 'need 4 planks or 1 wood log'})!`,
        };
      }
      tableItem = await this.ensureHotbarHasMatchingItem(/:crafting_table$/);
    }

    if (!tableItem.found) {
      return { opened: false, reason: 'Crafted crafting_table but could not move it to hotbar.' };
    }

    // Make sure we are inside an Approved Build Zone before placing the new Crafting Table!
    if (this.rules && !this.rules.checkApprovedBuild(this.position)) {
      const targetSpot = base?.origin
        ? { x: base.origin.x + 2, y: base.origin.y + 1, z: base.origin.z + 2 }
        : this.rules.data.approvedBuildZones[0]
          ? {
              x: Math.round((this.rules.data.approvedBuildZones[0].min.x + this.rules.data.approvedBuildZones[0].max.x) / 2),
              y: this.position.y,
              z: Math.round((this.rules.data.approvedBuildZones[0].min.z + this.rules.data.approvedBuildZones[0].max.z) / 2),
            }
          : null;
      if (targetSpot) {
        await this.travelTo({ x: targetSpot.x, y: targetSpot.y, z: targetSpot.z, stopRadius: 2.2, sprint: true, maxDurationMs: 14000 });
      }
    }

    const fx = Math.floor(this.position.x);
    const fy = Math.floor(this.position.y - 1.62);
    const fz = Math.floor(this.position.z);
    for (const off of [{ x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: 1 }, { x: 0, z: -1 }, { x: 1, z: 1 }]) {
      try {
        const placed = await this.placeBlock({ x: fx + off.x, y: fy - 1, z: fz + off.z, face: 'up', slot: tableItem.slot });
        if (placed.placed) {
          this.rules?.addCraftingTable({
            name: 'SteveCraftedTable',
            x: placed.placedAt.x,
            y: placed.placedAt.y,
            z: placed.placedAt.z,
            dimension: this.dimension,
          });
          const opened = await this.openContainerAt(placed.placedAt.x, placed.placedAt.y, placed.placedAt.z, 1500);
          if (opened && opened.window_type === 'workbench') {
            return { opened: true, source: 'crafted_and_placed', pos: placed.placedAt };
          }
        }
      } catch { /* respect Protected Zones */ }
    }

    return {
      opened: false,
      reason: 'Crafted a Crafting Table, but need to be inside an Approved Build Zone to place it down!',
    };
  }

  /**
   * REAL Bedrock 1.26.70 Crafting Engine (`item_stack_request`: `craft_recipe` + `consume` + `place`)!
   * Supports BOTH 2x2 inventory crafting (planks, crafting_table, stick, torch) anywhere
   * AND 3x3 crafting table crafting (tools, sword, shield, armor, furnace, chest, bed, door, bread, etc.)!
   */
  async craftItem(targetQuery, times = 1) {
    this.ensureSpawned();
    if (Date.now() < this.craftDisabledUntil) {
      return {
        crafted: false,
        reason: 'Crafting temporarily paused after a Realm protocol mismatch — staying online safely!',
      };
    }
    const q = String(targetQuery || '').toLowerCase().trim().replace(/[\s-]+/g, '_');
    if (!q) return { crafted: false, reason: 'Specify an item to craft (e.g. planks, stick, crafting_table, stone_pickaxe, furnace, chest, shield, torch).' };

    // Resolve friendly aliases (e.g. "planks" -> oak_planks / spruce_planks matching what logs Steve holds!)
    const candidateOutputs = [];
    for (const [outName, list] of this.recipesByOutput.entries()) {
      const short = outName.replace('minecraft:', '');
      if (short === q || outName === q) candidateOutputs.unshift({ outName, list, exact: true });
      else if (short.includes(q)) candidateOutputs.push({ outName, list, exact: false });
    }
    if (!candidateOutputs.length) {
      return { crafted: false, reason: `No Bedrock recipe found matching "${targetQuery}" (${this.recipesByOutput.size} recipes indexed).` };
    }

    const craftTimes = Math.max(1, Math.min(16, Number(times) || 1));

    // Find a recipe whose ingredients Steve ACTUALLY holds right now!
    let chosen = null;
    let chosenPlan = null;

    for (const group of candidateOutputs) {
      for (const recipe of group.list) {
        if (recipe.block && recipe.block !== 'crafting_table') continue;
        // Compute available consumption plan from current inventorySlots (0..35)
        const tempCounts = this.inventorySlots.map((it) => (it?.network_id ? it.count : 0));
        const consumeSteps = [];
        let ok = true;

        for (const ing of recipe.inputs) {
          let need = (Number(ing.count) || 1) * craftTimes;
          for (let s = 0; s < 36 && need > 0; s++) {
            const raw = this.inventorySlots[s];
            if (!raw || !raw.network_id || tempCounts[s] <= 0) continue;
            const name = this.resolveItemName(raw.network_id);
            if (!this.itemMatchesIngredient(name, ing)) continue;
            const take = Math.min(tempCounts[s], need);
            tempCounts[s] -= take;
            need -= take;
            const existingStep = consumeSteps.find((c) => c.slot === s);
            if (existingStep) existingStep.count += take;
            else consumeSteps.push({ slot: s, count: take, stackId: raw.has_stack_id ? Number(raw.stack_id) : 0 });
          }
          if (need > 0) {
            ok = false;
            break;
          }
        }
        if (ok && consumeSteps.length > 0) {
          chosen = { outName: group.outName, recipe };
          chosenPlan = consumeSteps;
          break;
        }
      }
      if (chosen) break;
    }

    if (!chosen) {
      return {
        crafted: false,
        reason: `Not enough ingredients in inventory to craft ${craftTimes}x "${targetQuery}"!`,
      };
    }

    // Find an empty slot for crafted output
    let dstSlot = -1;
    for (let s = 0; s < 36; s++) {
      if (!this.inventorySlots[s] || !this.inventorySlots[s].network_id) {
        dstSlot = s;
        break;
      }
    }
    if (dstSlot < 0) {
      return { crafted: false, reason: 'Inventory is full — stash items in a chest before crafting!' };
    }

    // If recipe requires a 3x3 Crafting Table, search within 20 blocks — and if none exists, CRAFT & PLACE ONE!
    let openedWorkbench = false;
    if (!chosen.recipe.fits2x2) {
      const wb = await this.findOrMakeCraftingTable(20);
      if (wb.opened) {
        openedWorkbench = true;
      } else {
        return {
          crafted: false,
          needsCraftingTable: true,
          reason: wb.reason || `Could not find or make a Crafting Table within 20 blocks to craft "${chosen.outName.replace('minecraft:', '')}".`,
        };
      }
    }

    try {
      const reqId = this.nextStackRequestId;
      this.nextStackRequestId -= 2;
      const outTotal = Math.min(64, chosen.recipe.outputCount * craftTimes);

      // Build RecipeIngredient2[] descriptors from the exact items being consumed!
      const autoIngredients = [];
      for (const c of chosenPlan) {
        const raw = this.inventorySlots[c.slot];
        const itemName = raw ? this.resolveItemName(raw.network_id) : null;
        if (!itemName) continue;
        const existing = autoIngredients.find((a) => a.name === itemName);
        if (existing) existing.count += c.count;
        else {
          autoIngredients.push({
            type: 'name',
            legacy_type: 1,
            name: itemName,
            metadata: 0,
            count: c.count,
          });
        }
      }

      // Bedrock 1.26.70 ItemStackRequestActionType legacy IDs:
      // 1=place, 2=swap, 5=consume, 12=craft_recipe, 13=craft_recipe_auto
      const actions = [
        {
          type_id: 'craft_recipe_auto',
          legacy_type_id: 13,
          recipe_network_id: chosen.recipe.networkId,
          times_crafted: craftTimes,
          ingredients: autoIngredients,
        },
        ...chosenPlan.map((c) => ({
          type_id: 'consume',
          legacy_type_id: 5,
          count: c.count,
          source: {
            slot_type: { container_id: 'hotbar_and_inventory', dynamic_container_id: undefined },
            slot: c.slot,
            stack_id: c.stackId,
          },
        })),
        {
          type_id: 'place',
          legacy_type_id: 1,
          count: outTotal,
          source: {
            slot_type: { container_id: 'creative_output', dynamic_container_id: undefined },
            slot: 50,
            stack_id: reqId,
          },
          destination: {
            slot_type: { container_id: 'hotbar_and_inventory', dynamic_container_id: undefined },
            slot: dstSlot,
            stack_id: 0,
          },
        },
      ];

      const respPromise = new Promise((resolve) => {
        const timer = setTimeout(() => {
          this.pendingStackResponseResolvers.delete(reqId);
          resolve(null);
        }, 2000);
        this.pendingStackResponseResolvers.set(reqId, (resp) => {
          clearTimeout(timer);
          resolve(resp);
        });
      });

      this.client.queue('item_stack_request', {
        requests: [{ request_id: reqId, actions, custom_names: [], cause: 'chat_public' }],
      });

      const resp = await respPromise;
      this.log(`craftItem(${chosen.outName} x${outTotal}, netId=${chosen.recipe.networkId}) -> status=${resp?.status ?? 'timeout'}`);
      if (!resp || this.state !== 'spawned') {
        this.craftDisabledUntil = Date.now() + 10 * 60 * 1000;
        this.log('Circuit-breaker tripped on craftItem (10 min cooldown) so Steve never disconnects in a loop!');
      }
      if (resp && resp.status === 'ok') {
        await new Promise((r) => setTimeout(r, 150));
        return {
          crafted: true,
          item: chosen.outName.replace('minecraft:', ''),
          count: outTotal,
          usedWorkbench: openedWorkbench,
        };
      }
      return {
        crafted: false,
        item: chosen.outName.replace('minecraft:', ''),
        status: resp?.status ?? 'timeout',
        reason: `Realm returned status=${resp?.status ?? 'timeout'} crafting ${chosen.outName.replace('minecraft:', '')}.`,
      };
    } finally {
      if (openedWorkbench && this.state === 'spawned') await this.closeOpenContainer();
    }
  }

  /**
   * Equip the best armor pieces from inventory directly into Bedrock Armor slots (0=helmet, 1=chest, 2=legs, 3=boots)!
   * Pass { onlyPart: 'helmet'|'chestplate'|'leggings'|'boots' } to equip just one piece.
   * Includes a Bedrock right-click (`click_air`) fallback so armor equips reliably even if stack swap is rejected!
   */
  async equipArmor({ onlyPart = null } = {}) {
    this.ensureSpawned();
    const tiers = ['netherite', 'diamond', 'iron', 'chainmail', 'golden', 'leather'];
    const allParts = [
      { slot: 0, suffix: 'helmet' },
      { slot: 1, suffix: 'chestplate' },
      { slot: 2, suffix: 'leggings' },
      { slot: 3, suffix: 'boots' },
    ];
    const parts = onlyPart ? allParts.filter((p) => p.suffix === onlyPart) : allParts;
    const inv = this.getInventory();
    const all = [...inv.hotbar, ...inv.backpack];
    const equipped = [];

    for (const p of parts) {
      const curName = this.formatItem(this.armorSlots[p.slot])?.name || '';
      const curRank = tiers.findIndex((t) => curName.endsWith(`:${t}_${p.suffix}`));
      for (let r = 0; r < tiers.length; r++) {
        if (curRank >= 0 && r >= curRank) break; // already wearing equal or better armor!
        const candidate = all.find((i) => i.name.endsWith(`:${tiers[r]}_${p.suffix}`));
        if (!candidate) continue;
        const rawSrc = this.inventorySlots[candidate.slot];
        if (!rawSrc) continue;
        const rawDst = this.armorSlots[p.slot];

        const resp = rawDst
          ? await this.sendStackSwapAction({
              srcContainerId: 'hotbar_and_inventory',
              srcSlot: candidate.slot,
              srcStackId: rawSrc.has_stack_id ? Number(rawSrc.stack_id) : 0,
              dstContainerId: 'armor',
              dstSlot: p.slot,
              dstStackId: rawDst.has_stack_id ? Number(rawDst.stack_id) : 0,
            })
          : await this.sendStackPlaceAction({
              srcContainerId: 'hotbar_and_inventory',
              srcSlot: candidate.slot,
              srcStackId: rawSrc.has_stack_id ? Number(rawSrc.stack_id) : 0,
              dstContainerId: 'armor',
              dstSlot: p.slot,
              dstStackId: 0,
              count: 1,
            });
        if (resp && resp.status === 'ok') {
          this.armorSlots[p.slot] = { ...rawSrc };
          this.inventorySlots[candidate.slot] = rawDst ? { ...rawDst } : null;
          equipped.push(candidate.name.replace('minecraft:', ''));
          await new Promise((res) => setTimeout(res, 90));
        } else {
          // Fallback: pull armor piece into hotbar and right-click in air to equip directly in Bedrock!
          const pulled = await this.ensureHotbarHasMatchingItem(new RegExp(`:${tiers[r]}_${p.suffix}$`));
          if (pulled.found) {
            this.selectHotbarSlot(pulled.slot);
            await new Promise((res) => setTimeout(res, 80));
            const heldArmor = this.inventorySlots[pulled.slot] || EMPTY_ITEM;
            this.client.queue('inventory_transaction', {
              transaction: {
                legacy: { legacy_request_id: 0 },
                transaction_type: 'item_use',
                actions: [],
                transaction_data: {
                  action_type: 'click_air',
                  trigger_type: 'unknown',
                  block_position: { x: 0, y: 0, z: 0 },
                  face: 255,
                  hotbar_slot: pulled.slot,
                  hand: 'main_hand',
                  held_item: heldArmor,
                  player_pos: { x: this.position.x, y: this.position.y, z: this.position.z },
                  click_pos: { x: 0, y: 0, z: 0 },
                  block_runtime_id: 0,
                  client_prediction: 'success',
                  client_cooldown_state: 'off',
                },
              },
            });
            await new Promise((res) => setTimeout(res, 220));
            const afterArmor = this.formatItem(this.armorSlots[p.slot])?.name || '';
            if (afterArmor.endsWith(`:${tiers[r]}_${p.suffix}`) || !this.inventorySlots[pulled.slot]?.network_id) {
              equipped.push(candidate.name.replace('minecraft:', ''));
            }
          }
        }
        break;
      }
    }
    return { equippedCount: equipped.length, equipped };
  }

  /**
   * Equip a Shield, Totem of Undying, or Map directly into Steve's Bedrock Offhand slot (container_id: 'offhand', slot 0)!
   */
  async equipOffhand(preferred = 'shield') {
    this.ensureSpawned();
    const order =
      preferred === 'totem'
        ? [/:totem_of_undying$/, /:shield$/, /:filled_map$/]
        : [/:shield$/, /:totem_of_undying$/, /:filled_map$/];
    const inv = this.getInventory();
    const all = [...inv.hotbar, ...inv.backpack];
    let match = null;
    for (const rx of order) {
      match = all.find((i) => rx.test(i.name));
      if (match) break;
    }
    if (!match) return { equipped: false, reason: `No ${preferred} found in inventory.` };
    const rawSrc = this.inventorySlots[match.slot];
    if (!rawSrc) return { equipped: false, reason: 'Source slot empty.' };
    const rawDst = this.offhandSlot;

    const tryOffhandSlot = async (offhandSlotIdx) =>
      rawDst
        ? await this.sendStackSwapAction({
            srcContainerId: 'hotbar_and_inventory',
            srcSlot: match.slot,
            srcStackId: rawSrc.has_stack_id ? Number(rawSrc.stack_id) : 0,
            dstContainerId: 'offhand',
            dstSlot: offhandSlotIdx,
            dstStackId: rawDst.has_stack_id ? Number(rawDst.stack_id) : 0,
          })
        : await this.sendStackPlaceAction({
            srcContainerId: 'hotbar_and_inventory',
            srcSlot: match.slot,
            srcStackId: rawSrc.has_stack_id ? Number(rawSrc.stack_id) : 0,
            dstContainerId: 'offhand',
            dstSlot: offhandSlotIdx,
            dstStackId: 0,
            count: 1,
          });

    // BDS 1.26.x uses slot 1 for the offhand UI container (fallback to 0 if needed)
    let resp = await tryOffhandSlot(1);
    if (!resp || resp.status !== 'ok') {
      resp = await tryOffhandSlot(0);
    }
    if (resp && resp.status === 'ok') {
      this.offhandSlot = { ...rawSrc };
      this.inventorySlots[match.slot] = rawDst ? { ...rawDst } : null;
      return { equipped: true, item: match.name.replace('minecraft:', '') };
    }
    return { equipped: false, status: resp?.status ?? 'timeout', reason: `Could not move ${match.name} to offhand.` };
  }

  /**
   * Universal real item usage: eat food, put on armor, equip shield, place torch/lantern,
   * click/sleep in a nearby bed, or use held consumable/bucket/potion/ender pearl!
   */
  async useItem(query = 'food') {
    this.ensureSpawned();
    const q = String(query || '').toLowerCase().trim();
    if (!q || /food|eat|heal|cake|bread|steak|beef|apple/.test(q)) {
      return { action: 'eat', ...(await this.eatAnyAvailableFood()) };
    }
    if (/armor|helmet|chestplate|leggings|boots/.test(q)) {
      return { action: 'equip_armor', ...(await this.equipArmor()) };
    }
    if (/shield|totem|offhand/.test(q)) {
      return { action: 'equip_offhand', ...(await this.equipOffhand(q.includes('totem') ? 'totem' : 'shield')) };
    }
    if (/torch|lantern|light/.test(q)) {
      const found = await this.ensureHotbarHasMatchingItem(/:(torch|lantern|soul_lantern)$/);
      if (!found.found) return { used: false, reason: 'No torches or lanterns in inventory!' };
      const fx = Math.floor(this.position.x);
      const fy = Math.floor(this.position.y - 1.62);
      const fz = Math.floor(this.position.z);
      for (const off of [{ x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: 1 }, { x: 0, z: -1 }]) {
        try {
          const res = await this.placeBlock({ x: fx + off.x, y: fy - 1, z: fz + off.z, face: 'up', slot: found.slot });
          if (res.placed) return { used: true, action: 'place_torch', placedAt: res.placedAt };
        } catch { /* respect Protected Zones */ }
      }
      return { used: false, reason: 'Could not place torch here (inside Protected Zone or blocked).' };
    }
    if (/bed|sleep/.test(q)) {
      // Right-click adjacent blocks with safe slot to sleep in a nearby bed & set spawn!
      const fx = Math.floor(this.position.x);
      const fy = Math.floor(this.position.y - 1.62);
      const fz = Math.floor(this.position.z);
      const safeSlot = this.selectSafeInteractSlot();
      const heldRaw = this.inventorySlots[safeSlot] || EMPTY_ITEM;
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) {
          const bp = { x: fx + dx, y: fy, z: fz + dz };
          this.client.queue('inventory_transaction', {
            transaction: {
              legacy: { legacy_request_id: 0 },
              transaction_type: 'item_use',
              actions: [],
              transaction_data: {
                action_type: 'click_block',
                trigger_type: 'player_input',
                block_position: bp,
                face: 1,
                hotbar_slot: safeSlot,
                hand: 'main_hand',
                held_item: heldRaw,
                player_pos: { x: this.position.x, y: this.position.y, z: this.position.z },
                click_pos: { x: 0.5, y: 0.5, z: 0.5 },
                block_runtime_id: this.knownBlockRuntimeIds.get(`${bp.x},${bp.y},${bp.z}`) ?? 0,
                client_prediction: 'success',
                client_cooldown_state: 'off',
              },
            },
          });
        }
      }
      await new Promise((r) => setTimeout(r, 300));
      return { used: true, action: 'sleep_attempt', note: 'Interacted with nearby bed blocks to sleep/set spawn.' };
    }

    // Generic held item use (potion, honey_bottle, milk, ender_pearl, snowball, bow, bucket, etc.)
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const found = await this.ensureHotbarHasMatchingItem(rx);
    if (!found.found) return { used: false, reason: `No item matching "${query}" in inventory.` };
    this.selectHotbarSlot(found.slot);
    await new Promise((r) => setTimeout(r, 80));
    const heldRaw = this.inventorySlots[found.slot] || EMPTY_ITEM;
    this.client.queue('inventory_transaction', {
      transaction: {
        legacy: { legacy_request_id: 0 },
        transaction_type: 'item_use',
        actions: [],
        transaction_data: {
          action_type: 'click_air',
          trigger_type: 'unknown',
          block_position: { x: 0, y: 0, z: 0 },
          face: 255,
          hotbar_slot: found.slot,
          hand: 'main_hand',
          held_item: heldRaw,
          player_pos: { x: this.position.x, y: this.position.y, z: this.position.z },
          click_pos: { x: 0, y: 0, z: 0 },
          block_runtime_id: 0,
          client_prediction: 'failure',
          client_cooldown_state: 'off',
        },
      },
    });
    await new Promise((r) => setTimeout(r, 500));
    this.client.queue('inventory_transaction', {
      transaction: {
        legacy: { legacy_request_id: 0 },
        transaction_type: 'item_release',
        actions: [],
        transaction_data: {
          action_type: 'release',
          hotbar_slot: found.slot,
          held_item: this.inventorySlots[found.slot] || EMPTY_ITEM,
          head_pos: { x: this.position.x, y: this.position.y, z: this.position.z },
          hand: 'main_hand',
        },
      },
    });
    return { used: true, action: 'use_held_item', item: found.item?.name?.replace('minecraft:', '') || query };
  }

  findPlayer(name) {
    const needle = String(name).toLowerCase();
    for (const p of this.playersByRuntimeId.values()) {
      if (p.username?.toLowerCase() === needle || p.username?.toLowerCase().includes(needle)) {
        return p;
      }
    }
    for (const p of this.playersByUuid.values()) {
      if (p.username?.toLowerCase() === needle || p.username?.toLowerCase().includes(needle)) {
        return p;
      }
    }
    return null;
  }

  getStatus() {
    const players = Array.from(this.playersByUuid.values()).map((p) => ({
      username: p.username,
      position: p.position
        ? {
            x: Number(p.position.x.toFixed(1)),
            y: Number(p.position.y.toFixed(1)),
            z: Number(p.position.z.toFixed(1)),
          }
        : null,
    }));

    return {
      state: this.state,
      target: this.connectedTarget,
      gamertag: this.profile?.name || this.configuredUsername,
      gamemode: this.gamemode === 'fallback' ? this.worldGamemode : this.gamemode,
      dimension: this.dimension,
      health: this.health,
      hunger: this.hunger,
      position: {
        x: Number(this.position.x.toFixed(2)),
        y: Number(this.position.y.toFixed(2)),
        z: Number(this.position.z.toFixed(2)),
      },
      rotation: {
        yaw: Number(this.rotation.yaw.toFixed(1)),
        pitch: Number(this.rotation.pitch.toFixed(1)),
      },
      sneaking: this.moveControl.sneaking,
      following: this.moveControl.followPlayer?.name ?? null,
      selectedHotbarSlot: this.selectedHotbarSlot,
      heldItem: this.formatItem(this.inventorySlots[this.selectedHotbarSlot]),
      players,
      insideProtectedZone: this.rules?.checkProtected(this.position)?.name ?? null,
      insideApprovedBuildZone: this.rules?.checkApprovedBuild(this.position)?.name ?? null,
      nearbyEntityCount: this.entitiesByRuntimeId.size,
      recentChatCount: this.chatLog.length,
      lastError: this.lastError,
      lastMsaPrompt: this.lastMsaPrompt,
    };
  }
}
