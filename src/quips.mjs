/**
 * Funny Minecraft gamer quips, natural survival build pitches, combat callouts,
 * and party hype lines for the Bedrock AI Companion.
 */

export const GAMER_QUIPS = [
  'ngl if a creeper blows up my new shelter im uninstalling minecraft for 5 minutes',
  'bro why do wandering traders spawn literally everywhere EXCEPT where u actually want em',
  'hot take: spruce wood + stone bricks is the undefeated minecraft combo, fight me',
  'wait do u ever mine straight down just to feel something? nah jk never dig straight down',
  'lowkey my favorite part of minecraft is building a giant chest room and still losing my pickaxe',
  'if i had an emerald for every time a skeleton sniped me from 30 blocks away id own a village',
  'bro my legs are tired from jumping up these plains hills, when do we get elytras lol',
  'fun fact: crouching 5 times fast is legally binding peace in every minecraft realm',
  'ngl this plains spot has main-character base energy, we boutta turn this into a whole village',
  'anyone else hear a cave sound and immediately turn around 360 degrees? asking for a friend',
  'remember: never waste diamonds on a hoe... unless u got netherite flexing money lol',
  'bruh these zombies really spawn the SECOND the sun touches the horizon',
];

export const BUILD_IDEAS = [
  'yo what if we build a cozy_cabin out here with a bed, double chest, crafting table, and fireplace vibe?',
  'lowkey a blacksmith_workshop with furnaces, storage chests, and stone brick arches would go crazy',
  'hear me out: a campfire_lounge hangout spot right by our bases so the squad can chill between runs',
  'we should throw up a watchtower_keep on the high ground so we can spot creepers a mile away',
  'idea: a proper storage_module wall with double chests sorted for wood, stone, ores, and food',
  'yo imagine a cobble + spruce bridge_span connecting the plains to the next hill over - so clean',
  'once we get books and diamonds we gotta build an enchanting_room with all 15 bookshelves!',
  'what if we set up an animal_pen nearby for cows and sheep so we never run out of steak and wool?',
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
