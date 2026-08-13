# Technical Game Design Document: Avengers: Infinity Strike

## Section 0: Technical Architecture

**Archetype**: platformer  
**Resolution**: 1024×768 (default template)  
**Base Classes**: `BasePlayer`, `BaseEnemy`, `BaseLevelScene`

### Scene Flow Diagram

```
TitleScreen → CharacterSelectScene → BattleOfNewYorkScene → HelicarrierScene → TitanScene → GameComplete
                                          ↓                       ↓                ↓
                                      GameOver                GameOver         GameOver
                                          ↓                       ↓                ↓
                                    Restart Level           Restart Level     Restart Level
```

### LevelManager.LEVEL_ORDER

```typescript
LEVEL_ORDER = ['BattleOfNewYorkScene', 'HelicarrierScene', 'TitanScene'];
```

### Scene Keys (for `scene.start()` calls)

- `TitleScreen`
- `CharacterSelectScene`
- `BattleOfNewYorkScene`
- `HelicarrierScene`
- `TitanScene`
- `UIScene`
- `VictoryUIScene`
- `GameOverUIScene`
- `GameCompleteUIScene`

---

## Section 1: Visual Style & Asset Registry

**Style Anchor**: Late-90s Capcom arcade pixel art with authentic Marvel comic book colors — bold primary reds/blues/yellows, heavy black outlines, vibrant saturated palette, 16-bit era sprite work with modern particle effects.

### Asset Table

