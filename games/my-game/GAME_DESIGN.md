# Cast & Cash - Fishing Game

## Archetype: ui_heavy

---

## Section 0: Technical Architecture

### Scene Flow

```
Preloader → TitleScreen → FishingScene (main gameplay)
                         → ShopScene (rods, hooks, skins)
                         → CollectionScene (fish catalog)
                         → AchievementsScene
                         → VideoRewardScene (ad integration hub)
```

### Scene Keys & Order

| Scene Key           | Template Base | Purpose                                |
| ------------------- | ------------- | -------------------------------------- |
| `TitleScreen`       | Custom        | Main menu, play button, gold display   |
| `FishingScene`      | Custom        | Core fishing mechanic, cast/wait/catch |
| `ShopScene`         | Custom        | Buy rods, hooks, skins                 |
| `CollectionScene`   | Custom        | Fish catalog with lock/unlock states   |
| `AchievementsScene` | Custom        | Achievement list with claim rewards    |
| `VideoRewardScene`  | Custom        | Choose video reward type               |

### LevelManager

```typescript
static readonly LEVEL_ORDER: string[] = [
  'FishingScene',
];
```

Only one "level" — the fishing scene. Other scenes are navigated via UI buttons.

### State Management

Single `GameState` singleton persisted to localStorage:

- `gold: number`
- `totalGoldEarned: number`
- `currentRodId: string`
- `currentHookId: string`
- `ownedRods: string[]`
- `ownedHooks: string[]`
- `ownedSkins: string[]`
- `activeSkinId: string`
- `fishCaught: Record<string, number>` (fish type → count)
- `achievementsClaimed: string[]`
- `videosWatched: number`

---

## Section 1: Visual Style & Asset Registry

### Visual Style

- **Art Direction**: Colorful cartoon 2D, bright blues and greens
- **UI Style**: Rounded panels, big chunky buttons, coin/gold icons everywhere
- **Resolution**: 540x960 (mobile-first portrait)
- **Font**: Rounded/bubble style, large readable text

### Asset Registry

| type       | key                   | description                                                                               | params                         |
| ---------- | --------------------- | ----------------------------------------------------------------------------------------- | ------------------------------ |
| background | fishing_bg            | Calm lake scene with dock, reeds, mountains in background, cartoon style, bright daylight | resolution: "1024*1536"        |
| background | shop_bg               | Cozy indoor tackle shop interior, wooden shelves, warm lighting                           | resolution: "1024*1536"        |
| image      | fish_common_bass      | Simple cartoon bluegill/bass fish, side view, blue-green scales                           | **(none)**                     |
| image      | fish_common_perch     | Small yellow perch fish, side view, spiky fin                                             | **(none)**                     |
| image      | fish_uncommon_trout   | Rainbow trout, side view, pink and silver stripes                                         | **(none)**                     |
| image      | fish_uncommon_catfish | Whiskered catfish, side view, brown and spotted                                           | **(none)**                     |
| image      | fish_rare_salmon      | Large salmon, side view, orange-pink body                                                 | **(none)**                     |
| image      | fish_rare_pike        | Long predatory pike, side view, green-brown                                               | **(none)**                     |
| image      | fish_epic_goldfish    | Glowing golden fish, side view, sparkles                                                  | **(none)**                     |
| image      | fish_legendary_whale  | Cartoon whale, side view, massive, blue                                                   | **(none)**                     |
| image      | rod_basic             | Simple wooden fishing rod, front view, basic string line                                  | **(none)**                     |
| image      | rod_silver            | Silver metallic fishing rod, front view, sleek                                            | **(none)**                     |
| image      | rod_gold              | Gold-plated fishing rod, front view, ornate                                               | **(none)**                     |
| image      | rod_diamond           | Diamond-encrusted fishing rod, front view, glowing                                        | **(none)**                     |
| image      | hook_basic            | Simple metal fish hook, front view                                                        | **(none)**                     |
| image      | hook_steel            | Steel reinforced hook, front view, sharper                                                | **(none)**                     |
| image      | hook_golden           | Golden hook with gem, front view, glowing                                                 | **(none)**                     |
| image      | coin_icon             | Gold coin icon, shiny, cartoon style                                                      | **(none)**                     |
| image      | video_ad_icon         | Play button icon with film strip, indicates video reward                                  | **(none)**                     |
| image      | lock_icon             | Padlock icon for locked fish/items                                                        | **(none)**                     |
| image      | achievement_icon      | Trophy/star icon for achievements                                                         | **(none)**                     |
| image      | bobber_default        | Default red and white bobber, top-down view                                               | **(none)**                     |
| image      | skin_bobber_gold      | Gold bobber skin, shiny                                                                   | **(none)**                     |
| image      | skin_bobber_neon      | Neon green glowing bobber skin                                                            | **(none)**                     |
| image      | skin_rod_rainbow      | Rainbow-colored rod skin, front view                                                      | **(none)**                     |
| audio      | bgm_lake              | Calm lake ambient music with birds, loopable, relaxing                                    | audioType: "bgm", duration: 30 |
| audio      | sfx_cast              | Fishing rod cast swoosh sound                                                             | audioType: "sfx"               |
| audio      | sfx_catch             | Fish caught splash and ding sound                                                         | audioType: "sfx"               |
| audio      | sfx_coin              | Gold coin collect chime                                                                   | audioType: "sfx"               |
| audio      | sfx_click             | UI button click sound                                                                     | audioType: "sfx"               |
| audio      | sfx_unlock            | Item unlock fanfare sound                                                                 | audioType: "sfx"               |
| audio      | sfx_video_reward      | Video ad completed reward jingle                                                          | audioType: "sfx"               |

