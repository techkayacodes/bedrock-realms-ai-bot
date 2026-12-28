import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_MEMORY_DIR = path.resolve(__dirname, '..', 'memory');

function slug(name) {
  return String(name || 'Unknown')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'Note';
}

function nowIso() {
  return new Date().toISOString();
}

function shortTime() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

/**
 * Steve's Obsidian-compatible "Second Brain" Vault (`memory/*.md`).
 * Writes clean Markdown notes with YAML frontmatter & [[wikilinks]] so you can open
 * the folder directly in Obsidian and watch Steve's live Graph View & survival diary!
 */
export class SteveMemoryVault {
  constructor(dir = process.env.STEVE_MEMORY_DIR || DEFAULT_MEMORY_DIR) {
    this.dir = dir;
    this.statePath = path.join(this.dir, '.state.json');
    fs.mkdirSync(this.dir, { recursive: true });
    this.state = this.loadState();
    this.writeAllMarkdown();
  }

  loadState() {
    try {
      if (fs.existsSync(this.statePath)) {
        const parsed = JSON.parse(fs.readFileSync(this.statePath, 'utf8'));
        return {
          botName: parsed.botName || 'Steve',
          realmName: parsed.realmName || 'BedrockRealm',
          players: parsed.players || {},
          dangerZones: Array.isArray(parsed.dangerZones) ? parsed.dangerZones : [],
          lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
          journal: Array.isArray(parsed.journal) ? parsed.journal : [],
          lastPlan: parsed.lastPlan || null,
          stats: {
            deaths: parsed.stats?.deaths || 0,
            blocksPlaced: parsed.stats?.blocksPlaced || 0,
            stacksDeposited: parsed.stats?.stacksDeposited || 0,
            stacksRestocked: parsed.stats?.stacksRestocked || 0,
            strategistCalls: parsed.stats?.strategistCalls || 0,
          },
        };
      }
    } catch {
      // ignore corrupted state and recreate
    }
    return {
      botName: 'Steve',
      realmName: 'BedrockRealm',
      players: {},
      dangerZones: [],
      lessons: [],
      journal: [],
      lastPlan: null,
      stats: {
        deaths: 0,
        blocksPlaced: 0,
        stacksDeposited: 0,
        stacksRestocked: 0,
        strategistCalls: 0,
      },
    };
  }

  save(worldSnapshot = null) {
    fs.mkdirSync(this.dir, { recursive: true });
    fs.writeFileSync(this.statePath, JSON.stringify(this.state, null, 2) + '\n', 'utf8');
    this.writeAllMarkdown(worldSnapshot);
  }

  setIdentity({ botName, realmName }) {
    if (botName) this.state.botName = botName;
    if (realmName) this.state.realmName = realmName;
  }

  recordPlayerSighting(username, pos, note = null) {
    if (!username) return;
    const key = String(username);
    const prev = this.state.players[key] || {
      username: key,
      firstSeen: nowIso(),
      sightings: 0,
      notes: [],
    };
    prev.lastSeen = nowIso();
    prev.sightings = (prev.sightings || 0) + 1;
    if (pos) {
      prev.lastPosition = {
        x: Math.round(pos.x),
        y: Math.round(pos.y),
        z: Math.round(pos.z),
      };
    }
    if (note) {
      const clean = String(note).trim().slice(0, 160);
      if (clean && !prev.notes.includes(clean)) {
        prev.notes.push(clean);
        if (prev.notes.length > 8) prev.notes.shift();
      }
    }
    this.state.players[key] = prev;
  }

