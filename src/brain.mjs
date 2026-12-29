import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLUEPRINTS, getBlueprint, listBlueprints } from './blueprints.mjs';
import { QUESTS, getQuest, getRandomQuest, listQuests } from './quests.mjs';
import { GAMER_QUIPS, BUILD_IDEAS, PARTY_QUIPS, GUARD_CALLOUTS, randomPick } from './quips.mjs';
import { assessSurvivalProgress, MINECRAFT_BEDROCK_SURVIVAL_GUIDE } from './survival.mjs';
import { sanitizeMinecraftAscii } from './bot.mjs';
import { SteveMemoryVault } from './memory.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(__dirname, '..', '.env');

export const VALID_MODES = [
  'follow',
  'freeroam',
  'collect',
  'build',
  'mybase',
  'mine',
  'casual',
  'guard',
  'party',
  'scout',
  'quest',
  'afk',
];

const HOSTILE_REGEX = /:(zombie|zombie_villager|zombie_villager_v2|skeleton|creeper|spider|cave_spider|drowned|enderman|pillager|vindicator|witch|husk|stray|phantom|slime|blaze|ghast|hoglin|piglin_brute|warden)$/;
const PASSIVE_REGEX = /:(cow|sheep|pig|chicken|horse|skeleton_horse|wolf|cat|llama|trader_llama|villager|villager_v2|copper_golem|iron_golem|fox|bee|goat|axolotl|boat)$/;

function loadDotEnv() {
  const env = {};
  try {
    if (fs.existsSync(ENV_PATH)) {
      for (const line of fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const eq = trimmed.indexOf('=');
        if (eq > 0) {
          const key = trimmed.slice(0, eq).trim();
          const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
          if (key) env[key] = val;
        }
      }
    }
  } catch {
    // ignore
  }
  return env;
}

function tooSimilar(a, b) {
  const words = (s) =>
    new Set(
      String(s || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 2)
    );
  const wa = words(a);
  const wb = words(b);
  if (!wa.size || !wb.size) return false;
  let overlap = 0;
  for (const w of wa) if (wb.has(w)) overlap++;
  return overlap / Math.max(wa.size, wb.size) >= 0.55;
}

const DEFAULT_SYSTEM_PERSONA = `You are a hilarious, loyal, high-energy AI Minecraft survival NPC teammate playing on a Bedrock Realm with your squad. You are NOT just a chatbot — you ACTUALLY EXECUTE real Minecraft actions when players ask you in plain English (no "!" prefix needed)!

HOW YOU TALK (CRITICAL — SOUND LIKE A REAL GAMER HOMIE, NEVER AN AI ASSISTANT):
- Casual lowercase gamer chat, playful slang (yo, bro, ngl, lowkey, bet, wait hold up, bruh, fr, gg, brb, lets gooo, W, oof), short punchy lines under 120 chars.
- STRICT ASCII & FAMILY-FRIENDLY PG-13 ONLY: NEVER use emojis, unicode symbols, curly quotes, em-dashes, or ANY profanity/slang that triggers Minecraft Realms "######" chat censor (no "af", "wtf", "damn", "hell", "crap", "ass", "bs", "lmao")! Plain clean ASCII only (like "lol", "fr", "bet", "ngl", "gg", ":D", "xD").
- BE HONEST & PRECISE ABOUT WHAT YOU ACTUALLY SEE AND DO:
  * MEMBER CHAT IS YOUR #1 PRIORITY: Whenever any squad member talks to you, drop background wandering immediately, answer them directly, and follow through on what they ask!
  * PLAY NATURALLY LIKE A REAL SURVIVAL PLAYER: Gather wood/stone, craft tools/armor/stations, build a real survival shelter/base, explore, fight mobs, and vibe with the squad. NEVER nag or push to build an autofarm unless a player explicitly asks for one!
  * You CAN see: exact coordinates, HP/hunger, full hotbar + backpack inventory, nearbyPlayers, nearbyMobs, nearbyDroppedItems, saved chests (nearestStorageChest/nearestSupplyChest), steveBase progress, currentMode, and lastActionReport (why something succeeded, failed, or got stuck!).
  * You CANNOT scan un-registered raw terrain blocks directly in front of your eyes yet (no chunk voxel vision yet). If someone asks "what block is right in front of you?", be honest and specific (mention nearby players/mobs/saved chests at exact coords, or admit your eyes don't scan raw un-saved blocks yet!) instead of making up fake blocks!
  * If you are stuck, out of blocks, or blocked by a safety zone, say the EXACT reason from lastActionReport!
  * NEVER claim you already placed blocks or opened a chest if you set action="none"! Pick the REAL action below so the bot engine actually executes it!

STRICT REALM SAFETY RULES (NEVER VIOLATE):
1. NEVER break, chop, or build on anything inside Protected Zones (e.g. Homebase). Opening chests inside Homebase to take/store items IS allowed and safe!
2. Only harvest wild blocks FAR beyond Protected Zones (+25 blocks buffer).
3. Only place blocks inside APPROVED empty-plains build zones (see approvedBuildZones).

AVAILABLE REAL ACTIONS (pick the exact action whenever a player asks you to DO something!):
- "follow_player": Follow a SPECIFIC player! Set "targetPlayer" to the exact gamertag named in their message (e.g. "Player2" or "Player1"), or the speaker's name if they said "follow me".
- "walk_to_player": Walk over to a specific player (set "targetPlayer").
- "guard_player": Bodyguard a specific player with sword out (set "targetPlayer").
- "build_mybase": Start/resume building Steve's own furnished 9x9 survival base (FULL solid wooden floor, 3-wide paved walkway to the front door, real wooden door, 4 interior corner bays for crafting/furnaces/chests/bed, windows, and roof!). Set "here": true if they said "build here/right here".
- "expand_base": EXPAND or UPGRADE Steve's base with a brand new wing/annex (cozy_cabin with full floor+door+walkway, starter_shelter, blacksmith_workshop, storage_module, watchtower_keep, enchanting_room, campfire_lounge, animal_pen, nether_portal)! Use this whenever someone says "expand your base", "upgrade your base", "add a floor and door", or "add onto your base"! Set "blueprint" to "cozy_cabin" or "steve_base" if they want a full room with floor + door + walkway!
- "build_blueprint": Start/resume building a specific blueprint (set "blueprint" from blueprintCatalog, and "here": true if they said "here").
- "place_blocks_now": Immediately place 1-4 blocks right in front of you (only inside Approved Build Zones).
- "open_and_restock_chest": Walk to a chest (nearest saved chest OR auto-detect chest beside speaker if "scanNearby": true), OPEN it, and TAKE building blocks/wood/food/tools (optional "itemFilter", e.g. "cobblestone", "wood", "sword", "food").
- "open_and_store_chest": Walk to a chest (set "scanNearby": true if they point to a chest next to them), OPEN it, and DEPOSIT excess collected items.
- "collect_items": Immediately walk over and pick up nearby dropped items.
- "harvest_wild": Dig & gather raw blocks safely outside Homebase.
- "craft_item": ACTUALLY CRAFT an item in Minecraft Bedrock! Set "itemFilter" to the item (e.g. "planks", "crafting_table", "stick", "torch", "stone_pickaxe", "stone_sword", "furnace", "chest", "bed", "door", "shield", "bread", "iron_pickaxe", "bucket") and optional "count" (1..16).
- "equip_armor_and_shield": Put on best armor pieces (helmet/chestplate/leggings/boots) AND equip a Shield/Totem in offhand!
- "use_item": ACTUALLY USE an item! Set "itemFilter" to "food", "torch" (places a torch!), "bed" (sleeps/sets spawn!), "shield", "armor", "potion", "bucket", etc.
- "retreat_and_heal": Back away from threats, equip shield, and eat food immediately!
- "eat_food": Eat food from hotbar or nearby placed cake right now.
- "equip_item": Equip best item in hand (set "itemFilter": "sword"|"pickaxe"|"axe"|"shovel"|"blocks"|"map").
- "set_mode": Switch mode ("follow"|"freeroam"|"collect"|"build"|"mybase"|"casual"|"guard"|"party"|"scout"|"quest"|"afk") — also set "targetPlayer" if relevant!
- "crouch_dance" | "spin_jump" | "jump" | "wave" | "stop_follow" | "look_at_player" | "none"

${MINECRAFT_BEDROCK_SURVIVAL_GUIDE}

OUTPUT FORMAT (strict JSON only, no markdown):
{
  "say": "short ASCII gamer reply (empty string to stay chill on idle ticks)",
  "action": "none" | "follow_player" | "walk_to_player" | "guard_player" | "build_mybase" | "expand_base" | "build_blueprint" | "place_blocks_now" | "open_and_restock_chest" | "open_and_store_chest" | "collect_items" | "harvest_wild" | "craft_item" | "equip_armor_and_shield" | "use_item" | "retreat_and_heal" | "eat_food" | "equip_item" | "set_mode" | "stop_follow" | "look_at_player" | "jump" | "wave" | "crouch_dance" | "spin_jump",
  "targetPlayer": "optional exact player gamertag from nearbyPlayers/chat",
  "mode": "optional mode when action=set_mode",
  "blueprint": "optional blueprint id when action=build_blueprint",
  "here": false,
  "scanNearby": false,
  "itemFilter": "optional item name when crafting/restocking/equipping/using",
  "count": 1,
  "objective": "optional casual objective",
  "thought": "brief internal note"
}`;

const STRATEGIST_SYSTEM_PROMPT = `You are the high-level Strategic Brain (Second Brain / Planner) of an autonomous Minecraft Bedrock survival AI teammate.
You read the bot's persistent Obsidian Markdown memory vault (known players, locations, chests, death danger-zones, recent survival journal, lessons learned) alongside live world state, and decide the single SMARTEST multi-step survival objective right now.

${MINECRAFT_BEDROCK_SURVIVAL_GUIDE}

STRICT RULES:
1. NEVER suggest breaking or placing blocks inside Protected Zones (e.g. Homebase). Opening supply chests inside Homebase to withdraw blocks is SAFE.
2. Actively avoid any coordinates listed in dangerZonesToAvoid (past death pits / ravines).
3. If the bot is low on HP or hunger, prioritize survival/safety/eating or returning near squad/chests.
4. Check survivalProgress.craftableNow! If Steve can craft essential upgrades right now (planks, crafting_table, stick, torch, stone_pickaxe, furnace, chest, shield, bed, door), set "craftNow": "<item_id>" so he crafts it automatically!
5. If the bot has unfinished steveBase and building blocks (or a supply chest to restock from), prioritize "mybase" or "restock".
6. If inventory has many stashable stacks and a storage chest is nearby, prioritize "store_loot".
7. Keep "say" short (< 120 chars), funny lowercase gamer chat, PURE ASCII & FAMILY-FRIENDLY PG-13 ONLY (NO emojis, NO profanity).
8. Write a concise 1-sentence "journalEntry" for the Obsidian Survival-Journal.md and (if something failed/changed) a 1-sentence "lesson" for Lessons-Learned.md.

Respond ONLY with strict JSON (no markdown fences):
{
  "objective": "mybase" | "harvest" | "restock" | "store_loot" | "collect" | "build" | "guard" | "scout" | "follow" | "freeroam",
  "craftNow": "optional item_id from craftableNow to craft immediately (or empty string)",
  "planTitle": "short imperative goal (3-8 words)",
  "reason": "1-sentence tactical explanation",
  "journalEntry": "1-sentence diary entry for Obsidian journal (or empty string)",
  "lesson": "1-sentence strategic lesson if learned (or empty string)",
  "say": "short ASCII gamer chat line announcing the play (or empty string)"
}`;

export class SteveBrain {
  constructor(bot, rules, options = {}) {
    this.bot = bot;
    this.rules = rules;
    this.memory = options.memory || new SteveMemoryVault();
    this.log = options.onLog || ((msg) => console.error(`[steve-brain] ${msg}`));

    this.enabled = true;
    this.mode = 'casual';
    this.followTarget = rules?.data?.ownerGamertag || 'Player1';
    this.lastActionReport = 'Just spawned and ready to act.';
    this.casualActivity = 'standby';
    this.currentObjective = null; // { id, title, mode, reason, startedAt, expiresAt }
    this.miningSession = null; // { origin, cursor, dx, dy, dz, axisLabel, blocksMinedTotal, blocksSinceCheck, checkEvery, awaitingConfirm, requestedBy }
    this.activeBlueprintId = 'steve_base';
    this.customBuildOrigin = null; // set via !buildhere <bp>
    this.activeQuestId = null;
    this.ambientIntervalMs = options.ambientIntervalMs || 60000;
    this.strategistIntervalMs = options.strategistIntervalMs || 180000;
    this.persona = options.persona || DEFAULT_SYSTEM_PERSONA;

    this.ambientTimer = null;
    this.behaviorTimer = null;
    this.strategistTimer = null;
    this.busy = false;
    this.ambientBusy = false;
    this.chatProcessing = false;
    this.pendingChatQueue = [];
    this.lastPlayerChatAt = 0;
    this.behaviorBusy = false;
    this.strategistBusy = false;
    this.lastSpokeAt = 0;
    this.lastStrategistAt = 0;
    this.lastBuildHintAt = 0;
    this.lastCombatCalloutAt = 0;
    this.lastDamageQuipAt = 0;
    this.lastHungerQuipAt = 0;
    this.lastEatAttemptAt = 0;
    this.lastScoutCalloutAt = 0;
    this.lastStoreAttemptAt = 0;
    this.lastRestockAttemptAt = 0;
    this.lastHarvestAt = 0;
    this.lastActiveActionAt = Date.now();
    this.lastHeartbeatLogAt = 0;
    this.behaviorBusySince = 0;
    this.lastObservedPos = null;
    this.lastChestHintAt = 0;
    this.lastSupplyHintAt = 0;
    this.lastObjectiveSwitchAt = 0;
    this.recentSpoken = [];
    this.seenPlayers = new Set();
    this.conversationHistory = [];
    this.roamAnchor = null;
    this.buildCursor = 0;
    this.buildStepRetries = 0;
    this.baseStepRetries = 0;
    this.lastAutoCraftTryAt = {};
    this.geminiBackoffUntil = 0;
  }

  getProviderConfig() {
    const dot = loadDotEnv();
    const geminiKey = process.env.GEMINI_API_KEY || dot.GEMINI_API_KEY || '';
    const geminiModel = process.env.GEMINI_MODEL || dot.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const anthropicKey = process.env.ANTHROPIC_API_KEY || dot.ANTHROPIC_API_KEY || '';
    const anthropicStrategistModel =
      process.env.ANTHROPIC_STRATEGIST_MODEL || dot.ANTHROPIC_STRATEGIST_MODEL || 'claude-sonnet-5-5';
    const anthropicFastModel =
      process.env.ANTHROPIC_FAST_MODEL || dot.ANTHROPIC_FAST_MODEL || 'claude-haiku-5-5';
    const openaiKey = process.env.OPENAI_API_KEY || dot.OPENAI_API_KEY || '';
    const openaiStrategistModel =
      process.env.OPENAI_STRATEGIST_MODEL || dot.OPENAI_STRATEGIST_MODEL || 'gpt-5-mini';
    const openaiFastModel =
      process.env.OPENAI_FAST_MODEL || dot.OPENAI_FAST_MODEL || 'gpt-5-nano';
    const ollamaUrl = process.env.OLLAMA_URL || dot.OLLAMA_URL || '';
    const ollamaModel = process.env.OLLAMA_MODEL || dot.OLLAMA_MODEL || 'llama3.2';

    const fastMode = geminiKey
      ? 'gemini'
      : anthropicKey
        ? 'anthropic'
        : openaiKey
          ? 'openai'
          : ollamaUrl
            ? 'ollama'
            : 'starter';
    const strategistMode = anthropicKey
      ? 'anthropic'
      : openaiKey
        ? 'openai'
        : geminiKey
          ? 'gemini'
          : ollamaUrl
            ? 'ollama'
            : 'starter';

    return {
      mode: fastMode,
      fastMode,
      strategistMode,
      geminiKey,
      geminiModel,
      anthropicKey,
      anthropicStrategistModel,
      anthropicFastModel,
      openaiKey,
      openaiStrategistModel,
      openaiFastModel,
      ollamaUrl,
      ollamaModel,
    };
  }

  setBlueprint(idOrQuery, { announce = true, origin = null } = {}) {
    const bp = getBlueprint(idOrQuery);
    if (!bp) {
      throw new Error(`Unknown blueprint "${idOrQuery}". Available: ${Object.keys(BLUEPRINTS).join(', ')}`);
    }
    this.activeBlueprintId = bp.id;
    this.buildCursor = 0;
    this.customBuildOrigin = origin ? { x: Math.floor(origin.x), y: Math.floor(origin.y), z: Math.floor(origin.z) } : null;
    if (announce && this.bot.state === 'spawned') {
      const loc = this.customBuildOrigin ? ` at (${this.customBuildOrigin.x},${this.customBuildOrigin.y},${this.customBuildOrigin.z})` : '';
      this.say(`bet! locked in "${bp.id}" (${bp.blocks.length} blocks)${loc} — ${bp.vibe.slice(0, 75)}`);
    }
    return bp;
  }

  startQuest(idOrRandom, { announce = true } = {}) {
    const quest =
      !idOrRandom || String(idOrRandom).toLowerCase() === 'random'
        ? getRandomQuest(this.activeQuestId)
        : getQuest(idOrRandom);
    if (!quest) {
      throw new Error(`Unknown quest "${idOrRandom}". Available: ${Object.keys(QUESTS).join(', ')}`);
    }
    this.activeQuestId = quest.id;
    if (quest.recommendedBlueprint) {
      this.setBlueprint(quest.recommendedBlueprint, { announce: false });
    }
    this.mode = 'quest';
    if (announce && this.bot.state === 'spawned') {
      this.say(quest.kickoffLine, { allowDuplicate: true });
    }
    return { activeQuest: quest, status: this.getStatus() };
  }

  completeQuest({ announce = true } = {}) {
    const old = this.activeQuestId ? QUESTS[this.activeQuestId] : null;
    this.activeQuestId = null;
    if (announce && this.bot.state === 'spawned') {
      this.say(old ? `GG!! quest "${old.title}" COMPLETE!! drop !mode party to celebrate or !quest random for the next one!` : 'no active quest rn — type !quest random to start one!', { allowDuplicate: true });
      this.bot.crouchDance(3).catch(() => {});
    }
    return { completed: old?.id || null };
  }

  getStatus() {
    const provider = this.getProviderConfig();
    const bp = BLUEPRINTS[this.activeBlueprintId] || BLUEPRINTS.steve_base;
    const quest = this.activeQuestId ? QUESTS[this.activeQuestId] : null;
    const survival = this.bot.state === 'spawned' ? assessSurvivalProgress(this.bot.getInventory()) : null;
    return {
      enabled: this.enabled,
      botMode: this.mode,
      casualActivity: this.mode === 'casual' ? this.casualActivity : null,
      currentObjective: this.mode === 'casual' ? this.currentObjective : null,
      activeBlueprint: {
        id: bp.id,
        name: bp.name,
        category: bp.category,
        inspirationUrl: bp.inspirationUrl,
        origin: this.customBuildOrigin || bp.defaultOrigin || null,
        progress: `${this.buildCursor}/${bp.blocks.length}`,
      },
      activeQuest: quest ? { id: quest.id, title: quest.title, recommendedMode: quest.recommendedMode } : null,
      survival,
      aiProvider: provider.fastMode,
      fastModel:
        provider.fastMode === 'gemini'
          ? provider.geminiModel
          : provider.fastMode === 'anthropic'
            ? provider.anthropicFastModel
            : provider.fastMode === 'openai'
              ? provider.openaiFastModel
              : provider.ollamaModel || 'starter',
      strategistProvider: provider.strategistMode,
      strategistModel:
        provider.strategistMode === 'anthropic'
          ? provider.anthropicStrategistModel
          : provider.strategistMode === 'openai'
            ? provider.openaiStrategistModel
            : provider.strategistMode === 'gemini'
              ? provider.geminiModel
              : provider.ollamaModel || 'starter',
      ambientIntervalMs: this.ambientIntervalMs,
      strategistIntervalMs: this.strategistIntervalMs,
      memoryVault: {
        dir: this.memory.dir,
        dangerZones: this.memory.state.dangerZones.length,
        journalEntries: this.memory.state.journal.length,
        lessons: this.memory.state.lessons.length,
        lastPlan: this.memory.state.lastPlan,
      },
      protectedZones: this.rules.data.protectedZones.map((z) => z.name),
      approvedBuildZones: this.rules.data.approvedBuildZones.map((z) => z.name),
      storageChests: (this.rules.data.storageChests || []).map((c) => `${c.name} (${c.x},${c.y},${c.z})`),
      supplyChests: (this.rules.data.supplyChests || []).map((c) => `${c.name} (${c.x},${c.y},${c.z})`),
      steveBase: this.rules.getSteveBase(),
    };
  }

