/**
 * Survival progression tracker for the Bedrock AI Companion.
 * Inspects real live inventory and computes Steve's exact next Minecraft basics goal:
 *   wild wood (far from base!) -> planks & sticks -> crafting table ->
 *   wooden/stone tools (pickaxe, axe, sword, shovel, hoe) -> furnace & chest -> blueprints!
 */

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

export function assessSurvivalProgress(inventory) {
  const allItems = [...(inventory?.hotbar || []), ...(inventory?.backpack || [])];

  const logs = countMatching(allItems, /_(log|wood|stem)$/);
  const planks = countMatching(allItems, /_planks$/);
  const sticks = countMatching(allItems, /:stick$/);
  const cobble = countMatching(allItems, /:(cobblestone|cobbled_deepslate|blackstone)$/);
  const seeds = countMatching(allItems, /seeds$/);

  const has = {
    crafting_table: hasAny(allItems, /:crafting_table$/),
    furnace: hasAny(allItems, /:furnace$/),
    chest: hasAny(allItems, /:chest$/),
    pickaxe: hasAny(allItems, /_pickaxe$/),
    axe: hasAny(allItems, /_axe$/),
    sword: hasAny(allItems, /_sword$/),
    shovel: hasAny(allItems, /_shovel$/),
    hoe: hasAny(allItems, /_hoe$/),
  };

  const missingTools = ['pickaxe', 'axe', 'sword', 'shovel', 'hoe'].filter((t) => !has[t]);
  const missingStations = ['crafting_table', 'furnace', 'chest'].filter((s) => !has[s]);

  let stage = 'ready_to_build';
  let nextGoal = 'geared up! ready to gather blueprint materials & build in approved plains';
  let suggestedCraft = null;

  if (logs === 0 && planks < 8 && missingTools.length >= 4) {
    stage = 'need_wild_wood';
    nextGoal = 'get wood from wild trees FAR from Homebase (never near existing builds) to make planks + crafting table';
  } else if (logs > 0 && planks < 8) {
    stage = 'craft_planks';
    nextGoal = 'turn wild logs into planks';
    suggestedCraft = 'planks';
  } else if (!has.crafting_table && planks >= 4) {
    stage = 'craft_table';
    nextGoal = 'craft a crafting table';
    suggestedCraft = 'crafting_table';
  } else if (sticks < 4 && planks >= 2) {
    stage = 'craft_sticks';
    nextGoal = 'craft sticks for tools';
    suggestedCraft = 'stick';
  } else if (missingTools.length > 0) {
    stage = 'craft_tools';
    nextGoal = `craft starter tools: ${missingTools.join(', ')}`;
    suggestedCraft = `wooden_${missingTools[0]}`;
  } else if (!has.furnace && cobble < 8) {
    stage = 'need_cobble';
    nextGoal = 'mine 8+ cobblestone far from base to craft a furnace & stone tools';
  } else if (!has.furnace && cobble >= 8) {
    stage = 'craft_furnace';
    nextGoal = 'craft a furnace from cobblestone';
    suggestedCraft = 'furnace';
  } else if (!has.chest && planks >= 8) {
    stage = 'craft_chest';
    nextGoal = 'craft a chest to store loot and farm supplies';
    suggestedCraft = 'chest';
  }

  return {
    stage,
    nextGoal,
    suggestedCraft,
    counts: { logs, planks, sticks, cobble, seeds },
    has,
    missingTools,
    missingStations,
  };
}
