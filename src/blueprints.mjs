/**
 * Curated buildable blueprint catalog for Bedrock AI Companion (v3.0).
 * Includes Brictora-inspired builds (https://brictora.build/build/autofarm)
 * plus practical survival structures safely placed inside Approved Build Zones.
 */

export const BLUEPRINTS = {
  brictora_autofarm: {
    id: 'brictora_autofarm',
    name: 'Brictora-Style AutoFarm (Tier 1 Water Flush)',
    category: 'farming',
    inspirationUrl: 'https://brictora.build/build/autofarm',
    vibe: '9x5 water-flush autofarm channel with spruce corner pillars and an open eastern flush outlet',
    dimensions: { width: 9, depth: 5, height: 2 },
    materialsNeeded: {
      stone_bricks: 24,
      spruce_log: 8,
      dirt: 24,
      chest: 2,
      hopper: 2,
      water_bucket: 2,
      wheat_seeds: 20,
    },
    blocks: [
      { dx: 0, dy: 0, dz: 0, tag: 'wall' }, { dx: 1, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' },
      { dx: 3, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'wall' }, { dx: 5, dy: 0, dz: 0, tag: 'wall' },
      { dx: 6, dy: 0, dz: 0, tag: 'wall' }, { dx: 7, dy: 0, dz: 0, tag: 'wall' }, { dx: 8, dy: 0, dz: 0, tag: 'wall' },
      { dx: 0, dy: 0, dz: 1, tag: 'wall' }, { dx: 0, dy: 0, dz: 2, tag: 'wall' }, { dx: 0, dy: 0, dz: 3, tag: 'wall' },
      { dx: 0, dy: 0, dz: 4, tag: 'wall' }, { dx: 1, dy: 0, dz: 4, tag: 'wall' }, { dx: 2, dy: 0, dz: 4, tag: 'wall' },
      { dx: 3, dy: 0, dz: 4, tag: 'wall' }, { dx: 4, dy: 0, dz: 4, tag: 'wall' }, { dx: 5, dy: 0, dz: 4, tag: 'wall' },
      { dx: 6, dy: 0, dz: 4, tag: 'wall' }, { dx: 7, dy: 0, dz: 4, tag: 'wall' }, { dx: 8, dy: 0, dz: 4, tag: 'wall' },
      { dx: 8, dy: 0, dz: 1, tag: 'wall' }, { dx: 8, dy: 0, dz: 3, tag: 'wall' },
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 8, dy: 1, dz: 0, tag: 'trim' },
      { dx: 0, dy: 1, dz: 4, tag: 'trim' }, { dx: 8, dy: 1, dz: 4, tag: 'trim' },
    ],
  },

  brictora_autofarm_tier2: {
    id: 'brictora_autofarm_tier2',
    name: 'Brictora AutoFarm — Upper Waterfall Terrace (Tier 2)',
    category: 'farming',
    inspirationUrl: 'https://brictora.build/build/autofarm',
    vibe: 'elevated second-tier crop terrace that cascades water straight down into Tier 1',
    dimensions: { width: 7, depth: 5, height: 3 },
    materialsNeeded: { dirt: 21, stone_bricks: 20, spruce_log: 8, water_bucket: 2 },
    blocks: [
      // Raised earthen bed foundation (layer 0)
      { dx: 0, dy: 0, dz: 0, tag: 'wall' }, { dx: 1, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' },
      { dx: 3, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'wall' }, { dx: 5, dy: 0, dz: 0, tag: 'wall' }, { dx: 6, dy: 0, dz: 0, tag: 'wall' },
      { dx: 0, dy: 0, dz: 4, tag: 'wall' }, { dx: 1, dy: 0, dz: 4, tag: 'wall' }, { dx: 2, dy: 0, dz: 4, tag: 'wall' },
      { dx: 3, dy: 0, dz: 4, tag: 'wall' }, { dx: 4, dy: 0, dz: 4, tag: 'wall' }, { dx: 5, dy: 0, dz: 4, tag: 'wall' }, { dx: 6, dy: 0, dz: 4, tag: 'wall' },
      { dx: 0, dy: 0, dz: 1, tag: 'wall' }, { dx: 0, dy: 0, dz: 2, tag: 'wall' }, { dx: 0, dy: 0, dz: 3, tag: 'wall' },
      // Second layer water-retaining walls
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 1, dy: 1, dz: 0, tag: 'wall' }, { dx: 2, dy: 1, dz: 0, tag: 'wall' },
      { dx: 3, dy: 1, dz: 0, tag: 'wall' }, { dx: 4, dy: 1, dz: 0, tag: 'wall' }, { dx: 5, dy: 1, dz: 0, tag: 'wall' }, { dx: 6, dy: 1, dz: 0, tag: 'trim' },
      { dx: 0, dy: 1, dz: 4, tag: 'trim' }, { dx: 1, dy: 1, dz: 4, tag: 'wall' }, { dx: 2, dy: 1, dz: 4, tag: 'wall' },
      { dx: 3, dy: 1, dz: 4, tag: 'wall' }, { dx: 4, dy: 1, dz: 4, tag: 'wall' }, { dx: 5, dy: 1, dz: 4, tag: 'wall' }, { dx: 6, dy: 1, dz: 4, tag: 'trim' },
      { dx: 0, dy: 1, dz: 1, tag: 'wall' }, { dx: 0, dy: 1, dz: 2, tag: 'wall' }, { dx: 0, dy: 1, dz: 3, tag: 'wall' },
    ],
  },

  sugarcane_autofarm: {
    id: 'sugarcane_autofarm',
    name: 'Auto Sugar Cane Farm Shell',
    category: 'redstone',
    inspirationUrl: 'https://brictora.build/build/autofarm',
    vibe: 'compact observer + piston + hopper auto sugar cane farm housing',
    dimensions: { width: 5, depth: 3, height: 3 },
    materialsNeeded: { cobblestone: 18, glass: 10, piston: 3, observer: 3, redstone: 3, hopper: 3, chest: 1 },
    blocks: [
      { dx: 0, dy: 0, dz: 0, tag: 'wall' }, { dx: 1, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' }, { dx: 3, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'wall' },
      { dx: 0, dy: 0, dz: 1, tag: 'wall' }, { dx: 4, dy: 0, dz: 1, tag: 'wall' },
      { dx: 0, dy: 1, dz: 0, tag: 'wall' }, { dx: 4, dy: 1, dz: 0, tag: 'wall' },
      { dx: 0, dy: 2, dz: 0, tag: 'trim' }, { dx: 1, dy: 2, dz: 0, tag: 'wall' }, { dx: 2, dy: 2, dz: 0, tag: 'wall' }, { dx: 3, dy: 2, dz: 0, tag: 'wall' }, { dx: 4, dy: 2, dz: 0, tag: 'trim' },
    ],
  },

  survival_outpost: {
    id: 'survival_outpost',
    name: 'Plains Survival Outpost',
    category: 'base',
    inspirationUrl: 'https://brictora.build',
    vibe: 'cozy 5x5 cobble + spruce survival shack with doorway for crafting table, furnace, and double chest',
    dimensions: { width: 5, depth: 5, height: 3 },
    materialsNeeded: { cobblestone: 16, spruce_log: 12, planks: 24, crafting_table: 1, furnace: 1, chest: 2 },
    blocks: [
      { dx: 0, dy: 0, dz: 0, tag: 'trim' }, { dx: 1, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' }, { dx: 3, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'trim' },
      { dx: 0, dy: 0, dz: 1, tag: 'wall' }, { dx: 0, dy: 0, dz: 2, tag: 'wall' }, { dx: 0, dy: 0, dz: 3, tag: 'wall' },
      { dx: 4, dy: 0, dz: 1, tag: 'wall' }, { dx: 4, dy: 0, dz: 2, tag: 'wall' }, { dx: 4, dy: 0, dz: 3, tag: 'wall' },
      { dx: 0, dy: 0, dz: 4, tag: 'trim' }, { dx: 1, dy: 0, dz: 4, tag: 'wall' }, { dx: 3, dy: 0, dz: 4, tag: 'wall' }, { dx: 4, dy: 0, dz: 4, tag: 'trim' },
      // Layer 1 walls
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 1, dy: 1, dz: 0, tag: 'wood' }, { dx: 2, dy: 1, dz: 0, tag: 'wood' }, { dx: 3, dy: 1, dz: 0, tag: 'wood' }, { dx: 4, dy: 1, dz: 0, tag: 'trim' },
      { dx: 0, dy: 1, dz: 1, tag: 'wood' }, { dx: 0, dy: 1, dz: 3, tag: 'wood' },
      { dx: 4, dy: 1, dz: 1, tag: 'wood' }, { dx: 4, dy: 1, dz: 3, tag: 'wood' },
      { dx: 0, dy: 1, dz: 4, tag: 'trim' }, { dx: 1, dy: 1, dz: 4, tag: 'wood' }, { dx: 3, dy: 1, dz: 4, tag: 'wood' }, { dx: 4, dy: 1, dz: 4, tag: 'trim' },
    ],
  },

  watch_post: {
    id: 'watch_post',
    name: 'Plains Lookout Watchpost',
    category: 'defense',
    inspirationUrl: 'https://brictora.build',
    vibe: '3x3 stone & spruce guard tower with elevated lookout posts to spot creepers at night',
    dimensions: { width: 3, depth: 3, height: 4 },
    materialsNeeded: { cobblestone: 12, spruce_log: 12, torch: 4 },
    blocks: [
      { dx: 0, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' },
      { dx: 0, dy: 0, dz: 2, tag: 'wall' }, { dx: 2, dy: 0, dz: 2, tag: 'wall' },
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 2, dy: 1, dz: 0, tag: 'trim' },
      { dx: 0, dy: 1, dz: 2, tag: 'trim' }, { dx: 2, dy: 1, dz: 2, tag: 'trim' },
      { dx: 0, dy: 2, dz: 0, tag: 'trim' }, { dx: 1, dy: 2, dz: 0, tag: 'wall' }, { dx: 2, dy: 2, dz: 0, tag: 'trim' },
      { dx: 0, dy: 2, dz: 2, tag: 'trim' }, { dx: 1, dy: 2, dz: 2, tag: 'wall' }, { dx: 2, dy: 2, dz: 2, tag: 'trim' },
      { dx: 0, dy: 2, dz: 1, tag: 'wall' }, { dx: 2, dy: 2, dz: 1, tag: 'wall' },
    ],
  },

  campfire_lounge: {
    id: 'campfire_lounge',
    name: 'Squad Campfire Hangout',
    category: 'social',
    inspirationUrl: 'https://brictora.build',
    vibe: 'chill 5x5 open-air seating ring with spruce log benches around a center campfire spot',
    dimensions: { width: 5, depth: 5, height: 2 },
    materialsNeeded: { spruce_log: 16, cobblestone: 8, campfire: 1, torch: 4 },
    blocks: [
      // Four log seating benches around center (2, 0, 2)
      { dx: 1, dy: 0, dz: 0, tag: 'trim' }, { dx: 2, dy: 0, dz: 0, tag: 'trim' }, { dx: 3, dy: 0, dz: 0, tag: 'trim' },
      { dx: 1, dy: 0, dz: 4, tag: 'trim' }, { dx: 2, dy: 0, dz: 4, tag: 'trim' }, { dx: 3, dy: 0, dz: 4, tag: 'trim' },
      { dx: 0, dy: 0, dz: 1, tag: 'trim' }, { dx: 0, dy: 0, dz: 2, tag: 'trim' }, { dx: 0, dy: 0, dz: 3, tag: 'trim' },
      { dx: 4, dy: 0, dz: 1, tag: 'trim' }, { dx: 4, dy: 0, dz: 2, tag: 'trim' }, { dx: 4, dy: 0, dz: 3, tag: 'trim' },
      // Corner stone lantern pedestals
      { dx: 0, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'wall' },
      { dx: 0, dy: 0, dz: 4, tag: 'wall' }, { dx: 4, dy: 0, dz: 4, tag: 'wall' },
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 4, dy: 1, dz: 0, tag: 'trim' },
      { dx: 0, dy: 1, dz: 4, tag: 'trim' }, { dx: 4, dy: 1, dz: 4, tag: 'trim' },
    ],
  },

  mini_storage_barn: {
    id: 'mini_storage_barn',
    name: 'Mini Storage Barn',
    category: 'storage',
    inspirationUrl: 'https://brictora.build',
    vibe: '7x5 cobble + spruce warehouse shell ready for double chests, barrels, and farm loot',
    dimensions: { width: 7, depth: 5, height: 3 },
    materialsNeeded: { stone_bricks: 24, spruce_log: 16, chest: 6 },
    blocks: [
      { dx: 0, dy: 0, dz: 0, tag: 'trim' }, { dx: 1, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' }, { dx: 3, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'wall' }, { dx: 5, dy: 0, dz: 0, tag: 'wall' }, { dx: 6, dy: 0, dz: 0, tag: 'trim' },
      { dx: 0, dy: 0, dz: 4, tag: 'trim' }, { dx: 1, dy: 0, dz: 4, tag: 'wall' }, { dx: 2, dy: 0, dz: 4, tag: 'wall' }, { dx: 4, dy: 0, dz: 4, tag: 'wall' }, { dx: 5, dy: 0, dz: 4, tag: 'wall' }, { dx: 6, dy: 0, dz: 4, tag: 'trim' },
      { dx: 0, dy: 0, dz: 1, tag: 'wall' }, { dx: 0, dy: 0, dz: 2, tag: 'wall' }, { dx: 0, dy: 0, dz: 3, tag: 'wall' },
      { dx: 6, dy: 0, dz: 1, tag: 'wall' }, { dx: 6, dy: 0, dz: 2, tag: 'wall' }, { dx: 6, dy: 0, dz: 3, tag: 'wall' },
      // Second layer corner columns & back wall
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 6, dy: 1, dz: 0, tag: 'trim' },
      { dx: 0, dy: 1, dz: 4, tag: 'trim' }, { dx: 6, dy: 1, dz: 4, tag: 'trim' },
      { dx: 1, dy: 1, dz: 0, tag: 'wall' }, { dx: 2, dy: 1, dz: 0, tag: 'wall' }, { dx: 3, dy: 1, dz: 0, tag: 'wall' }, { dx: 4, dy: 1, dz: 0, tag: 'wall' }, { dx: 5, dy: 1, dz: 0, tag: 'wall' },
    ],
  },

  animal_pen: {
    id: 'animal_pen',
    name: 'Plains Animal Ranch Pen',
    category: 'farming',
    inspirationUrl: 'https://brictora.build',
    vibe: '7x7 fenced pasture enclosure with corner posts and an entrance gap for cows, sheep, or llamas',
    dimensions: { width: 7, depth: 7, height: 2 },
    materialsNeeded: { spruce_log: 24, fence_gate: 1 },
    blocks: [
      { dx: 0, dy: 0, dz: 0, tag: 'trim' }, { dx: 1, dy: 0, dz: 0, tag: 'wood' }, { dx: 2, dy: 0, dz: 0, tag: 'wood' }, { dx: 3, dy: 0, dz: 0, tag: 'wood' }, { dx: 4, dy: 0, dz: 0, tag: 'wood' }, { dx: 5, dy: 0, dz: 0, tag: 'wood' }, { dx: 6, dy: 0, dz: 0, tag: 'trim' },
      { dx: 0, dy: 0, dz: 6, tag: 'trim' }, { dx: 1, dy: 0, dz: 6, tag: 'wood' }, { dx: 2, dy: 0, dz: 6, tag: 'wood' }, { dx: 4, dy: 0, dz: 6, tag: 'wood' }, { dx: 5, dy: 0, dz: 6, tag: 'wood' }, { dx: 6, dy: 0, dz: 6, tag: 'trim' },
      { dx: 0, dy: 0, dz: 1, tag: 'wood' }, { dx: 0, dy: 0, dz: 2, tag: 'wood' }, { dx: 0, dy: 0, dz: 3, tag: 'wood' }, { dx: 0, dy: 0, dz: 4, tag: 'wood' }, { dx: 0, dy: 0, dz: 5, tag: 'wood' },
      { dx: 6, dy: 0, dz: 1, tag: 'wood' }, { dx: 6, dy: 0, dz: 2, tag: 'wood' }, { dx: 6, dy: 0, dz: 3, tag: 'wood' }, { dx: 6, dy: 0, dz: 4, tag: 'wood' }, { dx: 6, dy: 0, dz: 5, tag: 'wood' },
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 6, dy: 1, dz: 0, tag: 'trim' }, { dx: 0, dy: 1, dz: 6, tag: 'trim' }, { dx: 6, dy: 1, dz: 6, tag: 'trim' },
    ],
  },

  bridge_span: {
    id: 'bridge_span',
    name: 'Cobble & Spruce Bridge Span',
    category: 'utility',
    inspirationUrl: 'https://brictora.build',
    vibe: '9x3 stone bridge deck with spruce side railings for crossing streams or valleys',
    dimensions: { width: 9, depth: 3, height: 2 },
    materialsNeeded: { stone_bricks: 27, spruce_log: 10 },
    blocks: [
      { dx: 0, dy: 0, dz: 0, tag: 'wall' }, { dx: 1, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' }, { dx: 3, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'wall' }, { dx: 5, dy: 0, dz: 0, tag: 'wall' }, { dx: 6, dy: 0, dz: 0, tag: 'wall' }, { dx: 7, dy: 0, dz: 0, tag: 'wall' }, { dx: 8, dy: 0, dz: 0, tag: 'wall' },
      { dx: 0, dy: 0, dz: 1, tag: 'wall' }, { dx: 1, dy: 0, dz: 1, tag: 'wall' }, { dx: 2, dy: 0, dz: 1, tag: 'wall' }, { dx: 3, dy: 0, dz: 1, tag: 'wall' }, { dx: 4, dy: 0, dz: 1, tag: 'wall' }, { dx: 5, dy: 0, dz: 1, tag: 'wall' }, { dx: 6, dy: 0, dz: 1, tag: 'wall' }, { dx: 7, dy: 0, dz: 1, tag: 'wall' }, { dx: 8, dy: 0, dz: 1, tag: 'wall' },
      { dx: 0, dy: 0, dz: 2, tag: 'wall' }, { dx: 1, dy: 0, dz: 2, tag: 'wall' }, { dx: 2, dy: 0, dz: 2, tag: 'wall' }, { dx: 3, dy: 0, dz: 2, tag: 'wall' }, { dx: 4, dy: 0, dz: 2, tag: 'wall' }, { dx: 5, dy: 0, dz: 2, tag: 'wall' }, { dx: 6, dy: 0, dz: 2, tag: 'wall' }, { dx: 7, dy: 0, dz: 2, tag: 'wall' }, { dx: 8, dy: 0, dz: 2, tag: 'wall' },
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 4, dy: 1, dz: 0, tag: 'trim' }, { dx: 8, dy: 1, dz: 0, tag: 'trim' },
      { dx: 0, dy: 1, dz: 2, tag: 'trim' }, { dx: 4, dy: 1, dz: 2, tag: 'trim' }, { dx: 8, dy: 1, dz: 2, tag: 'trim' },
    ],
  },

  beacon_monument: {
    id: 'beacon_monument',
    name: 'Squad Trophy Monument',
    category: 'landmark',
    inspirationUrl: 'https://brictora.build',
    vibe: '5x5 stepped stone & spruce pyramid pedestal to mark your plains district',
    dimensions: { width: 5, depth: 5, height: 3 },
    materialsNeeded: { stone_bricks: 25, spruce_log: 10 },
    blocks: [
      // Base 5x5 perimeter + cross
      { dx: 0, dy: 0, dz: 0, tag: 'wall' }, { dx: 1, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' }, { dx: 3, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'wall' },
      { dx: 0, dy: 0, dz: 4, tag: 'wall' }, { dx: 1, dy: 0, dz: 4, tag: 'wall' }, { dx: 2, dy: 0, dz: 4, tag: 'wall' }, { dx: 3, dy: 0, dz: 4, tag: 'wall' }, { dx: 4, dy: 0, dz: 4, tag: 'wall' },
      { dx: 0, dy: 0, dz: 1, tag: 'wall' }, { dx: 0, dy: 0, dz: 2, tag: 'wall' }, { dx: 0, dy: 0, dz: 3, tag: 'wall' },
      { dx: 4, dy: 0, dz: 1, tag: 'wall' }, { dx: 4, dy: 0, dz: 2, tag: 'wall' }, { dx: 4, dy: 0, dz: 3, tag: 'wall' },
      { dx: 1, dy: 0, dz: 1, tag: 'wall' }, { dx: 2, dy: 0, dz: 1, tag: 'wall' }, { dx: 3, dy: 0, dz: 1, tag: 'wall' },
      { dx: 1, dy: 0, dz: 2, tag: 'wall' }, { dx: 2, dy: 0, dz: 2, tag: 'wall' }, { dx: 3, dy: 0, dz: 2, tag: 'wall' },
      { dx: 1, dy: 0, dz: 3, tag: 'wall' }, { dx: 2, dy: 0, dz: 3, tag: 'wall' }, { dx: 3, dy: 0, dz: 3, tag: 'wall' },
      // Tier 2 (3x3)
      { dx: 1, dy: 1, dz: 1, tag: 'trim' }, { dx: 2, dy: 1, dz: 1, tag: 'trim' }, { dx: 3, dy: 1, dz: 1, tag: 'trim' },
      { dx: 1, dy: 1, dz: 2, tag: 'trim' }, { dx: 2, dy: 1, dz: 2, tag: 'trim' }, { dx: 3, dy: 1, dz: 2, tag: 'trim' },
      { dx: 1, dy: 1, dz: 3, tag: 'trim' }, { dx: 2, dy: 1, dz: 3, tag: 'trim' }, { dx: 3, dy: 1, dz: 3, tag: 'trim' },
      // Peak block
      { dx: 2, dy: 2, dz: 2, tag: 'trim' },
    ],
  },

  steve_base: {
    id: 'steve_base',
    name: "Steve's Personal Survival Base",
    category: 'base',
    inspirationUrl: 'https://brictora.build',
    vibe: 'cozy 7x7 survival cabin with corner timber pillars, front doorway, side/back windows, and roof trim for Steve to call home',
    dimensions: { width: 7, depth: 7, height: 4 },
    materialsNeeded: { cobblestone: 48, spruce_planks: 36, spruce_log: 16, torch: 4, chest: 2, crafting_table: 1, furnace: 1 },
    blocks: [
      // Layer 0 (y=0): Solid 7x7 foundation ring with front doorway at (dx=3, dz=6)
      { dx: 0, dy: 0, dz: 0, tag: 'trim' }, { dx: 1, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' }, { dx: 3, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'wall' }, { dx: 5, dy: 0, dz: 0, tag: 'wall' }, { dx: 6, dy: 0, dz: 0, tag: 'trim' },
      { dx: 0, dy: 0, dz: 1, tag: 'wall' }, { dx: 0, dy: 0, dz: 2, tag: 'wall' }, { dx: 0, dy: 0, dz: 3, tag: 'wall' }, { dx: 0, dy: 0, dz: 4, tag: 'wall' }, { dx: 0, dy: 0, dz: 5, tag: 'wall' },
      { dx: 6, dy: 0, dz: 1, tag: 'wall' }, { dx: 6, dy: 0, dz: 2, tag: 'wall' }, { dx: 6, dy: 0, dz: 3, tag: 'wall' }, { dx: 6, dy: 0, dz: 4, tag: 'wall' }, { dx: 6, dy: 0, dz: 5, tag: 'wall' },
      { dx: 0, dy: 0, dz: 6, tag: 'trim' }, { dx: 1, dy: 0, dz: 6, tag: 'wall' }, { dx: 2, dy: 0, dz: 6, tag: 'wall' }, { dx: 4, dy: 0, dz: 6, tag: 'wall' }, { dx: 5, dy: 0, dz: 6, tag: 'wall' }, { dx: 6, dy: 0, dz: 6, tag: 'trim' },
      // Layer 1 (y=1): Walls with doorway gap (dx=3,dz=6) and window gaps on sides & back
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 1, dy: 1, dz: 0, tag: 'wood' }, { dx: 2, dy: 1, dz: 0, tag: 'wood' }, { dx: 4, dy: 1, dz: 0, tag: 'wood' }, { dx: 5, dy: 1, dz: 0, tag: 'wood' }, { dx: 6, dy: 1, dz: 0, tag: 'trim' },
      { dx: 0, dy: 1, dz: 1, tag: 'wood' }, { dx: 0, dy: 1, dz: 2, tag: 'wood' }, { dx: 0, dy: 1, dz: 4, tag: 'wood' }, { dx: 0, dy: 1, dz: 5, tag: 'wood' },
      { dx: 6, dy: 1, dz: 1, tag: 'wood' }, { dx: 6, dy: 1, dz: 2, tag: 'wood' }, { dx: 6, dy: 1, dz: 4, tag: 'wood' }, { dx: 6, dy: 1, dz: 5, tag: 'wood' },
      { dx: 0, dy: 1, dz: 6, tag: 'trim' }, { dx: 1, dy: 1, dz: 6, tag: 'wood' }, { dx: 2, dy: 1, dz: 6, tag: 'wood' }, { dx: 4, dy: 1, dz: 6, tag: 'wood' }, { dx: 5, dy: 1, dz: 6, tag: 'wood' }, { dx: 6, dy: 1, dz: 6, tag: 'trim' },
      // Layer 2 (y=2): Upper wall band & doorway lintel
      { dx: 0, dy: 2, dz: 0, tag: 'trim' }, { dx: 1, dy: 2, dz: 0, tag: 'wood' }, { dx: 2, dy: 2, dz: 0, tag: 'wood' }, { dx: 3, dy: 2, dz: 0, tag: 'wood' }, { dx: 4, dy: 2, dz: 0, tag: 'wood' }, { dx: 5, dy: 2, dz: 0, tag: 'wood' }, { dx: 6, dy: 2, dz: 0, tag: 'trim' },
      { dx: 0, dy: 2, dz: 1, tag: 'wood' }, { dx: 0, dy: 2, dz: 2, tag: 'wood' }, { dx: 0, dy: 2, dz: 3, tag: 'wood' }, { dx: 0, dy: 2, dz: 4, tag: 'wood' }, { dx: 0, dy: 2, dz: 5, tag: 'wood' },
      { dx: 6, dy: 2, dz: 1, tag: 'wood' }, { dx: 6, dy: 2, dz: 2, tag: 'wood' }, { dx: 6, dy: 2, dz: 3, tag: 'wood' }, { dx: 6, dy: 2, dz: 4, tag: 'wood' }, { dx: 6, dy: 2, dz: 5, tag: 'wood' },
      { dx: 0, dy: 2, dz: 6, tag: 'trim' }, { dx: 1, dy: 2, dz: 6, tag: 'wood' }, { dx: 2, dy: 2, dz: 6, tag: 'wood' }, { dx: 3, dy: 2, dz: 6, tag: 'wood' }, { dx: 4, dy: 2, dz: 6, tag: 'wood' }, { dx: 5, dy: 2, dz: 6, tag: 'wood' }, { dx: 6, dy: 2, dz: 6, tag: 'trim' },
      // Layer 3 (y=3): Roof perimeter trim & corner finials
      { dx: 0, dy: 3, dz: 0, tag: 'trim' }, { dx: 1, dy: 3, dz: 0, tag: 'wall' }, { dx: 2, dy: 3, dz: 0, tag: 'wall' }, { dx: 3, dy: 3, dz: 0, tag: 'wall' }, { dx: 4, dy: 3, dz: 0, tag: 'wall' }, { dx: 5, dy: 3, dz: 0, tag: 'wall' }, { dx: 6, dy: 3, dz: 0, tag: 'trim' },
      { dx: 0, dy: 3, dz: 1, tag: 'wall' }, { dx: 0, dy: 3, dz: 2, tag: 'wall' }, { dx: 0, dy: 3, dz: 3, tag: 'wall' }, { dx: 0, dy: 3, dz: 4, tag: 'wall' }, { dx: 0, dy: 3, dz: 5, tag: 'wall' },
      { dx: 6, dy: 3, dz: 1, tag: 'wall' }, { dx: 6, dy: 3, dz: 2, tag: 'wall' }, { dx: 6, dy: 3, dz: 3, tag: 'wall' }, { dx: 6, dy: 3, dz: 4, tag: 'wall' }, { dx: 6, dy: 3, dz: 5, tag: 'wall' },
      { dx: 0, dy: 3, dz: 6, tag: 'trim' }, { dx: 1, dy: 3, dz: 6, tag: 'wall' }, { dx: 2, dy: 3, dz: 6, tag: 'wall' }, { dx: 3, dy: 3, dz: 6, tag: 'wall' }, { dx: 4, dy: 3, dz: 6, tag: 'wall' }, { dx: 5, dy: 3, dz: 6, tag: 'wall' }, { dx: 6, dy: 3, dz: 6, tag: 'trim' },
    ],
  },
};

export function listBlueprints() {
  return Object.values(BLUEPRINTS).map((b) => ({
    id: b.id,
    name: b.name,
    category: b.category,
    inspirationUrl: b.inspirationUrl,
    vibe: b.vibe,
    dimensions: b.dimensions,
    blockCount: b.blocks.length,
    materialsNeeded: b.materialsNeeded,
  }));
}

export function getBlueprint(idOrQuery) {
  if (!idOrQuery) return BLUEPRINTS.brictora_autofarm;
  const q = String(idOrQuery).toLowerCase().replace(/[\s-]+/g, '_');
  if (BLUEPRINTS[q]) return BLUEPRINTS[q];
  return (
    Object.values(BLUEPRINTS).find(
      (b) => b.id.includes(q) || b.name.toLowerCase().includes(q.replace(/_/g, ' '))
    ) || null
  );
}
