import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Authflow, Titles } = require('prismarine-auth');
const { RealmAPI } = require('prismarine-realms');
const { CURRENT_VERSION } = require('bedrock-protocol/src/options');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_PROFILES_FOLDER = path.resolve(__dirname, '..', 'auth-cache');

function parseArgs(argv) {
  const args = {
    username: process.env.MINECRAFT_USERNAME || 'BedrockAIBot',
    profilesFolder: process.env.MINECRAFT_AUTH_CACHE || DEFAULT_PROFILES_FOLDER,
    invite: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if ((flag === '--username' || flag === '-u') && argv[i + 1]) {
      args.username = argv[++i];
    } else if (flag === '--profiles-folder' && argv[i + 1]) {
      args.profilesFolder = path.resolve(argv[++i]);
    } else if (flag === '--invite' && argv[i + 1]) {
      args.invite = argv[++i];
    }
  }
  return args;
}

async function main() {
  const { username, profilesFolder, invite } = parseArgs(process.argv.slice(2));
  console.log(`Authenticating Bedrock profile "${username}" (cache: ${profilesFolder})...`);

  const authflow = new Authflow(
    username,
    profilesFolder,
    {
      authTitle: Titles.MinecraftNintendoSwitch,
      deviceType: 'Nintendo',
      flow: 'live',
    },
    (codeData) => {
      console.log('\n============================================================');
      console.log('MICROSOFT / XBOX SIGN-IN REQUIRED');
      console.log(`1. Open: ${codeData.verification_uri}`);
      console.log(`2. Enter code: ${codeData.user_code}`);
      console.log(`3. Sign in with the Microsoft/Xbox account for "${username}"`);
      console.log('============================================================\n');
    }
  );

  // Obtain Xbox Live token first to verify identity & cache credentials
  const xboxToken = await authflow.getXboxToken('https://pocket.realms.minecraft.net/');
  console.log('Xbox Live authentication succeeded!');
  console.log(`User Hash: ${xboxToken.userHash ? 'OK' : 'none'}`);

  const version = CURRENT_VERSION.startsWith('1.') ? CURRENT_VERSION : `1.${CURRENT_VERSION}`;
  const api = RealmAPI.from(authflow, 'bedrock', { minecraftVersion: version });

  if (invite) {
    console.log(`Checking/accepting Realm invite: ${invite}`);
    const invitedRealm = await api.getRealmFromInvite(invite);
    console.log(`Accepted/found Realm: [${invitedRealm.id}] ${invitedRealm.name} (state: ${invitedRealm.state})`);
  }

  const realms = await api.getRealms();
  if (!realms.length) {
    console.log('\nNo Bedrock Realms found for this account yet.');
    console.log('Make sure you have invited this gamertag to your Realm (or pass --invite <realms.gg/CODE>).');
  } else {
    console.log(`\nFound ${realms.length} Bedrock Realm(s):`);
    for (const r of realms) {
      console.log(`  - ID: ${r.id} | Name: "${r.name}" | State: ${r.state} | Expired: ${r.expired} | Owner: ${r.owner || 'unknown'}`);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error('Authentication failed:', err?.message || err);
    process.exit(1);
  });
}
