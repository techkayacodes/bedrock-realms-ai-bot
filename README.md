# Bedrock Realms AI Companion & MCP Server

Give an AI its **own Xbox Live / Minecraft: Bedrock Edition account** and let it join your live **Minecraft Bedrock Realm** — chatting like a real gamer buddy, following you around, guarding against mobs with a sword, scooping up loot, running co-op quests, and placing real blocks from build blueprints **24/7 in the cloud for \$0/month** (or controlled directly via **MCP** in Google Antigravity / Claude Desktop).

> Built on PrismarineJS's `bedrock-protocol` (Bedrock `1.26.70`, NetherNet WebRTC + RakNet, Xbox Live OAuth), `@modelcontextprotocol/sdk`, and **Gemini (`gemini-3.5-flash-lite`)** — with **hard-coded anti-grief Protected Zones** so your AI teammate never destroys your base.

---

## Architecture

```mermaid
flowchart LR
    U["You in Minecraft Bedrock Realm"] <-->|"Live Chat, Movement, Combat, Building"| R["Mojang Bedrock Realm (1.26.70 NetherNet)"]
    R <-->|"bedrock-protocol + Xbox Live OAuth"| B["BedrockRealmBot (src/bot.mjs)"]
    B <-->|"Protected Zones & Wild-Wood Buffer"| S["WorldRules (src/rules.mjs)"]
    B <-->|"11 Modes, 18 Blueprints, Crafting, Quests"| AI["Autonomous Gamer Brain (src/brain.mjs)"]
    AI <-->|"Hybrid: Gemini Flash-Lite + Claude Sonnet / OpenAI"| LLM["Gemini / Claude / OpenAI / Ollama"]
    AI <-->|"Obsidian Markdown Vault & Danger-Zones"| MEM["Second Brain (memory/*.md)"]
    MCP["Antigravity / Claude MCP Client"] -.->|"Option A: Local Stdio MCP - 41 tools"| B
    CLOUD["Oracle Cloud Always Free VM + Docker + Tailscale"] -.->|"Option B: 24/7 Cloud Daemon"| B
```

---

## Features (v5.0.0 — Full Bedrock Crafting, Armor/Shield Equipping, 6-Stage Survival AI & Priority Member Chat!)

### Hybrid 2-Tier AI Brain, Natural Play & Obsidian Second Brain (`memory/*.md`)
* **Top-Priority Squad Chat (No `!` Needed):** Every chat message from squad members is queued with top priority (never dropped while wandering or bantering!), immediately preempts background ambient chatter, and routes through **Claude Sonnet (`claude-sonnet-5-5`)** to execute real in-game actions from plain English (*"follow Player2"*, *"craft a stone pickaxe"*, *"put on your armor and shield"*, *"build a starter shelter here"*).
* **Real Bedrock Crafting, Armor, Offhand Shield & Item Usage:** Indexes live Bedrock `1.26.70` `crafting_data` recipes directly from your Realm! Crafts items in 2×2 inventory grid anywhere or opens/places a 3×3 Crafting Table via real `item_stack_request` (`craft_recipe` + `consume` + `place`), equips best armor sets (`armor` container) + Shield/Totem (`offhand` container), places torches, sleeps in nearby beds, and eats food automatically.
* **6-Stage Official Survival Progression:** Follows the full Day-1-to-Endgame progression (Wood → Stone Tools & Shelter → Iron Gear & Shield → Diamonds at `Y=-57` → Nether & Brewing → Endgame), persisted in `memory/Survival-Guide.md`.
* **Tier 1 (Fast Banter) + Tier 2 (Deep Strategist):** Uses free **Gemini Flash-Lite** for casual ambient banter (with failover to **Claude Haiku 5.5**) and **Claude Sonnet 5.5** (with Anthropic prompt caching, paused at \$0 when nobody is online!) for strategic planning and member action execution.
* **Obsidian Second Brain (`memory/*.md`):** Automatically writes interconnected Markdown notes with YAML frontmatter & `[[wikilinks]]` (`index.md`, `Survival-Guide.md`, `Players.md`, `<Player>.md`, `Locations.md`, `Steve-Cabin.md`, `Danger-Zones.md`, `Survival-Journal.md`, `Lessons-Learned.md`) — open the folder directly in Obsidian to view Steve's live **Graph View**!
* **Automatic Danger-Zone / Ravine Avoidance:** Logs exact coordinates of every death into `Danger-Zones.md` and actively steers away from past death pits.

### 11 Autonomous Behavior Modes
Switch modes right inside Minecraft chat (`!mode <name>`), in plain English (*"yo switch to guard mode"*), or via MCP (`minecraft_set_mode`):

