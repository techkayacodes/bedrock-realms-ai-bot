// Redirect any stray console.log to stderr so MCP JSON-RPC on stdout stays clean
console.log = (...args) => console.error(...args);

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { BedrockRealmBot, DEFAULT_PROFILES_FOLDER } from './bot.mjs';
import { WorldRules } from './rules.mjs';
import { SteveBrain, VALID_MODES } from './brain.mjs';
import { listBlueprints } from './blueprints.mjs';
import { listQuests } from './quests.mjs';
import { GAMER_QUIPS, BUILD_IDEAS, randomPick } from './quips.mjs';
import { assessSurvivalProgress } from './survival.mjs';

function parseCliArgs(argv) {
  const cfg = {
    username: process.env.MINECRAFT_USERNAME || 'BedrockAIBot',
    profilesFolder: process.env.MINECRAFT_AUTH_CACHE || DEFAULT_PROFILES_FOLDER,
    defaultRealmId: process.env.MINECRAFT_REALM_ID || '',
    defaultRealmName: process.env.MINECRAFT_REALM_NAME || '',
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--username' && argv[i + 1]) cfg.username = argv[++i];
    else if (arg === '--profiles-folder' && argv[i + 1]) cfg.profilesFolder = argv[++i];
    else if (arg === '--realm-id' && argv[i + 1]) cfg.defaultRealmId = argv[++i];
    else if (arg === '--realm-name' && argv[i + 1]) cfg.defaultRealmName = argv[++i];
  }
  return cfg;
}

const cliConfig = parseCliArgs(process.argv.slice(2));
const rules = new WorldRules();
let brain = null;
const bot = new BedrockRealmBot({
  username: cliConfig.username,
  profilesFolder: cliConfig.profilesFolder,
  rules,
  onChat: (entry) => brain?.onIncomingChat(entry),
  onHealthChange: (prev, next) => brain?.onHealthDrop(prev, next),
  onRespawn: (info) => brain?.onRespawned(info),
});
brain = new SteveBrain(bot, rules);

const server = new McpServer({
  name: 'bedrock-realms-mcp',
  version: '5.0.0',
});

function ok(data) {
  return {
    content: [{ type: 'text', text: typeof data === 'string' ? data : JSON.stringify(data, null, 2) }],
  };
}

function fail(err) {
  return {
    isError: true,
    content: [{ type: 'text', text: `Error: ${err?.message || String(err)}` }],
  };
}

