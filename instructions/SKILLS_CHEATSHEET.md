# Skills Cheat Sheet

How to invoke and use OpenGame's skills in your prompts.

## Debug Skill

Automatically finds and fixes build/runtime errors using a living protocol.

### Invocation Prompts

```
# Basic debug
"Run the debug skill to fix all errors"

# Debug with dev server
"Run debug skill and start dev server to verify"

# Debug specific file
"Debug and fix errors in FishingScene.ts"

# Full debug cycle
"Run debug skill, fix all TypeScript errors, then verify the game builds"
```

### What It Does

1. Runs `npm run build` → parses errors
2. Matches errors against known patterns (protocol)
3. Applies fixes (or generates via LLM)
4. Records new patterns for future games
5. Repeats until build passes

### Manual Invocation

```bash
cd agent-test/debug-skill
npx tsx scripts/debug.ts ../../my-game/
```

---

## Template Skill

Evolves template library from completed games.

### Invocation Prompts

```
# After completing a game
"Extract patterns from this game into the template library"

# Evolve templates
"Run template skill to learn from this game"

# Check template status
"Show template library status"
```

### What It Does

1. Collects project files and code
2. Classifies game archetype
3. Extracts class hierarchies, hooks, config
4. Abstracts into reusable templates
5. Merges into template library

### Manual Invocation

```bash
cd agent-test/template-skill
npx tsx scripts/evolve.ts ../../my-game/
```

---

## Skill Tool (In-Session)

The agent can load skills mid-session using the `skill` tool.

### Example Prompts

```
# Load debug skill
"Use the debug skill to fix build errors"

# Load template skill
"Use the template skill to extract patterns"
```

### How It Works

Skills are stored as `SKILL.md` files in:
- Project level: `.qwen/skills/{skill-name}/SKILL.md`
- User level: `~/.qwen/skills/{skill-name}/SKILL.md`

The agent reads the skill's instructions and follows them.

---

## Combining Skills

```
# Debug then evolve templates
"Run debug skill to fix errors, then use template skill to extract patterns"

# Full workflow
"Build the game, run debug skill to fix issues, then evolve templates"
```

---

## Skill Locations

| Skill | Path | Purpose |
|-------|------|---------|
| Debug Skill | `agent-test/debug-skill/` | Error diagnosis and repair |
| Template Skill | `agent-test/template-skill/` | Template evolution |

---

## Debug Skill Protocol

The debug skill maintains a living protocol of error patterns:

### Reactive Entries (Diagnosis)
- `TS2307` - Import path incorrect
- `TS2339` - Property not defined on type
- `TypeError` - Object accessed before initialization
- `TextureNotFound` - Texture key missing from asset-pack.json
- `AnimationNotFound` - Animation key not in animations.json
- `SceneNotFound` - Scene not registered in main.ts

### Proactive Entries (Pre-validation)
- `ASSET_KEY_CONSISTENCY` - Keys in code match asset-pack.json
- `CONFIG_FIELD_CONSISTENCY` - Config fields match gameConfig.json
- `SCENE_REGISTRATION_CONSISTENCY` - Scenes registered in main.ts
- `ANIMATION_KEY_CONSISTENCY` - Animation chain valid
- `LEVEL_ORDER_MISMATCH` - LEVEL_ORDER[0] matches first scene

---

## Template Skill Families

Templates evolve into families based on physics regime:

| Family | Physics | Examples |
|--------|---------|----------|
| `platformer` | Side view + gravity | Mario, Metroid |
| `top_down` | Free 8-way movement | Zelda, Vampire Survivors |
| `grid_logic` | Discrete grid steps | Sokoban, Chess |
| `tower_defense` | Path + waves | Kingdom Rush, Bloons |
| `ui_heavy` | UI panels + clicks | Card games, Visual novels |

---

## Adding New Skills

Create a skill directory with `SKILL.md`:

```
.qwen/skills/my-skill/
└── SKILL.md
```

### SKILL.md Format

```markdown
---
name: my-skill
description: What this skill does
allowedTools:
  - edit
  - write_file
  - run_shell_command
---

# My Skill

Instructions for the agent...
```

The agent will discover and use it automatically.