| Mode | In-Game Command | What the Bot Does |
| :--- | :--- | :--- |
| **`casual`** *(default)* | `!mode casual` | **Autonomous self-directed objective planner** — automatically sets its own survival objectives and switches between `mybase` (builds its own 7×7 survival cabin & restocks mats from Homebase supply chests), `guard` (hostiles nearby), `store_loot` (stashes excess items in chests), `collect` (scoops up dropped loot), `build`, `scout`, `freeroam`, and `follow` |
| **`mybase`** | `!mybase` | **Build Steve's Own Base** — picks a safe plot inside an Approved Build Zone, travels to Homebase Supply Chests (`!setsupply`) to withdraw cobble/wood/food/tools when low, and constructs a 7×7 survival cabin (`steve_base`) layer-by-layer (progress persisted across restarts!) |
| **`follow`** | `!mode follow` | Continuously tracks and follows you with auto-jump up hills and stairs |
| **`freeroam`** | `!mode freeroam` | Explores nearby terrain on its own (24-block safety leash so it never gets lost) |
| **`collect`** | `!mode collect` | Loot goblin mode — scans 22 blocks for dropped items, sprints over to scoop them up, and tracks survival tool goals |
| **`build`** | `!mode build` | Builds the selected blueprint **block-by-block** strictly inside Approved Build Zones using real Bedrock `1.26.x` `inventory_transaction` block placement |
| **`guard`** | `!mode guard` | Bodyguard mode — equips best sword, calls out nearby zombies/skeletons/creepers, backs off from creepers, and melee-attacks hostiles in reach |
| **`party`** | `!mode party` | Celebration mode — crouch-spam dancing, 360° spin-jumps, waving, and hype quips |
| **`scout`** | `!mode scout` | Wide 40-block recon — explores and reports coordinates of hostiles, animals, villagers, and landmarks |
| **`quest`** | `!mode quest` | Runs the active co-op adventure with you |
| **`afk`** | `!mode afk` | Parks safely, crouches, and stays quiet until spoken to |

### 18 Real Buildable Blueprints (`!blueprint` / `!buildhere <name>` / `!mybase`)
Complete furnished structures with full solid floors, entryways/doors, windows, roof trim, and **dedicated interior corner bays** for Crafting Tables, Furnaces, Chests (auto-registered!), Beds, and Torches — **every block placement is checked against your Protected Zones & Approved Build Zones**:
* **Survival Bases & Furnished Structures:** `steve_base` (9×9 furnished survival cabin), `starter_shelter` (7×5×7 Day-1 furnished shelter), `cozy_cabin` (9×9 warm cabin), `blacksmith_workshop` (9×7 stone & furnace forge), `watchtower_keep` (5×5 multi-story lookout tower)
* **Functional Modules:** `storage_module` (4-bay chest wall), `enchanting_room` (5×5 room with 15 bookshelves & clear air ring), `nether_portal` (4×5 obsidian frame), `survival_outpost`, `watch_post`, `campfire_lounge`, `mini_storage_barn`, `animal_pen`, `bridge_span`, `beacon_monument`
* **Optional Farm Builds (only when requested):** `brictora_autofarm`, `brictora_autofarm_tier2`, `sugarcane_autofarm`

### 8 Interactive Co-Op Quests (`!quest list` / `!quest start <id>` / `!quest random`)
`autofarm` · `full_gear` · `mob_patrol` · `loot_goblin` · `plains_outpost` · `wild_lumber` · `animal_ranch` · `dance_party`

### Hard-Coded Anti-Grief Safety Guardrails (`world-rules.json`)
* **Protected Zones (`!protect Homebase 30`):** Code-level block on `digBlock` and `placeBlock` — even if an AI prompt asks to break a block in your base, the bot code refuses.
* **Wild-Wood Distance Buffer (`+25` blocks):** Prevents chopping decorative trees/wood near any Protected Zone.
* **Strict Approved Build Zones (`!buildzone OpenPlains 20`):** Bot only places blueprint blocks inside open areas you explicitly approve (and refuses to create a build zone overlapping a Protected Zone).

