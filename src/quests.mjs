/**
 * Interactive Co-Op Quests system for playing Minecraft with Steve!
 * Players can launch quests via `!quest start <id>`, `!quest random`, or MCP.
 */

export const QUESTS = {
  autofarm: {
    id: 'autofarm',
    title: 'The Brictora AutoFarm Project',
    summary: 'Build a multi-tier water-flush autofarm in the open plains and get crops flowing into chests.',
    recommendedMode: 'build',
    recommendedBlueprint: 'brictora_autofarm',
    steps: [
      'Approve empty plains build zone (!buildzone)',
      'Gather stone bricks, spruce logs, dirt, and water buckets',
      'Let Steve lay down the Tier 1 & Tier 2 autofarm frames',
      'Drop water + hoppers + chests and harvest the first flush!',
    ],
    kickoffLine: 'quest locked: Brictora AutoFarm Project!! lets get this water-flush farm pumping crops nonstop!',
  },
  full_gear: {
    id: 'full_gear',
    title: 'From Broke to Full Gear',
    summary: 'Equip Steve with every survival basic: pickaxe, axe, sword, shovel, hoe, crafting table, furnace, and chest.',
    recommendedMode: 'collect',
    steps: [
      'Gather wild wood far from Homebase (never near existing builds)',
      'Get all 5 tools: pickaxe, axe, sword, shovel, hoe',
      'Get all 3 stations: crafting table, furnace, chest',
    ],
    kickoffLine: 'quest locked: From Broke to Full Gear! check !goals to see what tools & stations im still missing!',
  },
  mob_patrol: {
    id: 'mob_patrol',
    title: 'Night Watch Mob Patrol',
    summary: 'Switch Steve to Guard Mode with his best sword and patrol the plains keeping zombies, skeletons, and creepers away!',
    recommendedMode: 'guard',
    steps: [
      'Equip best sword in hotbar',
      'Switch to Guard Mode (!mode guard)',
      'Patrol around the build site & fend off hostiles together!',
    ],
    kickoffLine: 'quest locked: Night Watch Patrol!! sword out, guard mode ON — no creeper is touching our builds tonight!',
  },
  loot_goblin: {
    id: 'loot_goblin',
    title: 'Loot Goblin Scavenger Hunt',
    summary: 'Drop 5 mystery items around the plains and race Steve in Collect Mode to scoop them all up!',
    recommendedMode: 'collect',
    steps: [
      'Switch Steve to Collect Mode (!mode collect)',
      'Toss 5 items around the open plains',
      'Watch Steve sprint around scooping up every drop!',
    ],
    kickoffLine: 'quest locked: Loot Goblin Hunt!! toss items around the plains and watch me vacuum em up lol',
  },
  plains_outpost: {
    id: 'plains_outpost',
    title: 'Build a Plains Survival Outpost',
    summary: 'Construct a cozy 5x5 survival shack or campfire hangout in the plains for the squad.',
    recommendedMode: 'build',
    recommendedBlueprint: 'survival_outpost',
    steps: [
      'Pick survival_outpost or campfire_lounge blueprint',
      'Stand where you want it and type !buildhere survival_outpost',
      'Toss Steve stone/wood and watch the outpost rise!',
    ],
    kickoffLine: 'quest locked: Plains Survival Outpost! stand where u want it inside the build zone and drop !buildhere survival_outpost!',
  },
  wild_lumber: {
    id: 'wild_lumber',
    title: 'Wilderness Lumber Expedition',
    summary: 'Venture far outside the Homebase +25-block safety buffer into untamed trees and haul back a stack of logs.',
    recommendedMode: 'scout',
    steps: [
      'Travel 25+ blocks beyond all Protected Zones',
      'Scout wild forest trees far from Homebase',
      'Haul back 64+ logs for upcoming blueprints!',
    ],
    kickoffLine: 'quest locked: Wilderness Lumber Run! heading WAY past base buffer so zero homebase trees get touched!',
  },
  animal_ranch: {
    id: 'animal_ranch',
    title: 'Plains Ranch Builder',
    summary: 'Build an animal pen in the plains and scout nearby cows, sheep, horses, or trader llamas.',
    recommendedMode: 'build',
    recommendedBlueprint: 'animal_pen',
    steps: [
      'Switch blueprint to animal_pen',
      'Build the 7x7 fenced pasture inside an Approved Build Zone',
      'Scout nearby animals (!mode scout) to populate the ranch!',
    ],
    kickoffLine: 'quest locked: Plains Ranch Builder! lets throw down an animal_pen and find some cows & sheep!',
  },
  dance_party: {
    id: 'dance_party',
    title: 'Victory Dance Party',
    summary: 'Celebrate a finished build or boss win with crouch-spam dancing, spin-jumps, and hype quips!',
    recommendedMode: 'party',
    steps: [
      'Switch Steve to Party Mode (!mode party)',
      'Build or stand by the Campfire Lounge',
      'Crouch-spam dance together for the YouTube clip!',
    ],
    kickoffLine: 'quest locked: VICTORY DANCE PARTY!! crouch spam engaged lets goooo!!',
  },
};

export function listQuests() {
  return Object.values(QUESTS).map((q) => ({
    id: q.id,
    title: q.title,
    summary: q.summary,
    recommendedMode: q.recommendedMode,
    recommendedBlueprint: q.recommendedBlueprint || null,
    steps: q.steps,
  }));
}

export function getQuest(idOrQuery) {
  if (!idOrQuery) return null;
  const q = String(idOrQuery).toLowerCase().replace(/[\s-]+/g, '_');
  if (QUESTS[q]) return QUESTS[q];
  return (
    Object.values(QUESTS).find(
      (item) => item.id.includes(q) || item.title.toLowerCase().includes(q.replace(/_/g, ' '))
    ) || null
  );
}

export function getRandomQuest(excludeId) {
  const pool = Object.values(QUESTS).filter((q) => q.id !== excludeId && q.id !== 'autofarm');
  return pool[Math.floor(Math.random() * pool.length)] || QUESTS.full_gear;
}
