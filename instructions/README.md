# OpenGame Instructions

Quick reference guides for using OpenGame's skills, templates, and tools.

## Contents

| File | Purpose |
|------|---------|
| [SKILLS_CHEATSHEET.md](./SKILLS_CHEATSHEET.md) | How to invoke and use skills |
| [TEMPLATES_CHEATSHEET.md](./TEMPLATES_CHEATSHEET.md) | Available templates and archetypes |
| [COMMANDS_CHEATSHEET.md](./COMMANDS_CHEATSHEET.md) | Common workflows and prompt patterns |
| [ASSETS_GUIDE.md](./ASSETS_GUIDE.md) | How to discover and use assets |

## Quick Start

```bash
# 1. Discover assets for your game concept
discover_assets({ game_concept: "sci-fi space shooter" })

# 2. Scan selected asset packs
scan_assets({ source_dir: "../assets/Visual Assets/kenney_sci-fi-rts" })

# 3. Generate game (with your GDD)
npm start -- -p "Build from GAME_DESIGN.md using my scanned assets" --yolo

# 4. Debug and fix
npm start -- -p "Run debug skill to fix all errors" --yolo
```

## Asset Library Location

```
OpenGame/assets/
├── Visual Assets/     # 38 Kenney visual packs
└── Audio Assets/      # 8 Kenney audio packs
```

## Templates Location

```
OpenGame/agent-test/templates/
├── core/              # Shared Phaser scaffolding
└── modules/           # 5 archetype-specific templates
    ├── platformer/
    ├── top_down/
    ├── grid_logic/
    ├── tower_defense/
    └── ui_heavy/
```

## Skills Location

```
OpenGame/agent-test/
├── template-skill/    # Template evolution system
└── debug-skill/       # Debug protocol system
```
