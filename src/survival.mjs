/**
 * Full Minecraft Bedrock Edition Survival Knowledge Base & Live Progression Engine (v5.0).
 * Grounded in the official Minecraft.net Beginner's Guide & Bedrock Crafting Guide:
 *   Day 1: Wild wood -> Planks & Sticks -> Crafting Table -> Wooden Pickaxe -> Cobblestone (11+)
 *          -> Stone Pickaxe, Furnace (8 cobble), Tools, Coal & Torches, Food (Bread/Meat)
 *   Night 1: Bed (3 matching wool + 3 planks) or Lit Shelter (Solid Floor, Door, Torches)
 *   Iron & Combat: Shield (1 iron ingot + 6 planks in Bedrock!), Iron Pickaxe/Armor/Bucket,
 *                  Bedrock rapid melee combat (no Java attack-cooldown penalty!)
 *   Progression: Stone -> Iron -> Deep Diamonds (Y = -57) -> Enchanting / Brewing / Netherite
 *                + Sustainable Crops (within 4 blocks of water) & Livestock!
 */

export const MINECRAFT_BEDROCK_SURVIVAL_GUIDE = `MINECRAFT BEDROCK SURVIVAL PLAYBOOK (FOLLOW THIS PROGRESSION!):
1. DAY 1 BASICS: Gather wild wood logs FAR from Protected Bases (3-5+ logs) -> craft Planks (1 log = 4 planks) -> Crafting Table (4 planks) & Sticks (2 planks = 4 sticks) -> Wooden Pickaxe -> mine 11+ Cobblestone -> upgrade immediately to Stone Pickaxe (3 cobble + 2 sticks), Furnace (8 cobble), Stone Sword/Axe/Shovel -> mine Coal for Torches (1 coal + 1 stick = 4 torches) & secure Food (bread from 3 wheat, or cooked meat).
2. NIGHT 1 & SHELTER: Craft a Bed (3 matching wool + 3 planks) to skip night OR build a lit shelter with a solid floor, doorway/door, and torches so hostile mobs cannot spawn inside. Place chests (8 planks), furnaces (8 cobble), and crafting tables in dedicated interior corners.
3. IRON & BEDROCK COMBAT: Smelt Iron Ingots -> prioritize a SHIELD (Bedrock recipe: 1 iron ingot + 6 planks -> equip in offhand!), Iron Armor (helmet 5, chestplate 8, leggings 7, boots 4), Iron Pickaxe, and Bucket (3 iron). In Bedrock Edition, rapid melee swings have NO Java attack-cooldown penalty — keep sword in hand and shield in offhand!
4. RESOURCE LADDER & SUSTAINABILITY: Stone -> Iron -> Diamonds (deep mining around Y = -57) -> Enchanting Table (1 book + 2 diamonds + 4 obsidian) / Bookshelves / Brewing Stand / Netherite Smithing. Build sustainable farms with crops within 4 blocks of a water source.
5. ESSENTIAL RECIPES QUICK REF:
   - 2x2 Inventory Grid (craft anywhere!): planks (1 log), crafting_table (4 planks), stick (2 planks), torch (1 coal/charcoal + 1 stick).
   - 3x3 Crafting Table: chest (8 planks), furnace (8 cobble), bed (3 wool + 3 planks), wooden_door (6 planks), shield (1 iron + 6 planks), bucket (3 iron), bread (3 wheat), pickaxe (3 mat + 2 sticks), axe (3 mat + 2 sticks), shovel (1 mat + 2 sticks), sword (2 mat + 1 stick), armor (helmet 5 / chestplate 8 / leggings 7 / boots 4), bow (3 sticks + 3 string), shears (2 iron), flint_and_steel (1 iron + 1 flint), anvil (3 iron blocks + 4 iron), smithing_table (2 iron + 4 planks), blast_furnace (5 iron + 1 furnace + 3 smooth stone), smoker (4 logs + 1 furnace).`;

