/**
 * Standalone 24/7 Cloud Daemon entrypoint for Bedrock AI Companion.
 * Run on any cloud VPS / Docker container (Oracle Cloud Always-Free, Fly.io, Railway, etc.)
 * with NO dependency on your desktop PC!
 *
 * Usage:
 *   node src/daemon.mjs --username <XboxGamertag> --realm-id <RealmID> --mode casual
 */
import { BedrockRealmBot, DEFAULT_PROFILES_FOLDER } from './bot.mjs';
import { WorldRules } from './rules.mjs';
import { SteveBrain } from './brain.mjs';

function parseArgs(argv) {
  const cfg = {
    username: process.env.MINECRAFT_USERNAME || 'BedrockAIBot',
    profilesFolder: process.env.MINECRAFT_AUTH_CACHE || DEFAULT_PROFILES_FOLDER,
    realmId: process.env.MINECRAFT_REALM_ID || '',
    realmName: process.env.MINECRAFT_REALM_NAME || '',
    mode: process.env.STEVE_MODE || 'casual',
  };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--username' && argv[i + 1]) cfg.username = argv[++i];
    else if (argv[i] === '--profiles-folder' && argv[i + 1]) cfg.profilesFolder = argv[++i];
    else if (argv[i] === '--realm-id' && argv[i + 1]) cfg.realmId = argv[++i];
    else if (argv[i] === '--realm-name' && argv[i + 1]) cfg.realmName = argv[++i];
    else if (argv[i] === '--mode' && argv[i + 1]) cfg.mode = argv[++i];
  }
  return cfg;
}

const cfg = parseArgs(process.argv.slice(2));
const rules = new WorldRules();
let brain = null;

const bot = new BedrockRealmBot({
  username: cfg.username,
  profilesFolder: cfg.profilesFolder,
  rules,
  onChat: (entry) => brain?.onIncomingChat(entry),
  onHealthChange: (prev, next) => brain?.onHealthDrop(prev, next),
  onRespawn: (info) => brain?.onRespawned(info),
  onLog: (msg) => console.log(`[${new Date().toISOString()}] ${msg}`),
});

brain = new SteveBrain(bot, rules, {
  onLog: (msg) => console.log(`[${new Date().toISOString()}] [brain] ${msg}`),
});

let reconnectDelay = 5000;

async function connectLoop() {
  while (true) {
    try {
      const targetDesc = cfg.realmId ? `Realm ${cfg.realmId}` : cfg.realmName ? `Realm "${cfg.realmName}"` : 'first open Realm';
      console.log(`Connecting ${cfg.username} to ${targetDesc}...`);
      const status = await bot.connect({
        realmId: cfg.realmId || undefined,
        realmName: cfg.realmName || undefined,
        timeoutMs: 45000,
      });
      console.log(`Spawned as ${status.gamertag} at (${status.position.x}, ${status.position.y}, ${status.position.z})`);
      reconnectDelay = 5000;
      brain.start();
      brain.setMode(cfg.mode, { announce: true });

      await new Promise((resolve) => {
        bot.client?.once('close', resolve);
      });
      brain.stopTimers();
      console.log(`Disconnected. Reconnecting in ${reconnectDelay / 1000}s...`);
    } catch (err) {
      console.error(`Connection error: ${err?.message || err}. Retrying in ${reconnectDelay / 1000}s...`);
    }
    await new Promise((r) => setTimeout(r, reconnectDelay));
    reconnectDelay = Math.min(60000, reconnectDelay * 1.5);
  }
}

process.on('SIGINT', async () => {
  console.log('Shutting down cloud daemon...');
  brain.stop();
  await bot.disconnect();
  process.exit(0);
});

connectLoop();