---

## Section 2: Game Configuration

```json
{
  "fishingConfig": {
    "castDuration": {
      "value": 2000,
      "type": "number",
      "description": "Time in ms for cast animation"
    },
    "waitMinTime": {
      "value": 2000,
      "type": "number",
      "description": "Minimum wait for fish bite in ms"
    },
    "waitMaxTime": {
      "value": 8000,
      "type": "number",
      "description": "Maximum wait for fish bite in ms"
    },
    "catchWindow": {
      "value": 1500,
      "type": "number",
      "description": "Time window to tap and catch in ms"
    },
    "failCooldown": {
      "value": 1000,
      "type": "number",
      "description": "Cooldown after failed catch in ms"
    }
  },
  "economyConfig": {
    "startingGold": {
      "value": 50,
      "type": "number",
      "description": "Gold player starts with"
    },
    "videoAdGoldReward": {
      "value": 100,
      "type": "number",
      "description": "Gold earned per video ad watched"
    },
    "videoAdGoldMultiplier": {
      "value": 2,
      "type": "number",
      "description": "Gold multiplier for next catch after watching ad"
    },
    "videoAdSkipCost": {
      "value": 3,
      "type": "number",
      "description": "Number of video ads to skip a fish unlock requirement"
    },
    "videoAdCosmeticProgress": {
      "value": 25,
      "type": "number",
      "description": "Percentage progress on video-locked cosmetic per ad"
    }
  },
  "rodConfig": {
    "basic": {
      "cost": { "value": 0 },
      "catchBonus": { "value": 0 },
      "rareFishAccess": { "value": false }
    },
    "silver": {
      "cost": { "value": 500 },
      "catchBonus": { "value": 10 },
      "rareFishAccess": { "value": false }
    },
    "gold": {
      "cost": { "value": 2000 },
      "catchBonus": { "value": 25 },
      "rareFishAccess": { "value": true }
    },
    "diamond": {
      "cost": { "value": 10000 },
      "catchBonus": { "value": 50 },
      "rareFishAccess": { "value": true }
    }
  },
  "hookConfig": {
    "basic": { "cost": { "value": 0 }, "qualityBonus": { "value": 0 } },
    "steel": { "cost": { "value": 300 }, "qualityBonus": { "value": 15 } },
    "golden": { "cost": { "value": 1500 }, "qualityBonus": { "value": 35 } }
  },
  "fishConfig": {
    "common_bass": {
      "goldValue": { "value": 10 },
      "rarity": { "value": "common" },
      "unlockRequirement": { "value": null }
    },
    "common_perch": {
      "goldValue": { "value": 8 },
      "rarity": { "value": "common" },
      "unlockRequirement": { "value": null }
    },
    "uncommon_trout": {
      "goldValue": { "value": 30 },
      "rarity": { "value": "uncommon" },
      "unlockRequirement": { "value": { "fish": "common_bass", "count": 10 } }
    },
    "uncommon_catfish": {
      "goldValue": { "value": 35 },
      "rarity": { "value": "uncommon" },
      "unlockRequirement": { "value": { "fish": "common_perch", "count": 15 } }
    },
    "rare_salmon": {
      "goldValue": { "value": 100 },
      "rarity": { "value": "rare" },
      "unlockRequirement": { "value": { "fish": "uncommon_trout", "count": 5 } }
    },
    "rare_pike": {
      "goldValue": { "value": 120 },
      "rarity": { "value": "rare" },
      "unlockRequirement": {
        "value": { "fish": "uncommon_catfish", "count": 5 }
      }
    },
    "epic_goldfish": {
      "goldValue": { "value": 500 },
      "rarity": { "value": "epic" },
      "unlockRequirement": { "value": { "fish": "rare_salmon", "count": 10 } }
    },
    "legendary_whale": {
      "goldValue": { "value": 2000 },
      "rarity": { "value": "legendary" },
      "unlockRequirement": { "value": { "fish": "epic_goldfish", "count": 5 } }
    }
  },
  "skinConfig": {
    "bobber_gold": {
      "cost": { "value": 800 },
      "unlockType": { "value": "purchase" }
    },
    "bobber_neon": {
      "cost": { "value": 0 },
      "unlockType": { "value": "video" },
      "videoProgressNeeded": { "value": 4 }
    },
    "rod_rainbow": {
      "cost": { "value": 0 },
      "unlockType": { "value": "achievement" },
      "achievementId": { "value": "catch_100_fish" }
    }
  },
  "achievementConfig": {
    "first_catch": {
      "description": "Catch your first fish",
      "condition": { "value": "totalFishCaught >= 1" },
      "reward": { "value": 50 }
    },
    "common_master": {
      "description": "Catch 50 common fish",
      "condition": { "value": "sum(common fish) >= 50" },
      "reward": { "value": 200 }
    },
    "catch_100_fish": {
      "description": "Catch 100 fish total",
      "condition": { "value": "totalFishCaught >= 100" },
      "reward": { "value": "skin_rod_rainbow" }
    },
    "rare_hunter": {
      "description": "Catch 10 rare fish",
      "condition": { "value": "sum(rare fish) >= 10" },
      "reward": { "value": 500 }
    },
    "gold_hoarder": {
      "description": "Earn 5000 total gold",
      "condition": { "value": "totalGoldEarned >= 5000" },
      "reward": { "value": 1000 }
    },
    "legendary_catch": {
      "description": "Catch a legendary whale",
      "condition": { "value": "legendary_whale >= 1" },
      "reward": { "value": 3000 }
    },
    "video_watcher": {
      "description": "Watch 20 video ads",
      "condition": { "value": "videosWatched >= 20" },
      "reward": { "value": 500 }
    }
  }
}
```