server.tool(
  'minecraft_list_realms',
  'List all Minecraft Bedrock Realms accessible to the authenticated Xbox account (and optionally accept an invite code).',
  {
    inviteCode: z.string().optional().describe('Optional Realm invite URL or code (e.g. https://realms.gg/XXXX) to accept before listing'),
  },
  async ({ inviteCode }) => {
    try {
      return ok(await bot.listRealms(inviteCode));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_connect',
  'Connect the Xbox account bot to a Minecraft Bedrock Realm (by ID, name, invite code, or default/first open Realm) or a direct Bedrock server.',
  {
    realmId: z.string().optional().describe('Realm ID to join'),
    realmName: z.string().optional().describe('Partial or full Realm name to match'),
    realmInvite: z.string().optional().describe('Realm invite code or URL to join'),
    host: z.string().optional().describe('Optional direct Bedrock server IP/hostname (if not joining a Realm)'),
    port: z.number().int().optional().describe('Optional direct Bedrock server port (default 19132)'),
    version: z.string().optional().describe('Optional Bedrock version override (e.g. 1.26.70)'),
  },
  async (params) => {
    try {
      const merged = {
        ...params,
        realmId: params.realmId || (!params.host && !params.realmName && !params.realmInvite ? cliConfig.defaultRealmId || undefined : undefined),
        realmName: params.realmName || (!params.host && !params.realmId && !params.realmInvite ? cliConfig.defaultRealmName || undefined : undefined),
      };
      const status = await bot.connect(merged);
      const brainStatus = brain.start();
      return ok({ ...status, brain: brainStatus });
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_disconnect',
  'Disconnect the bot from the current Minecraft Bedrock Realm or server.',
  {},
  async () => {
    try {
      brain.stopTimer();
      return ok(await bot.disconnect());
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_get_world_rules',
  'Inspect the Realm safety guardrails: protected zones (never dig/build), approved empty-plains build zones, and allowed useful build templates.',
  {},
  async () => ok(rules.getSummary())
);

server.tool(
  'minecraft_add_protected_zone',
  'Add or update a protected zone where Steve is hard-blocked from ever breaking or placing blocks (e.g. Homebase or Big Tower).',
  {
    name: z.string().min(1).describe('Name of the protected area (e.g. Homebase, BigTower)'),
    player: z.string().optional().describe('Optional nearby player name to center the protected zone on (defaults to bot position if x/z omitted)'),
    x: z.number().optional().describe('Center X coordinate'),
    y: z.number().optional().describe('Center Y coordinate'),
    z: z.number().optional().describe('Center Z coordinate'),
    radius: z.number().min(5).max(150).optional().describe('Radius in blocks around center (default 25)'),
    description: z.string().optional().describe('Optional note about what is protected'),
  },
  async ({ name, player, x, y, z: zCoord, radius, description }) => {
    try {
      let center = { x, y: y ?? 64, z: zCoord };
      if (center.x == null || center.z == null) {
        const p = player ? bot.findPlayer(player) : null;
        center = p?.position || bot.position;
      }
      return ok(rules.addProtectedZone({ name, center, radius: radius ?? 25, description }));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_add_build_zone',
  'Approve an empty plains area (outside all protected zones) where Steve is allowed to build useful structures like farms or shelters.',
  {
    name: z.string().min(1).describe('Name of the approved build area (e.g. OpenPlains)'),
    player: z.string().optional().describe('Optional nearby player name to center the build zone on (defaults to bot position if x/z omitted)'),
    x: z.number().optional().describe('Center X coordinate'),
    y: z.number().optional().describe('Center Y coordinate'),
    z: z.number().optional().describe('Center Z coordinate'),
    radius: z.number().min(5).max(80).optional().describe('Radius in blocks around center (default 20)'),
    description: z.string().optional().describe('Optional note about allowed builds here'),
  },
  async ({ name, player, x, y, z: zCoord, radius, description }) => {
    try {
      let center = { x, y: y ?? 64, z: zCoord };
      if (center.x == null || center.z == null) {
        const p = player ? bot.findPlayer(player) : null;
        center = p?.position || bot.position;
      }
      return ok(rules.addBuildZone({ name, center, radius: radius ?? 20, description }));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_set_mode',
  'Switch the bot active behavior mode across all 10 modes: follow, freeroam, collect, build, casual (let AI decide!), guard (bodyguard vs hostiles), party (crouch dance & hype), scout (wide recon), quest (co-op adventure), or afk (chill standby).',
  {
    mode: z.enum(VALID_MODES).describe('Mode to activate'),
    targetPlayer: z.string().optional().describe('Optional player gamertag to follow/guard/anchor near'),
    announce: z.boolean().optional().describe('Announce the mode switch in Minecraft chat (default true)'),
  },
  async ({ mode, targetPlayer, announce }) => {
    try {
      return ok(brain.setMode(mode, { targetPlayer, announce: announce ?? true }));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_quest_control',
  'Manage interactive co-op quests with Steve: list all 8 quests, start a specific or random quest, or mark the current quest complete.',
  {
    action: z.enum(['list', 'start', 'random', 'complete', 'status']).describe('Quest action'),
    questId: z.string().optional().describe('Quest ID when action="start" (e.g. autofarm, full_gear, mob_patrol, loot_goblin, plains_outpost, wild_lumber, animal_ranch, dance_party)'),
  },
  async ({ action, questId }) => {
    try {
      if (action === 'list') return ok(listQuests());
      if (action === 'start') return ok(brain.startQuest(questId || 'random', { announce: true }));
      if (action === 'random') return ok(brain.startQuest('random', { announce: true }));
      if (action === 'complete') return ok(brain.completeQuest({ announce: true }));
      return ok(brain.getStatus().activeQuest);
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_emote',
  'Trigger fun gamer emotes & quips in-game: crouch_dance, spin_jump, wave, quip, or build_idea.',
  {
    emote: z.enum(['crouch_dance', 'spin_jump', 'wave', 'quip', 'build_idea']).describe('Emote or quip to trigger'),
  },
  async ({ emote }) => {
    try {
      if (emote === 'crouch_dance') return ok(await bot.crouchDance(4));
      if (emote === 'spin_jump') return ok(await bot.spinJump());
      if (emote === 'wave') return ok(bot.swingArm('main_hand'));
      if (emote === 'quip') {
        const line = randomPick(GAMER_QUIPS);
        brain.say(line, { allowDuplicate: true });
        return ok({ said: line });
      }
      const idea = randomPick(BUILD_IDEAS);
      brain.say(idea, { allowDuplicate: true });
      return ok({ said: idea });
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_eat',
  'Make the bot eat food from its hotbar (steak, bread, apple, etc.) OR eat slices from placed cakes nearby (or place & eat a held cake) to restore hunger and regenerate health!',
  {},
  async () => {
    try {
      return ok(await bot.eatAnyAvailableFood());
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_set_chest',
  'Register a storage chest for Steve to stash collected loot into (either at explicit coordinates, or by auto-detecting a chest adjacent to the bot/player).',
  {
    name: z.string().optional().describe('Friendly name for the chest (e.g. PlainsChest, LootChest1)'),
    player: z.string().optional().describe('Optional nearby player name to scan around for an adjacent chest'),
    x: z.number().optional().describe('Optional exact chest X coordinate'),
    y: z.number().optional().describe('Optional exact chest Y coordinate'),
    z: z.number().optional().describe('Optional exact chest Z coordinate'),
  },
  async ({ name, player, x, y, z: zCoord }) => {
    try {
      const chestName = name || `LootChest${(rules.data.storageChests?.length || 0) + 1}`;
      if (x != null && y != null && zCoord != null) {
        return ok(rules.addStorageChest({ name: chestName, x, y, z: zCoord, dimension: bot.dimension }));
      }
      const p = player ? bot.findPlayer(player) : null;
      const found = await bot.findAdjacentChest(p?.position || bot.position);
      if (!found) {
        return fail(new Error('No chest detected within 2 blocks. Stand beside a chest or pass explicit x, y, z coordinates.'));
      }
      return ok(rules.addStorageChest({ name: chestName, x: found.x, y: found.y, z: found.z, dimension: bot.dimension }));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_store_inventory',
  'Walk to the nearest saved (or adjacent) storage chest and deposit excess collected items while keeping tools, map, food, and active build blocks.',
  {
    keepBuildBlocks: z.boolean().optional().describe('Keep 1 stack of building blocks in hotbar (default true)'),
  },
  async ({ keepBuildBlocks }) => {
    try {
      return ok(await brain.doStoreLootStep({ announce: true, keepBuildBlocks: keepBuildBlocks ?? true }));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_set_supply_chest',
  'Register a Supply Chest (including chests inside Homebase!) that Steve is allowed to open and withdraw building materials, wood, tools, and food from without breaking any blocks.',
  {
    name: z.string().optional().describe('Friendly name for the supply chest (e.g. HomeSupplyChest)'),
    player: z.string().optional().describe('Optional nearby player name to scan around for an adjacent chest'),
    x: z.number().optional().describe('Optional exact chest X coordinate'),
    y: z.number().optional().describe('Optional exact chest Y coordinate'),
    z: z.number().optional().describe('Optional exact chest Z coordinate'),
  },
  async ({ name, player, x, y, z: zCoord }) => {
    try {
      const chestName = name || `HomeSupply${(rules.data.supplyChests?.length || 0) + 1}`;
      if (x != null && y != null && zCoord != null) {
        return ok(rules.addSupplyChest({ name: chestName, x, y, z: zCoord, dimension: bot.dimension }));
      }
      const p = player ? bot.findPlayer(player) : null;
      const found = await bot.findAdjacentChest(p?.position || bot.position);
      if (!found) {
        return fail(new Error('No chest detected within 2 blocks. Stand beside a chest or pass explicit x, y, z coordinates.'));
      }
      return ok(rules.addSupplyChest({ name: chestName, x: found.x, y: found.y, z: found.z, dimension: bot.dimension }));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_restock_from_chest',
  'Walk to the nearest registered Supply Chest (even back at Homebase!) and withdraw building blocks, wood, food, and tools for Steve to build his own base.',
  {
    itemFilter: z.string().optional().describe('Optional partial item name filter (e.g. cobblestone, spruce, bread)'),
    maxStacks: z.number().int().min(1).max(16).optional().describe('Maximum stacks to take (default 6)'),
  },
  async ({ itemFilter, maxStacks }) => {
    try {
      return ok(await brain.doRestockStep({ announce: true, itemFilter: itemFilter || null, maxStacks: maxStacks ?? 6 }));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_build_own_base',
  'Start, inspect, relocate, or reset Steve personal 7x7 survival base (steve_base) inside an Approved Build Zone. Steve automatically restocks mats from Homebase supply chests when low!',
  {
    action: z.enum(['start', 'status', 'relocate', 'reset']).describe('Action for Steve personal base'),
    x: z.number().optional().describe('Optional custom X origin when action="relocate"'),
    y: z.number().optional().describe('Optional custom Y origin when action="relocate"'),
    z: z.number().optional().describe('Optional custom Z origin when action="relocate"'),
  },
  async ({ action, x, y, z: zCoord }) => {
    try {
      if (action === 'status') return ok(rules.getSteveBase());
      if (action === 'reset') return ok(rules.setSteveBase(null));
      if (action === 'relocate' && x != null && y != null && zCoord != null) {
        const b = brain.ensureOwnBaseSite({ x, y, z: zCoord });
        brain.mode = 'mybase';
        return ok(b);
      }
      const b = brain.ensureOwnBaseSite();
      if (!b) return fail(new Error('No Approved Build Zone set yet. Create one with minecraft_add_build_zone first!'));
      brain.mode = 'mybase';
      return ok(b);
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_read_memory',
  'Inspect Steve Obsidian Second Brain vault summary: known players, danger zones (death pits), survival journal, strategic lessons learned, and lifetime stats.',
  {},
  async () => ok(brain.memory.getContextSummary())
);

server.tool(
  'minecraft_strategize',
  'Trigger an immediate Tier-2 Strategist planning cycle (Claude Sonnet / OpenAI / Gemini) reading Steve Obsidian Second Brain to pick the smartest survival play and write a journal entry.',
  {
    reason: z.string().optional().describe('Optional trigger note (e.g. manual_review)'),
  },
  async ({ reason }) => {
    try {
      return ok(await brain.runStrategistCycle(reason || 'mcp_tool_trigger', { force: true }));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_craft_item',
  'Craft a real item in Minecraft Bedrock 1.26.x (2x2 inventory grid anywhere for planks/sticks/crafting_table/torches, or 3x3 Crafting Table for tools, furnace, chest, shield, bed, door, armor, bread).',
  {
    item: z.string().min(1).describe('Item name to craft (e.g. planks, stick, crafting_table, stone_pickaxe, furnace, chest, shield, torch, bed, door)'),
    count: z.number().int().min(1).max(16).optional().describe('Number of times to craft the recipe (default 1)'),
  },
  async ({ item, count }) => {
    try {
      return ok(await bot.craftItem(item, count ?? 1));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_equip_armor',
  'Equip the best available armor pieces (helmet, chestplate, leggings, boots) and optional offhand Shield/Totem from inventory.',
  {
    offhand: z.enum(['shield', 'totem', 'none']).optional().describe('Also equip shield or totem in offhand (default shield)'),
  },
  async ({ offhand }) => {
    try {
      const armor = await bot.equipArmor();
      const off = offhand === 'none' ? null : await bot.equipOffhand(offhand || 'shield');
      return ok({ armor, offhand: off });
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_use_item',
  'Use an item in Minecraft Bedrock: eat food, equip armor/shield, place a torch/lantern, sleep in a nearby bed, or activate a held consumable/bucket/potion.',
  {
    item: z.string().min(1).describe('Item or action to use (food, torch, bed, shield, armor, potion, bucket, etc.)'),
  },
  async ({ item }) => {
    try {
      return ok(await bot.useItem(item));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_equip_best',
  'Automatically find and equip the best item of a category from the hotbar (sword, axe, pickaxe, shovel, hoe, map, or blocks).',
  {
    category: z.string().min(1).describe('Item category or partial item name (sword, axe, pickaxe, shovel, hoe, map, blocks)'),
  },
  async ({ category }) => {
    try {
      return ok(bot.equipBest(category));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_get_survival_goals',
  'Inspect the Minecraft survival basics checklist (wild wood far from base, planks, sticks, crafting table, pickaxe, axe, sword, shovel, hoe, furnace, chest) and available Brictora-style build blueprints.',
  {},
  async () => {
    try {
      const inv = bot.state === 'spawned' ? bot.getInventory() : { hotbar: [], backpack: [] };
      const survival = assessSurvivalProgress(inv);
      const wildWoodCheck = bot.state === 'spawned' ? rules.isSafeForWildWoodHarvest(bot.position) : null;
      return ok({
        survival,
        wildWoodCheck,
        recipesIndexed: bot.recipesByOutput.size,
        activeBlueprint: brain.activeBlueprintId,
        blueprints: listBlueprints(),
      });
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_set_blueprint',
  'Select a build blueprint (e.g. brictora_autofarm, sugarcane_autofarm, survival_outpost, watch_post) for Steve to pitch and build in Approved Build Zones.',
  {
    blueprint: z.string().min(1).describe('Blueprint id or partial name (brictora_autofarm, sugarcane_autofarm, survival_outpost, watch_post)'),
    announce: z.boolean().optional().describe('Announce the chosen blueprint in Minecraft chat (default true)'),
  },
  async ({ blueprint, announce }) => {
    try {
      return ok(brain.setBlueprint(blueprint, { announce: announce ?? true }));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_brain_control',
  'Control the autonomous NPC brain: toggle live chat replies & ambient thoughts ON/OFF, adjust ambient chatter interval, or inspect active LLM mode (gemini / ollama / starter).',
  {
    enabled: z.boolean().optional().describe('Turn autonomous live chat & ambient NPC thoughts ON or OFF'),
    ambientIntervalSeconds: z.number().int().min(15).max(300).optional().describe('How often Steve can initiate ambient thoughts/questions in seconds (default 45)'),
    personaAppend: z.string().optional().describe('Optional extra personality rule or instruction to append to Steve persona'),
  },
  async ({ enabled, ambientIntervalSeconds, personaAppend }) => {
    try {
      if (ambientIntervalSeconds != null) {
        brain.ambientIntervalMs = ambientIntervalSeconds * 1000;
      }
      if (personaAppend) {
        brain.persona = `${brain.persona}\n- ${personaAppend}`;
      }
      if (enabled === true) return ok(brain.start());
      if (enabled === false) return ok(brain.stop());
      if (ambientIntervalSeconds != null && brain.enabled) return ok(brain.start());
      return ok(brain.getStatus());
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_get_status',
  'Get the bot current connection status, gamertag, health, hunger, coordinates, rotation, gamemode, held item, and online/nearby players.',
  {},
  async () => ok(bot.getStatus())
);

server.tool(
  'minecraft_get_inventory',
  'Inspect the bot hotbar and backpack inventory items and counts.',
  {},
  async () => {
    try {
      return ok(bot.getInventory());
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_select_slot',
  'Select a hotbar slot (0 to 8) to hold that item in the bot main hand.',
  {
    slot: z.number().int().min(0).max(8).describe('Hotbar slot index (0-8)'),
  },
  async ({ slot }) => {
    try {
      return ok(bot.selectHotbarSlot(slot));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_get_nearby',
  'Scan for nearby players, dropped items on the ground, and mobs/entities within range.',
  {
    maxDistance: z.number().min(1).max(128).optional().describe('Maximum scan radius in blocks (default 32)'),
  },
  async ({ maxDistance }) => {
    try {
      return ok(bot.getNearby({ maxDistance: maxDistance ?? 32 }));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_collect_nearby_items',
  'Walk over to nearby dropped items on the ground to pick them up into inventory.',
  {
    maxDistance: z.number().min(1).max(32).optional().describe('Maximum distance in blocks to look for dropped items (default 12)'),
    maxItems: z.number().int().min(1).max(20).optional().describe('Maximum number of dropped items to walk to (default 5)'),
  },
  async (params) => {
    try {
      return ok(await bot.collectNearbyItems(params));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_place_block',
  'Place the currently held block (or a specific hotbar slot) against a target block face within reach (~5 blocks).',
  {
    x: z.number().describe('X coordinate of the reference block to place against'),
    y: z.number().describe('Y coordinate of the reference block to place against'),
    z: z.number().describe('Z coordinate of the reference block to place against'),
    face: z.enum(['down', 'up', 'north', 'south', 'west', 'east']).optional().describe('Face of the block to place against (default up)'),
    slot: z.number().int().min(0).max(8).optional().describe('Optional hotbar slot (0-8) to select before placing'),
  },
  async (params) => {
    try {
      return ok(await bot.placeBlock(params));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_dig_block',
  'Break/dig a block at specific coordinates within reach (~5 blocks).',
  {
    x: z.number().describe('X coordinate of the block to break'),
    y: z.number().describe('Y coordinate of the block to break'),
    z: z.number().describe('Z coordinate of the block to break'),
    face: z.enum(['down', 'up', 'north', 'south', 'west', 'east']).optional().describe('Block face to hit (default up)'),
    durationMs: z.number().int().min(150).max(8000).optional().describe('How long to hold break in milliseconds (default 1200)'),
  },
  async (params) => {
    try {
      return ok(await bot.digBlock(params));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_send_chat',
  'Send an in-game chat message in the connected Minecraft Bedrock Realm.',
  {
    message: z.string().min(1).describe('Chat message text to send'),
  },
  async ({ message }) => {
    try {
      return ok(bot.sendChat(message));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_read_chat',
  'Read recent chat and system messages received in-game.',
  {
    limit: z.number().int().min(1).max(100).optional().describe('Maximum number of recent messages to return (default 20)'),
  },
  async ({ limit }) => ok(bot.readChat(limit ?? 20))
);

server.tool(
  'minecraft_run_command',
  'Execute a Minecraft Bedrock slash command (e.g. /tp, /setblock, /fill, /give, /time). Requires Operator permissions for cheat commands.',
  {
    command: z.string().min(1).describe('Slash command to execute (with or without leading /)'),
  },
  async ({ command }) => {
    try {
      return ok(await bot.runCommand(command));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_look_at',
  'Turn the bot to look at specific coordinates or a nearby player.',
  {
    player: z.string().optional().describe('Name of a nearby player to look at'),
    x: z.number().optional().describe('Target X coordinate'),
    y: z.number().optional().describe('Target Y coordinate'),
    z: z.number().optional().describe('Target Z coordinate'),
  },
  async (params) => {
    try {
      return ok(bot.lookAt(params));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_move',
  'Move the bot in a relative direction (forward, backward, left, right) for a duration in milliseconds.',
  {
    direction: z.enum(['forward', 'backward', 'left', 'right']).describe('Direction to walk'),
    durationMs: z.number().int().min(100).max(10000).optional().describe('Duration in milliseconds (default 1000)'),
    sprint: z.boolean().optional().describe('Whether to sprint'),
    jump: z.boolean().optional().describe('Whether to jump at the start of the move'),
  },
  async (params) => {
    try {
      return ok(await bot.move(params));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_walk_to',
  'Walk in a straight line toward a nearby player or target X/Z coordinates.',
  {
    player: z.string().optional().describe('Nearby player name to walk toward'),
    x: z.number().optional().describe('Target X coordinate'),
    z: z.number().optional().describe('Target Z coordinate'),
    stopRadius: z.number().optional().describe('Distance in blocks to stop within (default 2)'),
    sprint: z.boolean().optional().describe('Whether to sprint'),
    maxDurationMs: z.number().int().min(500).max(20000).optional().describe('Maximum walk time in ms (default 8000)'),
  },
  async (params) => {
    try {
      return ok(await bot.walkTo(params));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_follow_player',
  'Continuously follow a nearby player in real time (looking at them, walking behind them, and auto-jumping up steps) until stopped.',
  {
    player: z.string().optional().describe('Player gamertag to follow continuously'),
    stop: z.boolean().optional().describe('Set true to stop following'),
    stopRadius: z.number().optional().describe('Distance in blocks to keep behind the player (default 2.2)'),
    sprint: z.boolean().optional().describe('Sprint when the player gets far ahead'),
  },
  async (params) => {
    try {
      return ok(bot.followPlayer(params));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_jump',
  'Make the bot jump once.',
  {},
  async () => {
    try {
      return ok(bot.jump());
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_sneak',
  'Toggle sneaking (crouching) on or off.',
  {
    enabled: z.boolean().describe('True to crouch/sneak, false to stand up'),
  },
  async ({ enabled }) => {
    try {
      return ok(bot.setSneaking(enabled));
    } catch (err) {
      return fail(err);
    }
  }
);

server.tool(
  'minecraft_swing_arm',
  'Swing the bot arm (wave/punch animation).',
  {
    hand: z.enum(['main_hand', 'off_hand']).optional().describe('Which hand to swing (default main_hand)'),
  },
  async ({ hand }) => {
    try {
      return ok(bot.swingArm(hand));
    } catch (err) {
      return fail(err);
    }
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`[bedrock-mcp] Server running for profile "${cliConfig.username}"`);
}

main().catch((err) => {
  console.error('[bedrock-mcp] Fatal error:', err);
  process.exit(1);
});