  recordDangerZone(pos, reason = 'Death / hazard spot', radius = 7) {
    if (!pos) return null;
    const x = Math.round(pos.x);
    const y = Math.round(pos.y);
    const z = Math.round(pos.z);

    // Merge with existing nearby danger zone within 8 blocks so we don't spam duplicates
    const existing = this.state.dangerZones.find(
      (d) => Math.hypot(d.x - x, d.z - z) <= 8
    );
    if (existing) {
      existing.count = (existing.count || 1) + 1;
      existing.lastSeen = nowIso();
      existing.radius = Math.min(12, Math.max(existing.radius || 7, radius + 1));
      existing.reason = reason;
      this.save();
      return existing;
    }

    const entry = {
      id: `danger-${x}_${z}`,
      x,
      y,
      z,
      radius,
      reason: String(reason || 'Hazard').slice(0, 120),
      count: 1,
      firstSeen: nowIso(),
      lastSeen: nowIso(),
    };
    this.state.dangerZones.push(entry);
    if (this.state.dangerZones.length > 20) this.state.dangerZones.shift();
    this.save();
    return entry;
  }

  /**
   * Returns the matching Danger Zone if `pos` is inside a recorded death pit / ravine hazard.
   */
  isNearDangerZone(pos, extraMargin = 0) {
    if (!pos || !this.state.dangerZones.length) return null;
    for (const d of this.state.dangerZones) {
      const dist = Math.hypot((pos.x ?? 0) - d.x, (pos.z ?? 0) - d.z);
      if (dist <= (d.radius || 7) + extraMargin) {
        return { ...d, distance: Number(dist.toFixed(1)) };
      }
    }
    return null;
  }

  addJournalEntry(text, category = 'survival') {
    const clean = String(text || '').trim().slice(0, 220);
    if (!clean) return;
    this.state.journal.push({
      time: shortTime(),
      category,
      text: clean,
    });
    if (this.state.journal.length > 60) this.state.journal.shift();
    this.save();
  }

  addLesson(text) {
    const clean = String(text || '').trim().slice(0, 200);
    if (!clean) return;
    if (this.state.lessons.some((l) => l.text.toLowerCase() === clean.toLowerCase())) return;
    this.state.lessons.push({
      time: shortTime(),
      text: clean,
    });
    if (this.state.lessons.length > 30) this.state.lessons.shift();
    this.save();
  }

  recordPlan(plan, worldSnapshot = null) {
    this.state.lastPlan = {
      time: shortTime(),
      model: plan.model || 'strategist',
      objective: plan.objective || 'casual',
      planTitle: plan.planTitle || '',
      reason: plan.reason || '',
    };
    this.state.stats.strategistCalls = (this.state.stats.strategistCalls || 0) + 1;
    if (plan.journalEntry) this.addJournalEntry(plan.journalEntry, 'strategy');
    if (plan.lesson) this.addLesson(plan.lesson);
    this.save(worldSnapshot);
  }

  bumpStat(key, delta = 1) {
    this.state.stats[key] = (this.state.stats[key] || 0) + delta;
  }

  /**
   * Compact JSON summary fed into Claude Sonnet / Gemini prompts so Steve actually remembers!
   */
  getContextSummary() {
    return {
      stats: this.state.stats,
      knownPlayers: Object.values(this.state.players).map((p) => ({
        name: p.username,
        lastPos: p.lastPosition || null,
        notes: (p.notes || []).slice(-3),
      })),
      dangerZonesToAvoid: this.state.dangerZones.slice(-8).map((d) => ({
        coords: `(${d.x},${d.y},${d.z})`,
        radius: d.radius,
        reason: d.reason,
        incidents: d.count,
      })),
      recentLessons: this.state.lessons.slice(-6).map((l) => l.text),
      recentJournal: this.state.journal.slice(-6).map((j) => `[${j.category}] ${j.text}`),
      lastStrategicPlan: this.state.lastPlan,
    };
  }