---

## Section 3: Scene Architecture

### TitleScreen

- Game logo at top
- Animated fish swimming in background
- Large "PLAY" button → FishingScene
- Navigation buttons: Shop, Collection, Achievements
- Gold counter in top-right corner (persistent across all scenes)

### FishingScene (Core Gameplay)

- Background: lake scene with dock
- Player's rod displayed at bottom
- **Fishing Flow**:
  1. Tap "CAST" button → rod animation plays, bobber lands in water
  2. Wait for bite (random 2-8 seconds, rod tip twitches as hint)
  3. Bobber dips → "TAP!" indicator appears
  4. Player has 1.5s to tap screen
  5. **Success**: Fish caught animation, fish type revealed, gold earned
  6. **Fail**: Fish escaped, brief cooldown, try again
- Fish caught goes to collection (count increments)
- Gold added to total
- "Watch Ad" button visible for 2x gold on next catch
- Bottom nav: Shop, Collection, Achievements, Back to Title

### ShopScene

- **Tabs**: Rods | Hooks | Skins
- **Rods Tab**: List of rods with stats (catch bonus %, rare fish access), buy/equip buttons
- **Hooks Tab**: List of hooks with quality bonus %, buy/equip buttons
- **Skins Tab**: Grid of skins, locked/unlocked state
  - Purchase skins: buy with gold
  - Video skins: progress bar (25% per video, 4 videos to unlock)
  - Achievement skins: show which achievement unlocks them
- Gold counter top-right

### CollectionScene

- Grid of all fish types organized by rarity
- Each fish card shows:
  - Fish image (or silhouette + lock icon if locked)
  - Fish name
  - Gold value
  - Unlock requirement (e.g., "Catch 10 Bass to unlock" or "3 videos to skip")
  - Count caught: "12/10" or "3/10"
- "Watch 3 Videos to Unlock" button on locked fish (if requirement not met)
- Back button

### AchievementsScene

- List of all achievements
- Each shows: icon, description, progress bar, reward
- Claim button when complete (turns gray after claiming)
- Back button

### VideoRewardScene (Ad Hub)

- Displays available video reward options:
  1. "Watch Ad → +100 Gold" (flat reward)
  2. "Watch Ad → 2x Gold on Next Catch" (temporary multiplier)
  3. "Watch Ad → Skip Fish Unlock (-1 requirement)" (progression skip)
  4. "Watch Ad → +25% Cosmetic Progress" (skin unlock progress)
