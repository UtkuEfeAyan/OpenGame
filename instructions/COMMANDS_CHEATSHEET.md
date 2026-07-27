# Commands Cheat Sheet

Common workflows and prompt patterns for OpenGame.

## Quick Start Workflows

### 1. Generate Game from Scratch (AI Assets)

```bash
cd my-game
npm start -- -p "Build a sci-fi space shooter game" --yolo
```

**What happens**:
1. Agent classifies game type → `top_down`
2. Agent generates GDD with asset specs
3. Agent calls `generate_game_assets` for all assets
4. Agent writes code using templates
5. Agent builds and verifies

**APIs needed**: Main LLM + Image + Video + Audio

---

### 2. Generate Game with Your GDD

```bash
# Place GAME_DESIGN.md in my-game/
cd my-game
npm start -- -p "Build from GAME_DESIGN.md" --yolo
```

**What happens**:
1. Agent reads existing GDD (skips generation)
2. Agent extracts archetype from GDD
3. Agent generates assets per GDD specs
4. Agent implements game

**APIs needed**: Main LLM + Image + Audio

---

### 3. Generate Game with Your Assets

```bash
# Place assets in my-game/my-assets/
cd my-game
npm start -- -p "Build a fishing game using my assets from ./my-assets/" --yolo
```

**What happens**:
1. Agent classifies game type
2. Agent generates GDD
3. Agent calls `scan_assets` to import your assets
4. Agent writes code using your asset keys

**APIs needed**: Main LLM only

---

### 4. Generate Game with Your GDD + Assets

```bash
# Place GAME_DESIGN.md and assets
cd my-game
npm start -- -p "Build from GAME_DESIGN.md using my assets from ./my-assets/" --yolo
```

**What happens**:
1. Agent reads GDD (skips generation)
2. Agent scans your assets (skips generation)
3. Agent writes code using your GDD + assets

**APIs needed**: Main LLM only

---

## Asset Discovery Workflow

### Step 1: Discover Available Assets

```
discover_assets({ game_concept: "sci-fi space shooter" })
```

**Output**: Matching asset packs with file counts and suggestions

### Step 2: View Full Inventory

```
discover_assets({ game_concept: "any", show_full_inventory: true })
```

**Output**: All 38 visual + 8 audio asset packs

### Step 3: Scan Selected Packs

```
scan_assets({ source_dir: "../assets/Visual Assets/kenney_sci-fi-rts" })
scan_assets({ source_dir: "../assets/Audio Assets/kenney_sci-fi-sounds" })
```

**Output**: Assets copied to `public/assets/`, `asset-pack.json` built

### Step 4: Build Game

```
npm start -- -p "Build using my scanned assets" --yolo
```

---

## Debug and Iterate Workflows

### Fix Build Errors

```bash
cd my-game
npm start -- -p "Run debug skill to fix all TypeScript errors" --yolo
```

### Fix Runtime Errors

```bash
npm start -- -p "Debug and fix runtime errors: texture not found, animation missing" --yolo
```

### Add Features

```bash
npm start -- -p "Add a leaderboard system with localStorage persistence" --yolo
```

### Improve Gameplay

```bash
npm start -- -p "Make fishing mechanic more engaging: add tension meter for rare fish" --yolo
```

### Polish UI

```bash
npm start -- -p "Improve all UI screens with transitions and better typography" --yolo
```

### Balance Game

```bash
npm start -- -p "Rebalance economy: make progression smoother, adjust fish values" --yolo
```

---

## Template Evolution Workflow

### After Completing a Game

```bash
cd agent-test/template-skill
npx tsx scripts/evolve.ts ../../my-game/
```

### Check Template Status

```bash
npx tsx scripts/status.ts
```

---

## Prompt Patterns

### Pattern: Specify Archetype

```
"Build a platformer game with Mario-style mechanics"
"Create a top-down Zelda-like adventure"
"Make a grid-based puzzle game like Sokoban"
"Build a tower defense game with wave spawning"
"Create a card battle game with UI panels"
```

### Pattern: Reference Assets

```
"Use assets from ../assets/Visual Assets/kenney_space-kit/"
"Import my sprites from ./my-assets/ folder"
"Use the sci-fi asset pack for spaceships"
```

### Pattern: Reference GDD