  /**
   * Render all Obsidian-compatible Markdown files with YAML frontmatter and [[wikilinks]]
   * so Obsidian Graph View displays Steve's entire Minecraft mind!
   */
  writeAllMarkdown(worldSnapshot = null) {
    const botLink = `[[${slug(this.state.botName)}]]`;
    const players = Object.values(this.state.players);
    const playerLinks = players.map((p) => `[[${slug(p.username)}]]`).join(' · ') || '_None spotted yet_';

    // 1. index.md (Steve's Live Second Brain Dashboard)
    const indexMd = `---
type: dashboard
bot: ${this.state.botName}
realm: ${this.state.realmName}
updated: ${nowIso()}
tags: [steve-second-brain, minecraft, dashboard]
---
# ${this.state.botName} — Live Second Brain

> Autonomous Minecraft Bedrock AI Companion memory vault. Open Graph View in Obsidian to see live connections between players, landmarks, chests, danger pits, and lessons!

## Core Memory Nodes
- [[Locations]] — Protected bases, Approved Build Zones, [[Steve-Cabin]], and Chests
- [[Players]] — Squad roster (${playerLinks})
- [[Danger-Zones]] — Recorded death pits & ravines Steve avoids (${this.state.dangerZones.length} active)
- [[Survival-Journal]] — Live survival diary (${this.state.journal.length} entries)
- [[Lessons-Learned]] — Strategic self-corrections (${this.state.lessons.length} lessons)
- [[Survival-Guide]] — Complete Minecraft Bedrock 6-stage progression & crafting playbook

## Latest Strategic Plan
${this.state.lastPlan
  ? `- **Model:** \`${this.state.lastPlan.model}\`\n- **Objective:** \`${this.state.lastPlan.objective}\` — ${this.state.lastPlan.planTitle}\n- **Reasoning:** ${this.state.lastPlan.reason}\n- **Updated:** ${this.state.lastPlan.time}`
  : '_Waiting for first Claude Sonnet Strategist cycle..._'}

## Lifetime Stats
| Metric | Count |
| :--- | ---: |
| Strategist Deep Plans | ${this.state.stats.strategistCalls || 0} |
| Blocks Placed | ${this.state.stats.blocksPlaced || 0} |
| Chest Stacks Deposited | ${this.state.stats.stacksDeposited || 0} |
| Chest Stacks Restocked | ${this.state.stats.stacksRestocked || 0} |
| Deaths (Logged to [[Danger-Zones]]) | ${this.state.stats.deaths || 0} |
`;
    fs.writeFileSync(path.join(this.dir, 'index.md'), indexMd, 'utf8');

    // 2. Players.md + individual player notes (creates rich Graph View nodes!)
    const playersRows = players.length
      ? players
          .map(
            (p) =>
              `- [[${slug(p.username)}]] — sightings: ${p.sightings}, last pos: ${
                p.lastPosition ? `(${p.lastPosition.x}, ${p.lastPosition.y}, ${p.lastPosition.z})` : 'unknown'
              }`
          )
          .join('\n')
      : '_No players logged yet._';
    fs.writeFileSync(
      path.join(this.dir, 'Players.md'),
      `---\ntype: index\ntags: [players, squad]\nupdated: ${nowIso()}\n---\n# Squad & Players\n\nBack to [[index]] · Connected to [[Locations]] and [[Survival-Journal]].\n\n${playersRows}\n`,
      'utf8'
    );
    for (const p of players) {
      const pFile = path.join(this.dir, `${slug(p.username)}.md`);
      const noteList = (p.notes || []).map((n) => `- ${n}`).join('\n') || '- Squad teammate in the Realm.';
      fs.writeFileSync(
        pFile,
        `---\ntype: player\ngamertag: ${p.username}\nfirst_seen: ${p.firstSeen}\nlast_seen: ${p.lastSeen}\ntags: [player, squad]\n---\n# ${p.username}\n\nLinked from [[Players]] and [[index]].\n\n- **Sightings:** ${p.sightings}\n- **Last Known Coords:** ${
          p.lastPosition ? `(${p.lastPosition.x}, ${p.lastPosition.y}, ${p.lastPosition.z})` : 'unknown'
        }\n\n## Notes\n${noteList}\n`,
        'utf8'
      );
    }

    // 3. Locations.md (populated from WorldRules snapshot when available)
    if (worldSnapshot) {
      const pZones = (worldSnapshot.protectedZones || [])
        .map((z) => `- **[[${slug(z.name)}]]** (PROTECTED — NEVER BREAK): X:${z.min.x}..${z.max.x}, Y:${z.min.y}..${z.max.y}, Z:${z.min.z}..${z.max.z}`)
        .join('\n') || '_None_';
      const bZones = (worldSnapshot.approvedBuildZones || [])
        .map((z) => `- **[[${slug(z.name)}]]** (Approved Build Zone): X:${z.min.x}..${z.max.x}, Y:${z.min.y}..${z.max.y}, Z:${z.min.z}..${z.max.z}`)
        .join('\n') || '_None_';
      const sChests = (worldSnapshot.storageChests || [])
        .map((c) => `- **${c.name}** (Loot Storage): \`(${c.x}, ${c.y}, ${c.z})\``)
        .join('\n') || '_None_';
      const supChests = (worldSnapshot.supplyChests || [])
        .map((c) => `- **${c.name}** (Homebase Supply): \`(${c.x}, ${c.y}, ${c.z})\``)
        .join('\n') || '_None_';
      const sb = worldSnapshot.steveBase;
      const baseText = sb
        ? `- **[[Steve-Cabin]]**: origin \`(${sb.origin?.x}, ${sb.origin?.y}, ${sb.origin?.z})\` — progress: **${sb.cursor || 0}** blocks (${sb.completed ? 'COMPLETE!' : 'in progress'})`
        : '_Not started yet_';

      fs.writeFileSync(
        path.join(this.dir, 'Locations.md'),
        `---\ntype: locations\ntags: [locations, map, chests]\nupdated: ${nowIso()}\n---\n# Known Realm Locations\n\nBack to [[index]] · See also [[Danger-Zones]] and [[Players]].\n\n## Protected Zones (Hard-Blocked)\n${pZones}\n\n## Approved Build Zones\n${bZones}\n\n## Steve's Personal Base\n${baseText}\n\n## Storage Chests (Deposit Loot)\n${sChests}\n\n## Supply Chests (Take Building Mats)\n${supChests}\n`,
        'utf8'
      );

      // Dedicated Steve-Cabin note so Graph View has a strong hub for Steve's own base!
      if (sb) {
        fs.writeFileSync(
          path.join(this.dir, 'Steve-Cabin.md'),
          `---\ntype: build\nblueprint: ${sb.blueprintId || 'steve_base'}\nstatus: ${sb.completed ? 'completed' : 'in-progress'}\nupdated: ${nowIso()}\ntags: [base, build]\n---\n# Steve's Personal Survival Base\n\nPart of [[Locations]] and [[index]].\n\n- **Origin:** \`(${sb.origin?.x}, ${sb.origin?.y}, ${sb.origin?.z})\`\n- **Blocks Placed:** ${sb.cursor || 0}\n- **Status:** ${sb.completed ? 'COMPLETE!' : 'Actively building'}\n`,
          'utf8'
        );
      }
    }

    // 4. Danger-Zones.md
    const dangerRows = this.state.dangerZones.length
      ? this.state.dangerZones
          .map(
            (d) =>
              `- **(${d.x}, ${d.y}, ${d.z})** (avoid radius ${d.radius}b, incidents: ${d.count}) — ${d.reason} _(${d.lastSeen.slice(0, 16)})_`
          )
          .join('\n')
      : '_No danger zones recorded yet — staying safe!_';
    fs.writeFileSync(
      path.join(this.dir, 'Danger-Zones.md'),
      `---\ntype: safety\ntags: [danger, navigation, avoidance]\nupdated: ${nowIso()}\n---\n# Danger Zones & Death Pits (Auto-Avoided)\n\nBack to [[index]] · Linked to [[Locations]] and [[Lessons-Learned]].\n\nSteve automatically avoids roaming or harvesting inside these coordinates:\n\n${dangerRows}\n`,
      'utf8'
    );

    // 5. Survival-Journal.md
    const journalRows = this.state.journal.length
      ? [...this.state.journal]
          .reverse()
          .map((j) => `- **${j.time}** \`[${j.category}]\` ${j.text}`)
          .join('\n')
      : '_Journal initialized — awaiting first survival milestone!_';
    fs.writeFileSync(
      path.join(this.dir, 'Survival-Journal.md'),
      `---\ntype: journal\ntags: [journal, diary, second-brain]\nupdated: ${nowIso()}\n---\n# ${this.state.botName}'s Survival Journal\n\nBack to [[index]] · Connected to [[Players]], [[Locations]], [[Lessons-Learned]], and [[Danger-Zones]].\n\n${journalRows}\n`,
      'utf8'
    );

    // 6. Lessons-Learned.md
    const lessonRows = this.state.lessons.length
      ? [...this.state.lessons]
          .reverse()
          .map((l) => `- **${l.time}** — ${l.text}`)
          .join('\n')
      : '_No strategic lessons logged yet._';
    fs.writeFileSync(
      path.join(this.dir, 'Lessons-Learned.md'),
      `---\ntype: lessons\ntags: [lessons, strategy, second-brain]\nupdated: ${nowIso()}\n---\n# Strategic Lessons Learned\n\nBack to [[index]] · Feeds into [[Survival-Journal]] and [[Danger-Zones]].\n\n${lessonRows}\n`,
      'utf8'
    );

    // 7. Survival-Guide.md (Complete Minecraft Bedrock Survival & Crafting Knowledge Hub!)
    const guideFile = path.join(this.dir, 'Survival-Guide.md');
    if (!fs.existsSync(guideFile)) {
      fs.writeFileSync(
        guideFile,
        `---
type: knowledge
edition: Bedrock Edition
tags: [survival-guide, crafting, progression, second-brain]
updated: ${nowIso()}
---
# Minecraft Bedrock Survival & Crafting Guide

Back to [[index]] · Connected to [[Steve-Cabin]], [[Locations]], and [[Lessons-Learned]].

## 6-Stage Autonomous Progression State Machine
1. **STATE 0 — BOOTSTRAP:** Wild logs (far from Homebase) -> planks -> crafting table -> sticks -> wooden pickaxe.
2. **STATE 1 — STONE & SHELTER:** Mine 20 cobblestone -> stone pickaxe, axe, sword, furnace -> 3 wool + planks for bed -> lit shelter (solid floor, door, torches, 4 corner bays).
3. **STATE 2 — IRON AGE:** Mine/smelt 24+ iron -> **Bedrock Shield** (1 iron ingot + 6 planks in offhand!), iron pickaxe, bucket, full iron armor, flint & steel.
4. **STATE 3 — DIAMOND & OBSIDIAN:** Deep mine at \`Y = -57/-58\` -> 5+ diamonds -> diamond pickaxe + enchanting table (15 bookshelves) + 10 obsidian.
5. **STATE 4 — NETHER EXPEDITION:** Build 4x5 Nether portal -> gather blaze rods & ender pearls -> craft Eyes of Ender & brewing stand.
6. **STATE 5 — STRONGHOLD & END:** Locate stronghold -> fill End Portal -> defeat Ender Dragon -> Elytra & Shulker Boxes.

## Bedrock Edition Rules
- **Combat:** No Java attack-cooldown penalty — rapid sword swings work great; keep a **Shield** in offhand!
- **Shield Recipe (Bedrock):** 1 Iron Ingot (top-middle) + 6 Wooden Planks.
- **Sustainable Farms:** Keep farmland within 4 blocks of a water source, fenced and lit with torches.
- **Safety Invariants:** Never dig straight down under feet, never break Protected Zones, keep food >= 14 before combat.
`,
        'utf8'
      );
    }

    // Keep botLink referenced cleanly without lint warnings
    void botLink;
  }
}