| type       | key               | description                                                                                                                                                                                        | params                                                     |
| ---------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| background | new_york_bg       | Destroyed New York City skyline at dusk, burning skyscrapers, Chitauri debris falling from purple sky, smoke and fire, SIDE VIEW, no characters or platforms                                       | resolution: "1536*1024"                                    |
| background | helicarrier_bg    | Interior of S.H.I.E.L.D. Helicarrier, metallic corridors with blue LED lighting, control panels, windows showing clouds below, industrial sci-fi atmosphere, SIDE VIEW, no characters or platforms | resolution: "1536*1024"                                    |
| background | titan_bg          | Alien planet Titan ruins, orange sky with twin moons, crumbling purple alien architecture, dust storms, desolate post-apocalyptic landscape, SIDE VIEW, no characters or platforms                 | resolution: "1536*1024"                                    |
| tileset    | city_tiles        | Ruined concrete buildings, broken asphalt, rebar, rubble, NYC urban debris, gray and brown tones with red brick accents                                                                            | tileset_size: 3                                            |
| tileset    | helicarrier_tiles | Metallic S.H.I.E.L.D. technology panels, steel grating, blue-glowing conduits, industrial sci-fi interior, silver and blue tones                                                                   | tileset_size: 3                                            |
| tileset    | titan_tiles       | Crumbling alien stone blocks, purple crystalline structures, dusty orange rock, ancient alien architecture, purple and orange tones                                                                | tileset_size: 3                                            |
| animation  | iron_man          | Iron Man armor, red and gold color scheme, glowing arc reactor chest, SIDE VIEW facing RIGHT, heroic stance                                                                                        | idle(2), run(2), jump(2), attack_1(2), attack_2(2), die(2) |
| animation  | thor              | Thor Odinson, blonde hair, red cape, silver armor, holding Mjolnir hammer, SIDE VIEW facing RIGHT, powerful stance                                                                                 | idle(2), run(2), jump(2), attack_1(2), attack_2(2), die(2) |
| animation  | hulk              | Hulk, green skin, purple torn pants, massive muscular build, angry expression, SIDE VIEW facing RIGHT, aggressive stance                                                                           | idle(2), run(2), jump(2), attack_1(2), attack_2(2), die(2) |
| image      | iron_man_portrait | Iron Man helmet close-up, red and gold armor, glowing blue eyes, FRONT VIEW, bust shot, portrait style                                                                                             | -                                                          |
| image      | thor_portrait     | Thor face close-up, blonde hair, determined expression, lightning in background, FRONT VIEW, bust shot, portrait style                                                                             | -                                                          |
| image      | hulk_portrait     | Hulk face close-up, green skin, angry roaring expression, FRONT VIEW, bust shot, portrait style                                                                                                    | -                                                          |
| image      | repulsor_blast    | Glowing blue-white energy beam projectile, circular energy pattern, sci-fi plasma effect                                                                                                           | -                                                          |
| image      | micro_missile     | Small red and gold missile projectile, metallic surface, glowing exhaust trail                                                                                                                     | -                                                          |
| image      | mjolnir           | Mjolnir hammer, gray metallic head with leather-wrapped handle, glowing runes, Norse mythology style                                                                                               | -                                                          |
| image      | gamma_smash       | Green glowing energy fist impact effect, gamma radiation particles, comic-book style explosion                                                                                                     | -                                                          |
| image      | lightning_strike  | Bright blue-white lightning bolt, jagged electric arcs, comic-book energy effect                                                                                                                   | -                                                          |
| audio      | new_york_bgm      | Epic orchestral battle music, heroic brass and strings, intense percussion, Avengers theme inspired                                                                                                | audioType: "bgm", duration: 20                             |
| audio      | helicarrier_bgm   | Tense espionage thriller music, electronic synths with orchestral elements, S.H.I.E.L.D. theme inspired                                                                                            | audioType: "bgm", duration: 20                             |
| audio      | titan_bgm         | Ominous alien atmosphere music, deep bass drones, ethereal vocals, cosmic horror theme inspired                                                                                                    | audioType: "bgm", duration: 20                             |
| audio      | jump_sfx          | Heroic jump sound, whoosh with energy boost, comic-book style                                                                                                                                      | audioType: "sfx"                                           |
| audio      | attack_sfx        | Powerful melee hit sound, impact with energy crackle, comic-book punch effect                                                                                                                      | audioType: "sfx"                                           |
| audio      | ranged_attack_sfx | Repulsor blast sound, high-pitched energy discharge, sci-fi weapon fire                                                                                                                            | audioType: "sfx"                                           |
| audio      | damage_sfx        | Pain grunt with impact sound, flesh and armor hit, comic-book damage effect                                                                                                                        | audioType: "sfx"                                           |
| audio      | death_sfx         | Dramatic defeat sound, collapsing impact with fade out, heroic sacrifice feel                                                                                                                      | audioType: "sfx"                                           |
| audio      | coin_sfx          | S.H.I.E.L.D. tech pickup sound, digital chime with energy hum, reward collect                                                                                                                      | audioType: "sfx"                                           |
| audio      | victory_sfx       | Triumphant victory fanfare, brass and strings crescendo, Avengers assembled feel                                                                                                                   | audioType: "sfx"                                           |
| audio      | ultimate_sfx      | Epic power-up activation sound, energy charging with explosion, comic-book ultimate ability                                                                                                        | audioType: "sfx"                                           |

---

## Section 2: Game Configuration

```json
{
  "playerConfig": {
    "maxHealth": {
      "value": 100,
      "type": "number",
      "description": "Player max health"
    },
    "walkSpeed": {
      "value": 360,
      "type": "number",
      "description": "Player walk speed"
    },
    "jumpPower": {
      "value": 2400,
      "type": "number",
      "description": "Player jump power"
    },
    "attackDamage": {
      "value": 35,
      "type": "number",
      "description": "Player basic attack damage"
    },
    "gravityY": {
      "value": 1200,
      "type": "number",
      "description": "Gravity Y value"
    },
    "hurtingDuration": {
      "value": 100,
      "type": "number",
      "description": "Hurt animation duration (ms)"
    },
    "invulnerableTime": {
      "value": 1000,
      "type": "number",
      "description": "Invulnerability after hit (ms)"
    }
  },
  "enemyConfig": {
    "maxHealth": {
      "value": 60,
      "type": "number",
      "description": "Ultron Sentry max health"
    },
    "walkSpeed": {
      "value": 80,
      "type": "number",
      "description": "Ultron Sentry patrol speed"
    },
    "damage": {
      "value": 20,
      "type": "number",
      "description": "Ultron Sentry contact damage"
    }
  },
  "bossConfig": {
    "maxHealth": {
      "value": 300,
      "type": "number",
      "description": "Thanos max health"
    },
    "damage": {
      "value": 40,
      "type": "number",
      "description": "Thanos attack damage"
    },
    "speed": {
      "value": 120,
      "type": "number",
      "description": "Thanos movement speed"
    }
  },
  "ultimateConfig": {
    "cooldown": {
      "value": 8000,
      "type": "number",
      "description": "Ultimate cooldown (ms)"
    },
    "damage": {
      "value": 80,
      "type": "number",
      "description": "Ultimate damage"
    }
  }
}
```