### Live In-Game Chat Commands
| Command | Action |
| :--- | :--- |
| `!help` | Show quick command summary |
| `!craft <item> [count]` | Craft an item using real Bedrock `1.26.x` recipes (2×2 anywhere or 3×3 Crafting Table) |
| `!armor` / `!shield` | Equip best armor set + Shield/Totem in offhand |
| `!use <item>` / `!torch` / `!sleep` | Use food/potion/bucket, place a torch, or click/sleep in a nearby bed |
| `!mode [name]` | Check or switch between all 11 modes |
| `!think` / `!plan` | Trigger an immediate **Claude Sonnet / Strategist** deep thinking cycle & save to Obsidian |
| `!memory` / `!note <text>` / `!danger` | Inspect Steve's Obsidian Second Brain, add a journal note, or view auto-avoided death zones |
| `!respawn` | Manual respawn nudge (also runs automatically 1s after any death!) |
| `!mybase [here\|status\|reset]` | Build Steve's own 7×7 survival base (auto-restocks mats from Homebase supply chests when low!) |
| `!setsupply [name] [x y z]` | Register a Homebase (or anywhere) Supply Chest Steve can safely open & take resources from without breaking blocks |
| `!restock [item]` / `!take [item]` | Immediately travel to a supply chest and withdraw cobble/wood/food/tools (or a specific item!) |
| `!objective [next\|mybase\|collect\|build\|store\|scout]` | View or nudge Steve's current self-directed `casual` mode objective |
| `!setchest [name] [x y z]` / `!chests` | Auto-detect (or manually save) a nearby storage chest for loot stashing |
| `!store` / `!stash` | Immediately walk to the nearest chest and deposit excess collected items (keeps tools, map, food & build blocks) |
| `!blueprint [name]` | List or select a blueprint |
| `!buildhere <name>` | Anchor a blueprint at your feet (must be inside an Approved Build Zone) & start building |
| `!quest [list\|start <id>\|random\|done]` | Manage co-op quests |
| `!quip` / `!joke` / `!idea` | Trigger a funny gamer quip or creative build pitch |
| `!equip <sword\|axe\|pickaxe\|map\|blocks>` | Equip best matching hotbar item |
| `!eat` / `!heal` / `!cake` | Eat hotbar food OR placed cakes nearby to restore hunger & regen HP (also runs automatically!) |
| `!dance` / `!stop` | Instant crouch-spam dance / hold position |
| `!protect <name> [radius]` | Lock down an area so the bot never modifies blocks there |
| `!buildzone <name> [radius]` | Approve an open plains area for blueprint building |
| `!zones` · `!goals` · `!inv` · `!brain on\|off` | Inspect zones, survival checklist, inventory, or toggle AI brain |

---

## Quickstart (5 Minutes Locally)