```
"Build from GAME_DESIGN.md"
"Follow the specs in my GDD file"
"Use the fishing game design document"
```

### Pattern: Invoke Skills

```
"Run debug skill to fix errors"
"Use template skill to extract patterns"
"Debug and then evolve templates"
```

### Pattern: Combine Options

```
"Build from GAME_DESIGN.md using my assets, then debug and fix all errors"
"Discover assets for a fishing game, scan the fish pack, then build"
"Generate GDD, use my assets for player, generate the rest, then debug"
```

---

## CLI Commands Reference

### Start Interactive Session

```bash
cd my-game
npm start
```

### Start Autonomous (Headless)

```bash
cd my-game
npm start -- -p "your prompt" --yolo
```

**Flags**:
- `-p "prompt"` - Run with prompt (non-interactive)
- `--yolo` - Auto-approve all tool calls
- `--model <name>` - Specify model
- `--max-turns <n>` - Limit conversation turns

### Build Project

```bash
npm run build
```

### Run Dev Server

```bash
npm run dev
```

### Run Tests

```bash
npm run test
```

---

## Tool Reference

### Asset Tools

| Tool | Purpose | Example |
|------|---------|---------|
| `discover_assets` | Find matching asset packs | `discover_assets({ game_concept: "sci-fi" })` |
| `scan_assets` | Import user assets | `scan_assets({ source_dir: "./my-assets" })` |
| `generate_game_assets` | AI-generate assets | `generate_game_assets({ assets: [...] })` |
| `generate_tilemap` | Convert ASCII to tilemap | `generate_tilemap({ tileset_key: "..." })` |

### GDD Tools

| Tool | Purpose | Example |
|------|---------|---------|
| `classify_game_type` | Detect archetype | `classify_game_type({ game_description: "..." })` |
| `generate_gdd` | Generate game design | `generate_gdd({ raw_user_requirement: "..." })` |

### Code Tools

| Tool | Purpose |
|------|---------|
| `edit` | Edit existing files |
| `write_file` | Create new files |
| `read_file` | Read file contents |
| `grep_search` | Search code |
| `glob` | Find files |
| `run_shell_command` | Execute commands |

---

## Environment Variables

### Main LLM (Required)

```bash
export OPENAI_API_KEY=sk-...
export OPENAI_BASE_URL=https://api.openai.com/v1
export OPENAI_MODEL=gpt-4o
```

### Asset Generation (Optional)

```bash
# Image generation
export OPENGAME_IMAGE_PROVIDER=tongyi
export OPENGAME_IMAGE_API_KEY=sk-...

# Video generation
export OPENGAME_VIDEO_PROVIDER=doubao
export OPENGAME_VIDEO_API_KEY=...

# Audio generation
export OPENGAME_AUDIO_PROVIDER=tongyi
export OPENGAME_AUDIO_API_KEY=sk-...

# Reasoning (for GDD)
export OPENGAME_REASONING_PROVIDER=openai-compat
export OPENGAME_REASONING_API_KEY=sk-...
```

**Note**: If you provide your own GDD + assets, you only need `OPENAI_API_KEY`.

---

## File Structure Reference

### Game Project

```
my-game/
├── GAME_DESIGN.md          # Your GDD (optional)
├── my-assets/              # Your assets (optional)
├── public/
│   └── assets/             # Imported/generated assets
│       ├── asset-pack.json
│       ├── animations.json
│       └── *.png, *.wav
├── src/
│   ├── main.ts             # Phaser config
│   ├── gameConfig.json     # Game parameters
│   ├── LevelManager.ts     # Level navigation
│   ├── scenes/             # Game scenes
│   ├── characters/         # Player/enemy classes
│   └── utils.ts            # Utilities
├── package.json
└── tsconfig.json
```

### OpenGame Root

```
OpenGame/
├── assets/                 # Asset library
│   ├── Visual Assets/      # 38 Kenney packs
│   └── Audio Assets/       # 8 Kenney packs
├── agent-test/
│   ├── templates/          # Game templates
│   ├── template-skill/     # Template evolution
│   └── debug-skill/        # Debug protocol
├── instructions/           # This folder
├── packages/
│   ├── core/               # Agent runtime
│   ├── cli/                # CLI interface
│   └── sdk-typescript/     # TypeScript SDK
└── docs/                   # Documentation
```