- Each option has a "WATCH" button with video icon
- After watching: show reward animation, play sfx, update state
- **Integration**: Uses Poki SDK `PokiSDK.rewardedBreak()` or similar ad provider
  - On ad complete → grant reward
  - On ad error/skip → show "Ad unavailable, try again later"
- Back button

---

## Section 4: Content Design

### Fish Catalog (8 fish)

| Fish     | Rarity    | Gold Value | Unlock Requirement          | Video Skip Cost |
| -------- | --------- | ---------- | --------------------------- | --------------- |
| Bass     | Common    | 10         | None (available from start) | N/A             |
| Perch    | Common    | 8          | None (available from start) | N/A             |
| Trout    | Uncommon  | 30         | Catch 10 Bass               | 3 videos        |
| Catfish  | Uncommon  | 35         | Catch 15 Perch              | 3 videos        |
| Salmon   | Rare      | 100        | Catch 5 Trout               | 3 videos        |
| Pike     | Rare      | 120        | Catch 5 Catfish             | 3 videos        |
| Goldfish | Epic      | 500        | Catch 10 Salmon             | 3 videos        |
| Whale    | Legendary | 2000       | Catch 5 Goldfish            | 3 videos        |

### Rods (4 tiers)

| Rod         | Cost  | Catch Bonus | Rare Fish Access          |
| ----------- | ----- | ----------- | ------------------------- |
| Basic Rod   | Free  | 0%          | No (common/uncommon only) |
| Silver Rod  | 500   | +10%        | No                        |
| Gold Rod    | 2000  | +25%        | Yes (can catch rare+)     |
| Diamond Rod | 10000 | +50%        | Yes (can catch all)       |

### Hooks (3 tiers)

| Hook        | Cost | Quality Bonus |
| ----------- | ---- | ------------- |
| Basic Hook  | Free | 0%            |
| Steel Hook  | 300  | +15%          |
| Golden Hook | 1500 | +35%          |

### Skins (3 types)

| Skin        | Unlock Method               | Details                |
| ----------- | --------------------------- | ---------------------- |
| Gold Bobber | Buy (800 gold)              | Cosmetic bobber change |
| Neon Bobber | Watch 4 videos              | 25% progress per video |
| Rainbow Rod | Achievement: Catch 100 Fish | Cannot buy, must earn  |

### Achievements (7 total)

| Achievement      | Condition            | Reward           |
| ---------------- | -------------------- | ---------------- |
| First Catch      | Catch 1 fish         | 50 gold          |
| Common Master    | Catch 50 common fish | 200 gold         |
| Century Fisher   | Catch 100 fish total | Rainbow Rod skin |
| Rare Hunter      | Catch 10 rare fish   | 500 gold         |
| Gold Hoarder     | Earn 5000 total gold | 1000 gold        |
| Legendary Catch  | Catch 1 whale        | 3000 gold        |
| Dedicated Viewer | Watch 20 videos      | 500 gold         |

---

## Section 5: Implementation Roadmap

### Step 1: Scaffolding

- [ ] Update `LevelManager.ts` with scene keys
- [ ] Update `main.ts` to register all scenes
- [ ] Create `GameState.ts` singleton with localStorage persistence

### Step 2: Core Fishing Mechanic

- [ ] Implement `FishingScene.ts` — cast, wait, catch flow
- [ ] Fish selection logic based on rarity, rod, and hook
- [ ] Gold reward calculation with multipliers
- [ ] Fish collection counter update

### Step 3: UI Scenes

- [ ] Implement `TitleScreen.ts` — navigation, gold display
- [ ] Implement `ShopScene.ts` — tabs, buy/equip logic
- [ ] Implement `CollectionScene.ts` — fish grid, lock/unlock display
- [ ] Implement `AchievementsScene.ts` — progress tracking, claim rewards

### Step 4: Video Ad Integration

- [ ] Implement `VideoRewardScene.ts` — reward options
- [ ] Integrate Poki SDK (or ad provider) — `rewardedBreak()`
- [ ] Wire up reward granting on ad completion
- [ ] Handle ad unavailable / error states gracefully

### Step 5: Progression System

- [ ] Fish unlock logic (check requirements, video skip)
- [ ] Rod/hook purchase and equip logic
- [ ] Skin unlock logic (purchase, video progress, achievement)
- [ ] Achievement condition checking and reward claiming

### Step 6: Polish

- [ ] Animations: cast, bite, catch, coin collect
- [ ] Sound effects on all interactions
- [ ] BGM loop on fishing scene
- [ ] Save/load state to localStorage
- [ ] Test full progression loop
