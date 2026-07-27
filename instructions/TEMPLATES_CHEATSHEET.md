# Templates Cheat Sheet

Available templates and archetypes in OpenGame.

## Template Location

```
OpenGame/agent-test/templates/
├── core/                    # Shared scaffolding (always copied)
│   ├── src/
│   │   ├── main.ts          # Phaser config + scene registration
│   │   ├── gameConfig.json  # Game parameters
│   │   ├── LevelManager.ts  # Level navigation
│   │   ├── utils.ts         # Utility functions
│   │   └── scenes/          # Core UI scenes
│   │       ├── Preloader.ts
│   │       ├── TitleScreen.ts
│   │       ├── UIScene.ts
│   │       ├── PauseUIScene.ts
│   │       ├── VictoryUIScene.ts
│   │       ├── GameOverUIScene.ts
│   │       └── GameCompleteUIScene.ts
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.js
│   └── index.html
│
└── modules/                 # Archetype-specific templates
    ├── platformer/
    ├── top_down/
    ├── grid_logic/
    ├── tower_defense/
    └── ui_heavy/
```

---

## Archetypes

### 1. Platformer

**Physics**: Side view + gravity, left/right movement + jump

**Examples**: Mario, Metroid, Terraria, Mega Man

**Key Features**:
- Gravity-based physics
- Tilemap levels with platforms
- Player behaviors: walk, jump, attack
- Enemy AI: patrol, chase

**Template Files**:
- `BasePlayer.ts` - Player base class
- `BaseEnemy.ts` - Enemy base class
- `BaseLevelScene.ts` - Level scene base
- Behaviors: `PlatformerMovement`, `MeleeAttack`, `RangedAttack`, `PatrolAI`, `ChaseAI`

**Config Schema**:
```json
{
  "playerConfig": {
    "maxHealth": { "value": 100 },
    "walkSpeed": { "value": 360 },
    "jumpPower": { "value": 2400 }
  }
}
```

**Use When**: Character falls without ground, side-view perspective

---

### 2. Top-Down

**Physics**: No gravity, free 8-way movement

**Examples**: Zelda, Vampire Survivors, Hotline Miami

**Sub-Modes**:
- **Tilemap**: Scrolling world with camera follow
- **Arena**: Fixed screen, wave-based spawning

**Template Files**:
- `_TemplatePlayer.ts` - Directional sprite player
- `_TemplateEnemy.ts` - Enemy with AI
- `_TemplateLevel.ts` - Tilemap level
- `_TemplateArena.ts` - Arena/wave level

**Config Schema**:
```json
{
  "playerConfig": {
    "moveSpeed": { "value": 300 },
    "dashSpeed": { "value": 600 },
    "dashDuration": { "value": 200 }
  }
}
```

**Use When**: Character moves up without jumping, overhead perspective

---

### 3. Grid Logic

**Physics**: No physics, discrete grid steps

**Examples**: Sokoban, Chess, Match-3, Fire Emblem

**Sub-Types**:
- **Puzzle**: Step-based (arrow keys)
- **Tactics**: Turn-based (click select)
- **Match**: Freeform (swap cells)
- **Arcade**: Realtime (timed steps)
- **Roguelike**: Step + combat

**Template Files**:
- `_TemplateEntity.ts` - Grid-bound entity
- `_TemplateGridLevel.ts` - Grid level scene
- `BoardManager.ts` - Grid state management
- `TurnManager.ts` - Turn phase system

**Config Schema**:
```json
{
  "gridConfig": {
    "cellSize": { "value": 64 },
    "gridWidth": { "value": 10 },
    "gridHeight": { "value": 10 }
  }
}
```

**Use When**: Movement is tile-by-tile, grid-based puzzles

---

### 4. Tower Defense

**Physics**: Top-down, path-following enemies

**Examples**: Kingdom Rush, Bloons TD, Plants vs Zombies

**Key Features**:
- Grid-based tower placement
- Enemy waypoint paths
- Wave system
- Economy (gold → towers)

**Template Files**:
- `_TemplateTower.ts` - Tower base class
- `_TemplateTDEnemy.ts` - Enemy base class
- `_TemplateTDLevel.ts` - Level with waves
- `WaveManager.ts` - Wave spawning

**Config Schema**:
```json
{
  "towerDefenseConfig": {
    "startingGold": { "value": 100 },
    "startingLives": { "value": 20 },
    "cellSize": { "value": 64 }
  }
}
```

**Use When**: Enemies follow paths, player places defenses

---

### 5. UI Heavy

**Physics**: Minimal/none, click/tap interactions

**Examples**: Card games, Visual novels, Idle clickers, Quiz games

**Key Features**:
- UI panels and layouts
- State machine driven
- Dialogue systems
- Card/button interactions

**Template Files**:
- `BaseBattleScene.ts` - Card/quiz battles
- `BaseChapterScene.ts` - Dialogue chapters
- `BaseEndingScene.ts` - Ending screens
- `BaseCharacterSelectScene.ts` - Character selection

**Config Schema**:
```json
{
  "uiConfig": {
    "transitionDuration": { "value": 500 }
  }
}
```

**Use When**: Game is primarily UI panels and state changes

---

## Template Selection

The `classify_game_type` tool auto-detects archetype:

| Question | Archetype |
|----------|-----------|
| Does character fall without ground? | `platformer` |
| Can character move up without jumping? | `top_down` |
| Is movement discrete grid steps? | `grid_logic` |
| Do enemies follow paths while placing defenses? | `tower_defense` |
| Is game primarily UI panels? | `ui_heavy` |

---

## Using Templates in Prompts

```
# Explicit archetype
"Build a platformer game using the platformer template"

# Let agent decide
"Build a Mario-style game" (agent detects platformer)

# Reference specific template
"Use _TemplatePlayer.ts as the base for my character"
```

---

## Template Evolution

After completing games, templates evolve:

```bash
cd agent-test/template-skill
npx tsx scripts/evolve.ts ../../my-game/
```

This extracts patterns and adds them to the template library for future games.

---

## Core Utilities

All templates share these utilities in `utils.ts`:

| Function | Purpose |
|----------|---------|
| `initScale()` | Scale sprites with proper body sizing |
| `resetOriginAndOffset()` | Fix animation origins |
| `safeAddSound()` | Safe audio loading |
| `addCollider()` / `addOverlap()` | Fixed parameter order collisions |
| `createTrigger()` | Create attack/detection zones |
| `createDecoration()` | Create decorative elements |
| `initUIDom()` | Initialize UI DOM elements |

**Always use these utilities instead of raw Phaser methods.**