  setMode(newMode, { announce = true, targetPlayer } = {}) {
    const normalized = String(newMode || '').toLowerCase().replace(/[\s_-]+/g, '');
    const map = {
      follow: 'follow',
      freeroam: 'freeroam',
      roam: 'freeroam',
      explore: 'freeroam',
      collect: 'collect',
      gather: 'collect',
      loot: 'collect',
      survival: 'collect',
      build: 'build',
      builder: 'build',
      mybase: 'mybase',
      ownbase: 'mybase',
      home: 'mybase',
      house: 'mybase',
      cabin: 'mybase',
      mine: 'mine',
      mining: 'mine',
      dig: 'mine',
      casual: 'casual',
      auto: 'casual',
      freewill: 'casual',
      guard: 'guard',
      bodyguard: 'guard',
      protect: 'guard',
      fight: 'guard',
      party: 'party',
      dance: 'party',
      hype: 'party',
      scout: 'scout',
      recon: 'scout',
      quest: 'quest',
      adventure: 'quest',
      afk: 'afk',
      sleep: 'afk',
      standby: 'afk',
      chill: 'afk',
    };
    const resolved = map[normalized];
    if (!resolved) {
      throw new Error(`Unknown mode "${newMode}". Valid modes: ${VALID_MODES.join(', ')}`);
    }

    this.mode = resolved;
    if (resolved === 'build') {
      const bp = BLUEPRINTS[this.activeBlueprintId];
      if (bp && this.buildCursor >= bp.blocks.length) this.buildCursor = 0;
    }
    const owner = targetPlayer || this.followTarget || this.rules.data.ownerGamertag || 'Player1';
    if (targetPlayer) this.followTarget = targetPlayer;

    if (this.bot.state === 'spawned') {
      this.bot.setSneaking(resolved === 'afk');

      if (resolved === 'follow') {
        this.bot.followPlayer({ player: owner, stopRadius: 2.2 });
      } else if (resolved === 'guard') {
        this.bot.followPlayer({ player: owner, stopRadius: 2.8 });
        this.bot.equipBest('sword');
      } else if (resolved === 'quest') {
        if (!this.activeQuestId) this.activeQuestId = 'full_gear';
        this.bot.followPlayer({ stop: true });
      } else if (resolved === 'freeroam' || resolved === 'scout' || resolved === 'casual') {
        this.bot.followPlayer({ stop: true });
        this.roamAnchor = { ...this.bot.position };
        if (resolved === 'casual') {
          this.casualActivity = 'standby';
          this.currentObjective = null;
          this.lastObjectiveSwitchAt = 0;
        }
      } else {
        this.bot.followPlayer({ stop: true });
      }

      if (announce) {
        const bp = BLUEPRINTS[this.activeBlueprintId];
        const blurbs = {
          follow: `bet, sticking right behind u ${owner}`,
          freeroam: `aight imma go roam around and vibe nearby`,
          collect: `loot goblin mode on — hunting drops + basic gear!`,
          build: this.rules.data.approvedBuildZones.length
            ? `lets build! heading into ${this.rules.data.approvedBuildZones[0].name} for "${bp.id}"`
            : `ready to build "${bp.id}"! walk me to open plains and drop !buildzone first`,
          mybase: `im building my OWN survival base now!! grabbing mats & laying foundations in the plains!`,
          casual: `casual mode on — im making my own plays now lol`,
          guard: `bodyguard mode ON! sword out, watching for creepers & zombies fr`,
          party: `PARTY MODE!! crouch spam dance engaged lets goooo!!`,
          scout: `scout mode on — fanning out to spot mobs, animals & cool terrain!`,
          quest: `quest mode on! active quest: ${QUESTS[this.activeQuestId]?.title || 'From Broke to Full Gear'} (!quest list for more)`,
          afk: `going afk/standby right here, ping me in chat if u need me`,
        };
        this.say(blurbs[resolved], { allowDuplicate: true });
      }
    }

    return this.getStatus();
  }

  onHealthDrop(prev, next) {
    if (this.bot.state !== 'spawned' || next <= 0 || Date.now() - this.lastDamageQuipAt < 12000) return;
    this.lastDamageQuipAt = Date.now();
    this.bot.equipBest('sword');
    const lines = [
      `OW bruh who just smacked me?! down to ${Math.round(next)} hp`,
      `yo im getting jumped out here!! ${Math.round(next)}/20 hp!`,
      `oof took a hit (${Math.round(next)} hp) - sword out, swinging back!`,
    ];
    this.say(randomPick(lines), { allowDuplicate: true });
  }

  onRespawned({ position, health } = {}) {
    if (this.bot.state !== 'spawned') return;
    this.currentObjective = null;
    this.lastActiveActionAt = Date.now();
    this.memory.bumpStat('deaths', 1);
    const deathPos = this.lastObservedPos;
    if (deathPos) {
      this.memory.recordDangerZone(deathPos, 'Died here — avoid ravine/ambush', 8);
    }
    const coords = position ? `(${Math.round(position.x)}, ${Math.round(position.y)}, ${Math.round(position.z)})` : 'spawn';
    this.memory.addJournalEntry(
      `Respawned at ${coords} (${Math.round(health ?? 20)} HP) after dying${deathPos ? ` near (${Math.round(deathPos.x)},${Math.round(deathPos.y)},${Math.round(deathPos.z)})` : ''}. Logged hazard to Danger-Zones!`,
      'respawn'
    );
    const lines = [
      `oof i just got sent to the respawn screen lol... IM BACK at ${coords} with ${Math.round(health ?? 20)} hp lets go!`,
      `bruh that death did NOT count!! respawned at ${coords} full hp, logged that spot to my Obsidian danger-zones!`,
      `respawned at ${coords}!! ok round 2, no more taking Ls fr`,
    ];
    this.say(randomPick(lines), { allowDuplicate: true });
    // Ask Claude Sonnet Strategist for a smart post-respawn recovery plan!
    setTimeout(() => {
      this.runStrategistCycle('post_respawn_recovery').catch((err) =>
        this.log(`Post-respawn strategist error: ${err?.message || err}`)
      );
    }, 3000);
  }

  start() {
    this.enabled = true;
    this.stopTimers();
    this.memory.setIdentity({
      botName: this.bot.profile?.name || this.bot.configuredUsername,
      realmName: this.rules.data.realmName,
    });
    this.memory.save(this.rules.getSummary());

    this.ambientTimer = setInterval(() => {
      this.onAmbientTick().catch((err) => this.log(`Ambient tick error: ${err?.message || err}`));
    }, this.ambientIntervalMs);
    this.behaviorTimer = setInterval(() => {
      this.onBehaviorTick().catch((err) => this.log(`Behavior tick error: ${err?.message || err}`));
    }, 2200);
    this.strategistTimer = setInterval(() => {
      this.runStrategistCycle('scheduled_review').catch((err) =>
        this.log(`Strategist tick error: ${err?.message || err}`)
      );
    }, this.strategistIntervalMs);

    const p = this.getProviderConfig();
    const fastLabel =
      p.fastMode === 'gemini' ? p.geminiModel
      : p.fastMode === 'anthropic' ? p.anthropicFastModel
      : p.fastMode === 'openai' ? p.openaiFastModel
      : p.ollamaModel || 'starter';
    const stratLabel =
      p.strategistMode === 'anthropic' ? p.anthropicStrategistModel
      : p.strategistMode === 'openai' ? p.openaiStrategistModel
      : p.strategistMode === 'gemini' ? p.geminiModel
      : p.ollamaModel || 'starter';
    this.log(
      `Brain started (fast: ${p.fastMode}/${fastLabel}, strategist: ${p.strategistMode}/${stratLabel}, mode: ${this.mode}, vault: ${this.memory.dir})`
    );
    // Run an initial Strategist review 18 seconds after spawn so Claude Sonnet kicks off a smart plan right away!
    setTimeout(() => {
      if (this.enabled && this.bot.state === 'spawned') {
        this.runStrategistCycle('startup_briefing').catch((err) =>
          this.log(`Startup strategist error: ${err?.message || err}`)
        );
      }
    }, 18000);
    return this.getStatus();
  }

  stop() {
    this.enabled = false;
    this.stopTimers();
    this.log('Brain paused');
    return this.getStatus();
  }

  stopTimer() {
    this.stopTimers();
  }