---

## Section 3: Entity/Scene Architecture

### Player Classes

#### IronMan (`src/characters/IronMan.ts`)

**Base Class**: `BasePlayer`
**Behaviors**: PlatformerMovement, RangedAttack (repulsor blasts)
**Skill**: Micro-Missiles (spread of 3 tracking missiles)
**Ultimate**: Unibeam (massive laser across screen)

#### Thor (`src/characters/Thor.ts`)

**Base Class**: `BasePlayer`
**Behaviors**: PlatformerMovement, MeleeAttack (Mjolnir strikes)
**Skill**: Hammer Throw (boomerang projectile)
**Ultimate**: Thunder's Wrath (lightning strikes across screen)

#### Hulk (`src/characters/Hulk.ts`)

**Base Class**: `BasePlayer`
**Behaviors**: PlatformerMovement, MeleeAttack (gamma smash)
**Skill**: Hulk Charge (rush forward, invincible)
**Ultimate**: Earthquake Slam (ground damage to all grounded enemies)

### Enemy Classes

#### UltronSentry (`src/characters/UltronSentry.ts`)

**Base Class**: `BaseEnemy`, **AI Type**: patrol
**Behaviors**: PatrolAI, MeleeAttack

#### Thanos (`src/characters/Thanos.ts`)

**Base Class**: `BaseEnemy`, **AI Type**: custom
**Phase 1 (>50% HP)**: ChaseAI, melee attacks
**Phase 2 (≤50% HP)**: Chase + Space Dash teleport

### Scene Classes

#### BattleOfNewYorkScene - Level 1 (30×20 tiles, 32px)

#### HelicarrierScene - Level 2 (35×22 tiles, 32px)

#### TitanScene - Level 3 (40×22 tiles, 32px, Boss fight)

---

## Section 4: Level/Content Design

### Level 1: Battle of New York

```
..............................
..............................
..............................
..............................
..............................
..............................
..............................
..............................
..............................
..............................
............E.................
..........====................
.....................===......
..............................
..............................
..P..........C..........E..C..
######.........E........######
######........###.......######
#########.....###.......######
##############################
```

### Level 2: S.H.I.E.L.D. Helicarrier

```
...................................
...................................
...................................
...................................
...................................
...................................
.............................E.....
..........................#######..
..........................#######..
.............E.....................
..........#######..................
..........#######.......=======....
...................................
.......=======....................
....................E..............
..................#####............
.P.........C.......................
#####...E.....................#####
#####..####....=======........#####
#####..####..............E....#####
###################################
###################################
```

### Level 3: Ruins of Titan (Boss Level)

```
........................................
........................................
........................................
........................................
........................................
........................................
........................................
........................................
........................................
........................................
........................................
........................................
........................................
........................................
.......===....................===.......
...................===..................
........................................
..P..........===.........===.........B..
####................................####
#####............######............#####
#######........##########........#######
########################################
```

---

## Section 5: Implementation Roadmap

1. UPDATE LevelManager.ts: LEVEL_ORDER
2. UPDATE main.ts: register scenes
3. UPDATE gameConfig.json: game-specific values
4. UPDATE animations.json: all character animations
5. Implement IronMan.ts
6. Implement Thor.ts
7. Implement Hulk.ts
8. Implement UltronSentry.ts
9. Implement Thanos.ts
10. Implement BattleOfNewYorkScene.ts
11. Implement HelicarrierScene.ts
12. Implement TitanScene.ts
13. UPDATE CharacterSelectScene.ts