export const CRAFTING_RECIPES_REFERENCE = {
  planks: '1 wood log -> 4 wooden planks (2x2 inventory)',
  crafting_table: '4 wooden planks -> 1 crafting table (2x2 inventory)',
  stick: '2 wooden planks -> 4 sticks (2x2 inventory)',
  torch: '1 coal/charcoal + 1 stick -> 4 torches (2x2 inventory)',
  chest: '8 wooden planks -> 1 chest (3x3 crafting table)',
  furnace: '8 cobblestone -> 1 furnace (3x3 crafting table)',
  bed: '3 matching wool + 3 wooden planks -> 1 bed (3x3 crafting table)',
  door: '6 wooden planks -> 3 doors (3x3 crafting table)',
  shield: '1 iron ingot + 6 wooden planks -> 1 shield (Bedrock 3x3)',
  bread: '3 wheat -> 1 bread (3x3 crafting table)',
  pickaxe: '3 material + 2 sticks (wooden/stone/iron/diamond)',
  axe: '3 material + 2 sticks (wooden/stone/iron/diamond)',
  shovel: '1 material + 2 sticks (wooden/stone/iron/diamond)',
  sword: '2 material + 1 stick (wooden/stone/iron/diamond)',
  bucket: '3 iron ingots -> 1 bucket',
  armor: 'helmet(5), chestplate(8), leggings(7), boots(4)',
  enchanting_table: '1 book + 2 diamonds + 4 obsidian',
  smithing_table: '2 iron ingots + 4 wooden planks',
  anvil: '3 iron blocks + 4 iron ingots',
};

function countMatching(items, regex) {
  let total = 0;
  for (const item of items) {
    if (regex.test(item.name)) total += item.count || 0;
  }
  return total;
}

function hasAny(items, regex) {
  return items.some((i) => regex.test(i.name));
}