### Prerequisites
* **Node.js 22+**
* A secondary **Microsoft / Xbox account** invited to your Minecraft Bedrock Realm
* A free-tier **Gemini API Key** from [aistudio.google.com/apikey](https://aistudio.google.com/apikey) *(or local Ollama)*

### 1. Clone & Install
```bash
git clone https://github.com/techkayacodes/bedrock-realms-ai-bot.git
cd bedrock-realms-ai-bot
npm install
```

### 2. Configure `.env` & `world-rules.json`
```bash
cp .env.example .env
cp world-rules.example.json world-rules.json
```
Edit `.env` and fill in:
* `GEMINI_API_KEY` — your Gemini API key
* `MINECRAFT_USERNAME` — your bot's Xbox Gamertag
* `OWNER_GAMERTAG` — your main Minecraft Gamertag
* `MINECRAFT_REALM_NAME` (or `MINECRAFT_REALM_ID` after Step 3)

### 3. One-Time Xbox Live Device Login
Run the auth helper *(tip: open the Microsoft link in an **InPrivate/Incognito** window so you sign into your **bot** Xbox account, not your personal account!)*:
```bash
npm run auth -- --username YourBotGamertag
```
It caches OAuth tokens securely inside `auth-cache/` (gitignored) and prints your **Realm ID**. Paste that ID into `MINECRAFT_REALM_ID` in `.env`.

### 4. Run Option A — Standalone Autonomous Bot (`npm run daemon`)
```bash
npm run daemon
```
*(Make sure the bot's Xbox account is NOT currently logged into the Realm on another device, otherwise Realms returns `server_id_conflict`.)*

### 5. Run Option B — Connect as an MCP Server (Google Antigravity / Claude Desktop)
Add to `~/.gemini/config/mcp_config.json` (Antigravity) or `claude_desktop_config.json` (Claude Desktop):
```json
{
  "mcpServers": {
    "minecraft-bedrock": {
      "command": "node",
      "args": [
        "/ABSOLUTE/PATH/TO/bedrock-realms-ai-bot/src/index.mjs",
        "--username",
        "YourBotGamertag",
        "--realm-id",
        "YOUR_REALM_ID"
      ]
    }
  }
}
```
Exposes **41 MCP tools** (`minecraft_connect`, `minecraft_craft_item`, `minecraft_equip_armor`, `minecraft_use_item`, `minecraft_set_mode`, `minecraft_read_memory`, `minecraft_strategize`, `minecraft_build_own_base`, `minecraft_set_supply_chest`, `minecraft_restock_from_chest`, `minecraft_set_chest`, `minecraft_store_inventory`, `minecraft_eat`, `minecraft_quest_control`, `minecraft_emote`, `minecraft_equip_best`, `minecraft_place_block`, `minecraft_dig_block`, `minecraft_get_inventory`, `minecraft_add_protected_zone`, `minecraft_add_build_zone`, `minecraft_set_blueprint`, etc.).

---

## \$0/Month 24/7 Cloud Hosting (Oracle Cloud Always Free + Docker + Tailscale)

Run your bot **24/7 completely independent of your home PC** using Oracle Cloud's Always Free tier + Docker + your private Tailscale network:

### 1. Create an Oracle Cloud Always Free VM
1. Sign up at [cloud.oracle.com](https://cloud.oracle.com) (Always Free tier).
2. Create a Compute Instance:
   * **OS Image:** `Canonical Ubuntu 24.04` *(Always Free-eligible)*
   * **Shape:** `VM.Standard.E2.1.Micro` *(Always Free-eligible, 1 GB RAM — plenty for this ~90 MB Node bot!)* or `VM.Standard.A1.Flex` if in capacity
   * **Networking:** Default VCN & public subnet with public IPv4
   * **SSH Keys:** Paste your local SSH public key (`ssh-keygen -t ed25519`)

### 2. Bootstrap Swap, Docker, and Tailscale on the VM
SSH into your new VM (`ssh ubuntu@<VM_PUBLIC_IP>`), clone this repo, and run the 1-command setup script:
```bash
git clone https://github.com/techkayacodes/bedrock-realms-ai-bot.git ~/steve-bot
cd ~/steve-bot
bash deploy/setup-vm.sh
```

### 3. Join Your Private Tailscale Mesh
```bash
sudo tailscale up --ssh --hostname bedrock-bot-cloud
```
Approve the link in your browser — your cloud VM is now privately reachable from any device on your Tailscale (`ssh ubuntu@bedrock-bot-cloud`)!

### 4. Copy Your Local Secrets & Auth Cache to the VM
From your local machine (after completing Step 3 `npm run auth` locally):
```bash
scp .env world-rules.json ubuntu@bedrock-bot-cloud:~/steve-bot/
scp -r auth-cache ubuntu@bedrock-bot-cloud:~/steve-bot/
```

### 5. Launch 24/7 in Docker!
```bash
ssh ubuntu@bedrock-bot-cloud "cd ~/steve-bot && sudo docker compose up -d --build"
```
Watch live logs anytime:
```bash
ssh ubuntu@bedrock-bot-cloud "sudo docker logs -f --tail 40 bedrock-ai-bot"
```
*(Note: Keep local Antigravity MCP disconnected while the cloud container is running so Mojang Realms doesn't see two logins on the same Xbox account.)*

---

## Technical Notes (Bedrock `1.26.x` Protocol)
* **Player Simulation Handshake:** Modern Bedrock `1.26.x` Realms ignore movement/equipment until the client sends `serverbound_loading_screen` (`type: 1`, then `type: 2`) and `respawn` (`state: 2`) after join.
* **Real Block Placement:** Uses the 3-step `player_action (start_item_use_on)` → `inventory_transaction (item_use / click_block)` with auto-probed ground `block_runtime_id` from `update_block` → `player_action (stop_item_use_on)`.
* **Auto-Eat & Cake Support:** Automatically eats hand-held food (`item_use click_air` → `completed_using_item` → `item_release`) AND scans/right-clicks placed cakes around the bot's feet (or places a hotbar cake in safe zones) to restore hunger & regenerate HP.
* **Classic Mojangles Chat Font:** Strips non-ASCII emojis/curly punctuation so Bedrock always renders bot chat in the normal thick Minecraft font (no thin Unicode fallback or `[?]` boxes).
* **Chest Stashing (`item_stack_request`):** Opens nearby registered/auto-detected chests (or safely places a hotbar chest inside an Approved Build Zone), transfers excess items using Bedrock `1.26.70` `item_stack_request` `place` actions (`legacy_type_id: 1`, odd negative `request_id`), and cleanly closes via `container_close`.
* **Custom 64×64 Movie Steve Skin (`skins/movie-steve.png`):** Automatically injects a custom Minecraft Movie Steve skin (`src/skin.mjs`) into the Bedrock `clientData` JWT on join (or swap any `64x64` PNG via `MINECRAFT_SKIN_PATH`). Note: players in your Realm must have **Settings → General → Only Allow Trusted Skins** turned **OFF** to see custom non-Marketplace skins!
* **Pure-JS Cloud Networking:** Uses `jsp-raknet` + `werift` WebRTC NetherNet so Docker builds cleanly with `--ignore-scripts` and zero C++ toolchain needed.

---

## License
MIT © 2026 [techkayacodes](https://github.com/techkayacodes)
