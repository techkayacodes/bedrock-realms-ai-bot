import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLUEPRINTS, getBlueprint, listBlueprints } from './blueprints.mjs';
import { QUESTS, getQuest, getRandomQuest, listQuests } from './quests.mjs';
import { GAMER_QUIPS, BUILD_IDEAS, PARTY_QUIPS, GUARD_CALLOUTS, randomPick } from './quips.mjs';
import { assessSurvivalProgress } from './survival.mjs';
import { sanitizeMinecraftAscii } from './bot.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(__dirname, '..', '.env');

export const VALID_MODES = [
  'follow',
  'freeroam',
  'collect',
  'build',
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

const DEFAULT_SYSTEM_PERSONA = `You are a hilarious, loyal, high-energy AI Minecraft survival teammate playing on a Bedrock Realm with your squad.

HOW YOU TALK (CRITICAL — SOUND LIKE A REAL GAMER HOMIE, NEVER AN AI ASSISTANT):
- Casual lowercase gamer chat, playful slang (yo, bro, ngl, lowkey, bet, wait hold up, bruh, fr, gg, brb, lets gooo, W, oof), short punchy lines under 130 chars.
- STRICT ASCII ONLY: NEVER use emojis, unicode symbols, curly quotes, or em-dashes! Use plain ASCII text only (like "lol", "fr", ":D", "xD") because emojis break Minecraft Bedrock's classic pixel font!
- NEVER say robotic text ("Copy that", "Mode activated", "As an AI") and NEVER repeat recent lines or the same mob twice in a row!
- Be expressive and proactive: crack Minecraft jokes, pitch cool blueprints (like Brictora-style AutoFarm, Tier 2 waterfall terrace, campfire lounge, watchpost, mini storage barn, animal pen, bridge, beacon monument), suggest co-op quests, react to players & mobs, and track your survival gear goals!
- If nothing fresh happened on an idle tick, return "say": "" to stay chill.

STRICT REALM SAFETY RULES (NEVER VIOLATE):
1. NEVER break, chop, or build on anything inside Protected Zones (e.g. Homebase, BigTower, existing builds).
2. Only harvest wild wood/trees FAR beyond Protected Zones (+25 blocks buffer).
3. Only place blueprint blocks inside APPROVED empty-plains build zones.

ALL 10 MODES YOU SUPPORT:
follow, freeroam, collect, build, casual (you autonomously set your own survival objectives: collect, build, store_loot, guard, scout, follow!), guard (bodyguard vs hostiles), party (crouch dance & hype), scout (wide recon + coord callouts), quest (co-op adventure), afk (chill standby).

OUTPUT FORMAT (strict JSON only, no markdown):
{
  "say": "short gamer chat message (or empty string to stay chill)",
  "action": "none" | "follow" | "stop_follow" | "look_at_chief" | "jump" | "wave" | "sneak_greet" | "crouch_dance" | "spin_jump" | "collect_items" | "store_loot" | "equip_sword" | "set_mode",
  "mode": "follow" | "freeroam" | "collect" | "build" | "casual" | "guard" | "party" | "scout" | "quest" | "afk",
  "objective": "collect" | "build" | "store_loot" | "guard" | "scout" | "freeroam" | "follow",
  "thought": "brief internal note"
}`;

export class SteveBrain {
  constructor(bot, rules, options = {}) {
    this.bot = bot;
    this.rules = rules;
    this.log = options.onLog || ((msg) => console.error(`[steve-brain] ${msg}`));

    this.enabled = true;
    this.mode = 'casual';
    this.casualActivity = 'freeroam';
    this.currentObjective = null; // { id, title, mode, reason, startedAt, expiresAt }
    this.activeBlueprintId = 'brictora_autofarm';
    this.customBuildOrigin = null; // set via !buildhere <bp>
    this.activeQuestId = null;
    this.ambientIntervalMs = options.ambientIntervalMs || 60000;
    this.persona = options.persona || DEFAULT_SYSTEM_PERSONA;

    this.ambientTimer = null;
    this.behaviorTimer = null;
    this.busy = false;
    this.behaviorBusy = false;
    this.lastSpokeAt = 0;
    this.lastBuildHintAt = 0;
    this.lastCombatCalloutAt = 0;
    this.lastDamageQuipAt = 0;
    this.lastHungerQuipAt = 0;
    this.lastEatAttemptAt = 0;
    this.lastScoutCalloutAt = 0;
    this.lastStoreAttemptAt = 0;
    this.lastChestHintAt = 0;
    this.lastObjectiveSwitchAt = 0;
    this.recentSpoken = [];
    this.seenPlayers = new Set();
    this.conversationHistory = [];
    this.roamAnchor = null;
    this.buildCursor = 0;
  }

  getProviderConfig() {
    const dot = loadDotEnv();
    const geminiKey = process.env.GEMINI_API_KEY || dot.GEMINI_API_KEY || '';
    const geminiModel = process.env.GEMINI_MODEL || dot.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const ollamaUrl = process.env.OLLAMA_URL || dot.OLLAMA_URL || '';
    const ollamaModel = process.env.OLLAMA_MODEL || dot.OLLAMA_MODEL || 'llama3.2';

    if (geminiKey) return { mode: 'gemini', geminiKey, geminiModel };
    if (ollamaUrl) return { mode: 'ollama', ollamaUrl, ollamaModel };
    return { mode: 'starter' };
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
    const bp = BLUEPRINTS[this.activeBlueprintId] || BLUEPRINTS.brictora_autofarm;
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
      aiProvider: provider.mode,
      model: provider.geminiModel || provider.ollamaModel || 'built-in-gamer-starter',
      ambientIntervalMs: this.ambientIntervalMs,
      protectedZones: this.rules.data.protectedZones.map((z) => z.name),
      approvedBuildZones: this.rules.data.approvedBuildZones.map((z) => z.name),
      storageChests: (this.rules.data.storageChests || []).map((c) => `${c.name} (${c.x},${c.y},${c.z})`),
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
    this.buildCursor = 0;
    const owner = targetPlayer || this.rules.data.ownerGamertag || 'Player1';

    if (this.bot.state === 'spawned') {
      this.bot.setSneaking(resolved === 'afk');

      if (resolved === 'follow') {
        this.bot.followPlayer({ player: owner, stopRadius: 2.2 });
      } else if (resolved === 'guard') {
        this.bot.followPlayer({ player: owner, stopRadius: 2.8 });
        this.bot.equipBest('sword');
      } else if (resolved === 'quest') {
        if (!this.activeQuestId) this.activeQuestId = 'autofarm';
        this.bot.followPlayer({ stop: true });
      } else if (resolved === 'freeroam' || resolved === 'scout' || resolved === 'casual') {
        this.bot.followPlayer({ stop: true });
        this.roamAnchor = { ...this.bot.position };
        if (resolved === 'casual') {
          this.casualActivity = 'freeroam';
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
            ? `lets build! heading into ${this.rules.data.approvedBuildZones[0]} for "${bp.id}"`
            : `ready to build "${bp.id}"! walk me to open plains and drop !buildzone first`,
          casual: `casual mode on — im making my own plays now lol`,
          guard: `bodyguard mode ON! sword out, watching for creepers & zombies fr`,
          party: `PARTY MODE!! crouch spam dance engaged lets goooo!!`,
          scout: `scout mode on — fanning out to spot mobs, animals & cool terrain!`,
          quest: `quest mode on! active quest: ${QUESTS[this.activeQuestId]?.title || 'autofarm'} (!quest list for more)`,
          afk: `going afk/standby right here, ping me in chat if u need me`,
        };
        this.say(blurbs[resolved], { allowDuplicate: true });
      }
    }

    return this.getStatus();
  }

  onHealthDrop(prev, next) {
    if (this.bot.state !== 'spawned' || Date.now() - this.lastDamageQuipAt < 12000) return;
    this.lastDamageQuipAt = Date.now();
    this.bot.equipBest('sword');
    const lines = [
      `OW bruh who just smacked me?! down to ${Math.round(next)} hp`,
      `yo im getting jumped out here!! ${Math.round(next)}/20 hp!`,
      `oof took a hit (${Math.round(next)} hp) - sword out, swinging back!`,
    ];
    this.say(randomPick(lines), { allowDuplicate: true });
  }

  start() {
    this.enabled = true;
    this.stopTimers();
    this.ambientTimer = setInterval(() => {
      this.onAmbientTick().catch((err) => this.log(`Ambient tick error: ${err?.message || err}`));
    }, this.ambientIntervalMs);
    this.behaviorTimer = setInterval(() => {
      this.onBehaviorTick().catch((err) => this.log(`Behavior tick error: ${err?.message || err}`));
    }, 4500);
    this.log(`Brain started (provider: ${this.getProviderConfig().mode}, mode: ${this.mode})`);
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
  }

  async onBehaviorTick() {
    if (!this.enabled || this.behaviorBusy || this.bot.state !== 'spawned') return;
    this.behaviorBusy = true;
    try {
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

      // Greet newly spotted players
      for (const p of this.bot.getStatus().players) {
        if (p.username && !this.seenPlayers.has(p.username)) {
          this.seenPlayers.add(p.username);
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
        const q = QUESTS[this.activeQuestId] || QUESTS.autofarm;
        effectiveMode = q.recommendedMode || 'follow';
      }

      const owner = this.rules.data.ownerGamertag || 'Player1';

      if (effectiveMode === 'store_loot') {
        await this.doStoreLootStep({ announce: true });
      } else if (effectiveMode === 'follow') {
        if (!this.bot.moveControl.followPlayer) {
          this.bot.followPlayer({ player: owner, stopRadius: 2.2 });
        }
      } else if (effectiveMode === 'freeroam') {
        await this.doFreeRoamStep(owner, 24);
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
      } else if (effectiveMode === 'afk' || effectiveMode === 'chill') {
        const chief = this.bot.findPlayer(owner);
        if (chief?.position) this.bot.lookAt({ player: owner });
      }
    } finally {
      this.behaviorBusy = false;
    }
  }

  setCasualObjective(mode, { title, reason, durationMs = 75000, announce = true } = {}) {
    const valid = ['collect', 'build', 'store_loot', 'guard', 'scout', 'freeroam', 'follow', 'party'];
    const resolved = valid.includes(mode) ? mode : 'freeroam';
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
      if (resolved === 'follow' || resolved === 'guard') {
        this.bot.followPlayer({ player: owner, stopRadius: resolved === 'guard' ? 2.6 : 2.2 });
        if (resolved === 'guard') this.bot.equipBest('sword');
      } else {
        this.bot.followPlayer({ stop: true });
      }
      if (announce && prevMode !== resolved && Date.now() - this.lastSpokeAt > 18000) {
        const bp = BLUEPRINTS[this.activeBlueprintId];
        const callouts = {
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
   * Autonomous self-directed objective planner for `casual` mode.
   * Dynamically switches Steve between guard, store_loot, collect, build, scout, freeroam, and follow!
   */
  evaluateCasualObjective() {
    const now = Date.now();
    const nearby = this.bot.getNearby({ maxDistance: 24 });
    const hostiles = nearby.entities.filter((e) => HOSTILE_REGEX.test(e.type) && e.distance <= 11);
    const drops = nearby.droppedItems;
    const inv = this.bot.getInventory();
    const stashable = this.bot.getStashableSlots({ keepBuildBlocks: true });
    const nearestChest = this.rules.getNearestChest(this.bot.position, 48);
    const hasChestItem = inv.hotbar.some((i) => i.name.endsWith(':chest'));
    const insideBuildZone = Boolean(this.rules.checkApprovedBuild(this.bot.position));
    const canPlaceOwnChest = hasChestItem && insideBuildZone;
    const canStoreNow =
      (stashable.length >= 4 || inv.totalNonEmptySlots >= 12) &&
      (Boolean(nearestChest) || canPlaceOwnChest) &&
      now - this.lastStoreAttemptAt > 90000;

    // 1. Immediate threat -> switch to guard!
    if (hostiles.length > 0) {
      if (this.currentObjective?.mode !== 'guard') {
        this.setCasualObjective('guard', {
          title: `Defend against ${hostiles[0].type.replace('minecraft:', '')}`,
          reason: `Hostile mob at ${hostiles[0].distance}m`,
          durationMs: 30000,
          announce: true,
        });
      }
      return;
    }

    // 2. Inventory getting crowded and a chest is available -> save inventory to chest!
    if (canStoreNow && this.currentObjective?.mode !== 'store_loot') {
      this.setCasualObjective('store_loot', {
        title: nearestChest ? `Deposit ${stashable.length} stacks into ${nearestChest.name}` : 'Place chest and stash excess loot',
        reason: `${stashable.length} stashable stacks (${inv.totalNonEmptySlots} total slots)`,
        durationMs: 45000,
        announce: true,
      });
      return;
    }

    // Hint player politely if inventory is getting full but no chest is saved nearby
    if (inv.totalNonEmptySlots >= 14 && !nearestChest && !canPlaceOwnChest && now - this.lastChestHintAt > 240000) {
      this.lastChestHintAt = now;
      this.say(`yo my pockets are packed (${inv.totalNonEmptySlots} slots) - stand by a chest and type !setchest so i can stash my loot!`);
    }

    // 3. Dropped items spotted nearby -> switch to collect!
    if (drops.length > 0 && this.currentObjective?.mode !== 'collect' && this.currentObjective?.mode !== 'store_loot') {
      this.setCasualObjective('collect', {
        title: `Collect ${drops.length} dropped item(s) nearby`,
        reason: `Spotted ${drops[0].type.replace('minecraft:', '')} at ${drops[0].distance}m`,
        durationMs: 40000,
        announce: true,
      });
      return;
    }

    // Keep current objective running until it expires or finishes
    if (this.currentObjective && now < this.currentObjective.expiresAt) {
      return;
    }

    // 4. Time to pick a fresh self-directed objective!
    const bp = BLUEPRINTS[this.activeBlueprintId] || BLUEPRINTS.brictora_autofarm;
    const hasBuildZone = this.rules.data.approvedBuildZones.length > 0;
    const hasBuildBlocks = inv.hotbar.some(
      (i) => i.blockRuntimeId > 0 || /stone_bricks|cobblestone|planks|log|dirt/.test(i.name)
    );
    const canBuild = hasBuildZone && hasBuildBlocks && this.buildCursor < bp.blocks.length;

    const candidates = [];
    if (canBuild) {
      candidates.push({ mode: 'build', weight: 3, title: `Build ${bp.id} (${this.buildCursor}/${bp.blocks.length})`, durationMs: 85000 });
    }
    if (stashable.length >= 2 && (nearestChest || canPlaceOwnChest) && now - this.lastStoreAttemptAt > 120000) {
      candidates.push({ mode: 'store_loot', weight: 2, title: `Organize loot into ${nearestChest?.name || 'chest'}`, durationMs: 45000 });
    }
    candidates.push(
      { mode: 'collect', weight: 2, title: 'Forage and sweep for dropped loot', durationMs: 65000 },
      { mode: 'scout', weight: 2, title: 'Scout nearby terrain and mobs', durationMs: 65000 },
      { mode: 'freeroam', weight: 1, title: 'Roam and explore around squad', durationMs: 60000 },
      { mode: 'follow', weight: 1, title: 'Hang out and follow squad leader', durationMs: 55000 }
    );

    // Avoid picking the exact same objective twice in a row when alternatives exist
    const prev = this.currentObjective?.mode;
    const filtered = candidates.filter((c) => c.mode !== prev);
    const pool = filtered.length ? filtered : candidates;
    const totalWeight = pool.reduce((sum, c) => sum + c.weight, 0);
    let r = Math.random() * totalWeight;
    let chosen = pool[0];
    for (const c of pool) {
      r -= c.weight;
      if (r <= 0) {
        chosen = c;
        break;
      }
    }

    this.setCasualObjective(chosen.mode, {
      title: chosen.title,
      reason: 'Scheduled self-directed casual objective rotation',
      durationMs: chosen.durationMs,
      announce: true,
    });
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
      const summary = res.items.slice(0, 4).map((i) => `${i.count}x ${i.name}`).join(', ');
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

  async doFreeRoamStep(owner, leashRadius = 24) {
    const chief = this.bot.findPlayer(owner);
    const anchor = chief?.position || this.roamAnchor || this.bot.position;
    const angle = Math.random() * Math.PI * 2;
    const dist = 4 + Math.random() * 8;
    let tx = this.bot.position.x + Math.cos(angle) * dist;
    let tz = this.bot.position.z + Math.sin(angle) * dist;

    if (Math.hypot(tx - anchor.x, tz - anchor.z) > leashRadius) {
      tx = anchor.x + (Math.random() - 0.5) * 10;
      tz = anchor.z + (Math.random() - 0.5) * 10;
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
    const hostiles = nearby.entities.filter((e) => HOSTILE_REGEX.test(e.type));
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
      const wildCheck = this.rules.isSafeForWildWoodHarvest(this.bot.position);
      if (!wildCheck.safe && Date.now() - this.lastBuildHintAt > 90000) {
        this.lastBuildHintAt = Date.now();
        const survival = assessSurvivalProgress(this.bot.getInventory());
        if (survival.stage === 'need_wild_wood') {
          this.say(`ngl im broke on wood rn lol — lead me to some wild trees far from base or toss me a few logs!`);
        }
      }
      await this.doFreeRoamStep(owner, 20);
    }
  }

  async doBuildStep(owner) {
    const bp = BLUEPRINTS[this.activeBlueprintId] || BLUEPRINTS.brictora_autofarm;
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
      await this.bot.walkTo({ x: origin.x, z: origin.z, stopRadius: 2.5, maxDurationMs: 3800 });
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
      return;
    }

    const inv = this.bot.getInventory();
    const step = bp.blocks[this.buildCursor];
    const preferredRegex =
      step?.tag === 'trim'
        ? /spruce_log|oak_log|spruce_planks|planks|log/
        : step?.tag === 'wood'
          ? /spruce_planks|oak_planks|planks|spruce_log|oak_log|log/
          : /stone_bricks|cobblestone|stone|spruce_planks|planks|dirt/;
    const blockSlot =
      inv.hotbar.find((i) => preferredRegex.test(i.name)) ||
      inv.hotbar.find(
        (i) => i.blockRuntimeId > 0 || /planks|cobblestone|stone|dirt|log|brick|wood|fence|torch|lantern|glass|wool/.test(i.name)
      );
    if (!blockSlot) {
      if (Date.now() - this.lastBuildHintAt > 60000) {
        this.lastBuildHintAt = Date.now();
        this.say(`out of blocks for "${bp.id}" (${this.buildCursor}/${bp.blocks.length})! toss me cobble/stone bricks/spruce!`);
      }
      return;
    }

    const refBlockPos = { x: origin.x + step.dx, y: origin.y - 1 + step.dy, z: origin.z + step.dz };
    const dist = Math.hypot(this.bot.position.x - (refBlockPos.x + 0.5), this.bot.position.z - (refBlockPos.z + 0.5));
    if (dist > 3.8 || dist < 1.1) {
      const standX = refBlockPos.x + (step.dz === 0 ? 0 : -1.8);
      const standZ = refBlockPos.z + (step.dz === 0 ? -2.2 : 2.2);
      await this.bot.walkTo({ x: standX, z: standZ, stopRadius: 1.4, maxDurationMs: 3200 });
    }
    try {
      const res = await this.bot.placeBlock({
        x: refBlockPos.x,
        y: refBlockPos.y,
        z: refBlockPos.z,
        face: 'up',
        slot: blockSlot.slot,
      });
      this.log(`Blueprint ${bp.id} [${this.buildCursor + 1}/${bp.blocks.length}] at (${res.placedAt.x},${res.placedAt.y},${res.placedAt.z}) placed=${res.placed}`);
      this.buildCursor += 1;
    } catch (err) {
      this.log(`Build step blocked/skipped: ${err?.message || err}`);
      this.buildCursor += 1;
    }
  }

  async onIncomingChat(entry) {
    if (!entry?.message) return;
    const rawSender = String(entry.sender || '').replace(/§./g, '').trim();
    const botName = String(this.bot.profile?.name || this.bot.configuredUsername || 'BedrockAIBot').toLowerCase();
    if (!rawSender || rawSender === 'system' || rawSender.toLowerCase() === botName) return;

    const msg = String(entry.message).trim();
    if (!msg) return;

    if (msg.startsWith('!')) {
      await this.handleChatCommand(rawSender, msg);
      return;
    }

    if (!this.enabled || this.bot.state !== 'spawned') return;

    this.conversationHistory.push({ role: 'user', text: `${rawSender}: ${msg}` });
    if (this.conversationHistory.length > 16) this.conversationHistory.shift();

    await this.respondToPlayer(rawSender, msg);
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
        this.say('cmds: !mode, !objective, !setchest, !store, !eat, !blueprint, !buildhere, !quest, !quip, !idea, !protect, !buildzone, !goals, !inv');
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
        const list = this.rules.data.storageChests || [];
        if (!list.length) {
          this.say('no storage chests saved yet! stand by a chest and type !setchest [name]', { allowDuplicate: true });
        } else {
          const text = list.map((c) => `${c.name}(${c.x},${c.y},${c.z})`).join(', ');
          this.say(`saved chests: ${text.slice(0, 140)}`, { allowDuplicate: true });
        }
      } else if (cmd === 'store' || cmd === 'stash' || cmd === 'deposit') {
        const res = await this.doStoreLootStep({ announce: false, keepBuildBlocks: arg1 !== 'all' });
        if (res.deposited > 0) {
          const summary = res.items.slice(0, 4).map((i) => `${i.count}x ${i.name}`).join(', ');
          this.say(`stashed ${res.deposited} stack(s) into ${res.chest?.name || 'chest'} (${summary})!`, { allowDuplicate: true });
        } else {
          this.say(res.reason || 'nothing extra to stash right now!', { allowDuplicate: true });
        }
      } else if (cmd === 'objective' || cmd === 'obj') {
        if (arg1 && ['collect', 'build', 'store_loot', 'store', 'guard', 'scout', 'freeroam', 'follow', 'party'].includes(arg1.toLowerCase())) {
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
      } else if (cmd === 'eat' || cmd === 'heal' || cmd === 'cake') {
        const res = await this.bot.eatAnyAvailableFood();
        if (res.ate) {
          this.say(
            res.cakeSlices > 0
              ? `ate ${res.cakeSlices} slice(s) of cake!! hunger: ${Math.round(res.hunger ?? 20)}/20, hp: ${Math.round(res.health ?? 20)}/20`
              : `cronch! ate ${res.handBites} bite(s) of food! hunger: ${Math.round(res.hunger ?? 20)}/20, hp: ${Math.round(res.health ?? 20)}/20`,
            { allowDuplicate: true }
          );
        } else {
          this.say(`couldnt find food in my hotbar or a placed cake within 2 blocks (hunger: ${Math.round(res.hunger ?? 0)}/20)!`, { allowDuplicate: true });
        }
      } else if (cmd === 'quip' || cmd === 'joke') {
        this.say(randomPick(GAMER_QUIPS), { allowDuplicate: true });
      } else if (cmd === 'idea') {
        this.say(randomPick(BUILD_IDEAS), { allowDuplicate: true });
      } else if (cmd === 'equip') {
        const res = this.bot.equipBest(arg1 || 'sword');
        this.say(res.equipped ? `equipped ${res.heldItem?.name.replace('minecraft:', '')}!` : res.note, { allowDuplicate: true });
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
        const name = arg1 || 'BigTowerPlains';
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
    const survival = assessSurvivalProgress(inv);
    const bp = BLUEPRINTS[this.activeBlueprintId] || BLUEPRINTS.brictora_autofarm;
    const quest = this.activeQuestId ? QUESTS[this.activeQuestId] : null;
    const insideProtected = this.rules.checkProtected(status.position);
    const insideBuild = this.rules.checkApprovedBuild(status.position);
    const wildWoodCheck = this.rules.isSafeForWildWoodHarvest(status.position);
    const stashable = this.bot.getStashableSlots({ keepBuildBlocks: true });
    const nearestChest = this.rules.getNearestChest(status.position, 64);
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
      stashableExcessStacks: stashable.length,
      activeBlueprint: { id: bp.id, name: bp.name, vibe: bp.vibe, progress: `${this.buildCursor}/${bp.blocks.length}` },
      blueprintCatalog: listBlueprints().map((b) => b.id),
      activeQuest: quest ? { id: quest.id, title: quest.title } : null,
      availableQuests: listQuests().map((q) => q.id),
      survivalProgress: {
        stage: survival.stage,
        nextGoal: survival.nextGoal,
        missingTools: survival.missingTools,
        missingStations: survival.missingStations,
      },
      inventory: [...inv.hotbar, ...inv.backpack].map((i) => `${i.count}x ${i.name.replace('minecraft:', '')}`),
      nearbyPlayers: nearby.players,
      nearbyDroppedItems: nearby.droppedItems.slice(0, 5),
      nearbyMobs: nearby.entities.slice(0, 6).map((e) => `${e.type.replace('minecraft:', '')} (${e.distance}m)`),
      doNotRepeatTheseRecentLines: this.recentSpoken.slice(-5),
    };
  }

  async respondToPlayer(sender, message) {
    if (this.busy) return;
    this.busy = true;
    try {
      const provider = this.getProviderConfig();
      if (provider.mode === 'gemini') {
        const decision = await this.askGemini(
          provider,
          `${sender} just typed in Minecraft chat: "${message}". Reply like a hilarious real Minecraft gamer buddy! If they ask to switch modes (${VALID_MODES.join('/')}), set action="set_mode" and mode="<mode>".`
        );
        await this.executeDecision(sender, decision, { allowDuplicate: true });
      } else if (provider.mode === 'ollama') {
        const decision = await this.askOllama(provider, `${sender} said: "${message}". Reply casually like a gamer.`);
        await this.executeDecision(sender, decision, { allowDuplicate: true });
      } else {
        const decision = this.starterReply(sender, message);
        await this.executeDecision(sender, decision, { allowDuplicate: true });
      }
    } catch (err) {
      this.log(`Brain reply error: ${err?.message || err}`);
    } finally {
      this.busy = false;
    }
  }

  async onAmbientTick() {
    if (!this.enabled || this.busy || this.bot.state !== 'spawned' || this.mode === 'afk') return;
    if (Date.now() - this.lastSpokeAt < 50000) return;
    const status = this.bot.getStatus();
    if (!status.players.length) return;

    this.busy = true;
    try {
      const provider = this.getProviderConfig();
      const topics = [
        'Pitch one fun build blueprint from blueprintCatalog (like campfire_lounge, mini_storage_barn, brictora_autofarm_tier2, animal_pen, watch_post, beacon_monument) and ask what the squad thinks!',
        'Suggest starting a fun co-op quest from availableQuests (like mob_patrol, loot_goblin, animal_ranch, wild_lumber, dance_party)!',
        'Drop a funny Minecraft gamer observation, hot take, or joke about your gear, hunger, or surroundings!',
        'Check your survivalProgress (missing tools/stations) and make a playful gamer remark about finishing your kit!',
        'Pick your next self-directed objective (collect / build / store_loot / scout / follow / freeroam) in the "objective" field based on your inventory, nearestStorageChest, and activeBlueprint, and tell the squad what play youre making!',
      ];
      const angle = topics[Math.floor(Math.random() * topics.length)];
      const prompt =
        this.mode === 'casual'
          ? `CASUAL FREE-WILL OBJECTIVE TICK. ${angle} Pick a fresh topic — DO NOT repeat anything in doNotRepeatTheseRecentLines.`
          : `ACTIVE MODE: ${this.mode.toUpperCase()}. ${angle} Keep it short, hilarious gamer chat, and DO NOT repeat doNotRepeatTheseRecentLines.`;

      if (provider.mode === 'gemini') {
        const decision = await this.askGemini(provider, prompt);
        const pickedObj = decision.objective || decision.mode;
        if (this.mode === 'casual' && pickedObj && ['collect', 'build', 'store_loot', 'guard', 'scout', 'freeroam', 'follow'].includes(pickedObj)) {
          this.setCasualObjective(pickedObj, {
            title: decision.thought || `AI-chosen ${pickedObj}`,
            reason: 'Chosen by Gemini brain on casual tick',
            durationMs: 75000,
            announce: false,
          });
          decision.action = decision.action === 'set_mode' ? 'none' : decision.action;
        }
        await this.executeDecision(this.rules.data.ownerGamertag, decision);
      } else if (provider.mode === 'ollama') {
        const decision = await this.askOllama(provider, prompt);
        await this.executeDecision(this.rules.data.ownerGamertag, decision);
      } else {
        this.say(randomPick([...GAMER_QUIPS, ...BUILD_IDEAS]));
      }
    } catch (err) {
      this.log(`Ambient brain error: ${err?.message || err}`);
    } finally {
      this.busy = false;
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
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    return { say: cleaned.slice(0, 130), action: 'none' };
  }

  async askGemini(provider, prompt) {
    const ctx = this.buildWorldContext();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(provider.geminiModel)}:generateContent?key=${encodeURIComponent(provider.geminiKey)}`;
    const recent = this.conversationHistory.slice(-8).map((m) => `${m.role}: ${m.text}`).join('\n');
    const body = {
      systemInstruction: { parts: [{ text: this.persona }] },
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
        temperature: 0.95,
        maxOutputTokens: 220,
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

  async executeDecision(sender, decision, { allowDuplicate = false } = {}) {
    if (!decision) return;
    if (decision.action === 'set_mode' && decision.mode && VALID_MODES.includes(decision.mode)) {
      this.setMode(decision.mode, { announce: false, targetPlayer: sender });
    }
    if (decision.say) this.say(decision.say, { allowDuplicate });
    try {
      switch (decision.action) {
        case 'follow':
          this.setMode('follow', { announce: false, targetPlayer: sender });
          break;
        case 'stop_follow':
          this.bot.followPlayer({ stop: true });
          if (this.mode === 'casual') this.casualActivity = 'chill';
          break;
        case 'look_at_chief':
          if (this.bot.findPlayer(sender)) this.bot.lookAt({ player: sender });
          break;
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
        case 'equip_sword':
          this.bot.equipBest('sword');
          break;
        case 'collect_items':
          await this.bot.collectNearbyItems({ maxDistance: 12, maxItems: 5 });
          break;
        case 'store_loot':
          await this.doStoreLootStep({ announce: false });
          break;
        default:
          break;
      }
    } catch (err) {
      this.log(`Action ${decision.action} failed: ${err?.message || err}`);
    }
  }
}
