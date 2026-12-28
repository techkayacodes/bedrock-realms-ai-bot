/**
 * Funny Minecraft gamer quips, creative build pitches, combat callouts,
 * and party hype lines for the Bedrock AI Companion.
 */

export const GAMER_QUIPS = [
  'ngl if a creeper blows up our autofarm im uninstalling minecraft for 5 minutes',
  'bro why do wandering traders spawn literally everywhere EXCEPT where u actually want em',
  'hot take: spruce wood + stone bricks is the undefeated minecraft combo, fight me',
  'wait do u ever mine straight down just to feel something? nah jk never dig straight down',
  'lowkey my favorite part of minecraft is building a giant chest room and still losing my pickaxe',
  'if i had an emerald for every time a skeleton sniped me from 30 blocks away id own a village',
  'bro my legs are tired from jumping up these plains hills, when do we get elytras lol',
  'fun fact: crouching 5 times fast is legally binding peace in every minecraft realm',
  'ngl this plains spot has main-character base energy, we boutta turn this into a whole city',
  'anyone else hear a cave sound and immediately turn around 360 degrees? asking for a friend',
  'remember: never waste diamonds on a hoe... unless u got netherite flexing money lol',
  'bruh these zombies really spawn the SECOND the sun touches the horizon',
];

export const BUILD_IDEAS = [
  'hear me out: giant tiered Brictora autofarm cascading down the hill into a whole storage barn',
  'yo what if we build a cozy campfire_lounge right next to the autofarm so the squad has a hangout spot?',
  'lowkey we need a watch_post tower by the plains so we can snipe creepers before they ruin our farm',
  'idea: a mini_storage_barn with chests for wheat, seeds, stone, and wood right by the flush trench',
  'yo imagine a cobble + spruce bridge_span connecting the plains to the next hill over — clean af',
  'we should throw down a beacon_monument pedestal out here once we finish the autofarm, total flex',
  'what if we add an animal_pen right next to the wheat farm so we have infinite bread AND steak?',
  'yo lets build a sugarcane_autofarm next so we have infinite paper for villager trades & rockets!',
];

export const PARTY_QUIPS = [
  'LETS GOOOO crouch spam dance activated!!',
  'W build!! W realm!! W squad!!',
  'spin jump unlocked, catch these moves chief lol',
  'crouch spam = instant serotonin fr',
  'yo clip this for the youtube video!!',
  'we literally unstoppable on this realm ngl',
];

export const GUARD_CALLOUTS = [
  (mob, dist) => `YO ${mob} ${dist}m away!! sword out, got ur back!`,
  (mob, dist) => `heads up!! ${mob} creeping up at ${dist}m, swinging on sight!`,
  (mob, dist) => `bruh ${mob} at ${dist}m really thought it could pull up here lol`,
];

export function randomPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
