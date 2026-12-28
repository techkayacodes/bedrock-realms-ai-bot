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
    name: "Steve's Furnished 9x9 Shelter (Floor + Door + Corners + Roof)",
    category: 'base',
    inspirationUrl: 'https://brictora.build',
    vibe: '9x9 survival house with a FULL solid wood floor, 3-wide front entry porch, real doorway (+ door if held), 4 dedicated interior corner bays (NW: crafting table & furnaces, NE: double chests, SW: bed & torch, SE: light), windows, and roof beams',
    dimensions: { width: 9, depth: 10, height: 5 },
    materialsNeeded: {
      stone_bricks: 80,
      spruce_planks: 96,
      spruce_log: 20,
      spruce_door: 1,
      crafting_table: 1,
      furnace: 2,
      chest: 2,
      bed: 1,
      torch: 4,
    },
    blocks: [
      // === LAYER 0 (dy=0): FULL SOLID FOUNDATION + WOODEN FLOOR DECK + FRONT ENTRY PORCH! ===
      // Perimeter stone/cobble foundation ring
      { dx: 0, dy: 0, dz: 0, tag: 'trim' }, { dx: 1, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' }, { dx: 3, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'wall' }, { dx: 5, dy: 0, dz: 0, tag: 'wall' }, { dx: 6, dy: 0, dz: 0, tag: 'wall' }, { dx: 7, dy: 0, dz: 0, tag: 'wall' }, { dx: 8, dy: 0, dz: 0, tag: 'trim' },
      { dx: 0, dy: 0, dz: 1, tag: 'wall' }, { dx: 0, dy: 0, dz: 2, tag: 'wall' }, { dx: 0, dy: 0, dz: 3, tag: 'wall' }, { dx: 0, dy: 0, dz: 4, tag: 'wall' }, { dx: 0, dy: 0, dz: 5, tag: 'wall' }, { dx: 0, dy: 0, dz: 6, tag: 'wall' }, { dx: 0, dy: 0, dz: 7, tag: 'wall' },
      { dx: 8, dy: 0, dz: 1, tag: 'wall' }, { dx: 8, dy: 0, dz: 2, tag: 'wall' }, { dx: 8, dy: 0, dz: 3, tag: 'wall' }, { dx: 8, dy: 0, dz: 4, tag: 'wall' }, { dx: 8, dy: 0, dz: 5, tag: 'wall' }, { dx: 8, dy: 0, dz: 6, tag: 'wall' }, { dx: 8, dy: 0, dz: 7, tag: 'wall' },
      { dx: 0, dy: 0, dz: 8, tag: 'trim' }, { dx: 1, dy: 0, dz: 8, tag: 'wall' }, { dx: 2, dy: 0, dz: 8, tag: 'wall' }, { dx: 3, dy: 0, dz: 8, tag: 'wall' }, { dx: 4, dy: 0, dz: 8, tag: 'wood' }, { dx: 5, dy: 0, dz: 8, tag: 'wall' }, { dx: 6, dy: 0, dz: 8, tag: 'wall' }, { dx: 7, dy: 0, dz: 8, tag: 'wall' }, { dx: 8, dy: 0, dz: 8, tag: 'trim' },
      // Solid 7x7 interior wooden floor (dx=1..7, dz=1..7)
      { dx: 1, dy: 0, dz: 1, tag: 'wood' }, { dx: 2, dy: 0, dz: 1, tag: 'wood' }, { dx: 3, dy: 0, dz: 1, tag: 'wood' }, { dx: 4, dy: 0, dz: 1, tag: 'wood' }, { dx: 5, dy: 0, dz: 1, tag: 'wood' }, { dx: 6, dy: 0, dz: 1, tag: 'wood' }, { dx: 7, dy: 0, dz: 1, tag: 'wood' },
      { dx: 1, dy: 0, dz: 2, tag: 'wood' }, { dx: 2, dy: 0, dz: 2, tag: 'wood' }, { dx: 3, dy: 0, dz: 2, tag: 'wood' }, { dx: 4, dy: 0, dz: 2, tag: 'wood' }, { dx: 5, dy: 0, dz: 2, tag: 'wood' }, { dx: 6, dy: 0, dz: 2, tag: 'wood' }, { dx: 7, dy: 0, dz: 2, tag: 'wood' },
      { dx: 1, dy: 0, dz: 3, tag: 'wood' }, { dx: 2, dy: 0, dz: 3, tag: 'wood' }, { dx: 3, dy: 0, dz: 3, tag: 'wood' }, { dx: 4, dy: 0, dz: 3, tag: 'wood' }, { dx: 5, dy: 0, dz: 3, tag: 'wood' }, { dx: 6, dy: 0, dz: 3, tag: 'wood' }, { dx: 7, dy: 0, dz: 3, tag: 'wood' },
      { dx: 1, dy: 0, dz: 4, tag: 'wood' }, { dx: 2, dy: 0, dz: 4, tag: 'wood' }, { dx: 3, dy: 0, dz: 4, tag: 'wood' }, { dx: 4, dy: 0, dz: 4, tag: 'wood' }, { dx: 5, dy: 0, dz: 4, tag: 'wood' }, { dx: 6, dy: 0, dz: 4, tag: 'wood' }, { dx: 7, dy: 0, dz: 4, tag: 'wood' },
      { dx: 1, dy: 0, dz: 5, tag: 'wood' }, { dx: 2, dy: 0, dz: 5, tag: 'wood' }, { dx: 3, dy: 0, dz: 5, tag: 'wood' }, { dx: 4, dy: 0, dz: 5, tag: 'wood' }, { dx: 5, dy: 0, dz: 5, tag: 'wood' }, { dx: 6, dy: 0, dz: 5, tag: 'wood' }, { dx: 7, dy: 0, dz: 5, tag: 'wood' },
      { dx: 1, dy: 0, dz: 6, tag: 'wood' }, { dx: 2, dy: 0, dz: 6, tag: 'wood' }, { dx: 3, dy: 0, dz: 6, tag: 'wood' }, { dx: 4, dy: 0, dz: 6, tag: 'wood' }, { dx: 5, dy: 0, dz: 6, tag: 'wood' }, { dx: 6, dy: 0, dz: 6, tag: 'wood' }, { dx: 7, dy: 0, dz: 6, tag: 'wood' },
      { dx: 1, dy: 0, dz: 7, tag: 'wood' }, { dx: 2, dy: 0, dz: 7, tag: 'wood' }, { dx: 3, dy: 0, dz: 7, tag: 'wood' }, { dx: 4, dy: 0, dz: 7, tag: 'wood' }, { dx: 5, dy: 0, dz: 7, tag: 'wood' }, { dx: 6, dy: 0, dz: 7, tag: 'wood' }, { dx: 7, dy: 0, dz: 7, tag: 'wood' },
      // Front 3-wide stone walkway & entry porch (dz=9..11) leading cleanly out from the doorway (dx=4, dz=8)!
      { dx: 3, dy: 0, dz: 9, tag: 'wall' }, { dx: 4, dy: 0, dz: 9, tag: 'wall' }, { dx: 5, dy: 0, dz: 9, tag: 'wall' },
      { dx: 3, dy: 0, dz: 10, tag: 'wall' }, { dx: 4, dy: 0, dz: 10, tag: 'wall' }, { dx: 5, dy: 0, dz: 10, tag: 'wall' },
      { dx: 3, dy: 0, dz: 11, tag: 'wall' }, { dx: 4, dy: 0, dz: 11, tag: 'wall' }, { dx: 5, dy: 0, dz: 11, tag: 'wall' },

      // === LAYER 1 (dy=1): LOWER WALLS + OPEN WALKABLE DOORWAY + REAL DOOR + 4 DEDICATED CORNER BAYS! ===
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 1, dy: 1, dz: 0, tag: 'wall' }, { dx: 2, dy: 1, dz: 0, tag: 'wall' }, { dx: 3, dy: 1, dz: 0, tag: 'wall' }, { dx: 4, dy: 1, dz: 0, tag: 'wall' }, { dx: 5, dy: 1, dz: 0, tag: 'wall' }, { dx: 6, dy: 1, dz: 0, tag: 'wall' }, { dx: 7, dy: 1, dz: 0, tag: 'wall' }, { dx: 8, dy: 1, dz: 0, tag: 'trim' },
      { dx: 0, dy: 1, dz: 1, tag: 'wall' }, { dx: 0, dy: 1, dz: 2, tag: 'wall' }, { dx: 0, dy: 1, dz: 3, tag: 'wall' }, { dx: 0, dy: 1, dz: 4, tag: 'wall' }, { dx: 0, dy: 1, dz: 5, tag: 'wall' }, { dx: 0, dy: 1, dz: 6, tag: 'wall' }, { dx: 0, dy: 1, dz: 7, tag: 'wall' },
      { dx: 8, dy: 1, dz: 1, tag: 'wall' }, { dx: 8, dy: 1, dz: 2, tag: 'wall' }, { dx: 8, dy: 1, dz: 3, tag: 'wall' }, { dx: 8, dy: 1, dz: 4, tag: 'wall' }, { dx: 8, dy: 1, dz: 5, tag: 'wall' }, { dx: 8, dy: 1, dz: 6, tag: 'wall' }, { dx: 8, dy: 1, dz: 7, tag: 'wall' },
      // Front wall with open walkable doorway at dx=4, dz=8 (places real wooden door if Steve holds one!)
      { dx: 0, dy: 1, dz: 8, tag: 'trim' }, { dx: 1, dy: 1, dz: 8, tag: 'wall' }, { dx: 2, dy: 1, dz: 8, tag: 'wall' }, { dx: 3, dy: 1, dz: 8, tag: 'trim' }, { dx: 4, dy: 1, dz: 8, tag: 'door', optional: true }, { dx: 5, dy: 1, dz: 8, tag: 'trim' }, { dx: 6, dy: 1, dz: 8, tag: 'wall' }, { dx: 7, dy: 1, dz: 8, tag: 'wall' }, { dx: 8, dy: 1, dz: 8, tag: 'trim' },
      // Porch entrance flanking lights
      { dx: 3, dy: 1, dz: 9, tag: 'light', optional: true }, { dx: 5, dy: 1, dz: 9, tag: 'light', optional: true },
      // 4 Dedicated Interior Corner Bays sitting right ON TOP OF the solid wooden floor (dy=1)!
      // NW Workshop Corner: crafting table + 2 furnaces
      { dx: 1, dy: 1, dz: 1, tag: 'crafting_table', optional: true },
      { dx: 1, dy: 1, dz: 2, tag: 'furnace', optional: true },
      { dx: 1, dy: 1, dz: 3, tag: 'furnace', optional: true },
      // NE Storage Corner: double chest bay (auto-registered!)
      { dx: 6, dy: 1, dz: 1, tag: 'chest', optional: true },
      { dx: 7, dy: 1, dz: 1, tag: 'chest', optional: true },
      // SW Bedroom Alcove: dedicated bed + bedside torch
      { dx: 1, dy: 1, dz: 7, tag: 'bed', optional: true },
      { dx: 2, dy: 1, dz: 7, tag: 'light', optional: true },
      // SE Utility Corner: light
      { dx: 7, dy: 1, dz: 7, tag: 'light', optional: true },

      // === LAYER 2 (dy=2): UPPER WALLS WITH FRAMED WINDOWS & 2-BLOCK-TALL DOORWAY OPENING! ===
      { dx: 0, dy: 2, dz: 0, tag: 'trim' }, { dx: 1, dy: 2, dz: 0, tag: 'wood' }, { dx: 2, dy: 2, dz: 0, tag: 'wood' }, { dx: 3, dy: 2, dz: 0, tag: 'glass', optional: true }, { dx: 4, dy: 2, dz: 0, tag: 'glass', optional: true }, { dx: 5, dy: 2, dz: 0, tag: 'glass', optional: true }, { dx: 6, dy: 2, dz: 0, tag: 'wood' }, { dx: 7, dy: 2, dz: 0, tag: 'wood' }, { dx: 8, dy: 2, dz: 0, tag: 'trim' },
      { dx: 0, dy: 2, dz: 1, tag: 'wood' }, { dx: 0, dy: 2, dz: 2, tag: 'wood' }, { dx: 0, dy: 2, dz: 3, tag: 'glass', optional: true }, { dx: 0, dy: 2, dz: 4, tag: 'glass', optional: true }, { dx: 0, dy: 2, dz: 5, tag: 'glass', optional: true }, { dx: 0, dy: 2, dz: 6, tag: 'wood' }, { dx: 0, dy: 2, dz: 7, tag: 'wood' },
      { dx: 8, dy: 2, dz: 1, tag: 'wood' }, { dx: 8, dy: 2, dz: 2, tag: 'wood' }, { dx: 8, dy: 2, dz: 3, tag: 'glass', optional: true }, { dx: 8, dy: 2, dz: 4, tag: 'glass', optional: true }, { dx: 8, dy: 2, dz: 5, tag: 'glass', optional: true }, { dx: 8, dy: 2, dz: 6, tag: 'wood' }, { dx: 8, dy: 2, dz: 7, tag: 'wood' },
      // Notice dx=4, dz=8 is LEFT OPEN at dy=2 so the doorway is a real 2-block-tall walkable entryway!
      { dx: 0, dy: 2, dz: 8, tag: 'trim' }, { dx: 1, dy: 2, dz: 8, tag: 'wood' }, { dx: 2, dy: 2, dz: 8, tag: 'wood' }, { dx: 3, dy: 2, dz: 8, tag: 'trim' }, { dx: 5, dy: 2, dz: 8, tag: 'trim' }, { dx: 6, dy: 2, dz: 8, tag: 'wood' }, { dx: 7, dy: 2, dz: 8, tag: 'wood' }, { dx: 8, dy: 2, dz: 8, tag: 'trim' },

      // === LAYER 3 (dy=3): TOP WALL BEAM & DOORWAY LINTEL ===
      { dx: 0, dy: 3, dz: 0, tag: 'trim' }, { dx: 1, dy: 3, dz: 0, tag: 'wood' }, { dx: 2, dy: 3, dz: 0, tag: 'wood' }, { dx: 3, dy: 3, dz: 0, tag: 'wood' }, { dx: 4, dy: 3, dz: 0, tag: 'wood' }, { dx: 5, dy: 3, dz: 0, tag: 'wood' }, { dx: 6, dy: 3, dz: 0, tag: 'wood' }, { dx: 7, dy: 3, dz: 0, tag: 'wood' }, { dx: 8, dy: 3, dz: 0, tag: 'trim' },
      { dx: 0, dy: 3, dz: 1, tag: 'wood' }, { dx: 0, dy: 3, dz: 2, tag: 'wood' }, { dx: 0, dy: 3, dz: 3, tag: 'wood' }, { dx: 0, dy: 3, dz: 4, tag: 'wood' }, { dx: 0, dy: 3, dz: 5, tag: 'wood' }, { dx: 0, dy: 3, dz: 6, tag: 'wood' }, { dx: 0, dy: 3, dz: 7, tag: 'wood' },
      { dx: 8, dy: 3, dz: 1, tag: 'wood' }, { dx: 8, dy: 3, dz: 2, tag: 'wood' }, { dx: 8, dy: 3, dz: 3, tag: 'wood' }, { dx: 8, dy: 3, dz: 4, tag: 'wood' }, { dx: 8, dy: 3, dz: 5, tag: 'wood' }, { dx: 8, dy: 3, dz: 6, tag: 'wood' }, { dx: 8, dy: 3, dz: 7, tag: 'wood' },
      { dx: 0, dy: 3, dz: 8, tag: 'trim' }, { dx: 1, dy: 3, dz: 8, tag: 'wood' }, { dx: 2, dy: 3, dz: 8, tag: 'wood' }, { dx: 3, dy: 3, dz: 8, tag: 'wood' }, { dx: 4, dy: 3, dz: 8, tag: 'wood' }, { dx: 5, dy: 3, dz: 8, tag: 'wood' }, { dx: 6, dy: 3, dz: 8, tag: 'wood' }, { dx: 7, dy: 3, dz: 8, tag: 'wood' }, { dx: 8, dy: 3, dz: 8, tag: 'trim' },

      // === LAYER 4 (dy=4): ROOF CORNICE TRIM & CORNER CAPS ===
      { dx: 0, dy: 4, dz: 0, tag: 'trim' }, { dx: 1, dy: 4, dz: 0, tag: 'wall' }, { dx: 2, dy: 4, dz: 0, tag: 'wall' }, { dx: 3, dy: 4, dz: 0, tag: 'wall' }, { dx: 4, dy: 4, dz: 0, tag: 'wall' }, { dx: 5, dy: 4, dz: 0, tag: 'wall' }, { dx: 6, dy: 4, dz: 0, tag: 'wall' }, { dx: 7, dy: 4, dz: 0, tag: 'wall' }, { dx: 8, dy: 4, dz: 0, tag: 'trim' },
      { dx: 0, dy: 4, dz: 1, tag: 'wall' }, { dx: 0, dy: 4, dz: 2, tag: 'wall' }, { dx: 0, dy: 4, dz: 3, tag: 'wall' }, { dx: 0, dy: 4, dz: 4, tag: 'wall' }, { dx: 0, dy: 4, dz: 5, tag: 'wall' }, { dx: 0, dy: 4, dz: 6, tag: 'wall' }, { dx: 0, dy: 4, dz: 7, tag: 'wall' },
      { dx: 8, dy: 4, dz: 1, tag: 'wall' }, { dx: 8, dy: 4, dz: 2, tag: 'wall' }, { dx: 8, dy: 4, dz: 3, tag: 'wall' }, { dx: 8, dy: 4, dz: 4, tag: 'wall' }, { dx: 8, dy: 4, dz: 5, tag: 'wall' }, { dx: 8, dy: 4, dz: 6, tag: 'wall' }, { dx: 8, dy: 4, dz: 7, tag: 'wall' },
      { dx: 0, dy: 4, dz: 8, tag: 'trim' }, { dx: 1, dy: 4, dz: 8, tag: 'wall' }, { dx: 2, dy: 4, dz: 8, tag: 'wall' }, { dx: 3, dy: 4, dz: 8, tag: 'wall' }, { dx: 4, dy: 4, dz: 8, tag: 'wall' }, { dx: 5, dy: 4, dz: 8, tag: 'wall' }, { dx: 6, dy: 4, dz: 8, tag: 'wall' }, { dx: 7, dy: 4, dz: 8, tag: 'wall' }, { dx: 8, dy: 4, dz: 8, tag: 'trim' },
    ],
  },

  cozy_cabin: {
    id: 'cozy_cabin',
    name: 'Furnished Starter Cottage (7x7 Floor + Door + Walkway)',
    category: 'base',
    inspirationUrl: 'https://brictora.build',
    vibe: 'complete 7x7 timber-framed cottage with FULL solid wooden floor, 3-wide paved front walkway to the doorway, real wooden door, 4 dedicated interior corner bays (crafting table, furnace, double chest, bed), windows, and roof trim',
    dimensions: { width: 7, depth: 10, height: 5 },
    materialsNeeded: { stone_bricks: 48, spruce_planks: 64, spruce_log: 16, wooden_door: 1, crafting_table: 1, furnace: 1, chest: 2, bed: 1, torch: 4 },
    blocks: [
      // === LAYER 0 (dy=0): FULL SOLID 7x7 FOUNDATION + INTERIOR WOODEN FLOOR + 3-WIDE PAVED FRONT WALKWAY! ===
      { dx: 0, dy: 0, dz: 0, tag: 'trim' }, { dx: 1, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' }, { dx: 3, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'wall' }, { dx: 5, dy: 0, dz: 0, tag: 'wall' }, { dx: 6, dy: 0, dz: 0, tag: 'trim' },
      { dx: 0, dy: 0, dz: 1, tag: 'wall' }, { dx: 0, dy: 0, dz: 2, tag: 'wall' }, { dx: 0, dy: 0, dz: 3, tag: 'wall' }, { dx: 0, dy: 0, dz: 4, tag: 'wall' }, { dx: 0, dy: 0, dz: 5, tag: 'wall' },
      { dx: 6, dy: 0, dz: 1, tag: 'wall' }, { dx: 6, dy: 0, dz: 2, tag: 'wall' }, { dx: 6, dy: 0, dz: 3, tag: 'wall' }, { dx: 6, dy: 0, dz: 4, tag: 'wall' }, { dx: 6, dy: 0, dz: 5, tag: 'wall' },
      { dx: 0, dy: 0, dz: 6, tag: 'trim' }, { dx: 1, dy: 0, dz: 6, tag: 'wall' }, { dx: 2, dy: 0, dz: 6, tag: 'wall' }, { dx: 3, dy: 0, dz: 6, tag: 'wood' }, { dx: 4, dy: 0, dz: 6, tag: 'wall' }, { dx: 5, dy: 0, dz: 6, tag: 'wall' }, { dx: 6, dy: 0, dz: 6, tag: 'trim' },
      // Complete 5x5 interior wooden floor (dx=1..5, dz=1..5)
      ...Array.from({ length: 5 }, (_, rz) =>
        Array.from({ length: 5 }, (_, rx) => ({ dx: rx + 1, dy: 0, dz: rz + 1, tag: 'wood' }))
      ).flat(),
      // Clear 3-wide paved stone walkway leading straight up to the front doorway (dx=2..4, dz=7..9)!
      { dx: 2, dy: 0, dz: 7, tag: 'wall' }, { dx: 3, dy: 0, dz: 7, tag: 'wall' }, { dx: 4, dy: 0, dz: 7, tag: 'wall' },
      { dx: 2, dy: 0, dz: 8, tag: 'wall' }, { dx: 3, dy: 0, dz: 8, tag: 'wall' }, { dx: 4, dy: 0, dz: 8, tag: 'wall' },
      { dx: 2, dy: 0, dz: 9, tag: 'wall' }, { dx: 3, dy: 0, dz: 9, tag: 'wall' }, { dx: 4, dy: 0, dz: 9, tag: 'wall' },

      // === LAYER 1 (dy=1): LOWER WALLS + REAL DOORWAY (dx=3, dz=6) + 4 DEDICATED CORNER BAYS ON TOP OF FLOOR! ===
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 1, dy: 1, dz: 0, tag: 'wall' }, { dx: 2, dy: 1, dz: 0, tag: 'wall' }, { dx: 3, dy: 1, dz: 0, tag: 'wall' }, { dx: 4, dy: 1, dz: 0, tag: 'wall' }, { dx: 5, dy: 1, dz: 0, tag: 'wall' }, { dx: 6, dy: 1, dz: 0, tag: 'trim' },
      { dx: 0, dy: 1, dz: 1, tag: 'wall' }, { dx: 0, dy: 1, dz: 2, tag: 'wall' }, { dx: 0, dy: 1, dz: 3, tag: 'wall' }, { dx: 0, dy: 1, dz: 4, tag: 'wall' }, { dx: 0, dy: 1, dz: 5, tag: 'wall' },
      { dx: 6, dy: 1, dz: 1, tag: 'wall' }, { dx: 6, dy: 1, dz: 2, tag: 'wall' }, { dx: 6, dy: 1, dz: 3, tag: 'wall' }, { dx: 6, dy: 1, dz: 4, tag: 'wall' }, { dx: 6, dy: 1, dz: 5, tag: 'wall' },
      // Front wall with open walkable entryway & real door at dx=3, dz=6!
      { dx: 0, dy: 1, dz: 6, tag: 'trim' }, { dx: 1, dy: 1, dz: 6, tag: 'wall' }, { dx: 2, dy: 1, dz: 6, tag: 'trim' }, { dx: 3, dy: 1, dz: 6, tag: 'door', optional: true }, { dx: 4, dy: 1, dz: 6, tag: 'trim' }, { dx: 5, dy: 1, dz: 6, tag: 'wall' }, { dx: 6, dy: 1, dz: 6, tag: 'trim' },
      // Flanking porch torches along walkway
      { dx: 2, dy: 1, dz: 7, tag: 'light', optional: true }, { dx: 4, dy: 1, dz: 7, tag: 'light', optional: true },
      // 4 Dedicated Corner Bays sitting cleanly on top of wooden floor (dy=1)
      { dx: 1, dy: 1, dz: 1, tag: 'crafting_table', optional: true },
      { dx: 1, dy: 1, dz: 2, tag: 'furnace', optional: true },
      { dx: 4, dy: 1, dz: 1, tag: 'chest', optional: true },
      { dx: 5, dy: 1, dz: 1, tag: 'chest', optional: true },
      { dx: 1, dy: 1, dz: 5, tag: 'bed', optional: true },
      { dx: 5, dy: 1, dz: 5, tag: 'light', optional: true },

      // === LAYER 2 (dy=2): UPPER WALLS WITH FRAMED WINDOWS & OPEN 2-TALL DOORWAY (dx=3, dz=6 CLEAR!) ===
      { dx: 0, dy: 2, dz: 0, tag: 'trim' }, { dx: 1, dy: 2, dz: 0, tag: 'wood' }, { dx: 2, dy: 2, dz: 0, tag: 'wood' }, { dx: 3, dy: 2, dz: 0, tag: 'glass', optional: true }, { dx: 4, dy: 2, dz: 0, tag: 'wood' }, { dx: 5, dy: 2, dz: 0, tag: 'wood' }, { dx: 6, dy: 2, dz: 0, tag: 'trim' },
      { dx: 0, dy: 2, dz: 1, tag: 'wood' }, { dx: 0, dy: 2, dz: 2, tag: 'wood' }, { dx: 0, dy: 2, dz: 3, tag: 'glass', optional: true }, { dx: 0, dy: 2, dz: 4, tag: 'wood' }, { dx: 0, dy: 2, dz: 5, tag: 'wood' },
      { dx: 6, dy: 2, dz: 1, tag: 'wood' }, { dx: 6, dy: 2, dz: 2, tag: 'wood' }, { dx: 6, dy: 2, dz: 3, tag: 'glass', optional: true }, { dx: 6, dy: 2, dz: 4, tag: 'wood' }, { dx: 6, dy: 2, dz: 5, tag: 'wood' },
      { dx: 0, dy: 2, dz: 6, tag: 'trim' }, { dx: 1, dy: 2, dz: 6, tag: 'wood' }, { dx: 2, dy: 2, dz: 6, tag: 'trim' }, { dx: 4, dy: 2, dz: 6, tag: 'trim' }, { dx: 5, dy: 2, dz: 6, tag: 'wood' }, { dx: 6, dy: 2, dz: 6, tag: 'trim' },

      // === LAYER 3 (dy=3): TOP WALL BEAM & DOORWAY LINTEL ===
      { dx: 0, dy: 3, dz: 0, tag: 'trim' }, { dx: 1, dy: 3, dz: 0, tag: 'wood' }, { dx: 2, dy: 3, dz: 0, tag: 'wood' }, { dx: 3, dy: 3, dz: 0, tag: 'wood' }, { dx: 4, dy: 3, dz: 0, tag: 'wood' }, { dx: 5, dy: 3, dz: 0, tag: 'wood' }, { dx: 6, dy: 3, dz: 0, tag: 'trim' },
      { dx: 0, dy: 3, dz: 1, tag: 'wood' }, { dx: 0, dy: 3, dz: 2, tag: 'wood' }, { dx: 0, dy: 3, dz: 3, tag: 'wood' }, { dx: 0, dy: 3, dz: 4, tag: 'wood' }, { dx: 0, dy: 3, dz: 5, tag: 'wood' },
      { dx: 6, dy: 3, dz: 1, tag: 'wood' }, { dx: 6, dy: 3, dz: 2, tag: 'wood' }, { dx: 6, dy: 3, dz: 3, tag: 'wood' }, { dx: 6, dy: 3, dz: 4, tag: 'wood' }, { dx: 6, dy: 3, dz: 5, tag: 'wood' },
      { dx: 0, dy: 3, dz: 6, tag: 'trim' }, { dx: 1, dy: 3, dz: 6, tag: 'wood' }, { dx: 2, dy: 3, dz: 6, tag: 'wood' }, { dx: 3, dy: 3, dz: 6, tag: 'wood' }, { dx: 4, dy: 3, dz: 6, tag: 'wood' }, { dx: 5, dy: 3, dz: 6, tag: 'wood' }, { dx: 6, dy: 3, dz: 6, tag: 'trim' },

      // === LAYER 4 (dy=4): ROOF CORNICE TRIM ===
      { dx: 0, dy: 4, dz: 0, tag: 'trim' }, { dx: 1, dy: 4, dz: 0, tag: 'wall' }, { dx: 2, dy: 4, dz: 0, tag: 'wall' }, { dx: 3, dy: 4, dz: 0, tag: 'wall' }, { dx: 4, dy: 4, dz: 0, tag: 'wall' }, { dx: 5, dy: 4, dz: 0, tag: 'wall' }, { dx: 6, dy: 4, dz: 0, tag: 'trim' },
      { dx: 0, dy: 4, dz: 1, tag: 'wall' }, { dx: 0, dy: 4, dz: 2, tag: 'wall' }, { dx: 0, dy: 4, dz: 3, tag: 'wall' }, { dx: 0, dy: 4, dz: 4, tag: 'wall' }, { dx: 0, dy: 4, dz: 5, tag: 'wall' },
      { dx: 6, dy: 4, dz: 1, tag: 'wall' }, { dx: 6, dy: 4, dz: 2, tag: 'wall' }, { dx: 6, dy: 4, dz: 3, tag: 'wall' }, { dx: 6, dy: 4, dz: 4, tag: 'wall' }, { dx: 6, dy: 4, dz: 5, tag: 'wall' },
      { dx: 0, dy: 4, dz: 6, tag: 'trim' }, { dx: 1, dy: 4, dz: 6, tag: 'wall' }, { dx: 2, dy: 4, dz: 6, tag: 'wall' }, { dx: 3, dy: 4, dz: 6, tag: 'wall' }, { dx: 4, dy: 4, dz: 6, tag: 'wall' }, { dx: 5, dy: 4, dz: 6, tag: 'wall' }, { dx: 6, dy: 4, dz: 6, tag: 'trim' },
    ],
  },

  blacksmith_workshop: {
    id: 'blacksmith_workshop',
    name: 'Stone Blacksmith Forge & Workshop (9x7)',
    category: 'workshop',
    inspirationUrl: 'https://brictora.build',
    vibe: '9x7 stone-brick forge with a 4-block chimney stack, twin furnace bay, crafting station corner, and double chest storage corner',
    dimensions: { width: 9, depth: 7, height: 4 },
    materialsNeeded: { stone_bricks: 64, cobblestone: 48, spruce_log: 16, furnace: 3, crafting_table: 1, chest: 2, torch: 4 },
    blocks: [
      // Layer 0 stone foundation + wide open forge entrance at front (dx=3..5, dz=6)
      { dx: 0, dy: 0, dz: 0, tag: 'trim' }, { dx: 1, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' }, { dx: 3, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'wall' }, { dx: 5, dy: 0, dz: 0, tag: 'wall' }, { dx: 6, dy: 0, dz: 0, tag: 'wall' }, { dx: 7, dy: 0, dz: 0, tag: 'wall' }, { dx: 8, dy: 0, dz: 0, tag: 'trim' },
      { dx: 0, dy: 0, dz: 1, tag: 'wall' }, { dx: 0, dy: 0, dz: 2, tag: 'wall' }, { dx: 0, dy: 0, dz: 3, tag: 'wall' }, { dx: 0, dy: 0, dz: 4, tag: 'wall' }, { dx: 0, dy: 0, dz: 5, tag: 'wall' },
      { dx: 8, dy: 0, dz: 1, tag: 'wall' }, { dx: 8, dy: 0, dz: 2, tag: 'wall' }, { dx: 8, dy: 0, dz: 3, tag: 'wall' }, { dx: 8, dy: 0, dz: 4, tag: 'wall' }, { dx: 8, dy: 0, dz: 5, tag: 'wall' },
      { dx: 0, dy: 0, dz: 6, tag: 'trim' }, { dx: 1, dy: 0, dz: 6, tag: 'wall' }, { dx: 2, dy: 0, dz: 6, tag: 'wall' }, { dx: 6, dy: 0, dz: 6, tag: 'wall' }, { dx: 7, dy: 0, dz: 6, tag: 'wall' }, { dx: 8, dy: 0, dz: 6, tag: 'trim' },
      // Dedicated Forge Corners: NW Smelting Row (3 furnaces), NE Storage (2 chests), SW Crafting Corner
      { dx: 1, dy: 0, dz: 1, tag: 'furnace', optional: true },
      { dx: 2, dy: 0, dz: 1, tag: 'furnace', optional: true },
      { dx: 3, dy: 0, dz: 1, tag: 'furnace', optional: true },
      { dx: 6, dy: 0, dz: 1, tag: 'chest', optional: true },
      { dx: 7, dy: 0, dz: 1, tag: 'chest', optional: true },
      { dx: 1, dy: 0, dz: 5, tag: 'crafting_table', optional: true },
      { dx: 7, dy: 0, dz: 5, tag: 'light', optional: true },
      // Layer 1 walls + stone chimney pillars
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 1, dy: 1, dz: 0, tag: 'wall' }, { dx: 2, dy: 1, dz: 0, tag: 'wall' }, { dx: 3, dy: 1, dz: 0, tag: 'wall' }, { dx: 4, dy: 1, dz: 0, tag: 'wall' }, { dx: 5, dy: 1, dz: 0, tag: 'wall' }, { dx: 6, dy: 1, dz: 0, tag: 'wall' }, { dx: 7, dy: 1, dz: 0, tag: 'wall' }, { dx: 8, dy: 1, dz: 0, tag: 'trim' },
      { dx: 0, dy: 1, dz: 1, tag: 'wall' }, { dx: 0, dy: 1, dz: 2, tag: 'wall' }, { dx: 0, dy: 1, dz: 4, tag: 'wall' }, { dx: 0, dy: 1, dz: 5, tag: 'wall' },
      { dx: 8, dy: 1, dz: 1, tag: 'wall' }, { dx: 8, dy: 1, dz: 2, tag: 'wall' }, { dx: 8, dy: 1, dz: 4, tag: 'wall' }, { dx: 8, dy: 1, dz: 5, tag: 'wall' },
      { dx: 0, dy: 1, dz: 6, tag: 'trim' }, { dx: 1, dy: 1, dz: 6, tag: 'wall' }, { dx: 7, dy: 1, dz: 6, tag: 'wall' }, { dx: 8, dy: 1, dz: 6, tag: 'trim' },
      // Layer 2 upper walls + front arch beam
      { dx: 0, dy: 2, dz: 0, tag: 'trim' }, { dx: 1, dy: 2, dz: 0, tag: 'wall' }, { dx: 2, dy: 2, dz: 0, tag: 'wall' }, { dx: 3, dy: 2, dz: 0, tag: 'wall' }, { dx: 4, dy: 2, dz: 0, tag: 'wall' }, { dx: 5, dy: 2, dz: 0, tag: 'wall' }, { dx: 6, dy: 2, dz: 0, tag: 'wall' }, { dx: 7, dy: 2, dz: 0, tag: 'wall' }, { dx: 8, dy: 2, dz: 0, tag: 'trim' },
      { dx: 0, dy: 2, dz: 1, tag: 'wall' }, { dx: 0, dy: 2, dz: 2, tag: 'wall' }, { dx: 0, dy: 2, dz: 3, tag: 'wall' }, { dx: 0, dy: 2, dz: 4, tag: 'wall' }, { dx: 0, dy: 2, dz: 5, tag: 'wall' },
      { dx: 8, dy: 2, dz: 1, tag: 'wall' }, { dx: 8, dy: 2, dz: 2, tag: 'wall' }, { dx: 8, dy: 2, dz: 3, tag: 'wall' }, { dx: 8, dy: 2, dz: 4, tag: 'wall' }, { dx: 8, dy: 2, dz: 5, tag: 'wall' },
      { dx: 0, dy: 2, dz: 6, tag: 'trim' }, { dx: 1, dy: 2, dz: 6, tag: 'wood' }, { dx: 2, dy: 2, dz: 6, tag: 'wood' }, { dx: 3, dy: 2, dz: 6, tag: 'wood' }, { dx: 4, dy: 2, dz: 6, tag: 'wood' }, { dx: 5, dy: 2, dz: 6, tag: 'wood' }, { dx: 6, dy: 2, dz: 6, tag: 'wood' }, { dx: 7, dy: 2, dz: 6, tag: 'wood' }, { dx: 8, dy: 2, dz: 6, tag: 'trim' },
      // Layer 3 chimney top (NW corner) & parapet trim
      { dx: 1, dy: 3, dz: 0, tag: 'wall' }, { dx: 2, dy: 3, dz: 0, tag: 'wall' }, { dx: 3, dy: 3, dz: 0, tag: 'wall' },
      { dx: 0, dy: 3, dz: 0, tag: 'trim' }, { dx: 8, dy: 3, dz: 0, tag: 'trim' }, { dx: 0, dy: 3, dz: 6, tag: 'trim' }, { dx: 8, dy: 3, dz: 6, tag: 'trim' },
    ],
  },

  watchtower_keep: {
    id: 'watchtower_keep',
    name: 'Medieval Watchtower Keep (5x5)',
    category: 'defense',
    inspirationUrl: 'https://brictora.build',
    vibe: '5x5 tall stone-brick guard keep with ground-floor armory chest & crafting corner and crenelated battlements on top',
    dimensions: { width: 5, depth: 5, height: 5 },
    materialsNeeded: { stone_bricks: 56, spruce_log: 16, chest: 1, crafting_table: 1, torch: 4 },
    blocks: [
      // Layer 0 base + front door (dx=2, dz=4)
      { dx: 0, dy: 0, dz: 0, tag: 'trim' }, { dx: 1, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' }, { dx: 3, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'trim' },
      { dx: 0, dy: 0, dz: 1, tag: 'wall' }, { dx: 0, dy: 0, dz: 2, tag: 'wall' }, { dx: 0, dy: 0, dz: 3, tag: 'wall' },
      { dx: 4, dy: 0, dz: 1, tag: 'wall' }, { dx: 4, dy: 0, dz: 2, tag: 'wall' }, { dx: 4, dy: 0, dz: 3, tag: 'wall' },
      { dx: 0, dy: 0, dz: 4, tag: 'trim' }, { dx: 1, dy: 0, dz: 4, tag: 'wall' }, { dx: 3, dy: 0, dz: 4, tag: 'wall' }, { dx: 4, dy: 0, dz: 4, tag: 'trim' },
      // Interior corners: NW chest, NE crafting_table, SW torch
      { dx: 1, dy: 0, dz: 1, tag: 'chest', optional: true },
      { dx: 3, dy: 0, dz: 1, tag: 'crafting_table', optional: true },
      { dx: 1, dy: 0, dz: 3, tag: 'light', optional: true },
      // Layer 1..2 tower shaft
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 1, dy: 1, dz: 0, tag: 'wall' }, { dx: 3, dy: 1, dz: 0, tag: 'wall' }, { dx: 4, dy: 1, dz: 0, tag: 'trim' },
      { dx: 0, dy: 1, dz: 1, tag: 'wall' }, { dx: 0, dy: 1, dz: 3, tag: 'wall' }, { dx: 4, dy: 1, dz: 1, tag: 'wall' }, { dx: 4, dy: 1, dz: 3, tag: 'wall' },
      { dx: 0, dy: 1, dz: 4, tag: 'trim' }, { dx: 1, dy: 1, dz: 4, tag: 'wall' }, { dx: 3, dy: 1, dz: 4, tag: 'wall' }, { dx: 4, dy: 1, dz: 4, tag: 'trim' },
      { dx: 0, dy: 2, dz: 0, tag: 'trim' }, { dx: 1, dy: 2, dz: 0, tag: 'wall' }, { dx: 2, dy: 2, dz: 0, tag: 'wall' }, { dx: 3, dy: 2, dz: 0, tag: 'wall' }, { dx: 4, dy: 2, dz: 0, tag: 'trim' },
      { dx: 0, dy: 2, dz: 1, tag: 'wall' }, { dx: 0, dy: 2, dz: 2, tag: 'wall' }, { dx: 0, dy: 2, dz: 3, tag: 'wall' },
      { dx: 4, dy: 2, dz: 1, tag: 'wall' }, { dx: 4, dy: 2, dz: 2, tag: 'wall' }, { dx: 4, dy: 2, dz: 3, tag: 'wall' },
      { dx: 0, dy: 2, dz: 4, tag: 'trim' }, { dx: 1, dy: 2, dz: 4, tag: 'wall' }, { dx: 2, dy: 2, dz: 4, tag: 'wall' }, { dx: 3, dy: 2, dz: 4, tag: 'wall' }, { dx: 4, dy: 2, dz: 4, tag: 'trim' },
      // Layer 3 battlements (crenelations!)
      { dx: 0, dy: 3, dz: 0, tag: 'wall' }, { dx: 2, dy: 3, dz: 0, tag: 'wall' }, { dx: 4, dy: 3, dz: 0, tag: 'wall' },
      { dx: 0, dy: 3, dz: 2, tag: 'wall' }, { dx: 4, dy: 3, dz: 2, tag: 'wall' },
      { dx: 0, dy: 3, dz: 4, tag: 'wall' }, { dx: 2, dy: 3, dz: 4, tag: 'wall' }, { dx: 4, dy: 3, dz: 4, tag: 'wall' },
    ],
  },

  starter_shelter: {
    id: 'starter_shelter',
    name: 'Spec Starter Shelter (7x5x7 Furnished)',
    category: 'base',
    inspirationUrl: 'https://www.minecraft.net/en-us/minecraft-tips-for-beginners',
    vibe: '7x5x7 enclosed survival shelter with solid floor, roof cap, front door, crafting table, furnace, double chest, bed, and 4 interior wall torches',
    dimensions: { width: 7, depth: 7, height: 5 },
    materialsNeeded: { cobblestone: 96, planks: 48, wooden_door: 1, bed: 1, crafting_table: 1, furnace: 1, chest: 2, torch: 4 },
    blocks: [
      // dy=0: Full solid 7x7 floor + 3-wide front walkway leading straight to doorway (dx=2..4, dz=-1..-3)
      ...Array.from({ length: 7 }, (_, dz) =>
        Array.from({ length: 7 }, (_, dx) => ({ dx, dy: 0, dz, tag: dx === 0 || dx === 6 || dz === 0 || dz === 6 ? 'wall' : 'wood' }))
      ).flat(),
      { dx: 2, dy: 0, dz: -1, tag: 'wall' }, { dx: 3, dy: 0, dz: -1, tag: 'wall' }, { dx: 4, dy: 0, dz: -1, tag: 'wall' },
      { dx: 2, dy: 0, dz: -2, tag: 'wall' }, { dx: 3, dy: 0, dz: -2, tag: 'wall' }, { dx: 4, dy: 0, dz: -2, tag: 'wall' },
      { dx: 2, dy: 0, dz: -3, tag: 'wall' }, { dx: 3, dy: 0, dz: -3, tag: 'wall' }, { dx: 4, dy: 0, dz: -3, tag: 'wall' },
      // dy=1..3: Perimeter walls leaving doorway at (3, 1..2, 0)
      ...[1, 2, 3].flatMap((dy) => {
        const ring = [];
        for (let dx = 0; dx <= 6; dx++) {
          if (!(dx === 3 && (dy === 1 || dy === 2))) ring.push({ dx, dy, dz: 0, tag: dx === 0 || dx === 6 ? 'trim' : 'wall' });
          ring.push({ dx, dy, dz: 6, tag: dx === 0 || dx === 6 ? 'trim' : 'wall' });
        }
        for (let dz = 1; dz <= 5; dz++) {
          ring.push({ dx: 0, dy, dz, tag: 'wall' });
          ring.push({ dx: 6, dy, dz, tag: 'wall' });
        }
        return ring;
      }),
      // Door + Interior stations on top of floor (dy=1) + corner torches (dy=3)
      { dx: 3, dy: 1, dz: 0, tag: 'door', optional: true },
      { dx: 1, dy: 1, dz: 5, tag: 'crafting_table', optional: true },
      { dx: 2, dy: 1, dz: 5, tag: 'furnace', optional: true },
      { dx: 4, dy: 1, dz: 5, tag: 'chest', optional: true },
      { dx: 5, dy: 1, dz: 5, tag: 'chest', optional: true },
      { dx: 1, dy: 1, dz: 2, tag: 'bed', optional: true },
      { dx: 1, dy: 2, dz: 1, tag: 'light', optional: true },
      { dx: 5, dy: 2, dz: 1, tag: 'light', optional: true },
      // dy=4: Roof perimeter cap
      ...[0, 1, 2, 3, 4, 5, 6].map((dx) => ({ dx, dy: 4, dz: 0, tag: 'wall' })),
      ...[0, 1, 2, 3, 4, 5, 6].map((dx) => ({ dx, dy: 4, dz: 6, tag: 'wall' })),
      ...[1, 2, 3, 4, 5].map((dz) => ({ dx: 0, dy: 4, dz, tag: 'wall' })),
      ...[1, 2, 3, 4, 5].map((dz) => ({ dx: 6, dy: 4, dz, tag: 'wall' })),
    ],
  },

  nether_portal: {
    id: 'nether_portal',
    name: 'Nether Portal Frame (4x5)',
    category: 'endgame',
    inspirationUrl: 'https://www.minecraft.net/en-us/minecraft-tips-for-beginners',
    vibe: 'standard 10-obsidian 4x5 Nether portal frame ready to ignite with flint and steel',
    dimensions: { width: 4, depth: 1, height: 5 },
    materialsNeeded: { obsidian: 10, flint_and_steel: 1 },
    blocks: [
      { dx: 1, dy: 0, dz: 0, tag: 'obsidian' }, { dx: 2, dy: 0, dz: 0, tag: 'obsidian' },
      { dx: 0, dy: 1, dz: 0, tag: 'obsidian' }, { dx: 3, dy: 1, dz: 0, tag: 'obsidian' },
      { dx: 0, dy: 2, dz: 0, tag: 'obsidian' }, { dx: 3, dy: 2, dz: 0, tag: 'obsidian' },
      { dx: 0, dy: 3, dz: 0, tag: 'obsidian' }, { dx: 3, dy: 3, dz: 0, tag: 'obsidian' },
      { dx: 1, dy: 4, dz: 0, tag: 'obsidian' }, { dx: 2, dy: 4, dz: 0, tag: 'obsidian' },
    ],
  },

  storage_module: {
    id: 'storage_module',
    name: '4-Bay Double Chest Storage Wall',
    category: 'storage',
    inspirationUrl: 'https://www.minecraft.net/en-us/minecraft-tips-for-beginners',
    vibe: '4-wide stacked storage chest bay with stone backdrop for organized survival loot',
    dimensions: { width: 6, depth: 2, height: 3 },
    materialsNeeded: { stone_bricks: 18, chest: 8, torch: 2 },
    blocks: [
      { dx: 0, dy: 0, dz: 0, tag: 'trim' }, { dx: 1, dy: 0, dz: 0, tag: 'wall' }, { dx: 2, dy: 0, dz: 0, tag: 'wall' }, { dx: 3, dy: 0, dz: 0, tag: 'wall' }, { dx: 4, dy: 0, dz: 0, tag: 'wall' }, { dx: 5, dy: 0, dz: 0, tag: 'trim' },
      { dx: 1, dy: 0, dz: 1, tag: 'chest', optional: true }, { dx: 2, dy: 0, dz: 1, tag: 'chest', optional: true }, { dx: 3, dy: 0, dz: 1, tag: 'chest', optional: true }, { dx: 4, dy: 0, dz: 1, tag: 'chest', optional: true },
      { dx: 0, dy: 1, dz: 0, tag: 'trim' }, { dx: 1, dy: 1, dz: 0, tag: 'wall' }, { dx: 2, dy: 1, dz: 0, tag: 'wall' }, { dx: 3, dy: 1, dz: 0, tag: 'wall' }, { dx: 4, dy: 1, dz: 0, tag: 'wall' }, { dx: 5, dy: 1, dz: 0, tag: 'trim' },
      { dx: 1, dy: 1, dz: 1, tag: 'chest', optional: true }, { dx: 2, dy: 1, dz: 1, tag: 'chest', optional: true }, { dx: 3, dy: 1, dz: 1, tag: 'chest', optional: true }, { dx: 4, dy: 1, dz: 1, tag: 'chest', optional: true },
      { dx: 0, dy: 2, dz: 0, tag: 'light', optional: true }, { dx: 5, dy: 2, dz: 0, tag: 'light', optional: true },
    ],
  },

  enchanting_room: {
    id: 'enchanting_room',
    name: 'Level-30 Enchanting Room (5x5)',
    category: 'endgame',
    inspirationUrl: 'https://www.minecraft.net/en-us/minecraft-tips-for-beginners',
    vibe: '5x5 enchanting sanctuary with center enchanting table, clear 1-block air ring, and 15 bookshelves on the perimeter',
    dimensions: { width: 5, depth: 5, height: 3 },
    materialsNeeded: { wood: 25, bookshelf: 15, enchanting_table: 1 },
    blocks: [
      // Solid 5x5 wooden floor
      ...Array.from({ length: 5 }, (_, dz) =>
        Array.from({ length: 5 }, (_, dx) => ({ dx, dy: 0, dz, tag: 'wood' }))
      ).flat(),
      // Center enchanting table at (2,1,2) + 15 bookshelves on outer perimeter keeping (1..3,1..2,1..3) clear!
      { dx: 2, dy: 1, dz: 2, tag: 'enchanting_table', optional: true },
      { dx: 0, dy: 1, dz: 0, tag: 'bookshelf', optional: true }, { dx: 1, dy: 1, dz: 0, tag: 'bookshelf', optional: true }, { dx: 2, dy: 1, dz: 0, tag: 'bookshelf', optional: true }, { dx: 3, dy: 1, dz: 0, tag: 'bookshelf', optional: true }, { dx: 4, dy: 1, dz: 0, tag: 'bookshelf', optional: true },
      { dx: 0, dy: 1, dz: 1, tag: 'bookshelf', optional: true }, { dx: 0, dy: 1, dz: 2, tag: 'bookshelf', optional: true }, { dx: 0, dy: 1, dz: 3, tag: 'bookshelf', optional: true }, { dx: 0, dy: 1, dz: 4, tag: 'bookshelf', optional: true },
      { dx: 4, dy: 1, dz: 1, tag: 'bookshelf', optional: true }, { dx: 4, dy: 1, dz: 2, tag: 'bookshelf', optional: true }, { dx: 4, dy: 1, dz: 3, tag: 'bookshelf', optional: true }, { dx: 4, dy: 1, dz: 4, tag: 'bookshelf', optional: true },
      { dx: 1, dy: 1, dz: 4, tag: 'bookshelf', optional: true }, { dx: 3, dy: 1, dz: 4, tag: 'bookshelf', optional: true },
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
  if (!idOrQuery) return BLUEPRINTS.steve_base;
  const q = String(idOrQuery).toLowerCase().replace(/[\s-]+/g, '_');
  if (BLUEPRINTS[q]) return BLUEPRINTS[q];
  return (
    Object.values(BLUEPRINTS).find(
      (b) => b.id.includes(q) || b.name.toLowerCase().includes(q.replace(/_/g, ' '))
    ) || null
  );
}