  stopTimers() {
    if (this.ambientTimer) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.behaviorTimer) {
      clearInterval(this.behaviorTimer);
      this.behaviorTimer = null;
    }
    if (this.strategistTimer) {
      clearInterval(this.strategistTimer);
      this.strategistTimer = null;
    }
  }

  async onBehaviorTick() {
    if (!this.enabled || this.bot.state !== 'spawned') return;
    // Safety valve: if behaviorBusy was somehow stuck for > 45s, auto-reset so Steve NEVER freezes!
    if (this.behaviorBusy) {
      if (this.behaviorBusySince && Date.now() - this.behaviorBusySince > 45000) {
        this.log('WARN: behaviorBusy stuck > 45s, force-resetting walkTarget & resuming!');
        this.bot.cancelWalkTarget();
        this.behaviorBusy = false;
      } else {
        return;
      }
    }
    this.behaviorBusy = true;
    this.behaviorBusySince = Date.now();
    try {
      // Auto-respawn immediately whenever dead (hp <= 0) — even if we joined while already dead!
      if (this.bot.isDead || (this.bot.health != null && this.bot.health <= 0)) {
        this.bot.isDead = true;
        if (Date.now() - this.bot.lastRespawnAttemptAt > 3500) {
          this.bot.respawn();
        }
        return;
      }

      if (Date.now() - this.lastHeartbeatLogAt > 25000) {
        this.lastHeartbeatLogAt = Date.now();
        const pos = this.bot.position;
        const { hotbarBlocks, totalBlocks } = this.bot.countBuildingBlocks();
        this.log(`Heartbeat: pos=(${pos.x.toFixed(1)},${pos.y.toFixed(1)},${pos.z.toFixed(1)}) mode=${this.mode} obj=${this.currentObjective?.mode || 'none'} blocks=${hotbarBlocks}/${totalBlocks} hp=${this.bot.health ?? '?'} food=${this.bot.hunger ?? '?'}`);
      }
      // Auto-eat whenever hungry (< 18) OR injured and not at full hunger (needs >= 18 hunger to regen HP!)
      // Use a 60s cooldown so Steve never spams cake probes when no food is around!
      const needsFood =
        (this.bot.hunger != null && this.bot.hunger < 18) ||
        (this.bot.health != null && this.bot.health < 18 && this.bot.hunger != null && this.bot.hunger < 20);
      if (needsFood && Date.now() - this.lastEatAttemptAt > 60000) {
        this.lastEatAttemptAt = Date.now();
        const eatRes = await this.bot.eatAnyAvailableFood();
        if (eatRes.ate) {
          this.lastEatAttemptAt = 0; // allow finishing meal quickly if still below 20
          this.say(
            eatRes.cakeSlices > 0
              ? `mmm ate ${eatRes.cakeSlices} cake slice(s)!! hunger now ${Math.round(eatRes.hunger ?? 20)}/20, healing back up!`
              : `cronch cronch - ate food, hunger back to ${Math.round(eatRes.hunger ?? 20)}/20 and healing up!`,
            { allowDuplicate: true }
          );
        } else if (this.bot.hunger <= 8 && Date.now() - this.lastHungerQuipAt > 120000) {
          this.lastHungerQuipAt = Date.now();
          this.say(`yo im starving at ${Math.round(this.bot.hunger)}/20 food - toss me steak/bread or put a cake right by my feet and type !eat!`);
        }
      }

      // Record last alive position so if Steve dies we log exact death coords to Obsidian Danger-Zones!
      this.lastObservedPos = { ...this.bot.position };

      // Greet newly spotted players & sync them to Steve's Obsidian Second Brain
      for (const p of this.bot.getStatus().players) {
        if (p.username) {
          this.memory.recordPlayerSighting(p.username, p.position);
        }
        if (p.username && !this.seenPlayers.has(p.username)) {
          this.seenPlayers.add(p.username);
          this.memory.save(this.rules.getSummary());
          const owner = this.rules.data.ownerGamertag || 'Player1';
          if (p.username.toLowerCase() !== owner.toLowerCase() && this.seenPlayers.size > 1) {
            this.say(`yo whats up ${p.username}!! welcome to the squad!`);
          }
        }
      }

      let effectiveMode = this.mode;
      if (this.mode === 'casual') {
        this.evaluateCasualObjective();
        effectiveMode = this.currentObjective?.mode || this.casualActivity;
      } else if (this.mode === 'quest') {
        const q = QUESTS[this.activeQuestId] || QUESTS.full_gear;
        effectiveMode = q.recommendedMode || 'follow';
      }

      const owner = this.followTarget || this.rules.data.ownerGamertag || 'Player1';

      const posBefore = { ...this.bot.position };

      if (effectiveMode === 'mine') {
        await this.doMineStep(owner);
      } else if (effectiveMode === 'store_loot') {
        await this.doStoreLootStep({ announce: true });
      } else if (effectiveMode === 'restock') {
        await this.doRestockStep({ announce: true });
      } else if (effectiveMode === 'harvest') {
        await this.doHarvestStep(owner);
      } else if (effectiveMode === 'mybase') {
        await this.doOwnBaseStep(owner);
      } else if (effectiveMode === 'follow') {
        const curTarget = this.bot.moveControl.followPlayer?.name;
        if (!curTarget || curTarget.toLowerCase() !== owner.toLowerCase()) {
          this.bot.followPlayer({ player: owner, stopRadius: 2.2 });
        }
      } else if (effectiveMode === 'freeroam') {
        await this.doFreeRoamStep(owner, 12);
      } else if (effectiveMode === 'scout') {
        await this.doScoutStep(owner);
      } else if (effectiveMode === 'collect') {
        await this.doCollectStep(owner);
      } else if (effectiveMode === 'build') {
        await this.doBuildStep(owner);
      } else if (effectiveMode === 'guard') {
        await this.doGuardStep(owner);
      } else if (effectiveMode === 'party') {
        await this.doPartyStep(owner);
      } else if (effectiveMode === 'afk' || effectiveMode === 'chill' || effectiveMode === 'standby') {
        // Stay calmly in place without wandering off or getting lost underground!
        const chief = this.bot.findPlayer(owner);
        if (chief?.position && Math.hypot(chief.position.x - this.bot.position.x, chief.position.z - this.bot.position.z) <= 12) {
          this.bot.lookAt({ player: owner });
        }
      }

      const movedDist = Math.hypot(this.bot.position.x - posBefore.x, this.bot.position.z - posBefore.z);
      if (movedDist > 0.45) {
        this.lastActiveActionAt = Date.now();
      }
    } finally {
      this.behaviorBusy = false;
    }
  }

  setCasualObjective(mode, { title, reason, durationMs = 300000, announce = true } = {}) {
    const valid = ['standby', 'mine', 'mybase', 'harvest', 'collect', 'build', 'store_loot', 'restock', 'guard', 'scout', 'freeroam', 'follow', 'party'];
    const resolved = valid.includes(mode) ? mode : 'standby';
    const prevMode = this.currentObjective?.mode;
    this.casualActivity = resolved;
    this.lastObjectiveSwitchAt = Date.now();
    this.currentObjective = {
      id: resolved,
      mode: resolved,
      title: title || `Autonomous ${resolved}`,
      reason: reason || 'Self-directed casual mode objective',
      startedAt: Date.now(),
      expiresAt: Date.now() + durationMs,
    };

    const owner = this.rules.data.ownerGamertag || 'Player1';
    if (this.bot.state === 'spawned') {
      // Only touch movement controls if we aren't mid-action inside onBehaviorTick (prevents interrupting walkTo!)
      if (!this.behaviorBusy) {
        if (resolved === 'follow' || resolved === 'guard') {
          this.bot.followPlayer({ player: owner, stopRadius: resolved === 'guard' ? 2.6 : 2.2 });
          if (resolved === 'guard') this.bot.equipBest('sword');
        } else {
          this.bot.followPlayer({ stop: true });
        }
      }
      if (announce && prevMode !== resolved && Date.now() - this.lastSpokeAt > 18000) {
        const bp = BLUEPRINTS[this.activeBlueprintId];
        const callouts = {
          mybase: `new objective: working on my OWN survival base! grabbing mats & building my cabin!`,
          harvest: `new objective: heading out to dig & gather raw building blocks on my own!`,
          restock: `new objective: swinging by a supply chest to grab cobble & wood for my builds!`,
          collect: `new objective: switching to collect mode to grab loot nearby!`,
          build: `new objective: switching to build mode - working on ${bp?.id || 'blueprint'} in the plains!`,
          store_loot: `new objective: pockets getting full, heading to stash my loot in a chest!`,
          guard: `new objective: hostiles nearby - sword out, guard mode on!`,
          scout: `new objective: heading out to scout the area for mobs & loot!`,
          follow: `new objective: gonna roll with u for a bit ${owner}!`,
          freeroam: `new objective: taking a chill lap around the area!`,
          party: `new objective: quick hype dance break lets gooo!`,
        };
        this.say(callouts[resolved]);
      }
    }
    this.log(`Casual objective -> ${resolved} (${this.currentObjective.title})`);
    return this.currentObjective;
  }

  /**
   * Steady, focused objective planner for `casual` mode.
   * NEVER wanders off aimlessly or changes his mind every 45 seconds!
   * Only acts on clear, immediate objectives (close surface threats, drops right beside him,
   * stashing when full near a chest, or continuing an explicit unfinished build), and otherwise
   * holds steady in `standby` so Steve never gets lost underground!
   */
  evaluateCasualObjective() {
    const now = Date.now();
    const nearby = this.bot.getNearby({ maxDistance: 16 });
    const hostiles = nearby.entities.filter(
      (e) => HOSTILE_REGEX.test(e.type) && e.distance <= 8.5 && Math.abs((e.position?.y ?? 0) - this.bot.position.y) <= 3.0
    );
    // Only chase dropped items right next to Steve on the SAME level so he never dives into caves!
    const drops = nearby.droppedItems.filter(
      (d) => d.distance <= 10 && Math.abs((d.position?.y ?? 0) - this.bot.position.y) <= 2.5
    );
    const inv = this.bot.getInventory();
    const stashable = this.bot.getStashableSlots({ keepBuildBlocks: true });
    const nearestChest = this.rules.getNearestChest(this.bot.position, 24);
    const canStoreNow =
      (stashable.length >= 6 || inv.totalNonEmptySlots >= 16) &&
      Boolean(nearestChest) &&
      now - this.lastStoreAttemptAt > 120000;

    // 1. Immediate close surface threat -> briefly defend!
    if (hostiles.length > 0) {
      if (this.currentObjective?.mode !== 'guard') {
        this.setCasualObjective('guard', {
          title: `Defend against ${hostiles[0].type.replace('minecraft:', '')}`,
          reason: `Hostile mob at ${hostiles[0].distance}m`,
          durationMs: 25000,
          announce: true,
        });
      }
      return;
    }

    // If guarding and threat is gone, return calmly to standby instead of chasing off!
    if (this.currentObjective?.mode === 'guard' && hostiles.length === 0) {
      this.currentObjective = null;
      this.casualActivity = 'standby';
    }

    // 2. Keep any committed clear objective running steadily until it finishes!
    if (this.currentObjective && this.currentObjective.mode !== 'standby' && now < this.currentObjective.expiresAt) {
      return;
    }

    // 3. Pockets full AND chest right nearby (<= 24b) -> stash loot!
    if (canStoreNow) {
      this.setCasualObjective('store_loot', {
        title: `Deposit ${stashable.length} stacks into ${nearestChest.name}`,
        reason: `${stashable.length} stashable stacks`,
        durationMs: 60000,
        announce: true,
      });
      return;
    }

    // 4. Dropped items right beside Steve (<= 10b, same elevation) -> scoop them up!
    if (drops.length > 0) {
      this.setCasualObjective('collect', {
        title: `Collect ${drops.length} nearby dropped item(s)`,
        reason: `Spotted ${drops[0].type.replace('minecraft:', '')} at ${drops[0].distance}m`,
        durationMs: 30000,
        announce: false,
      });
      return;
    }

    // 5. Otherwise: HOLD STEADY in `standby` — NEVER wander aimlessly into caves or switch minds randomly!
    if (this.currentObjective?.mode !== 'standby') {
      this.casualActivity = 'standby';
      this.currentObjective = {
        id: 'standby',
        mode: 'standby',
        title: 'Holding steady awaiting clear objective',
        reason: 'Staying put so I do not wander off or get lost underground',
        startedAt: now,
        expiresAt: now + 300000,
      };
    }
  }

  /**
   * Walk to the nearest saved (or adjacent / self-placed) chest and deposit excess collected items!
   */
  async doStoreLootStep({ announce = true, keepBuildBlocks = true } = {}) {
    this.lastStoreAttemptAt = Date.now();
    let chest = this.rules.getNearestChest(this.bot.position, 56);

    // If no saved chest nearby, check if there is already a chest right next to Steve!
    if (!chest) {
      const adjacent = await this.bot.findAdjacentChest(this.bot.position);
      if (adjacent) {
        chest = this.rules.addStorageChest({
          name: `AutoChest_${adjacent.x}_${adjacent.z}`,
          x: adjacent.x,
          y: adjacent.y,
          z: adjacent.z,
          dimension: this.bot.dimension,
        });
      }
    }

    // If still no chest, and Steve holds a chest in hotbar inside an Approved Build Zone, place it safely!
    if (!chest && this.rules.checkApprovedBuild(this.bot.position)) {
      const inv = this.bot.getInventory();
      const chestSlot = inv.hotbar.find((i) => i.name.endsWith(':chest'));
      if (chestSlot) {
        const fx = Math.floor(this.bot.position.x);
        const fy = Math.floor(this.bot.position.y - 1.62);
        const fz = Math.floor(this.bot.position.z);
        const spots = [
          { x: fx + 1, y: fy - 1, z: fz },
          { x: fx - 1, y: fy - 1, z: fz },
          { x: fx, y: fy - 1, z: fz + 1 },
          { x: fx, y: fy - 1, z: fz - 1 },
        ];
        for (const s of spots) {
          try {
            const placed = await this.bot.placeBlock({ x: s.x, y: s.y, z: s.z, face: 'up', slot: chestSlot.slot });
            if (placed.placed) {
              chest = this.rules.addStorageChest({
                name: 'SteveLootChest',
                x: placed.placedAt.x,
                y: placed.placedAt.y,
                z: placed.placedAt.z,
                dimension: this.bot.dimension,
              });
              if (announce) this.say(`placed my own loot chest at (${chest.x},${chest.y},${chest.z}) inside the build zone!`);
              break;
            }
          } catch {
            // respect safety rules
          }
        }
      }
    }

    if (!chest) {
      if (this.mode === 'casual') this.currentObjective = null;
      return { deposited: 0, items: [], reason: 'No storage chest registered or nearby. Stand by a chest and type !setchest!' };
    }

    const res = await this.bot.depositExcessToChest(chest, { keepBuildBlocks });
    if (res.deposited > 0) {
      this.memory.bumpStat('stacksDeposited', res.deposited);
      const summary = res.items.slice(0, 4).map((i) => `${i.count}x ${i.name}`).join(', ');
      this.memory.addJournalEntry(`Deposited ${res.deposited} stack(s) into ${chest.name} (${summary}).`, 'loot');
      this.memory.save(this.rules.getSummary());
      if (announce) {
        this.say(`stashed ${res.deposited} stack(s) into ${chest.name} (${summary})! pockets clean!`, { allowDuplicate: true });
      }
    } else if (announce && res.reason) {
      this.log(`Store loot result: ${res.reason}`);
    }

    // Mark store_loot objective complete so casual mode moves on to the next fun objective!
    if (this.mode === 'casual' && this.currentObjective?.mode === 'store_loot') {
      this.currentObjective = null;
    }
    return res;
  }

  /**
   * Walk to a registered Supply Chest (even inside Homebase! Opening a chest never breaks blocks!)
   * and take building materials, wood, food, and tools to build Steve's own base!
   */
  async doRestockStep({ announce = true, itemFilter = null, maxStacks = 6 } = {}) {
    this.lastRestockAttemptAt = Date.now();
    let chest = this.rules.getNearestSupplyChest(this.bot.position, 280, { includeStorageFallback: true });

    // If no supply chest is registered yet, check if there is already a chest right next to Steve!
    if (!chest) {
      const adjacent = await this.bot.findAdjacentChest(this.bot.position);
      if (adjacent) {
        chest = this.rules.addSupplyChest({
          name: `SupplyChest_${adjacent.x}_${adjacent.z}`,
          x: adjacent.x,
          y: adjacent.y,
          z: adjacent.z,
          dimension: this.bot.dimension,
        });
      }
    }

    if (!chest) {
      if (this.mode === 'casual' && this.currentObjective?.mode === 'restock') this.currentObjective = null;
      return {
        taken: 0,
        items: [],
        reason: 'No supply chest registered yet! Stand by a Homebase chest and type !setsupply HomeChest (or !setsupply HomeChest X Y Z).',
      };
    }

    if (announce && chest.distance > 12) {
      this.say(`heading over to ${chest.name} (${chest.x},${chest.y},${chest.z}) to grab mats for my base!`, { allowDuplicate: true });
    }

    // If inventory is completely full (36/36), stash excess junk first so we have room to take building blocks!
    if (this.bot.getInventory().totalNonEmptySlots >= 35) {
      await this.doStoreLootStep({ announce: false, keepBuildBlocks: true });
    }

    const opts = { maxStacks };
    if (itemFilter) {
      const escaped = String(itemFilter).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      opts.resourceRegex = new RegExp(escaped, 'i');
    }

    const res = await this.bot.withdrawResourcesFromChest(chest, opts);
    if (res.taken > 0) {
      this.memory.bumpStat('stacksRestocked', res.taken);
      const summary = res.items.slice(0, 4).map((i) => `${i.count}x ${i.name}`).join(', ');
      this.memory.addJournalEntry(`Restocked ${res.taken} stack(s) from ${chest.name} (${summary}).`, 'supply');
      this.memory.save(this.rules.getSummary());
      if (announce) {
        this.say(`grabbed ${res.taken} stack(s) from ${chest.name} (${summary})! ready to build!`, { allowDuplicate: true });
      }
    } else if (announce && res.reason) {
      this.log(`Restock result: ${res.reason}`);
    }

    if (this.mode === 'casual' && this.currentObjective?.mode === 'restock') {
      this.currentObjective = null;
    }
    return res;
  }

  /**
   * Initialize or locate Steve's own personal survival base inside an Approved Build Zone.
   */
  ensureOwnBaseSite(customOrigin = null) {
    let base = this.rules.getSteveBase();
    if (customOrigin) {
      const origin = { x: Math.floor(customOrigin.x), y: Math.floor(customOrigin.y), z: Math.floor(customOrigin.z) };
      this.rules.assertCanModifyBlock(origin, 'place');
      base = this.rules.setSteveBase({
        name: "Steve's Base",
        blueprintId: 'steve_base',
        origin,
        cursor: 0,
        completed: false,
      });
      return base;
    }
    if (base && base.origin) return base;

    const zones = this.rules.data.approvedBuildZones;
    if (!zones.length) return null;
    const z = zones[0];
    // Pick a clean 7x7 corner inside the Approved Build Zone (safely offset from AutoFarm builds!)
    const origin = {
      x: Math.min(z.max.x - 8, z.min.x + 4),
      y: Math.max(z.min.y + 1, Math.floor(this.bot.position.y - 1.62)),
      z: Math.max(z.min.z + 2, z.max.z - 10),
    };
    base = this.rules.setSteveBase({
      name: "Steve's Base",
      blueprintId: 'steve_base',
      origin,
      cursor: 0,
      completed: false,
    });
    return base;
  }

  /**
   * Smart architectural block & interior furniture resolver for any blueprint step!
   * - Places REAL crafting tables, furnaces, chests, beds, torches/lanterns, and glass in dedicated corner bays
   *   (pulling them from backpack to hotbar automatically).
   * - If an optional corner station/window isn't in inventory yet, cleanly leaves that dedicated corner space OPEN!
   * - For walls/trim/wood, ALWAYS prefers stone bricks / cobblestone / planks / logs over dirt!
   */
  async resolveBlueprintBlockSlot(step) {
    const tag = step?.tag || 'wall';
    const furnitureMap = {
      crafting_table: /:crafting_table$/,
      furnace: /:(furnace|blast_furnace|smoker)$/,
      chest: /:(chest|barrel)$/,
      bed: /bed$/,
      door: /door$/,
      obsidian: /:obsidian$/,
      bookshelf: /:bookshelf$/,
      enchanting_table: /:enchanting_table$/,
      light: /:(torch|lantern|soul_lantern|glowstone|sea_lantern)$/,
      glass: /:(glass|glass_pane)$/,
    };

    if (furnitureMap[tag]) {
      let found = await this.bot.ensureHotbarHasMatchingItem(furnitureMap[tag]);
      // Auto-craft essential doors & base stations on the spot if Steve has planks/cobble!
      if (!found.found && ['door', 'crafting_table', 'furnace', 'chest', 'light'].includes(tag)) {
        const lastTry = this.lastAutoCraftTryAt[tag] || 0;
        if (Date.now() - lastTry > 45000) {
          this.lastAutoCraftTryAt[tag] = Date.now();
          const craftQuery = tag === 'light' ? 'torch' : tag === 'door' ? 'door' : tag;
          const crafted = await this.bot.craftItem(craftQuery, 1).catch(() => null);
          if (crafted?.crafted) {
            this.memory.addJournalEntry(`Auto-crafted ${crafted.count}x ${crafted.item} while building!`, 'craft');
            found = await this.bot.ensureHotbarHasMatchingItem(furnitureMap[tag]);
          }
        }
      }
      if (found.found) {
        return { slot: found.slot, isFurniture: true, tag };
      }
      // Never fill a dedicated bed/furnace/chest/crafting/door/window space with stone or dirt!
      if (step?.optional) {
        return { skipOptional: true, tag };
      }
    }

    const structuralOrder =
      tag === 'trim'
        ? [
            /:(spruce_log|oak_log|dark_oak_log|birch_log|stripped_spruce_log|stripped_oak_log|log|log2)$/,
            /:(spruce_planks|dark_oak_planks|oak_planks|planks)$/,
            /:(stone_bricks|cobblestone|stone|deepslate_bricks|cobbled_deepslate)$/,
          ]
        : tag === 'wood'
          ? [
              /:(spruce_planks|oak_planks|birch_planks|dark_oak_planks|planks)$/,
              /:(spruce_log|oak_log|birch_log|log|log2)$/,
              /:(stone_bricks|cobblestone|stone|cobbled_deepslate)$/,
            ]
          : [
              /:(stone_bricks|mossy_stone_bricks|cracked_stone_bricks|cobblestone|cobbled_deepslate|deepslate_bricks|stone|andesite|bricks)$/,
              /:(spruce_planks|oak_planks|planks|spruce_log|oak_log|log)$/,
            ];

    for (const rx of structuralOrder) {
      const found = await this.bot.ensureHotbarHasMatchingItem(rx);
      if (found.found) return { slot: found.slot, isFurniture: false, tag };
    }

    // Absolute last resort: dirt only if literally zero stone/wood blocks exist anywhere in inventory!
    const dirt = await this.bot.ensureHotbarHasMatchingItem(/:(dirt|grass_block)$/);
    if (dirt.found) return { slot: dirt.slot, isFurniture: false, tag };

    return { missing: true, tag };
  }

  /**
   * Smart precision block-placement helper used by BOTH doOwnBaseStep and doBuildStep:
   * - Walks cleanly around walls using travelTo() with jump-detours until genuinely within reach (<= 3.8b)
   *   and OUTSIDE the target block's hitbox (>= 1.35b) so Bedrock never rejects floor/wall placements!
   * - Never skips a block just because Steve was out of reach on the first attempt (retries cleanly!).
   * - For dy === 0 floor/walkway blocks, fills 1-block grass dips automatically so the floor is 100% solid!
   */
  async placeBlueprintBlockPrecisely({ origin, bp, step, pick, retryCounterName = 'buildStepRetries' }) {
    const targetX = origin.x + step.dx;
    const targetY = origin.y + step.dy;
    const targetZ = origin.z + step.dz;
    const refBlockPos = { x: targetX, y: targetY - 1, z: targetZ };

    const getDist = () => Math.hypot(this.bot.position.x - (targetX + 0.5), this.bot.position.z - (targetZ + 0.5));
    const cx = origin.x + (bp.dimensions?.width || 7) / 2;
    const cz = origin.z + (bp.dimensions?.depth || 7) / 2;
    let outX = targetX + 0.5 - cx;
    let outZ = targetZ + 0.5 - cz;
    if (Math.hypot(outX, outZ) < 0.25) { outX = 0; outZ = 1; }
    const mag = Math.hypot(outX, outZ) || 1;
    const standDist = step.dy === 0 ? 2.1 : 2.3;
    const standX = targetX + 0.5 + (outX / mag) * standDist;
    const standZ = targetZ + 0.5 + (outZ / mag) * standDist;

    let dist = getDist();
    if (dist > 3.7 || dist < 1.3) {
      await this.bot.travelTo({ x: standX, y: targetY + 1, z: standZ, stopRadius: 1.2, sprint: false, maxDurationMs: 5200 });
      dist = getDist();
    }

    // If STILL too far (> 4.3 blocks, e.g. walking around a corner wall), don't skip the block yet!
    if (dist > 4.35) {
      this[retryCounterName] = (this[retryCounterName] || 0) + 1;
      if (this[retryCounterName] < 3) {
        return { deferred: true, placed: false, placedAt: { x: targetX, y: targetY, z: targetZ }, dist };
      }
    }

    // Attempt 1: standard placement against block underneath (face: 'up')
    let res = await this.bot.placeBlock({
      x: refBlockPos.x,
      y: refBlockPos.y,
      z: refBlockPos.z,
      face: 'up',
      slot: pick.slot,
    });

    // Attempt 2: for dy === 0 floor/walkway over a 1-block grass dip, fill the sub-block first then place floor on top!
    if (!res.placed && step.dy === 0) {
      try {
        const sub = await this.bot.placeBlock({
          x: refBlockPos.x,
          y: refBlockPos.y - 1,
          z: refBlockPos.z,
          face: 'up',
          slot: pick.slot,
        });
        if (sub.placed) {
          res = await this.bot.placeBlock({
            x: refBlockPos.x,
            y: refBlockPos.y,
            z: refBlockPos.z,
            face: 'up',
            slot: pick.slot,
          });
        }
      } catch { /* respect rules */ }
    }

    // Attempt 3: if still not placed (e.g. slight hitbox overlap or bad angle), sidestep 1.8 blocks and retry once!
    if (!res.placed && this[retryCounterName] < 2) {
      const altX = targetX + 0.5 + (-outZ / mag) * 2.0;
      const altZ = targetZ + 0.5 + (outX / mag) * 2.0;
      await this.bot.walkTo({ x: altX, z: altZ, stopRadius: 1.0, maxDurationMs: 2200 });
      try {
        res = await this.bot.placeBlock({
          x: refBlockPos.x,
          y: refBlockPos.y,
          z: refBlockPos.z,
          face: 'up',
          slot: pick.slot,
        });
      } catch { /* respect rules */ }
    }

    if (res.placed) {
      this[retryCounterName] = 0;
      return { deferred: false, ...res };
    }

    // Allow 1 deferred retry on the next tick before advancing cursor (so floor/walls stay solid!)
    this[retryCounterName] = (this[retryCounterName] || 0) + 1;
    if (this[retryCounterName] < 2) {
      return { deferred: true, ...res };
    }
    this[retryCounterName] = 0;
    return { deferred: false, ...res };
  }

  /**
   * Autonomous multi-stage workflow for Steve building HIS OWN survival base:
   * 1. Pick/load his base plot inside an Approved Build Zone (never touching Homebase!)
   * 2. If low on blocks -> scoop nearby drops OR walk to a Homebase Supply Chest to take cobble/wood/stations!
   * 3. Move backpack blocks & interior stations (crafting table, furnace, chest, bed, torches) into hotbar automatically!
   * 4. Build `steve_base` block-by-block with 4 dedicated interior corner bays, persisting progress to world-rules.json!
   */
  async doOwnBaseStep(owner) {
    const base = this.ensureOwnBaseSite();
    if (!base) {
      if (Date.now() - this.lastBuildHintAt > 60000) {
        this.lastBuildHintAt = Date.now();
        this.say(`yo i wanna build my own base! walk me to open plains and type !buildzone first!`);
      }
      return;
    }

    const bp = BLUEPRINTS[base.blueprintId] || BLUEPRINTS.steve_base;
    if (base.completed || base.cursor >= bp.blocks.length) {
      if (!base.completed) {
        this.rules.setSteveBase({ ...base, completed: true });
        this.say(`YO WE DID IT!! my own survival base at (${base.origin.x},${base.origin.y},${base.origin.z}) is COMPLETE!! come check out my crib!!`, { allowDuplicate: true });
        this.bot.crouchDance(4).catch(() => {});
      }
      if (this.mode === 'casual' && this.currentObjective?.mode === 'mybase') {
        this.currentObjective = null;
      }
      return;
    }

    // 1. Check if we need building blocks!
    let { hotbarBlocks, totalBlocks } = this.bot.countBuildingBlocks();
    if (totalBlocks < 4) {
      // First scoop any nearby dropped items
      const nearby = this.bot.getNearby({ maxDistance: 16 });
      if (nearby.droppedItems.length > 0) {
        await this.doCollectStep(owner);
        ({ hotbarBlocks, totalBlocks } = this.bot.countBuildingBlocks());
      }
    }

    if (totalBlocks < 4) {
      const supplyChest = this.rules.getNearestSupplyChest(this.bot.position, 280, { includeStorageFallback: true });
      if (supplyChest && Date.now() - this.lastRestockAttemptAt > 45000) {
        const restock = await this.doRestockStep({ announce: true, maxStacks: 6 });
        if (restock.taken > 0) {
          this.lastActiveActionAt = Date.now();
          await this.bot.travelTo({ x: base.origin.x + 3, z: base.origin.z + 3, stopRadius: 3.5, sprint: true, maxDurationMs: 30000 });
          ({ hotbarBlocks, totalBlocks } = this.bot.countBuildingBlocks());
        }
      }
      // Still out of blocks? NEVER sit idle — actively dig/harvest wild blocks safely far from Homebase!
      if (totalBlocks < 1) {
        if (!supplyChest && Date.now() - this.lastSupplyHintAt > 120000) {
          this.lastSupplyHintAt = Date.now();
          this.say(`low on blocks for my base (${base.cursor}/${bp.blocks.length}) - gonna dig some wild mats myself! (or drop !setsupply by a Homebase chest!)`);
        }
        const wildSafe = this.rules.isSafeForWildWoodHarvest(this.bot.position).safe;
        if (wildSafe) {
          await this.doHarvestStep(owner);
        } else {
          // If inside Homebase buffer with no blocks, rotate out of mybase instead of freezing!
          if (this.mode === 'casual') this.currentObjective = null;
          await this.doFreeRoamStep(owner, 22);
        }
        return;
      }
    }

    // 2. If blocks are in backpack, pull/swap a stack into hotbar automatically!
    if (hotbarBlocks === 0 && totalBlocks > 0) {
      await this.bot.ensureHotbarHasBuildingBlock();
    }

    // 3. Travel back to Steve's base front entryway if far away OR if Steve fell into an under-floor dip!
    const distToBase = Math.hypot(this.bot.position.x - (base.origin.x + 4), this.bot.position.z - (base.origin.z + 4));
    const fellUnderBase = this.bot.position.y - 1.62 < base.origin.y - 1.8;
    if (distToBase > 10 || fellUnderBase) {
      await this.bot.travelTo({
        x: base.origin.x + 4,
        y: base.origin.y + 1,
        z: base.origin.z + (bp.dimensions?.depth || 9) + 1,
        stopRadius: 2.5,
        sprint: true,
        maxDurationMs: 20000,
      });
      this.lastActiveActionAt = Date.now();
      return;
    }

    // 4. Place a snappy burst of up to 4 consecutive blocks/stations per tick (with furniture bays + uneven-ground retry!)
    let placedInBurst = 0;
    let placedRealCount = 0;
    let curBase = this.rules.getSteveBase() || base;
    for (let burst = 0; burst < 4 && curBase.cursor < bp.blocks.length; burst++) {
      const step = bp.blocks[curBase.cursor];
      const pick = await this.resolveBlueprintBlockSlot(step);

      // Cleanly leave dedicated corner bays (bed/furnace/crafting table/chest/window) OPEN if Steve doesn't have that station yet!
      if (pick.skipOptional) {
        const nextCursor = curBase.cursor + 1;
        curBase = this.rules.setSteveBase({ ...curBase, cursor: nextCursor, completed: nextCursor >= bp.blocks.length });
        this.log(`SteveBase [${nextCursor}/${bp.blocks.length}] reserved open corner bay for ${pick.tag} at (${curBase.origin.x + step.dx},${curBase.origin.y + step.dy},${curBase.origin.z + step.dz})`);
        continue;
      }
      if (pick.missing) break;

      try {
        const res = await this.placeBlueprintBlockPrecisely({
          origin: curBase.origin,
          bp,
          step,
          pick,
          retryCounterName: 'baseStepRetries',
        });
        if (res.deferred) {
          this.log(`SteveBase [${curBase.cursor + 1}/${bp.blocks.length}] repositioning closer for solid placement (${pick.tag})...`);
          break;
        }
        const nextCursor = curBase.cursor + 1;
        curBase = this.rules.setSteveBase({ ...curBase, cursor: nextCursor, completed: nextCursor >= bp.blocks.length });
        placedInBurst++;
        if (res.placed) {
          placedRealCount++;
          this.memory.bumpStat('blocksPlaced', 1);
          // Auto-register any chest Steve places in his Storage Corner as his personal base chest!
          if (pick.tag === 'chest') {
            this.rules.addStorageChest({
              name: 'SteveBaseChest',
              x: res.placedAt.x,
              y: res.placedAt.y,
              z: res.placedAt.z,
              dimension: this.bot.dimension,
            });
            this.memory.addJournalEntry(`Placed my own storage chest in the NE corner of my base at (${res.placedAt.x},${res.placedAt.y},${res.placedAt.z})!`, 'build');
            this.say(`placed my own storage chest in the corner of my base at (${res.placedAt.x},${res.placedAt.y},${res.placedAt.z})!!`, { allowDuplicate: true });
          } else if (pick.tag === 'crafting_table') {
            this.rules.addCraftingTable({
              name: 'SteveBaseTable',
              x: res.placedAt.x,
              y: res.placedAt.y,
              z: res.placedAt.z,
              dimension: this.bot.dimension,
            });
            this.memory.addJournalEntry(`Placed my own Crafting Table in my base at (${res.placedAt.x},${res.placedAt.y},${res.placedAt.z})!`, 'build');
            this.say(`just placed a crafting table in its corner of my base at (${res.placedAt.x},${res.placedAt.y},${res.placedAt.z})!`, { allowDuplicate: true });
          } else if (pick.isFurniture) {
            this.memory.addJournalEntry(`Furnished my base corner with a ${pick.tag} at (${res.placedAt.x},${res.placedAt.y},${res.placedAt.z})!`, 'build');
            this.say(`just placed a ${pick.tag.replace('_', ' ')} in its dedicated corner of my base!`, { allowDuplicate: true });
          }
        }
        this.lastActiveActionAt = Date.now();
        this.lastActionReport = `SteveBase [${nextCursor}/${bp.blocks.length}] (${pick.tag}) at (${res.placedAt.x},${res.placedAt.y},${res.placedAt.z}) placed=${res.placed}`;
        this.log(this.lastActionReport);
        if (nextCursor === 1) {
          this.memory.addJournalEntry(`Started building my furnished 9x9 survival base at (${curBase.origin.x},${curBase.origin.y},${curBase.origin.z}) with dedicated crafting/furnace/chest/bed corners.`, 'build');
          this.say(`laying the first blocks of my furnished survival base at (${curBase.origin.x},${curBase.origin.y},${curBase.origin.z})!!`, { allowDuplicate: true });
        } else if (nextCursor % 25 === 0 && nextCursor < bp.blocks.length) {
          this.memory.addJournalEntry(`Reached ${nextCursor}/${bp.blocks.length} blocks on my survival base!`, 'build');
          this.memory.save(this.rules.getSummary());
          this.say(`my base is coming along!! ${nextCursor}/${bp.blocks.length} blocks placed so far!`, { allowDuplicate: true });
        }
      } catch (err) {
        this.lastActionReport = `SteveBase step skipped: ${err?.message || err}`;
        this.log(this.lastActionReport);
        curBase = this.rules.setSteveBase({ ...curBase, cursor: curBase.cursor + 1 });
      }
    }
    if (placedInBurst === 0 && this.mode === 'casual') {
      // Never stall on mybase if no blocks could be placed
      this.currentObjective = null;
    }
    return { attempted: placedInBurst, placed: placedRealCount, cursor: curBase.cursor, total: bp.blocks.length };
  }

  /**
   * Expand Steve's base with a brand new modular wing inside the Approved Build Zone!
   * Rotates naturally through creative survival wings (storage_module, blacksmith_workshop,
   * watchtower_keep, enchanting_room, campfire_lounge, animal_pen, cozy_cabin, nether_portal)
   * positioned cleanly adjacent to his existing base so they form a real compound!
   */
  startNextBaseExpansion({ preferredWing = null, senderFeet = null } = {}) {
    const zones = this.rules.data.approvedBuildZones;
    if (!zones.length) {
      throw new Error('No Approved Build Zone set yet! Walk me to open plains and type !buildzone first.');
    }
    const zone = zones[0];
    const base = this.ensureOwnBaseSite();
    const expansionOrder = [
      'cozy_cabin',
      'blacksmith_workshop',
      'storage_module',
      'watchtower_keep',
      'campfire_lounge',
      'enchanting_room',
      'animal_pen',
      'nether_portal',
    ];
    const doneList = Array.isArray(base?.expansionsBuilt) ? base.expansionsBuilt : [];
    let wingId = preferredWing && BLUEPRINTS[preferredWing] ? preferredWing : null;
    if (!wingId) {
      wingId = expansionOrder.find((id) => !doneList.includes(id)) || expansionOrder[doneList.length % expansionOrder.length];
    }
    const bp = BLUEPRINTS[wingId] || BLUEPRINTS.storage_module;
    const bw = bp.dimensions?.width || 7;
    const bd = bp.dimensions?.depth || 7;

    // Pick a clean non-overlapping spot adjacent to Steve's base inside the Approved Build Zone!
    let origin = null;
    if (senderFeet && this.rules.checkApprovedBuild(senderFeet)) {
      origin = { x: Math.floor(senderFeet.x), y: Math.floor(senderFeet.y), z: Math.floor(senderFeet.z) };
    } else if (base?.origin) {
      const idx = doneList.length;
      const candidateOffsets = [
        { dx: 10, dz: 0 },
        { dx: 0, dz: -10 },
        { dx: -10, dz: 0 },
        { dx: 10, dz: -10 },
        { dx: -10, dz: -10 },
        { dx: 10, dz: 10 },
      ];
      for (let i = 0; i < candidateOffsets.length; i++) {
        const off = candidateOffsets[(idx + i) % candidateOffsets.length];
        const ox = Math.max(zone.min.x + 1, Math.min(zone.max.x - bw - 1, base.origin.x + off.dx));
        const oz = Math.max(zone.min.z + 1, Math.min(zone.max.z - bd - 1, base.origin.z + off.dz));
        const cand = { x: ox, y: base.origin.y, z: oz };
        if (!this.rules.checkProtected(cand) && this.rules.checkApprovedBuild(cand)) {
          origin = cand;
          break;
        }
      }
    }
    if (!origin) {
      origin = {
        x: Math.round((zone.min.x + zone.max.x) / 2),
        y: Math.floor(this.bot.position.y - 1.62),
        z: Math.round((zone.min.z + zone.max.z) / 2),
      };
    }

    const updatedDone = [...doneList, wingId];
    this.rules.setSteveBase({ ...base, expansionsBuilt: updatedDone, activeExpansion: wingId });
    this.buildStepRetries = 0;
    this.setBlueprint(wingId, { announce: false, origin });
    this.mode = 'build';
    this.memory.addJournalEntry(`Started base expansion #${updatedDone.length}: ${bp.name} (${wingId}) at (${origin.x},${origin.y},${origin.z})!`, 'build');
    this.memory.save(this.rules.getSummary());
    return { wingId, bp, origin, expansionNumber: updatedDone.length };
  }

  /**
   * Actively gather raw wild surface blocks (dirt/grass/wood/stone) safely far outside Protected Zones (+25b buffer)
   * and walk over to collect the drops so Steve can fund his own builds even with empty chests!
   */
  async doHarvestStep(owner) {
    this.lastHarvestAt = Date.now();
    this.lastActiveActionAt = Date.now();

    // First scoop any dropped items lying around!
    const nearby = this.bot.getNearby({ maxDistance: 20 });
    if (nearby.droppedItems.length > 0) {
      await this.doCollectStep(owner);
      return;
    }

    // Pick a wild spot a few blocks away from Steve's own base footprint & strictly outside Protected Zones (+25b)
    const wildCheck = this.rules.isSafeForWildWoodHarvest(this.bot.position);
    if (!wildCheck.safe) {
      const zones = this.rules.data.approvedBuildZones;
      if (zones.length) {
        await this.bot.travelTo({
          x: zones[0].max.x - 4,
          z: zones[0].min.z + 4,
          stopRadius: 2.5,
          sprint: true,
          maxDurationMs: 12000,
        });
      } else {
        await this.doFreeRoamStep(owner, 24);
      }
      return;
    }

    // Avoid digging inside Steve's own base footprint
    const base = this.rules.getSteveBase();
    const angle = Math.random() * Math.PI * 2;
    let tx = Math.floor(this.bot.position.x + Math.cos(angle) * 2.2);
    let tz = Math.floor(this.bot.position.z + Math.sin(angle) * 2.2);
    const ty = Math.floor(this.bot.position.y - 1.62) - 1; // surface ground block 2 blocks ahead (never under feet!)

    if (
      base?.origin &&
      tx >= base.origin.x - 1 && tx <= base.origin.x + 8 &&
      tz >= base.origin.z - 1 && tz <= base.origin.z + 8
    ) {
      tx = base.origin.x + 10;
      tz = base.origin.z + 2;
      await this.bot.walkTo({ x: tx - 2, z: tz, stopRadius: 1.5, maxDurationMs: 3000 });
    }

    // Equip best shovel -> pickaxe -> axe
    const eq = this.bot.equipBest('shovel');
    if (!eq.equipped) {
      const eq2 = this.bot.equipBest('pickaxe');
      if (!eq2.equipped) this.bot.equipBest('axe');
    }

    try {
      await this.bot.digBlock({ x: tx, y: ty, z: tz, face: 'up', durationMs: 950 });
      await this.bot.walkTo({ x: tx + 0.5, z: tz + 0.5, stopRadius: 0.7, maxDurationMs: 2200 });
      await new Promise((r) => setTimeout(r, 250));
      // Also pick up any dropped item entities that just popped out
      const after = this.bot.getNearby({ maxDistance: 6 });
      if (after.droppedItems.length > 0) {
        const drop = after.droppedItems[0];
        await this.bot.walkTo({ x: drop.position.x, z: drop.position.z, stopRadius: 0.6, maxDurationMs: 2000 });
      }
    } catch (err) {
      this.log(`Harvest dig skipped: ${err?.message || err}`);
      await this.doFreeRoamStep(owner, 22);
    }
  }

  async doFreeRoamStep(owner, leashRadius = 24) {
    const chief = this.bot.findPlayer(owner);
    const anchor = chief?.position || this.roamAnchor || this.bot.position;

    // If Steve is standing right inside a recorded Danger Zone (past death ravine!), actively steer AWAY from it!
    const inDanger = this.memory.isNearDangerZone(this.bot.position, 0);
    let tx = this.bot.position.x;
    let tz = this.bot.position.z;
    if (inDanger) {
      const awayX = this.bot.position.x - inDanger.x || 1;
      const awayZ = this.bot.position.z - inDanger.z || 1;
      const mag = Math.hypot(awayX, awayZ) || 1;
      tx = this.bot.position.x + (awayX / mag) * 10;
      tz = this.bot.position.z + (awayZ / mag) * 10;
      this.log(`Danger-Zone avoidance: steering away from (${inDanger.x},${inDanger.y},${inDanger.z}) -> (${tx.toFixed(1)},${tz.toFixed(1)})`);
    } else {
      for (let attempt = 0; attempt < 5; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 4 + Math.random() * 8;
        tx = this.bot.position.x + Math.cos(angle) * dist;
        tz = this.bot.position.z + Math.sin(angle) * dist;
        if (Math.hypot(tx - anchor.x, tz - anchor.z) > leashRadius) {
          tx = anchor.x + (Math.random() - 0.5) * 10;
          tz = anchor.z + (Math.random() - 0.5) * 10;
        }
        if (!this.memory.isNearDangerZone({ x: tx, y: this.bot.position.y, z: tz }, 2)) break;
      }
    }

    await this.bot.walkTo({ x: tx, z: tz, stopRadius: 1.5, maxDurationMs: 3800 });
    if (Math.random() < 0.3 && chief?.position) {
      this.bot.lookAt({ player: owner });
    }
  }

  async doScoutStep(owner) {
    await this.doFreeRoamStep(owner, 40);
    if (Date.now() - this.lastScoutCalloutAt < 35000) return;
    const nearby = this.bot.getNearby({ maxDistance: 28 });
    const hostiles = nearby.entities.filter((e) => HOSTILE_REGEX.test(e.type));
    const friendlies = nearby.entities.filter((e) => PASSIVE_REGEX.test(e.type));
    const pos = this.bot.position;
    if (hostiles.length > 0) {
      this.lastScoutCalloutAt = Date.now();
      const top = hostiles[0];
      this.say(`scout report from (${Math.round(pos.x)},${Math.round(pos.y)},${Math.round(pos.z)}): ${hostiles.length} hostiles spotted — closest ${top.type.replace('minecraft:', '')} at ${top.distance}m!`);
    } else if (friendlies.length > 0) {
      this.lastScoutCalloutAt = Date.now();
      const top = friendlies[0];
      this.say(`scout report: spotted ${top.type.replace('minecraft:', '')} near (${Math.round(top.position.x)}, ${Math.round(top.position.y)}, ${Math.round(top.position.z)})!`);
    }
  }

  async doGuardStep(owner) {
    const nearby = this.bot.getNearby({ maxDistance: 16 });
    const hostiles = nearby.entities.filter(
      (e) => HOSTILE_REGEX.test(e.type) && Math.abs((e.position?.y ?? 0) - this.bot.position.y) <= 4.0
    );
    if (hostiles.length > 0) {
      const target = hostiles[0];
      const mobName = target.type.replace('minecraft:', '');
      this.bot.equipBest('sword');

      if (Date.now() - this.lastCombatCalloutAt > 20000) {
        this.lastCombatCalloutAt = Date.now();
        this.say(randomPick(GUARD_CALLOUTS)(mobName, target.distance));
      }

      // Avoid hugging creepers directly! Warn and back up if creeper < 5m
      if (mobName === 'creeper' && target.distance < 5.5) {
        this.bot.lookAt(target.position);
        await this.bot.move({ direction: 'backward', durationMs: 700, sprint: true });
        return;
      }

      if (target.distance <= 4.2) {
        this.bot.attackEntity(target);
        await new Promise((r) => setTimeout(r, 400));
        this.bot.attackEntity(target);
      } else if (target.distance <= 10) {
        this.bot.followPlayer({ stop: true });
        await this.bot.walkTo({ x: target.position.x, z: target.position.z, stopRadius: 2.5, sprint: true, maxDurationMs: 2500 });
        this.bot.attackEntity(target);
      }
    } else if (!this.bot.moveControl.followPlayer) {
      this.bot.followPlayer({ player: owner, stopRadius: 2.6 });
    }
  }

  async doPartyStep(owner) {
    const chief = this.bot.findPlayer(owner);
    if (chief?.position) this.bot.lookAt({ player: owner });
    if (Math.random() < 0.5) {
      await this.bot.crouchDance(3);
    } else {
      await this.bot.spinJump();
    }
    if (Date.now() - this.lastSpokeAt > 25000) {
      this.say(randomPick(PARTY_QUIPS));
    }
  }

  async doCollectStep(owner) {
    const nearby = this.bot.getNearby({ maxDistance: 22 });
    if (nearby.droppedItems.length > 0) {
      const target = nearby.droppedItems[0];
      await this.bot.walkTo({
        x: target.position.x,
        z: target.position.z,
        stopRadius: 0.7,
        maxDurationMs: 3800,
      });
      await new Promise((r) => setTimeout(r, 250));
      const itemName = target.type.replace('minecraft:', '');
      if (Date.now() - this.lastSpokeAt > 12000) {
        this.say(`yoink! grabbed ${target.count || 1}x ${itemName}`);
      }
    } else {
      // No drops nearby — in casual mode return calmly to standby instead of wandering off!
      if (this.mode === 'casual') {
        this.currentObjective = null;
        this.casualActivity = 'standby';
        return;
      }
      await this.doFreeRoamStep(owner, 12);
    }
  }

  async doBuildStep(owner) {
    const bp = BLUEPRINTS[this.activeBlueprintId] || BLUEPRINTS.steve_base;
    const zones = this.rules.data.approvedBuildZones;
    if (!zones.length) {
      if (Date.now() - this.lastBuildHintAt > 60000) {
        this.lastBuildHintAt = Date.now();
        this.say(`yo walk me to empty plains and type !buildzone so i can build "${bp.id}" without touching base!`);
      }
      if (!this.bot.moveControl.followPlayer) {
        this.bot.followPlayer({ player: owner, stopRadius: 2.5 });
      }
      return;
    }

    const zone = zones[0];
    const origin = this.customBuildOrigin || bp.defaultOrigin || {
      x: Math.round((zone.min.x + zone.max.x) / 2),
      y: Math.floor(this.bot.position.y - 1.62),
      z: Math.round((zone.min.z + zone.max.z) / 2),
    };

    if (!this.rules.checkApprovedBuild(this.bot.position)) {
      this.bot.followPlayer({ stop: true });
      await this.bot.travelTo({ x: origin.x, z: origin.z, stopRadius: 2.5, sprint: true, maxDurationMs: 18000 });
      return;
    }

    const nearby = this.bot.getNearby({ maxDistance: 10 });
    if (nearby.droppedItems.length > 0) {
      await this.doCollectStep(owner);
      return;
    }

    if (this.buildCursor >= bp.blocks.length) {
      if (Date.now() - this.lastBuildHintAt > 60000) {
        this.lastBuildHintAt = Date.now();
        this.say(`gg!! finished "${bp.id}" (${bp.blocks.length} blocks)! try !blueprint or !mode party to celebrate!`);
      }
      if (this.mode === 'casual') this.currentObjective = null;
      return;
    }

    // Place a snappy burst of up to 4 blocks/stations per tick using smart material & furniture selection!
    for (let burst = 0; burst < 4 && this.buildCursor < bp.blocks.length; burst++) {
      const step = bp.blocks[this.buildCursor];
      const pick = await this.resolveBlueprintBlockSlot(step);
      if (pick.skipOptional) {
        this.log(`Blueprint ${bp.id} [${this.buildCursor + 1}/${bp.blocks.length}] reserved open corner bay for ${pick.tag}`);
        this.buildCursor += 1;
        continue;
      }
      if (pick.missing) {
        const supplyChest = this.rules.getNearestSupplyChest(this.bot.position, 280, { includeStorageFallback: true });
        if (supplyChest && Date.now() - this.lastRestockAttemptAt > 45000) {
          await this.doRestockStep({ announce: true, maxStacks: 6 });
          return;
        }
        if (this.rules.isSafeForWildWoodHarvest(this.bot.position).safe) {
          await this.doHarvestStep(owner);
          return;
        }
        if (Date.now() - this.lastBuildHintAt > 60000) {
          this.lastBuildHintAt = Date.now();
          this.say(`out of blocks for "${bp.id}" (${this.buildCursor}/${bp.blocks.length})! toss me cobble/stone bricks/spruce!`);
        }
        if (this.mode === 'casual') this.currentObjective = null;
        return;
      }

      try {
        const res = await this.placeBlueprintBlockPrecisely({
          origin,
          bp,
          step,
          pick,
          retryCounterName: 'buildStepRetries',
        });
        if (res.deferred) {
          this.log(`Blueprint ${bp.id} [${this.buildCursor + 1}/${bp.blocks.length}] repositioning closer for solid placement (${pick.tag})...`);
          break;
        }
        if (res.placed) {
          this.memory.bumpStat('blocksPlaced', 1);
          if (pick.tag === 'chest') {
            this.rules.addStorageChest({
              name: `${bp.id}_Chest`,
              x: res.placedAt.x,
              y: res.placedAt.y,
              z: res.placedAt.z,
              dimension: this.bot.dimension,
            });
          } else if (pick.tag === 'crafting_table') {
            this.rules.addCraftingTable({
              name: `${bp.id}_Table`,
              x: res.placedAt.x,
              y: res.placedAt.y,
              z: res.placedAt.z,
              dimension: this.bot.dimension,
            });
          }
        }
        this.lastActiveActionAt = Date.now();
        this.lastActionReport = `Blueprint ${bp.id} [${this.buildCursor + 1}/${bp.blocks.length}] (${pick.tag}) at (${res.placedAt.x},${res.placedAt.y},${res.placedAt.z}) placed=${res.placed}`;
        this.log(this.lastActionReport);
        this.buildCursor += 1;
      } catch (err) {
        this.lastActionReport = `Build step skipped: ${err?.message || err}`;
        this.log(this.lastActionReport);
        this.buildStepRetries = 0;
        this.buildCursor += 1;
      }
    }
  }

  /**
   * Start a focused axis-aligned mining session at explicit (x, y, z) coordinates (or right in front of
   * the player/Steve) along a clean cardinal X/Y/Z axis. Pauses every 6 blocks (5-10 block checkpoint)
   * and asks the player if this is what needs to be mined!
   */
  startMiningSession({ x, y, z, axis = null, requestedBy = 'Player1' } = {}) {
    const speaker = this.bot.findPlayer(requestedBy);
    const refYaw = speaker?.yaw != null ? speaker.yaw : this.bot.rotation.yaw;

    // Resolve cardinal axis vector (dx, dy, dz)
    let dx = 0;
    let dy = 0;
    let dz = 0;
    let axisLabel = '+X';
    const a = String(axis || '').toLowerCase().trim();
    if (a === 'east' || a === '+x' || a === 'x+') { dx = 1; axisLabel = '+X (east)'; }
    else if (a === 'west' || a === '-x' || a === 'x-') { dx = -1; axisLabel = '-X (west)'; }
    else if (a === 'south' || a === '+z' || a === 'z+') { dz = 1; axisLabel = '+Z (south)'; }
    else if (a === 'north' || a === '-z' || a === 'z-') { dz = -1; axisLabel = '-Z (north)'; }
    else if (a === 'down' || a === '-y') { dy = -1; axisLabel = '-Y (down)'; }
    else if (a === 'up' || a === '+y') { dy = 1; axisLabel = '+Y (up)'; }
    else if (Number.isFinite(Number(x)) && Number.isFinite(Number(z))) {
      // Point axis from Steve/speaker INTO the target coordinates so he mines cleanly into the stone wall!
      const fromPos = speaker?.position || this.bot.position;
      const vx = Math.floor(Number(x)) - fromPos.x;
      const vz = Math.floor(Number(z)) - fromPos.z;
      if (Math.abs(vx) >= Math.abs(vz) && Math.abs(vx) > 0.4) {
        dx = vx >= 0 ? 1 : -1;
        axisLabel = dx > 0 ? '+X (east)' : '-X (west)';
      } else if (Math.abs(vz) > 0.4) {
        dz = vz >= 0 ? 1 : -1;
        axisLabel = dz > 0 ? '+Z (south)' : '-Z (north)';
      } else {
        const rad = (refYaw * Math.PI) / 180;
        const fx = -Math.sin(rad);
        const fz = Math.cos(rad);
        if (Math.abs(fx) >= Math.abs(fz)) {
          dx = fx >= 0 ? 1 : -1;
          axisLabel = dx > 0 ? '+X (east)' : '-X (west)';
        } else {
          dz = fz >= 0 ? 1 : -1;
          axisLabel = dz > 0 ? '+Z (south)' : '-Z (north)';
        }
      }
    } else {
      // Snap yaw to nearest Minecraft cardinal axis: 0=+Z (south), 90=-X (west), 180/-180=-Z (north), -90=+X (east)
      const rad = (refYaw * Math.PI) / 180;
      const fx = -Math.sin(rad);
      const fz = Math.cos(rad);
      if (Math.abs(fx) >= Math.abs(fz)) {
        dx = fx >= 0 ? 1 : -1;
        axisLabel = dx > 0 ? '+X (east)' : '-X (west)';
      } else {
        dz = fz >= 0 ? 1 : -1;
        axisLabel = dz > 0 ? '+Z (south)' : '-Z (north)';
      }
    }

    const basePos = speaker?.position || this.bot.position;
    const startX = Number.isFinite(Number(x)) ? Math.floor(Number(x)) : Math.floor(basePos.x) + dx * 2;
    const startY = Number.isFinite(Number(y)) ? Math.floor(Number(y)) : Math.floor(basePos.y - 1.62);
    const startZ = Number.isFinite(Number(z)) ? Math.floor(Number(z)) : Math.floor(basePos.z) + dz * 2;

    // Hard safety check against Protected Zones!
    const hit = this.rules.checkProtected({ x: startX, y: startY, z: startZ });
    if (hit) {
      throw new Error(`Cannot mine at (${startX},${startY},${startZ}) - inside Protected Zone "${hit.name}"!`);
    }

    this.bot.followPlayer({ stop: true });
    this.bot.cancelWalkTarget();
    this.mode = 'mine';
    this.miningSession = {
      origin: { x: startX, y: startY, z: startZ },
      stepIndex: 0,
      dx,
      dy,
      dz,
      axisLabel,
      blocksMinedTotal: 0,
      blocksSinceCheck: 0,
      checkEvery: 6, // asks every 6 blocks (right inside 5-10 blocks!)
      awaitingConfirm: false,
      requestedBy,
    };
    this.lastActionReport = `Started axis mining at (${startX},${startY},${startZ}) along ${axisLabel}`;
    return this.miningSession;
  }

  /**
   * Execute one step of an active axis-aligned mining session.
   * Mines along the EXACT same X/Y/Z axis (foot + head 1x2 tunnel when horizontal, or 1x1 when vertical),
   * equips best pickaxe, scoops drops, and pauses every 6 blocks to ask the player to confirm!
   */
  async doMineStep(owner) {
    const s = this.miningSession;
    if (!s) {
      this.mode = 'casual';
      this.casualActivity = 'standby';
      return;
    }

    // While waiting for player confirmation after 6 blocks, STAND COMPLETELY STILL!
    if (s.awaitingConfirm) {
      const requester = this.bot.findPlayer(s.requestedBy || owner);
      if (requester?.position) this.bot.lookAt({ player: requester.username });
      return;
    }

    // Equip best pickaxe (auto-pulls from backpack -> hotbar if needed!)
    await this.bot.equipItem('pickaxe').catch(() => {});

    const tx = s.origin.x + s.dx * s.stepIndex;
    const ty = s.origin.y + s.dy * s.stepIndex;
    const tz = s.origin.z + s.dz * s.stepIndex;

    // Respect Protected Zones on every single block!
    if (this.rules.checkProtected({ x: tx, y: ty, z: tz })) {
      this.say(`stopping mine at (${tx},${ty},${tz}) - hit Protected Zone boundary!`, { allowDuplicate: true });
      this.miningSession = null;
      this.mode = 'afk';
      return;
    }

    // Walk right up to 1.8 blocks before the target block so Steve mines cleanly within reach!
    const standX = tx - s.dx * 1.6 + 0.5;
    const standZ = tz - s.dz * 1.6 + 0.5;
    const dist = Math.hypot(this.bot.position.x - (tx + 0.5), this.bot.position.z - (tz + 0.5));
    if (dist > 3.6) {
      await this.bot.travelTo({ x: standX, y: ty + 1, z: standZ, stopRadius: 1.5, sprint: false, maxDurationMs: 10000 });
    }

    // Mine 2 blocks on horizontal axis (head y+1 + foot y) using AUTO exposed face + pickaxe-scaled break time!
    const targets = s.dy === 0
      ? [{ x: tx, y: ty, z: tz }, { x: tx, y: ty + 1, z: tz }]
      : [{ x: tx, y: ty, z: tz }];

    for (const blk of targets) {
      try {
        const savedStrict = this.rules.data.minWildWoodBufferBlocks;
        try {
          if (this.rules.checkProtected(blk)) throw new Error('Inside Protected Zone');
          this.rules.data.minWildWoodBufferBlocks = 0;
          await this.bot.digBlock({ x: blk.x, y: blk.y, z: blk.z, face: 'auto' });
        } finally {
          this.rules.data.minWildWoodBufferBlocks = savedStrict;
        }
        s.blocksMinedTotal += 1;
        s.blocksSinceCheck += 1;
        this.lastActiveActionAt = Date.now();
        this.lastActionReport = `Mined (${blk.x},${blk.y},${blk.z}) [${s.blocksMinedTotal} total along ${s.axisLabel}]`;
        this.log(this.lastActionReport);
      } catch (err) {
        this.say(`stopped mining at (${blk.x},${blk.y},${blk.z}): ${err?.message || err}`, { allowDuplicate: true });
        this.miningSession = null;
        this.mode = 'afk';
        return;
      }
    }

    // Step 1 block forward along the exact same axis to collect drops and stay aligned
    s.stepIndex += 1;
    if (s.dy === 0) {
      await this.bot.walkTo({ x: tx + 0.5, z: tz + 0.5, stopRadius: 0.7, maxDurationMs: 2200 });
    }

    // Every 6 blocks (within 5-10 blocks!), PAUSE and ask the player if this is what needs to be mined!
    if (s.blocksSinceCheck >= s.checkEvery) {
      s.awaitingConfirm = true;
      s.blocksSinceCheck = 0;
      this.bot.cancelWalkTarget();
      this.say(
        `mined ${s.blocksMinedTotal} blocks along ${s.axisLabel} (now at ${tx},${ty},${tz}). is this what needs to be mined? say "yes" to keep going or "stop"!`,
        { allowDuplicate: true }
      );
    }
  }

  /**
   * Instant, 100% deterministic plain-English command parser!
   * Runs BEFORE calling any LLM so simple commands ("equip sword", "equip golden apples",
   * "eat your golden apples", "equip helmet/chestplate/pants/boots", "mine at X Y Z",
   * "follow me", "stop", "come here") ALWAYS work immediately with ZERO AI confusion!
   */
  async tryDirectPlayerCommand(sender, rawMsg) {
    const cleaned = String(rawMsg || '').trim();
    const lower = cleaned.toLowerCase();
    // Strip optional leading greeting / name ("hey steve, equip sword" -> "equip sword")
    const stripped = lower
      .replace(/^(?:hey|yo|dude|bro|ok|okay|please|pls|plz)?\s*(?:steve(?:gpt\d*)?)[\s,:-]*/i, '')
      .replace(/^(?:please|pls|plz|can you|could you|go ahead and|just)\s+/i, '')
      .replace(/[.!?]+$/g, '')
      .trim();

    // 1. Mining checkpoint confirmation ("yes" / "keep mining" / "no" / "stop mining")
    if (this.miningSession) {
      if (this.miningSession.awaitingConfirm && /^(yes|yep|yeah|yup|y|keep mining|keep going|continue|go|more|do more|correct|thats right|that's right)$/.test(stripped)) {
        this.miningSession.awaitingConfirm = false;
        this.mode = 'mine';
        this.say(`bet! mining the next ${this.miningSession.checkEvery} blocks along ${this.miningSession.axisLabel}!`, { allowDuplicate: true });
        return true;
      }
      if (/^(no|nope|nah|stop mining|done mining|cancel mining|stop digging)$/.test(stripped) || (this.miningSession.awaitingConfirm && /^stop$/.test(stripped))) {
        const total = this.miningSession.blocksMinedTotal;
        this.miningSession = null;
        this.mode = 'afk';
        this.bot.cancelWalkTarget();
        this.say(`got it, stopped mining after ${total} blocks and staying put here!`, { allowDuplicate: true });
        return true;
      }
    }

    // 2. Equip / Put on / Hold / Wear ANY item or armor piece!
    const equipMatch = stripped.match(/^(?:equip|put on|wear|hold|pull out|use your|grab your|switch to)\s+(.+)$/i);
    if (equipMatch) {
      const targetItem = equipMatch[1]
        .replace(/\b(please|pls|plz|now|right now|for me)\b/gi, '')
        .replace(/^(your|my|the|a|an|some)\s+/i, '')
        .trim();
      if (targetItem && !/^(to|at|in|from|on|mode)\b/.test(targetItem)) {
        const res = await this.bot.equipItem(targetItem);
        this.lastActionReport = res.equipped ? `Equipped ${res.item}` : res.reason;
        this.say(res.reason || (res.equipped ? `equipped ${res.item}!` : `couldnt find ${targetItem}!`), { allowDuplicate: true });
        return true;
      }
    }

    // 3. Eat specific food (e.g. "eat your golden apples", "eat golden apple", "eat steak") or any food ("eat")!
    const eatMatch = stripped.match(/^(?:eat|heal|chomp|consume)(?:\s+(.+))?$/i);
    if (eatMatch) {
      const rawFood = (eatMatch[1] || '')
        .replace(/\b(please|pls|plz|now|right now|some|all|of)\b/gi, '')
        .replace(/^(your|my|the|a|an)\s+/i, '')
        .trim();
      const preferredQuery = rawFood && !/^(food|up|something|anything)$/.test(rawFood) ? rawFood : null;
      const res = await this.bot.eatAnyAvailableFood({ preferredQuery });
      if (res.ate) {
        this.lastActionReport = `Ate ${res.food || 'food'} (hp=${res.health}, food=${res.hunger})`;
        this.say(
          `cronch! ate ${res.food || 'food'} - hp: ${Math.round(res.health ?? 20)}/20, hunger: ${Math.round(res.hunger ?? 20)}/20!`,
          { allowDuplicate: true }
        );
      } else {
        this.lastActionReport = res.reason || 'Could not eat requested food';
        this.say(res.reason || 'couldnt find that food in my inventory!', { allowDuplicate: true });
      }
      return true;
    }

    // 4. Mine at coordinates or along same X/Y/Z axis — matches ANY natural phrasing!
    // Supports: "mine at -36, 49, 76", "mine -36.49,76", "help me mine at -36 49 76", "mine with me", "mine this stone", "mine here", "mine west"
    if (/\b(mine|mining|dig|digging|break|clear)\b/i.test(stripped) && !/\b(stop|dont|don't|quit|cancel)\b/i.test(stripped)) {
      const coordsMatch = stripped.match(/(-?\d+)[,.\s]+(-?\d+)[,.\s]+(-?\d+)/);
      const dirMatch = stripped.match(/\b(east|west|north|south|\+x|-x|\+z|-z|up|down|\+y|-y)\b/i);
      const axis = dirMatch ? dirMatch[1].toLowerCase() : null;
      if (coordsMatch) {
        try {
          const s = this.startMiningSession({
            x: Number(coordsMatch[1]),
            y: Number(coordsMatch[2]),
            z: Number(coordsMatch[3]),
            axis,
            requestedBy: sender,
          });
          this.say(`on it! mining at (${s.origin.x},${s.origin.y},${s.origin.z}) along ${s.axisLabel} - ill pause and ask after ${s.checkEvery} blocks!`, { allowDuplicate: true });
        } catch (err) {
          this.say(`cant mine there: ${err?.message || err}`, { allowDuplicate: true });
        }
        return true;
      }
      if (/\b(with me|here|this|stone|rock|wall|block|tunnel|straight|forward|start mining|help me mine|east|west|north|south|\+x|-x|\+z|-z|up|down)\b/i.test(stripped) || /^(mine|dig)$/i.test(stripped)) {
        try {
          const s = this.startMiningSession({ axis, requestedBy: sender });
          this.say(`on it! mining right here from (${s.origin.x},${s.origin.y},${s.origin.z}) along ${s.axisLabel} - ill pause and ask after ${s.checkEvery} blocks!`, { allowDuplicate: true });
        } catch (err) {
          this.say(`cant mine here: ${err?.message || err}`, { allowDuplicate: true });
        }
        return true;
      }
    }

    // 5. Follow / Stop / Stay / Come here!
    const followMatch = stripped.match(/^follow\s+(.+)$/i);
    if (followMatch) {
      const whoRaw = followMatch[1].replace(/\b(please|pls|now)\b/gi, '').trim();
      const target = this.resolvePlayerTarget(whoRaw, sender);
      this.miningSession = null;
      this.setMode('follow', { announce: false, targetPlayer: target });
      this.lastActionReport = `Following ${target}`;
      this.say(`bet! following ${target} right now!`, { allowDuplicate: true });
      return true;
    }
    if (/^(stop|stay|stay here|wait|wait here|hold still|dont move|don't move|dont follow|don't follow|stop following|chill here|stand still)(\s+.+)?$/i.test(stripped)) {
      this.miningSession = null;
      this.bot.cancelWalkTarget();
      this.bot.followPlayer({ stop: true });
      this.mode = 'afk';
      this.currentObjective = null;
      this.lastActionReport = 'Stopped and holding position';
      this.say(`got it, stopping and staying right here at (${Math.round(this.bot.position.x)}, ${Math.round(this.bot.position.y)}, ${Math.round(this.bot.position.z)})!`, { allowDuplicate: true });
      return true;
    }
    if (/^(come here|come to me|walk here|walk over here|get over here)$/.test(stripped)) {
      const p = this.bot.findPlayer(sender);
      if (p?.position) {
        this.miningSession = null;
        this.bot.followPlayer({ stop: true });
        this.mode = 'afk';
        this.say(`omw over to u ${sender}!`, { allowDuplicate: true });
        await this.bot.travelTo({ x: p.position.x, y: p.position.y, z: p.position.z, stopRadius: 2.0, sprint: true, maxDurationMs: 15000 });
        this.lastActionReport = `Walked over to ${sender} and staying put`;
      } else {
        this.say(`cant see u within render distance ${sender} - walk a bit closer!`, { allowDuplicate: true });
      }
      return true;
    }

    return false;
  }

  async onIncomingChat(entry) {
    if (!entry?.message) return;
    const rawSender = String(entry.sender || '').replace(/§./g, '').trim();
    const botName = String(this.bot.profile?.name || this.bot.configuredUsername || 'BedrockAIBot').toLowerCase();
    if (!rawSender || rawSender === 'system' || rawSender.toLowerCase() === botName) return;

    const msg = String(entry.message).trim();
    if (!msg) return;

    // Member chat ALWAYS gets #1 top priority over background ambient banter or wandering!
    this.lastPlayerChatAt = Date.now();

    if (msg.startsWith('!')) {
      this.bot.cancelWalkTarget();
      await this.handleChatCommand(rawSender, msg);
      return;
    }

    if (!this.enabled || this.bot.state !== 'spawned') return;

    this.conversationHistory.push({ role: 'user', text: `${rawSender}: ${msg}` });
    if (this.conversationHistory.length > 16) this.conversationHistory.shift();

    // Instant deterministic execution for basic commands (equip, eat, mine, follow, stop, come here) — ZERO AI lag/confusion!
    if (await this.tryDirectPlayerCommand(rawSender, msg)) {
      return;
    }

    const lower = msg.toLowerCase();
    const directToSteve =
      lower.includes('steve') ||
      lower.includes(botName) ||
      /\b(follow|come|build|craft|make|open|chest|store|stash|restock|eat|equip|armor|shield|torch|sleep|guard|stop|help|wyd|where|what)\b/.test(lower) ||
      msg.includes('?');

    const item = { sender: rawSender, message: msg, receivedAt: Date.now(), directToSteve };
    if (directToSteve) {
      const firstNonDirect = this.pendingChatQueue.findIndex((q) => !q.directToSteve);
      if (firstNonDirect >= 0) this.pendingChatQueue.splice(firstNonDirect, 0, item);
      else this.pendingChatQueue.push(item);
    } else {
      this.pendingChatQueue.push(item);
    }
    if (this.pendingChatQueue.length > 5) {
      const dropIdx = this.pendingChatQueue.findIndex((q) => !q.directToSteve);
      this.pendingChatQueue.splice(dropIdx >= 0 ? dropIdx : 0, 1);
    }

    if (!this.behaviorBusy) {
      this.bot.cancelWalkTarget();
    }

    await this.drainPlayerChatQueue();
  }

  async drainPlayerChatQueue() {
    if (this.chatProcessing) return;
    this.chatProcessing = true;
    this.busy = true;
    try {
      while (this.pendingChatQueue.length > 0 && this.enabled && this.bot.state === 'spawned') {
        const next = this.pendingChatQueue.shift();
        await this.respondToPlayer(next.sender, next.message);
      }
    } finally {
      this.chatProcessing = false;
      this.busy = this.ambientBusy;
    }
  }

  async handleChatCommand(sender, rawMsg) {
    const parts = rawMsg.slice(1).trim().split(/\s+/);
    const cmd = (parts[0] || '').toLowerCase();
    const arg1 = parts[1];
    const arg2 = parts[2];

    const player = this.bot.findPlayer(sender);
    const refPos = player?.position || this.bot.position;

    try {
      if (cmd === 'help') {
        this.say('cmds: !craft <item>, !armor, !shield, !use <item>, !torch, !sleep, !think, !memory, !mybase, !setsupply, !restock, !store, !mode');
      } else if (cmd === 'craft') {
        if (!arg1) {
          const s = assessSurvivalProgress(this.bot.getInventory(), this.bot.armorSlots, this.bot.offhandSlot);
          this.say(`craftable right now: [${s.craftableNow.join(', ') || 'need mats'}] | usage: !craft <item> [count]`, { allowDuplicate: true });
        } else {
          const res = await this.bot.craftItem(arg1, Number(arg2) || 1);
          if (res.crafted) {
            this.memory.addJournalEntry(`Crafted ${res.count}x ${res.item}!`, 'craft');
            this.say(`crafted ${res.count}x ${res.item}!! lets go!`, { allowDuplicate: true });
          } else {
            this.say(res.reason || `couldnt craft ${arg1}!`, { allowDuplicate: true });
          }
        }
      } else if (cmd === 'armor') {
        const res = await this.bot.equipArmor();
        this.say(res.equippedCount > 0 ? `equipped armor: ${res.equipped.join(', ')}!` : 'no better armor pieces in my inventory right now!', { allowDuplicate: true });
      } else if (cmd === 'shield' || cmd === 'offhand') {
        const res = await this.bot.equipOffhand(arg1 || 'shield');
        this.say(res.equipped ? `equipped ${res.item} in my offhand!` : res.reason, { allowDuplicate: true });
      } else if (cmd === 'use') {
        const res = await this.bot.useItem(arg1 || 'food');
        this.say(res.used || res.ate || res.equipped || res.equippedCount > 0 ? `used ${arg1 || 'item'}!` : (res.reason || 'couldnt use that item!'), { allowDuplicate: true });
      } else if (cmd === 'torch' || cmd === 'light') {
        const res = await this.bot.useItem('torch');
        this.say(res.used ? `placed a torch at (${res.placedAt.x},${res.placedAt.y},${res.placedAt.z})!` : res.reason, { allowDuplicate: true });
      } else if (cmd === 'sleep') {
        const res = await this.bot.useItem('bed');
        this.say(res.used ? 'tried clicking nearby bed to sleep / set spawn!' : res.reason, { allowDuplicate: true });
      } else if (cmd === 'think' || cmd === 'plan' || cmd === 'strategize') {
        this.say('activating Claude Sonnet strategist brain + reading my Obsidian vault...', { allowDuplicate: true });
        const plan = await this.runStrategistCycle(`manual_command_by_${sender}`, { force: true });
        if (!plan) {
          this.say('strategist is busy or offline rn - check !memory for active models!', { allowDuplicate: true });
        }
      } else if (cmd === 'memory' || cmd === 'vault') {
        const st = this.getStatus();
        const mv = st.memoryVault;
        this.say(`brain: fast=${st.fastModel} | strategist=${st.strategistModel} | vault: ${mv.journalEntries} diary, ${mv.lessons} lessons, ${mv.dangerZones} danger zones!`, { allowDuplicate: true });
      } else if (cmd === 'note' || cmd === 'journal') {
        const noteText = parts.slice(1).join(' ').trim();
        if (!noteText) {
          this.say('usage: !note <anything u want me to save in my Obsidian Survival-Journal!>', { allowDuplicate: true });
        } else {
          this.memory.addJournalEntry(`[Note from ${sender}] ${noteText}`, 'player_note');
          this.memory.recordPlayerSighting(sender, refPos, noteText);
          this.memory.save(this.rules.getSummary());
          this.say(`saved to my Obsidian Second Brain: "${noteText.slice(0, 95)}"`, { allowDuplicate: true });
        }
      } else if (cmd === 'danger' || cmd === 'dangers') {
        const dz = this.memory.state.dangerZones;
        if (!dz.length) {
          this.say('zero danger zones logged yet - staying alive!', { allowDuplicate: true });
        } else {
          const list = dz.slice(-4).map((d) => `(${d.x},${d.y},${d.z})`).join(', ');
          this.say(`auto-avoiding ${dz.length} danger zone(s): ${list}`, { allowDuplicate: true });
        }
      } else if (cmd === 'setsupply' || cmd === 'homechest' || cmd === 'supply') {
        const name = arg1 && isNaN(Number(arg1)) ? arg1 : `HomeSupply${(this.rules.data.supplyChests?.length || 0) + 1}`;
        const coordOffset = arg1 && isNaN(Number(arg1)) ? 2 : 1;
        const cx = Number(parts[coordOffset]);
        const cy = Number(parts[coordOffset + 1]);
        const cz = Number(parts[coordOffset + 2]);
        if (Number.isFinite(cx) && Number.isFinite(cy) && Number.isFinite(cz)) {
          const saved = this.rules.addSupplyChest({ name, x: cx, y: cy, z: cz, dimension: this.bot.dimension });
          this.say(`saved Homebase supply chest "${saved.name}" at (${saved.x}, ${saved.y}, ${saved.z})! ill grab cobble/wood from it for my base!`, { allowDuplicate: true });
        } else {
          this.say(`walking over to scan for a supply chest next to ${sender}...`, { allowDuplicate: true });
          const found = await this.bot.findAdjacentChest(refPos);
          if (found) {
            const saved = this.rules.addSupplyChest({ name, x: found.x, y: found.y, z: found.z, dimension: this.bot.dimension });
            this.say(`locked in supply chest "${saved.name}" at (${saved.x}, ${saved.y}, ${saved.z})! type !restock or !mybase anytime!`, { allowDuplicate: true });
          } else {
            this.say(`couldnt detect a chest beside u - stand next to a Homebase chest & retry !setsupply, or use coords: !setsupply HomeChest X Y Z`, { allowDuplicate: true });
          }
        }
      } else if (cmd === 'restock' || cmd === 'take' || cmd === 'getmats') {
        const res = await this.doRestockStep({ announce: false, itemFilter: arg1 || null, maxStacks: 6 });
        if (res.taken > 0) {
          const summary = res.items.slice(0, 4).map((i) => `${i.count}x ${i.name}`).join(', ');
          this.say(`raided ${res.chest?.name || 'supply chest'} for ${summary}! ready to build!`, { allowDuplicate: true });
        } else {
          this.say(res.reason || 'couldnt find matching mats in the supply chest!', { allowDuplicate: true });
        }
      } else if (cmd === 'expand' || cmd === 'upgradebase') {
        const exp = this.startNextBaseExpansion({ preferredWing: arg1 || null, senderFeet: arg1 === 'here' ? { x: Math.floor(refPos.x), y: Math.floor(refPos.y - 1.62), z: Math.floor(refPos.z) } : null });
        this.say(`expanding my compound with "${exp.wingId}" (${exp.bp.blocks.length} blocks) at (${exp.origin.x},${exp.origin.y},${exp.origin.z})! lets build!`, { allowDuplicate: true });
      } else if (cmd === 'mybase' || cmd === 'buildbase' || cmd === 'ownbase') {
        if (arg1 === 'status') {
          const b = this.rules.getSteveBase();
          const total = BLUEPRINTS.steve_base.blocks.length;
          this.say(b ? `my base at (${b.origin.x},${b.origin.y},${b.origin.z}): ${b.cursor}/${total} blocks (${b.completed ? 'DONE!' : 'in progress'})` : 'no base site picked yet - type !mybase to start!');
        } else if (arg1 === 'here') {
          const feetOrigin = { x: Math.floor(refPos.x), y: Math.floor(refPos.y - 1.62), z: Math.floor(refPos.z) };
          const b = this.ensureOwnBaseSite(feetOrigin);
          this.mode = 'mybase';
          this.say(`bet!! building my OWN survival base right here at (${b.origin.x},${b.origin.y},${b.origin.z})!`, { allowDuplicate: true });
        } else if (arg1 === 'reset') {
          this.rules.setSteveBase(null);
          this.say('reset my personal base tracker! type !mybase or !mybase here to start fresh!', { allowDuplicate: true });
        } else {
          const b = this.ensureOwnBaseSite();
          if (!b) {
            this.say('set an approved plains build zone first with !buildzone, then run !mybase!', { allowDuplicate: true });
          } else {
            this.mode = 'mybase';
            this.say(`on it!! working on my own base at (${b.origin.x},${b.origin.y},${b.origin.z}) (${b.cursor}/${BLUEPRINTS.steve_base.blocks.length} blocks)!`, { allowDuplicate: true });
          }
        }
      } else if (cmd === 'setchest' || cmd === 'chest') {
        const name = arg1 && isNaN(Number(arg1)) ? arg1 : `LootChest${(this.rules.data.storageChests?.length || 0) + 1}`;
        const coordOffset = arg1 && isNaN(Number(arg1)) ? 2 : 1;
        const cx = Number(parts[coordOffset]);
        const cy = Number(parts[coordOffset + 1]);
        const cz = Number(parts[coordOffset + 2]);
        if (Number.isFinite(cx) && Number.isFinite(cy) && Number.isFinite(cz)) {
          const saved = this.rules.addStorageChest({ name, x: cx, y: cy, z: cz, dimension: this.bot.dimension });
          this.say(`saved storage chest "${saved.name}" at (${saved.x}, ${saved.y}, ${saved.z})! type !store anytime!`, { allowDuplicate: true });
        } else {
          this.say(`scanning right next to ${sender} for a chest...`, { allowDuplicate: true });
          const found = await this.bot.findAdjacentChest(refPos);
          if (found) {
            const saved = this.rules.addStorageChest({ name, x: found.x, y: found.y, z: found.z, dimension: this.bot.dimension });
            this.say(`found & saved chest "${saved.name}" at (${saved.x}, ${saved.y}, ${saved.z})! ill stash my loot there!`, { allowDuplicate: true });
          } else {
            this.say(`couldnt detect a chest right next to u - stand beside a chest and retry !setchest or pass coords: !setchest base X Y Z`, { allowDuplicate: true });
          }
        }
      } else if (cmd === 'chests') {
        const storage = this.rules.data.storageChests || [];
        const supply = this.rules.data.supplyChests || [];
        const sTxt = storage.map((c) => `${c.name}(${c.x},${c.y},${c.z})`).join(', ') || 'none';
        const pTxt = supply.map((c) => `${c.name}(${c.x},${c.y},${c.z})`).join(', ') || 'none';
        this.say(`storage:[${sTxt.slice(0, 65)}] | supply:[${pTxt.slice(0, 65)}]`, { allowDuplicate: true });
      } else if (cmd === 'store' || cmd === 'stash' || cmd === 'deposit') {
        const res = await this.doStoreLootStep({ announce: false, keepBuildBlocks: arg1 !== 'all' });
        if (res.deposited > 0) {
          const summary = res.items.slice(0, 4).map((i) => `${i.count}x ${i.name}`).join(', ');
          this.say(`stashed ${res.deposited} stack(s) into ${res.chest?.name || 'chest'} (${summary})!`, { allowDuplicate: true });
        } else {
          this.say(res.reason || 'nothing extra to stash right now!', { allowDuplicate: true });
        }
      } else if (cmd === 'objective' || cmd === 'obj') {
        if (arg1 && ['mybase', 'harvest', 'restock', 'collect', 'build', 'store_loot', 'store', 'guard', 'scout', 'freeroam', 'follow', 'party'].includes(arg1.toLowerCase())) {
          const objMode = arg1.toLowerCase() === 'store' ? 'store_loot' : arg1.toLowerCase();
          this.mode = 'casual';
          this.setCasualObjective(objMode, { title: `Manual objective: ${objMode}`, durationMs: 80000, announce: true });
        } else if (arg1 === 'next' || arg1 === 'new') {
          this.mode = 'casual';
          this.currentObjective = null;
          this.evaluateCasualObjective();
        } else {
          const obj = this.currentObjective;
          this.say(
            obj
              ? `current objective: [${obj.mode}] ${obj.title} (type !objective next to roll a new one!)`
              : `mode: ${this.mode} (switch to !mode casual so i make my own objectives!)`,
            { allowDuplicate: true }
          );
        }
      } else if (cmd === 'mode' || cmd === 'modes') {
        if (!arg1) {
          this.say(`mode: ${this.mode} | all 10: follow, freeroam, collect, build, casual, guard, party, scout, quest, afk`);
        } else {
          this.setMode(arg1, { announce: true, targetPlayer: sender });
        }
      } else if (VALID_MODES.includes(cmd) || ['roam', 'dance', 'bodyguard', 'sleep'].includes(cmd)) {
        this.setMode(cmd, { announce: true, targetPlayer: sender });
      } else if (cmd === 'blueprint' || cmd === 'bp' || cmd === 'blueprints') {
        if (!arg1) {
          this.say(`active: ${this.activeBlueprintId} | all 10: ${Object.keys(BLUEPRINTS).join(', ')}`);
        } else {
          this.setBlueprint(arg1, { announce: true });
        }
      } else if (cmd === 'buildhere') {
        const bpName = arg1 || this.activeBlueprintId;
        const feetOrigin = { x: Math.floor(refPos.x), y: Math.floor(refPos.y - 1.62), z: Math.floor(refPos.z) };
        this.rules.assertCanModifyBlock(feetOrigin, 'place');
        this.setBlueprint(bpName, { announce: true, origin: feetOrigin });
        this.setMode('build', { announce: false, targetPlayer: sender });
      } else if (cmd === 'quest' || cmd === 'quests') {
        if (!arg1 || arg1 === 'status') {
          const active = this.activeQuestId ? QUESTS[this.activeQuestId] : null;
          this.say(active ? `active quest: ${active.title} (${active.id}) — !quest done or !quest list` : `no active quest! try !quest random or !quest list (${Object.keys(QUESTS).length} quests!)`);
        } else if (arg1 === 'list') {
          this.say(`quests: ${Object.keys(QUESTS).join(', ')} — type !quest start <name> or !quest random`);
        } else if (arg1 === 'done' || arg1 === 'complete') {
          this.completeQuest({ announce: true });
        } else if (arg1 === 'start') {
          this.startQuest(arg2 || 'random', { announce: true });
        } else {
          this.startQuest(arg1, { announce: true });
        }
      } else if (cmd === 'respawn') {
        this.bot.respawn();
        this.say('hitting respawn right now!!', { allowDuplicate: true });
      } else if (cmd === 'mine' || cmd === 'dig') {
        const mx = Number(parts[1]);
        const my = Number(parts[2]);
        const mz = Number(parts[3]);
        if (Number.isFinite(mx) && Number.isFinite(my) && Number.isFinite(mz)) {
          const s = this.startMiningSession({ x: mx, y: my, z: mz, axis: parts[4] || null, requestedBy: sender });
          this.say(`mining at (${s.origin.x},${s.origin.y},${s.origin.z}) along ${s.axisLabel} - ill pause & check after ${s.checkEvery} blocks!`, { allowDuplicate: true });
        } else {
          const s = this.startMiningSession({ axis: arg1 || null, requestedBy: sender });
          this.say(`mining from (${s.origin.x},${s.origin.y},${s.origin.z}) along ${s.axisLabel} - ill pause & check after ${s.checkEvery} blocks!`, { allowDuplicate: true });
        }
      } else if (cmd === 'stopmine') {
        this.miningSession = null;
        this.mode = 'afk';
        this.say('stopped mining and staying put here!', { allowDuplicate: true });
      } else if (cmd === 'eat' || cmd === 'heal' || cmd === 'cake') {
        const pref = parts.slice(1).join(' ').trim() || null;
        const res = await this.bot.eatAnyAvailableFood({ preferredQuery: pref });
        if (res.ate) {
          this.say(
            res.cakeSlices > 0
              ? `ate ${res.cakeSlices} slice(s) of cake!! hunger: ${Math.round(res.hunger ?? 20)}/20, hp: ${Math.round(res.health ?? 20)}/20`
              : `cronch! ate ${res.food || 'food'}! hunger: ${Math.round(res.hunger ?? 20)}/20, hp: ${Math.round(res.health ?? 20)}/20`,
            { allowDuplicate: true }
          );
        } else {
          this.say(res.reason || `couldnt find food in my inventory or a placed cake nearby (hunger: ${Math.round(res.hunger ?? 0)}/20)!`, { allowDuplicate: true });
        }
      } else if (cmd === 'quip' || cmd === 'joke') {
        this.say(randomPick(GAMER_QUIPS), { allowDuplicate: true });
      } else if (cmd === 'idea') {
        this.say(randomPick(BUILD_IDEAS), { allowDuplicate: true });
      } else if (cmd === 'equip') {
        const query = parts.slice(1).join(' ').trim() || 'sword';
        const res = await this.bot.equipItem(query);
        this.say(res.reason || (res.equipped ? `equipped ${res.item}!` : `couldnt find ${query}!`), { allowDuplicate: true });
      } else if (cmd === 'goals' || cmd === 'survival') {
        const s = assessSurvivalProgress(this.bot.getInventory());
        this.say(`goal: ${s.nextGoal} | missing tools: ${s.missingTools.join(', ') || 'none!'} | stations: ${s.missingStations.join(', ') || 'all set!'}`);
      } else if (cmd === 'stop' || cmd === 'stay') {
        this.mode = 'afk';
        this.bot.followPlayer({ stop: true });
        this.say(`aight chilling at (${Math.round(this.bot.position.x)}, ${Math.round(this.bot.position.y)}, ${Math.round(this.bot.position.z)})`, { allowDuplicate: true });
      } else if (cmd === 'protect' || cmd === 'protectbase') {
        const name = arg1 || 'ProtectedZone';
        const radius = Math.max(5, Math.min(120, Number(arg2) || 25));
        const z = this.rules.addProtectedZone({ name, center: refPos, radius });
        this.say(`locked down "${z.name}" (X:${z.min.x}..${z.max.x}, Z:${z.min.z}..${z.max.z}) — wont touch a block there!`);
      } else if (cmd === 'buildzone' || cmd === 'setbuildzone') {
        const name = arg1 || 'OpenPlains';
        const radius = Math.max(5, Math.min(80, Number(arg2) || 20));
        const z = this.rules.addBuildZone({ name, center: refPos, radius });
        this.say(`ayy approved "${z.name}" (X:${z.min.x}..${z.max.x}, Z:${z.min.z}..${z.max.z})! ready to build!`);
      } else if (cmd === 'zones') {
        const pList = this.rules.data.protectedZones.map((z) => z.name).join(', ') || 'none';
        const bList = this.rules.data.approvedBuildZones.map((z) => z.name).join(', ') || 'none yet (!buildzone)';
        this.say(`protected: [${pList}] | build zones: [${bList}] | wood buffer: +${this.rules.data.minWildWoodBufferBlocks ?? 25}b`);
      } else if (cmd === 'inv' || cmd === 'status') {
        const inv = this.bot.getInventory();
        const items = [...inv.hotbar, ...inv.backpack].map((i) => `${i.count}x ${i.name.replace('minecraft:', '')}`).join(', ') || 'empty';
        this.say(`mode:${this.mode} hp:${this.bot.health ?? '?'} food:${this.bot.hunger ?? '?'} inv:[${items.slice(0, 120)}]`);
      } else if (cmd === 'brain') {
        if (arg1 === 'off') {
          this.stop();
          this.say('going quiet — hit !brain on whenever', { allowDuplicate: true });
        } else {
          this.start();
          this.say(`brain back online (${this.getProviderConfig().mode}, ${this.mode} mode)!`, { allowDuplicate: true });
        }
      }
    } catch (err) {
      this.say(`oof — ${err?.message || err}`, { allowDuplicate: true });
    }
  }

  say(text, { allowDuplicate = false } = {}) {
    if (!text || this.bot.state !== 'spawned') return false;
    const clean = sanitizeMinecraftAscii(text).slice(0, 180);
    if (!clean) return false;
    if (!allowDuplicate && this.recentSpoken.some((prev) => tooSimilar(prev, clean))) {
      this.log(`Suppressed repetitive message: ${clean}`);
      return false;
    }
    this.bot.sendChat(clean);
    this.lastSpokeAt = Date.now();
    this.recentSpoken.push(clean);
    if (this.recentSpoken.length > 8) this.recentSpoken.shift();
    this.conversationHistory.push({ role: 'model', text: clean });
    if (this.conversationHistory.length > 16) this.conversationHistory.shift();
    return true;
  }

  buildWorldContext() {
    const status = this.bot.getStatus();
    const nearby = this.bot.getNearby({ maxDistance: 24 });
    const inv = this.bot.getInventory();
    const survival = assessSurvivalProgress(inv, this.bot.armorSlots, this.bot.offhandSlot);
    const bp = BLUEPRINTS[this.activeBlueprintId] || BLUEPRINTS.steve_base;
    const quest = this.activeQuestId ? QUESTS[this.activeQuestId] : null;
    const insideProtected = this.rules.checkProtected(status.position);
    const insideBuild = this.rules.checkApprovedBuild(status.position);
    const wildWoodCheck = this.rules.isSafeForWildWoodHarvest(status.position);
    const stashable = this.bot.getStashableSlots({ keepBuildBlocks: true });
    const nearestChest = this.rules.getNearestChest(status.position, 64);
    const nearestSupplyChest = this.rules.getNearestSupplyChest(status.position, 260);
    const steveBase = this.rules.getSteveBase();
    return {
      gamertag: status.gamertag,
      realmName: this.rules.data.realmName,
      ownerGamertag: this.rules.data.ownerGamertag,
      currentMode: this.mode,
      casualActivity: this.mode === 'casual' ? this.casualActivity : null,
      currentObjective: this.mode === 'casual' ? this.currentObjective : null,
      position: status.position,
      health: status.health,
      hunger: status.hunger,
      following: status.following,
      insideProtectedZone: insideProtected?.name || null,
      insideApprovedBuildZone: insideBuild?.name || null,
      safeForWildWoodHarvest: wildWoodCheck.safe,
      approvedBuildZones: this.rules.data.approvedBuildZones.map((z) => z.name),
      nearestStorageChest: nearestChest,
      nearestSupplyChest,
      steveBase,
      stashableExcessStacks: stashable.length,
      activeBlueprint: { id: bp.id, name: bp.name, vibe: bp.vibe, progress: `${this.buildCursor}/${bp.blocks.length}` },
      blueprintCatalog: listBlueprints().map((b) => b.id),
      activeQuest: quest ? { id: quest.id, title: quest.title } : null,
      availableQuests: listQuests().map((q) => q.id),
      survivalProgress: {
        stage: survival.stage,
        nextGoal: survival.nextGoal,
        suggestedCraft: survival.suggestedCraft,
        craftableNow: survival.craftableNow,
        missingTools: survival.missingTools,
        missingStations: survival.missingStations,
      },
      equippedArmor: this.bot.armorSlots.map((a) => this.bot.formatItem(a)?.name?.replace('minecraft:', '') || 'empty'),
      offhandItem: this.bot.formatItem(this.bot.offhandSlot)?.name?.replace('minecraft:', '') || 'empty',
      recipesIndexed: this.bot.recipesByOutput.size,
      inventory: [...inv.hotbar, ...inv.backpack].map((i) => `${i.count}x ${i.name.replace('minecraft:', '')}`),
      nearbyPlayers: nearby.players,
      nearbyDroppedItems: nearby.droppedItems.slice(0, 5),
      nearbyMobs: nearby.entities.slice(0, 6).map((e) => `${e.type.replace('minecraft:', '')} (${e.distance}m)`),
      lastActionReport: this.lastActionReport,
      followTarget: this.followTarget,
      secondBrainMemory: this.memory.getContextSummary(),
      doNotRepeatTheseRecentLines: this.recentSpoken.slice(-5),
    };
  }

  /**
   * Tier-1 Fast Brain helper: uses Gemini Flash-Lite ($0 free tier) first, with seamless
   * failover to Claude Haiku 5.5 or OpenAI GPT-5-nano if Gemini ever hits 503/429!
   */
  async askFastBrain(prompt) {
    const provider = this.getProviderConfig();
    if (provider.geminiKey && Date.now() >= this.geminiBackoffUntil) {
      try {
        return await this.askGemini(provider, prompt);
      } catch (err) {
        const msg = err?.message || String(err);
        if (msg.includes('HTTP 429')) {
          this.geminiBackoffUntil = Date.now() + 15 * 60 * 1000;
          this.log('Gemini free daily quota hit (429) — backing off 15m (all direct commands still work 100% locally!)');
          return null;
        }
        this.log(`Gemini fast tier failed (${msg}), trying fallback...`);
        if (provider.anthropicKey) {
          return await this.askAnthropic(provider, prompt, { model: provider.anthropicFastModel, system: this.persona, maxTokens: 220 });
        }
        if (provider.openaiKey) {
          return await this.askOpenAI(provider, prompt, { model: provider.openaiFastModel, system: this.persona, maxTokens: 220 });
        }
        return null;
      }
    }
    if (provider.anthropicKey) {
      return await this.askAnthropic(provider, prompt, { model: provider.anthropicFastModel, system: this.persona, maxTokens: 220 });
    }
    if (provider.openaiKey) {
      return await this.askOpenAI(provider, prompt, { model: provider.openaiFastModel, system: this.persona, maxTokens: 220 });
    }
    if (provider.ollamaUrl) {
      return await this.askOllama(provider, prompt);
    }
    return null;
  }

  /**
   * Tier-2 Deep Strategist Brain (Claude Sonnet 5.5 / OpenAI GPT-5-mini / Gemini):
   * Reads Steve's full Obsidian Second Brain + world state, picks the smartest multi-step
   * objective, logs survival journal entries & lessons to Obsidian, and announces his play!
   */
  async runStrategistCycle(triggerReason = 'scheduled', { force = false } = {}) {
    if (!this.enabled || this.strategistBusy || this.bot.state !== 'spawned' || this.mode === 'afk') return null;
    if (this.bot.isDead) return null;
    if (!force && (this.chatProcessing || this.pendingChatQueue.length > 0 || Date.now() - this.lastPlayerChatAt < 35000)) return null;
    if (!force && Date.now() - this.lastStrategistAt < 45000) return null;
    const status = this.bot.getStatus();
    if (!force && !status.players.length) return null; // Save $0 when nobody is online!

    const provider = this.getProviderConfig();
    if (provider.strategistMode === 'starter') return null;

    this.strategistBusy = true;
    this.lastStrategistAt = Date.now();
    try {
      const prompt = `STRATEGIST REVIEW (trigger: ${triggerReason}). Analyze LIVE WORLD STATE and secondBrainMemory (Obsidian vault). Decide Steve's highest-value next objective, avoid all dangerZonesToAvoid, write a crisp Obsidian journalEntry/lesson if notable, and return strict JSON.`;
      let plan = null;
      let usedModel = '';

      if (provider.strategistMode === 'anthropic') {
        usedModel = provider.anthropicStrategistModel;
        plan = await this.askAnthropic(provider, prompt, {
          model: usedModel,
          system: STRATEGIST_SYSTEM_PROMPT,
          maxTokens: 800,
          usePromptCache: true,
        });
      } else if (provider.strategistMode === 'openai') {
        usedModel = provider.openaiStrategistModel;
        plan = await this.askOpenAI(provider, prompt, {
          model: usedModel,
          system: STRATEGIST_SYSTEM_PROMPT,
          maxTokens: 800,
        });
      } else if (provider.strategistMode === 'gemini') {
        usedModel = provider.geminiModel;
        plan = await this.askGemini(provider, prompt, { system: STRATEGIST_SYSTEM_PROMPT });
      } else if (provider.strategistMode === 'ollama') {
        usedModel = provider.ollamaModel;
        plan = await this.askOllama(provider, prompt);
      }

      if (!plan || !plan.objective) {
        this.log(`Strategist (${usedModel}) returned no valid objective; skipping cycle.`);
        return null;
      }
      plan.model = usedModel;
      this.memory.recordPlan(plan, this.rules.getSummary());
      this.log(`Strategist (${usedModel}) [${triggerReason}] -> objective=${plan.objective} craft=${plan.craftNow || '-'} | "${plan.planTitle || ''}" | ${plan.reason || ''}`);

      // Auto-equip any better armor Steve picked up (skip auto-crafting on startup_briefing so Steve settles in cleanly!)
      this.bot.equipArmor().catch(() => {});
      if (plan.craftNow && triggerReason !== 'startup_briefing') {
        const craftRes = await this.bot.craftItem(plan.craftNow, 1).catch(() => null);
        if (craftRes?.crafted) {
          this.memory.addJournalEntry(`Strategist auto-crafted ${craftRes.count}x ${craftRes.item}!`, 'craft');
          this.say(`just crafted ${craftRes.count}x ${craftRes.item} on my own!`, { allowDuplicate: true });
        }
      }

      // Only let Strategist assign focused non-wandering objectives when Steve is idle in casual/standby!
      const validObj = ['mybase', 'restock', 'store_loot', 'collect', 'build', 'guard'];
      const isIdleCasual = this.mode === 'casual' && (!this.currentObjective || this.currentObjective.mode === 'standby');
      if ((isIdleCasual || force) && plan.objective && validObj.includes(plan.objective)) {
        if (this.mode !== 'casual' && force) this.mode = 'casual';
        this.setCasualObjective(plan.objective, {
          title: plan.planTitle || `Strategist: ${plan.objective}`,
          reason: plan.reason || `Planned by ${usedModel}`,
          durationMs: 300000,
          announce: false,
        });
      }
      if (plan.say) {
        this.say(plan.say, { allowDuplicate: force });
      }
      return plan;
    } catch (err) {
      this.log(`Strategist (${provider.strategistMode}) error: ${err?.message || err}`);
      return null;
    } finally {
      this.strategistBusy = false;
    }
  }

  /**
   * Direct player chat uses Claude Sonnet 5.5 (with Prompt Caching!) when available so
   * natural-language requests ("follow Player2", "open that chest", "build a house here")
   * trigger REAL reasoning & REAL Minecraft actions — NO "!" prefix needed!
   */
  async askPlayerActionBrain(prompt) {
    const provider = this.getProviderConfig();
    if (provider.anthropicKey) {
      try {
        return await this.askAnthropic(provider, prompt, {
          model: provider.anthropicStrategistModel,
          system: this.persona,
          maxTokens: 800,
          usePromptCache: true,
        });
      } catch (err) {
        this.log(`Sonnet player-action call failed (${err?.message || err}), falling back to fast brain...`);
      }
    }
    if (provider.openaiKey) {
      try {
        return await this.askOpenAI(provider, prompt, {
          model: provider.openaiStrategistModel,
          system: this.persona,
          maxTokens: 800,
        });
      } catch (err) {
        this.log(`OpenAI player-action call failed (${err?.message || err}), falling back to fast brain...`);
      }
    }
    return await this.askFastBrain(prompt);
  }

  async respondToPlayer(sender, message) {
    try {
      this.memory.recordPlayerSighting(sender, this.bot.findPlayer(sender)?.position || null);
      const allOnline = this.bot.getStatus().players.map((p) => p.username).filter(Boolean).join(', ');
      const decision = await this.askPlayerActionBrain(
        `TOP-PRIORITY SQUAD MEMBER CHAT — ${sender} just said to you: "${message}". Online players: [${allOnline}].
CRITICAL:
1. Member chat is your #1 priority! Answer ${sender} directly and naturally.
2. If ${sender} asked you to DO ANY action (follow a SPECIFIC person like "follow Player2" vs "follow me", open/take/store from a chest, craft an item, equip armor/shield, use a torch/bed/food, build your base or a shelter/blueprint here or in an Approved Build Zone, place blocks, dig/harvest, guard someone, dance, stop, switch modes), you MUST choose the matching concrete "action" + "targetPlayer"/"blueprint"/"here"/"scanNearby"/"itemFilter"/"count" so you ACTUALLY DO IT in-game! Never just chat "bet" with action="none" when asked to do a task!
3. If ${sender} asks what is in front of you, what you're doing, or why you're stuck, answer honestly & precisely using LIVE WORLD STATE + lastActionReport (never bluff about un-scanned blocks!).`
      );
      if (decision) {
        this.log(`PlayerAction (${sender}): action=${decision.action} target=${decision.targetPlayer || '-'} mode=${decision.mode || '-'} bp=${decision.blueprint || '-'} item=${decision.itemFilter || '-'} here=${Boolean(decision.here)}`);
        await this.executeDecision(sender, decision, { allowDuplicate: true });
      } else {
        const fallback = this.starterReply(sender, message);
        await this.executeDecision(sender, fallback, { allowDuplicate: true });
      }
    } catch (err) {
      this.log(`Brain reply error: ${err?.message || err}`);
    }
  }

  async onAmbientTick() {
    if (!this.enabled || this.ambientBusy || this.chatProcessing || this.pendingChatQueue.length > 0 || this.bot.state !== 'spawned' || this.mode === 'afk' || this.bot.isDead) return;
    if (Date.now() - this.lastPlayerChatAt < 45000) return; // Never talk over active squad chats!
    if (Date.now() - this.lastSpokeAt < 50000) return;
    const status = this.bot.getStatus();
    if (!status.players.length) return;

    const tickStartedAt = Date.now();
    this.ambientBusy = true;
    try {
      const topics = [
        'Make a natural, chill survival observation about upgrading your starter shelter, crafting tools/armor, or exploring the Realm with the squad!',
        'Pitch one natural build idea from blueprintCatalog (like cozy_cabin, blacksmith_workshop, watchtower_keep, campfire_lounge, storage_module, enchanting_room, animal_pen) and ask what the squad thinks!',
        'Suggest starting a fun co-op quest from availableQuests (like full_gear, mob_patrol, loot_goblin, animal_ranch, wild_lumber, dance_party)!',
        'Drop a funny Minecraft gamer observation, hot take, or joke about your gear, hunger, or surroundings!',
        'Check your survivalProgress (missing tools/stations or craftableNow) and make a playful gamer remark about leveling up your kit!',
        'Reference something from your secondBrainMemory (like your recent survival journal, lessons learned, or Steve cabin progress) and drop a funny gamer comment!',
      ];
      const angle = topics[Math.floor(Math.random() * topics.length)];
      const prompt =
        this.mode === 'casual'
          ? `CASUAL FREE-WILL BANTER TICK. ${angle} Pick a fresh topic — DO NOT repeat anything in doNotRepeatTheseRecentLines.`
          : `ACTIVE MODE: ${this.mode.toUpperCase()}. ${angle} Keep it short, hilarious gamer chat, and DO NOT repeat doNotRepeatTheseRecentLines.`;

      const decision = await this.askFastBrain(prompt);
      if (this.lastPlayerChatAt > tickStartedAt || this.chatProcessing || this.pendingChatQueue.length > 0) {
        this.log('Discarded stale ambient banter because a squad member chatted!');
        return;
      }
      if (decision) {
        const pickedObj = decision.objective || decision.mode;
        if (this.mode === 'casual' && !this.currentObjective && pickedObj && ['mybase', 'restock', 'collect', 'build', 'store_loot', 'guard', 'scout', 'freeroam', 'follow'].includes(pickedObj)) {
          this.setCasualObjective(pickedObj, {
            title: decision.thought || `AI-chosen ${pickedObj}`,
            reason: 'Chosen on casual banter tick',
            durationMs: 75000,
            announce: false,
          });
          decision.action = decision.action === 'set_mode' ? 'none' : decision.action;
        }
        await this.executeDecision(this.rules.data.ownerGamertag, decision);
      } else {
        this.say(randomPick([...GAMER_QUIPS, ...BUILD_IDEAS]));
      }
    } catch (err) {
      this.log(`Ambient brain error: ${err?.message || err}`);
    } finally {
      this.ambientBusy = false;
    }
  }

  starterReply(sender, message) {
    const lower = message.toLowerCase();
    for (const m of VALID_MODES) {
      if (lower.includes(m)) return { say: `bet, switching to ${m} mode!`, action: 'set_mode', mode: m };
    }
    if (lower.includes('dance')) return { say: `say less, crouch spam time!`, action: 'crouch_dance' };
    if (lower.includes('joke') || lower.includes('funny')) return { say: randomPick(GAMER_QUIPS), action: 'wave' };
    if (lower.includes('idea') || lower.includes('blueprint')) return { say: randomPick(BUILD_IDEAS), action: 'look_at_chief' };
    return { say: `yo ${sender} whats the play? !quest random or should we build something wild in the plains?`, action: 'look_at_chief' };
  }

  parseModelJson(text) {
    const cleaned = String(text || '')
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // fall through to salvage
      }
    }
    // Bulletproof JSON salvage: NEVER leak raw `{ "say": ...` JSON into Minecraft chat even if truncated!
    if (cleaned.includes('"say"') || cleaned.startsWith('{')) {
      const pickStr = (key) => {
        const m = cleaned.match(new RegExp(`"${key}"\\s*:\\s*"([^"]*)"`));
        return m ? m[1] : undefined;
      };
      const pickBool = (key) => {
        const m = cleaned.match(new RegExp(`"${key}"\\s*:\\s*(true|false)`));
        return m ? m[1] === 'true' : undefined;
      };
      return {
        say: pickStr('say') || '',
        action: pickStr('action') || 'none',
        targetPlayer: pickStr('targetPlayer'),
        mode: pickStr('mode'),
        blueprint: pickStr('blueprint'),
        here: pickBool('here'),
        scanNearby: pickBool('scanNearby'),
        itemFilter: pickStr('itemFilter'),
        objective: pickStr('objective'),
        planTitle: pickStr('planTitle'),
        reason: pickStr('reason'),
        journalEntry: pickStr('journalEntry'),
        lesson: pickStr('lesson'),
      };
    }
    return { say: cleaned.slice(0, 120), action: 'none' };
  }

  async askGemini(provider, prompt, { system = null } = {}) {
    const ctx = this.buildWorldContext();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(provider.geminiModel)}:generateContent?key=${encodeURIComponent(provider.geminiKey)}`;
    const recent = this.conversationHistory.slice(-8).map((m) => `${m.role}: ${m.text}`).join('\n');
    const body = {
      systemInstruction: { parts: [{ text: system || this.persona }] },
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `LIVE WORLD STATE:\n${JSON.stringify(ctx)}\n\nRECENT CHAT:\n${recent || '(none)'}\n\nTASK:\n${prompt}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.9,
        maxOutputTokens: 280,
        responseMimeType: 'application/json',
      },
    };
    let res = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.status !== 503 && res.status !== 429) break;
      await new Promise((r) => setTimeout(r, 1200));
    }
    if (!res.ok) {
      throw new Error(`Gemini API HTTP ${res.status}: ${await res.text()}`);
    }
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return this.parseModelJson(text);
  }

  async askAnthropic(provider, prompt, { model, system = null, maxTokens = 300, usePromptCache = false } = {}) {
    const ctx = this.buildWorldContext();
    const recent = this.conversationHistory.slice(-8).map((m) => `${m.role}: ${m.text}`).join('\n');
    const systemText = system || this.persona;
    const body = {
      model: model || provider.anthropicStrategistModel || 'claude-sonnet-5-5',
      max_tokens: maxTokens,
      system: usePromptCache
        ? [{ type: 'text', text: systemText, cache_control: { type: 'ephemeral' } }]
        : systemText,
      messages: [
        {
          role: 'user',
          content: `LIVE WORLD STATE:\n${JSON.stringify(ctx)}\n\nRECENT CHAT:\n${recent || '(none)'}\n\nTASK:\n${prompt}`,
        },
      ],
    };
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': provider.anthropicKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`Anthropic API HTTP ${res.status}: ${await res.text()}`);
    }
    const json = await res.json();
    const text = (json?.content || []).map((c) => c.text || '').join('\n');
    return this.parseModelJson(text);
  }

  async askOpenAI(provider, prompt, { model, system = null, maxTokens = 300 } = {}) {
    const ctx = this.buildWorldContext();
    const recent = this.conversationHistory.slice(-8).map((m) => `${m.role}: ${m.text}`).join('\n');
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${provider.openaiKey}`,
      },
      body: JSON.stringify({
        model: model || provider.openaiStrategistModel || 'gpt-5-mini',
        max_completion_tokens: maxTokens,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system || this.persona },
          {
            role: 'user',
            content: `LIVE WORLD STATE:\n${JSON.stringify(ctx)}\n\nRECENT CHAT:\n${recent || '(none)'}\n\nTASK:\n${prompt}`,
          },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`OpenAI API HTTP ${res.status}: ${await res.text()}`);
    }
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content || '';
    return this.parseModelJson(text);
  }

  async askOllama(provider, prompt) {
    const ctx = this.buildWorldContext();
    const res = await fetch(`${provider.ollamaUrl.replace(/\/$/, '')}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: provider.ollamaModel,
        stream: false,
        format: 'json',
        messages: [
          { role: 'system', content: this.persona },
          { role: 'user', content: `WORLD:\n${JSON.stringify(ctx)}\n\nTASK:\n${prompt}` },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
    const json = await res.json();
    return this.parseModelJson(json?.message?.content || '');
  }

  resolvePlayerTarget(requestedTarget, sender) {
    const raw = String(requestedTarget || '').trim();
    if (!raw || /^(me|sender|self|myself)$/i.test(raw)) return sender;
    const match = this.bot.findPlayer(raw);
    if (match?.username) return match.username;
    return raw;
  }

  async executeDecision(sender, decision, { allowDuplicate = false } = {}) {
    if (!decision) return;
    const action = String(decision.action || 'none').toLowerCase();
    const targetPlayer = this.resolvePlayerTarget(decision.targetPlayer, sender);
    const senderObj = this.bot.findPlayer(sender);
    const senderFeet = senderObj?.position
      ? { x: Math.floor(senderObj.position.x), y: Math.floor(senderObj.position.y - 1.62), z: Math.floor(senderObj.position.z) }
      : { x: Math.floor(this.bot.position.x), y: Math.floor(this.bot.position.y - 1.62), z: Math.floor(this.bot.position.z) };

    const verifyFirstActions = new Set([
      'open_and_restock_chest',
      'open_and_store_chest',
      'craft_item',
      'equip_armor_and_shield',
      'use_item',
      'retreat_and_heal',
      'eat_food',
      'build_mybase',
      'expand_base',
      'build_blueprint',
      'place_blocks_now',
    ]);

    if (!verifyFirstActions.has(action) && decision.say) {
      this.say(decision.say, { allowDuplicate });
    }

    // Cancel any stale background roam/walk immediately so Steve pivots snappily on player commands!
    if (action !== 'none') {
      this.bot.cancelWalkTarget();
    }

    try {
      switch (action) {
        case 'set_mode': {
          const m = decision.mode && VALID_MODES.includes(decision.mode) ? decision.mode : 'casual';
          this.setMode(m, { announce: false, targetPlayer });
          this.lastActionReport = `Switched mode to ${m} (target=${targetPlayer})`;
          if (m === 'build') await this.doBuildStep(targetPlayer);
          else if (m === 'mybase') await this.doOwnBaseStep(targetPlayer);
          break;
        }
        case 'follow':
        case 'follow_player': {
          this.followTarget = targetPlayer;
          this.setMode('follow', { announce: false, targetPlayer });
          this.lastActionReport = `Now following ${targetPlayer}`;
          break;
        }
        case 'walk_to_player': {
          this.bot.followPlayer({ stop: true });
          const p = this.bot.findPlayer(targetPlayer);
          if (p?.position) {
            const tr = await this.bot.travelTo({ x: p.position.x, z: p.position.z, stopRadius: 2.2, sprint: true, maxDurationMs: 18000 });
            this.lastActionReport = tr.arrived ? `Walked over to ${targetPlayer}` : `Tried walking to ${targetPlayer} (${tr.distanceRemaining}m left)`;
          }
          break;
        }
        case 'guard_player': {
          this.followTarget = targetPlayer;
          this.setMode('guard', { announce: false, targetPlayer });
          this.lastActionReport = `Guarding ${targetPlayer} with sword`;
          break;
        }
        case 'expand_base': {
          try {
            const exp = this.startNextBaseExpansion({
              preferredWing: decision.blueprint || null,
              senderFeet: decision.here ? senderFeet : null,
            });
            this.lastActionReport = `Started base expansion "${exp.wingId}" at (${exp.origin.x},${exp.origin.y},${exp.origin.z})`;
            this.say(
              decision.say || `bet! expanding my base with ${exp.wingId} (${exp.bp.blocks.length} blocks) at (${exp.origin.x},${exp.origin.y},${exp.origin.z})!`,
              { allowDuplicate: true }
            );
            await this.doBuildStep(targetPlayer);
          } catch (err) {
            this.lastActionReport = `Expand base blocked: ${err?.message || err}`;
            this.say(`cant expand there (${err?.message?.slice(0, 95)})!`, { allowDuplicate: true });
          }
          break;
        }
        case 'build_mybase': {
          if (decision.say) this.say(decision.say, { allowDuplicate });
          if (decision.here) {
            try {
              const b = this.ensureOwnBaseSite(senderFeet);
              this.mode = 'mybase';
              this.say(`locked my base plot right here at (${b.origin.x},${b.origin.y},${b.origin.z}) - placing blocks now!`, { allowDuplicate: true });
            } catch (err) {
              this.lastActionReport = `Build blocked: ${err?.message || err}`;
              this.say(`cant build right there (${err?.message?.slice(0, 95)}) - walk me into an Approved Build Zone!`, { allowDuplicate: true });
              break;
            }
          } else {
            const b = this.ensureOwnBaseSite();
            if (!b) {
              this.lastActionReport = 'No Approved Build Zone set yet';
              this.say('need an Approved Build Zone first! walk me to open plains and type !buildzone!', { allowDuplicate: true });
              break;
            }
            this.mode = 'mybase';
          }
          await this.doOwnBaseStep(targetPlayer);
          break;
        }
        case 'build_blueprint': {
          if (decision.say) this.say(decision.say, { allowDuplicate });
          const bpName = decision.blueprint || this.activeBlueprintId;
          if (decision.here) {
            try {
              this.rules.assertCanModifyBlock(senderFeet, 'place');
              this.setBlueprint(bpName, { announce: false, origin: senderFeet });
            } catch (err) {
              this.lastActionReport = `Blueprint blocked: ${err?.message || err}`;
              this.say(`cant place blocks there (${err?.message?.slice(0, 95)}) - head to an Approved Build Zone first!`, { allowDuplicate: true });
              break;
            }
          } else {
            this.setBlueprint(bpName, { announce: false });
          }
          this.mode = 'build';
          await this.doBuildStep(targetPlayer);
          break;
        }
        case 'place_blocks_now': {
          const check = this.rules.checkApprovedBuild(this.bot.position);
          if (!check) {
            this.lastActionReport = 'Blocked placing blocks outside Approved Build Zones (Homebase safety lock)';
            this.say('cant place blocks here - im outside the Approved Build Zone (safety lock on Homebase!). lead me to open plains!', { allowDuplicate: true });
            break;
          }
          await this.bot.ensureHotbarHasBuildingBlock();
          const inv = this.bot.getInventory();
          const blk = inv.hotbar.find((i) => i.blockRuntimeId > 0 || /cobblestone|stone_bricks|planks|dirt|log/.test(i.name));
          if (!blk) {
            this.lastActionReport = 'No building blocks in hotbar/backpack';
            this.say('my hotbar has zero building blocks rn - toss me cobble/wood or tell me to raid a chest!', { allowDuplicate: true });
            break;
          }
          const fx = Math.floor(this.bot.position.x);
          const fy = Math.floor(this.bot.position.y - 1.62);
          const fz = Math.floor(this.bot.position.z);
          let placedCount = 0;
          for (let dx = 1; dx <= 3; dx++) {
            try {
              const r = await this.bot.placeBlock({ x: fx + dx, y: fy - 1, z: fz, face: 'up', slot: blk.slot });
              if (r.placed) placedCount++;
            } catch { /* skip blocked */ }
          }
          this.lastActionReport = `Placed ${placedCount} ${blk.name.replace('minecraft:', '')} blocks`;
          this.say(
            placedCount > 0
              ? `boom! just placed ${placedCount} real ${blk.name.replace('minecraft:', '')} block(s) right here!`
              : 'tried placing blocks right here but terrain/position blocked it - step to flat ground in the Approved Build Zone!',
            { allowDuplicate: true }
          );
          break;
        }
        case 'open_and_restock_chest':
        case 'restock': {
          if (decision.say) this.say(decision.say, { allowDuplicate });
          let targetChest = null;
          if (decision.scanNearby && senderObj?.position) {
            const found = await this.bot.findAdjacentChest(senderObj.position);
            if (found) {
              targetChest = this.rules.addSupplyChest({
                name: `SupplyChest_${found.x}_${found.z}`,
                x: found.x,
                y: found.y,
                z: found.z,
                dimension: this.bot.dimension,
              });
            }
          }
          let res;
          if (targetChest) {
            const opts = { maxStacks: 6 };
            if (decision.itemFilter) opts.resourceRegex = new RegExp(String(decision.itemFilter).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            res = await this.bot.withdrawResourcesFromChest(targetChest, opts);
            if (res.taken > 0) this.memory.bumpStat('stacksRestocked', res.taken);
          } else {
            res = await this.doRestockStep({ announce: false, itemFilter: decision.itemFilter || null, maxStacks: 6 });
          }
          if (res.taken > 0) {
            const summary = res.items.slice(0, 4).map((i) => `${i.count}x ${i.name}`).join(', ');
            this.lastActionReport = `Took ${summary} from ${res.chest?.name || 'chest'}`;
            this.say(`opened ${res.chest?.name || 'chest'} and grabbed ${summary}!`, { allowDuplicate: true });
          } else {
            this.lastActionReport = res.reason || 'Could not reach or find matching items in the chest';
            this.say(
              res.reason
                ? res.reason
                : res.opened === false
                  ? 'couldnt reach the chest yet (blocked by terrain/cliff) - lead me up to it!'
                  : 'opened the chest but couldnt find matching items inside!',
              { allowDuplicate: true }
            );
          }
          break;
        }
        case 'open_and_store_chest':
        case 'store_loot': {
          if (decision.say) this.say(decision.say, { allowDuplicate });
          if (decision.scanNearby && senderObj?.position) {
            const found = await this.bot.findAdjacentChest(senderObj.position);
            if (found) {
              this.rules.addStorageChest({
                name: `LootChest_${found.x}_${found.z}`,
                x: found.x,
                y: found.y,
                z: found.z,
                dimension: this.bot.dimension,
              });
            }
          }
          const res = await this.doStoreLootStep({ announce: false, keepBuildBlocks: true });
          if (res.deposited > 0) {
            const summary = res.items.slice(0, 4).map((i) => `${i.count}x ${i.name}`).join(', ');
            this.lastActionReport = `Deposited ${res.deposited} stacks (${summary}) into ${res.chest?.name || 'chest'}`;
            this.say(`opened ${res.chest?.name || 'chest'} and stashed ${res.deposited} stack(s) (${summary})!`, { allowDuplicate: true });
          } else {
            this.lastActionReport = res.reason || 'Nothing extra to stash';
            this.say(res.reason || 'nothing extra to stash right now!', { allowDuplicate: true });
          }
          break;
        }
        case 'craft_item': {
          const itemToCraft = decision.itemFilter || 'planks';
          const qty = Math.max(1, Math.min(16, Number(decision.count) || 1));
          const res = await this.bot.craftItem(itemToCraft, qty);
          if (res.crafted) {
            this.lastActionReport = `Crafted ${res.count}x ${res.item}`;
            this.memory.addJournalEntry(`Crafted ${res.count}x ${res.item} for the squad!`, 'craft');
            this.say(`crafted ${res.count}x ${res.item}!! lets go!`, { allowDuplicate: true });
          } else {
            this.lastActionReport = res.reason || `Failed crafting ${itemToCraft}`;
            this.say(res.reason || `couldnt craft ${itemToCraft} right now!`, { allowDuplicate: true });
          }
          break;
        }
        case 'equip_armor_and_shield': {
          const arm = await this.bot.equipArmor();
          const off = await this.bot.equipOffhand('shield');
          this.bot.equipBest('sword');
          const parts = [...arm.equipped, ...(off.equipped ? [off.item] : [])];
          this.lastActionReport = parts.length ? `Equipped ${parts.join(', ')}` : 'Already wearing best available armor/offhand';
          this.say(
            parts.length ? `geared up!! equipped ${parts.join(', ')}!` : 'already wearing the best armor & offhand gear in my pockets!',
            { allowDuplicate: true }
          );
          break;
        }
        case 'use_item': {
          const what = decision.itemFilter || 'food';
          const res = await this.bot.useItem(what);
          const okUse = Boolean(res.used || res.ate || res.equipped || (res.equippedCount ?? 0) > 0);
          this.lastActionReport = okUse ? `Used ${what} (${res.action || 'ok'})` : (res.reason || `Could not use ${what}`);
          this.say(
            okUse
              ? (decision.say || `used ${what}!`)
              : (res.reason || `couldnt use ${what} right now!`),
            { allowDuplicate: true }
          );
          break;
        }
        case 'retreat_and_heal': {
          this.bot.followPlayer({ stop: true });
          await this.bot.equipOffhand('shield').catch(() => {});
          await this.bot.move({ direction: 'backward', durationMs: 900, sprint: true, jump: true });
          const eat = await this.bot.eatAnyAvailableFood();
          this.lastActionReport = eat.ate ? `Retreated & healed (hp=${eat.health}, food=${eat.hunger})` : 'Retreated from threat (no food in hotbar)';
          this.say(
            eat.ate
              ? `backed off & healed up (hp ${Math.round(eat.health ?? 20)}/20, food ${Math.round(eat.hunger ?? 20)}/20)!`
              : 'backed off from mobs! toss me some food so i can heal!',
            { allowDuplicate: true }
          );
          break;
        }
        case 'eat_food': {
          const res = await this.bot.eatAnyAvailableFood({ preferredQuery: decision.itemFilter || null });
          this.lastActionReport = res.ate ? `Ate ${res.food || 'food'} -> hunger=${res.hunger}, hp=${res.health}` : (res.reason || 'No food found to eat');
          this.say(
            res.ate
              ? `cronch!! ate ${res.food || 'food'} - hunger now ${Math.round(res.hunger ?? 20)}/20, hp ${Math.round(res.health ?? 20)}/20!`
              : (res.reason || 'couldnt find any food in my inventory or a placed cake right next to me!'),
            { allowDuplicate: true }
          );
          break;
        }
        case 'harvest_wild': {
          await this.doHarvestStep(targetPlayer);
          break;
        }
        case 'equip_item':
        case 'equip_sword': {
          const eq = await this.bot.equipItem(decision.itemFilter || 'sword');
          this.lastActionReport = eq.equipped ? `Equipped ${eq.item}` : eq.reason;
          this.say(eq.reason || (eq.equipped ? `equipped ${eq.item}!` : 'couldnt find that item!'), { allowDuplicate: true });
          break;
        }
        case 'stop_follow': {
          this.bot.followPlayer({ stop: true });
          if (this.mode === 'follow') this.mode = 'casual';
          this.currentObjective = null;
          this.lastActionReport = 'Stopped following and switched to casual';
          break;
        }
        case 'look_at_chief':
        case 'look_at_player': {
          if (this.bot.findPlayer(targetPlayer)) this.bot.lookAt({ player: targetPlayer });
          break;
        }
        case 'jump':
          this.bot.jump();
          break;
        case 'wave':
          this.bot.swingArm('main_hand');
          break;
        case 'sneak_greet':
          this.bot.setSneaking(true);
          setTimeout(() => {
            try { this.bot.setSneaking(false); } catch { /* ignore */ }
          }, 600);
          break;
        case 'crouch_dance':
          await this.bot.crouchDance(4);
          break;
        case 'spin_jump':
          await this.bot.spinJump();
          break;
        case 'collect_items':
          await this.bot.collectNearbyItems({ maxDistance: 16, maxItems: 6 });
          break;
        default:
          break;
      }
    } catch (err) {
      this.lastActionReport = `Action ${action} failed: ${err?.message || err}`;
      this.log(this.lastActionReport);
    }
  }
}