export function assessSurvivalProgress(inventory, armorSlots = [], offhandSlot = null) {
  const allItems = [...(inventory?.hotbar || []), ...(inventory?.backpack || [])];
  const equippedArmor = (armorSlots || []).filter(Boolean);
  const allGear = [...allItems, ...equippedArmor, ...(offhandSlot ? [offhandSlot] : [])];

  const logs = countMatching(allItems, /_(log|wood|stem)$|:log2?$/);
  const planks = countMatching(allItems, /_planks$|:planks$/);
  const sticks = countMatching(allItems, /:stick$/);
  const cobble = countMatching(allItems, /:(cobblestone|cobbled_deepslate|blackstone)$/);
  const coal = countMatching(allItems, /:(coal|charcoal)$/);
  const ironIngots = countMatching(allItems, /:iron_ingot$/);
  const diamonds = countMatching(allItems, /:diamond$/);
  const wool = countMatching(allItems, /wool$/);
  const wheat = countMatching(allItems, /:wheat$/);
  const torches = countMatching(allItems, /:(torch|lantern)$/);
  const seeds = countMatching(allItems, /seeds$/);

  const has = {
    crafting_table: hasAny(allItems, /:crafting_table$/),
    furnace: hasAny(allItems, /:(furnace|blast_furnace|smoker)$/),
    chest: hasAny(allItems, /:(chest|barrel)$/),
    bed: hasAny(allItems, /bed$/),
    door: hasAny(allItems, /door$/),
    shield: hasAny(allGear, /:shield$/),
    bucket: hasAny(allItems, /bucket$/),
    pickaxe: hasAny(allItems, /_pickaxe$/),
    stoneOrBetterPickaxe: hasAny(allItems, /:(stone|iron|diamond|netherite)_pickaxe$/),
    axe: hasAny(allItems, /_axe$/),
    sword: hasAny(allItems, /_sword$/),
    shovel: hasAny(allItems, /_shovel$/),
    hoe: hasAny(allItems, /_hoe$/),
    anyArmor: hasAny(allGear, /_(helmet|chestplate|leggings|boots)$/),
  };

  const missingTools = ['pickaxe', 'axe', 'sword', 'shovel', 'hoe'].filter((t) => !has[t]);
  const missingStations = ['crafting_table', 'furnace', 'chest', 'bed'].filter((s) => !has[s]);

  // Compute exact items Steve CAN craft right now from his current inventory!
  const craftableNow = [];
  if (logs >= 1) craftableNow.push('planks');
  if (planks >= 4 && !has.crafting_table) craftableNow.push('crafting_table');
  if (planks >= 2 && sticks < 8) craftableNow.push('stick');
  if (coal >= 1 && sticks >= 1 && torches < 16) craftableNow.push('torch');
  if (planks >= 8 && !has.chest) craftableNow.push('chest');
  if (cobble >= 8 && !has.furnace) craftableNow.push('furnace');
  if (wool >= 3 && planks >= 3 && !has.bed) craftableNow.push('bed');
  if (planks >= 6 && !has.door) craftableNow.push('door');
  if (ironIngots >= 1 && planks >= 6 && !has.shield) craftableNow.push('shield');
  if (wheat >= 3) craftableNow.push('bread');
  if (cobble >= 3 && sticks >= 2 && !has.stoneOrBetterPickaxe) craftableNow.push('stone_pickaxe');
  if (cobble >= 2 && sticks >= 1 && !has.sword) craftableNow.push('stone_sword');
  if (cobble >= 1 && sticks >= 2 && !has.shovel) craftableNow.push('stone_shovel');
  if (ironIngots >= 3 && sticks >= 2) craftableNow.push('iron_pickaxe');
  if (ironIngots >= 3 && !has.bucket) craftableNow.push('bucket');
  if (ironIngots >= 5 && !has.anyArmor) craftableNow.push('iron_helmet');
  if (planks >= 3 && sticks >= 2 && !has.pickaxe) craftableNow.push('wooden_pickaxe');

  let stage = 'ready_to_build';
  let nextGoal = 'well geared! ready to expand furnished bases, farm, or mine deeper (Y=-57 for diamonds)';
  let suggestedCraft = craftableNow[0] || null;

  if (logs === 0 && planks < 8 && missingTools.length >= 4) {
    stage = 'day1_need_wild_wood';
    nextGoal = 'Day 1: gather wild logs FAR from Homebase to craft planks, sticks & crafting table';
  } else if (logs > 0 && planks < 8) {
    stage = 'day1_craft_planks';
    nextGoal = 'Day 1: craft wooden planks from logs (2x2 grid)';
    suggestedCraft = 'planks';
  } else if (!has.crafting_table && planks >= 4) {
    stage = 'day1_craft_table';
    nextGoal = 'Day 1: craft a crafting table (4 planks)';
    suggestedCraft = 'crafting_table';
  } else if (sticks < 4 && planks >= 2) {
    stage = 'day1_craft_sticks';
    nextGoal = 'Day 1: craft sticks for tools & torches';
    suggestedCraft = 'stick';
  } else if (!has.pickaxe && planks >= 3 && sticks >= 2) {
    stage = 'day1_wooden_pickaxe';
    nextGoal = 'Day 1: craft a wooden pickaxe to mine cobblestone';
    suggestedCraft = 'wooden_pickaxe';
  } else if (!has.stoneOrBetterPickaxe && cobble >= 3 && sticks >= 2) {
    stage = 'day1_stone_upgrade';
    nextGoal = 'Upgrade to a stone pickaxe (3 cobble + 2 sticks)';
    suggestedCraft = 'stone_pickaxe';
  } else if (!has.furnace && cobble >= 8) {
    stage = 'day1_craft_furnace';
    nextGoal = 'Craft a furnace (8 cobblestone) to smelt iron & cook food';
    suggestedCraft = 'furnace';
  } else if (!has.shield && ironIngots >= 1 && planks >= 6) {
    stage = 'iron_craft_shield';
    nextGoal = 'Craft a Bedrock shield (1 iron ingot + 6 planks) & equip in offhand!';
    suggestedCraft = 'shield';
  } else if (torches < 4 && coal >= 1 && sticks >= 1) {
    stage = 'night1_torches';
    nextGoal = 'Craft torches (coal + stick) to light up base & stop mob spawns';
    suggestedCraft = 'torch';
  } else if (!has.chest && planks >= 8) {
    stage = 'base_craft_chest';
    nextGoal = 'Craft a storage chest (8 planks) for base corner';
    suggestedCraft = 'chest';
  } else if (missingTools.length > 0) {
    stage = 'complete_tool_kit';
    nextGoal = `complete tool kit (missing: ${missingTools.join(', ')})`;
  }

  return {
    stage,
    nextGoal,
    suggestedCraft,
    craftableNow,
    counts: { logs, planks, sticks, cobble, coal, ironIngots, diamonds, wool, wheat, torches, seeds },
    has,
    missingTools,
    missingStations,
  };
}
