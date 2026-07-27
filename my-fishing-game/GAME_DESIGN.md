# Game Design Document: Deep Sea Angler

## Section 0: Technical Architecture

**Archetype**: ui_heavy (clicker / incremental economy)
**Resolution**: 1024×768 (landscape, scaled to fit the browser window)
**Persistence**: `FishingEconomyManager` (wraps `GameDataManager`) autosaves to
`localStorage` after every mutating action, so progress survives reloads.

### Core Loop

```
DockScene (hub)
   │  "GO FISHING"
   ▼
ClickerScene  -- click the water, one random equipped fish is caught per click --
   │  each catch: splash → fish arcs into the crate → gold (+ rare diamonds)
   │
   └── gold buys new fish species (Fish Locker) and better rods (Rod Shop)

DockScene also branches to:
   RodShopScene (buy/equip rods) · FishDexScene (buy + equip fish species) ·
   PrestigeConfirmScene (reset for permanent bonuses) · 3 rewarded-ad buttons
```

The progression hook: gold buys **fish species**, but a species only earns
while it occupies one of the rod's **slots**. Better rods add slots, so the
rod and the roster upgrade in lockstep - a bigger rod is worthless without
valuable fish to load into it, and an expensive fish is worthless without a
free slot.

### Scene Keys

- `TitleScreen`
- `DockScene` - Hub: currencies, active rod, navigation, rewarded ads
- `ClickerScene` - The game: click the water to catch equipped fish
- `RodShopScene` - Buy/equip the 6 rod tiers
- `FishDexScene` - Fish Locker: buy species and equip them to rod slots
- `PrestigeConfirmScene` - "Set Sail for New Waters" reset-for-bonus screen

---

## Section 1: Visual & Audio Asset Registry

All art and audio are **real, pre-made Kenney CC0 assets** (no AI-generated
placeholders), loaded via `assets/asset-pack.json`. The exception is the dock,
its posts, the catch crate and the splash effect in `ClickerScene`: the
available packs contain no boat, angler or splash sprite in the flat fish-pack
style, so those are drawn with `Phaser.GameObjects.Graphics` primitives.

| Category                                | Source pack                                                                                  | Used for                                                                                 |
| --------------------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Fish sprites (17 textures → 20 species) | `kenney_fish-pack_2`                                                                         | 5 rarity tiers; 3 species (Silverfin, Amberscale, Voidmaw) reuse a texture with a `tint` |
| Underwater decor                        | `kenney_fish-pack_2`                                                                         | Bubbles drifting up through the water                                                    |
| Backgrounds (4)                         | Hand-authored canvas art (kept from the original scaffold)                                   | Title, Dock (ocean surface), Clicker/Locker (underwater), Rod Shop                       |
| Currency icons                          | `kenney_mini-dungeon` (gold), `kenney_cartography-pack` (diamond)                            | Gold / Diamond HUD displays                                                              |
| Rod icon                                | `kenney_scribble-platformer` (`item_rod`)                                                    | Tinted per rod tier on the dock, Rod Shop cards                                          |
| Buttons                                 | `kenney_ui-pack` (Blue/Green/Red/Yellow/Grey)                                                | All primary buttons across every scene                                                   |
| SFX                                     | `kenney_interface-sounds`, `kenney_rpg-audio`, `kenney_casino-audio`, `kenney_digital-audio` | Catch, gold pickup, diamond pickup, purchases, UI clicks                                 |

There is deliberately **no background music**: the title screen and dock are
silent by design, and the catch sound is throttled (see Mechanic 1) so
rapid clicking never stacks audio.

---

## Section 2: Economy

### Currencies

- **Gold** - earned from every catch; spent on fish species and Rods 1-4.
- **Diamonds** - earned from rare fish drops + rewarded ads; spent on
  Rods 5-6 (premium tiers).

### Rods (`src/data/FishRoster.ts` → `ROD_ROSTER`)

A rod does exactly one thing: it sets how many species can be equipped at once.

| Rod           | Cost           | Fish Slots |
| ------------- | -------------- | ---------- |
| Twig Rod      | Free (starter) | 1          |
| Bamboo Rod    | 250 Gold       | 2          |
| Steel Rod     | 1,500 Gold     | 3          |
| Carbon Rod    | 8,000 Gold     | 4          |
| Enchanted Rod | 40 Diamonds    | 5          |
| Void Rod      | 200 Diamonds   | 6          |

### Fish (`src/data/FishRoster.ts` → `FISH_ROSTER`, 20 species / 5 tiers)

Each species has a one-time gold `unlockCost`, a `baseValue` paid per catch, a
pick `weight` (how often it is rolled among the equipped roster) and an
optional diamond drop chance. Tiers run Shallows → Reef → Trench → Abyss →
Legendary Depths, from Minnow (free, 3g) up to Voidmaw (130,000g unlock,
3,200g per catch with a 50% chance of 3 diamonds).

### Prestige ("Set Sail for New Waters")

Unlocks once lifetime gold earned ≥ 5,000. Resets Gold, owned rods **and
unlocked fish species** back to the starter Twig Rod + Minnow, but grants
permanent **Captain Points** (`floor(sqrt(lifetimeGold / 2000))`), each worth
+5% to all future gold and diamond gains. Diamonds and the catch log are
**kept** across prestige, so every run compounds.

### Rewarded Ads (`src/systems/AdManager.ts`)

Behind a swappable `IAdProvider` interface; ships with `MockAdProvider`
(simulated full-screen "watch ad" overlay + countdown that always grants
the reward). Swapping in a real SDK later is a one-line change.

- **Gold Bonus** - instant Gold, 60s cooldown.
- **Diamond Bonus** - instant Diamonds, 60s cooldown.
- **2x Gold Boost** - timed multiplier (5 minutes), 60s cooldown.
- **Free Bamboo Rod** - one-time-only free rod unlock.

---

## Section 3: Core Mechanics

### Mechanic 1: Click to Catch (`ClickerScene`)

- Clicking anywhere in the water (or the CAST button) catches exactly one
  fish, rolled from the equipped roster via `pickWeightedFish`.
- There is no cooldown and no fail state. Clicks always land, and several
  catches can be in flight at once - only the catch **sound** is throttled
  (`clickerConfig.catchSfxThrottleMs`).
- Each catch plays: expanding splash rings + droplets at the rod tip, the fish
  popping to full size, a tumbling arc into the crate
  (`clickerConfig.fishFlightMs`), then a `+Ng` payout popup on landing.
- Gold, diamond rolls and the catch log are all applied on landing, so the
  payout reads as the result of the animation rather than the click.
- With zero equipped species the scene says so and clicks are rejected.

### Mechanic 2: Buy & Equip (`FishDexScene`, the "Fish Locker")

- A 5×4 grid of all 20 species. Locked cards show the gold price and buy on
  tap; owned cards toggle equip/unequip on tap.
- Equipping is capped at the active rod's `fishSlots`; attempting to exceed it
  shows an "ALL SLOTS FULL" message rather than silently swapping.
- Buying auto-equips when a slot happens to be free, so a purchase is
  immediately useful.
- Equipped state is stored as a comma-separated id list in the save and is
  always re-clamped to the current rod's slot count on read.

### Mechanic 3: Fish Dex log

Every catch is still recorded permanently (`recordCatch`) with per-species
counts, shown on each owned card in the Locker.

---

## Section 4: Configuration

All tunable numeric knobs live in `src/gameConfig.json` (`clickerConfig`,
`adConfig`, `gameplayConfig`); rod and fish balance data lives in
`src/data/FishRoster.ts`.

---

## Section 5: File Map

| File                                                                                           | Responsibility                                                   |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `src/data/FishRoster.ts`                                                                       | Static rod + fish data, pure functions (no Phaser deps)          |
| `src/systems/FishingEconomyManager.ts`                                                         | Currencies, rods, fish unlocks/equips, catches, boosts, prestige |
| `src/systems/AdManager.ts`                                                                     | `IAdProvider` + `MockAdProvider` rewarded-ad abstraction         |
| `src/ui/CurrencyDisplay.ts`, `RodCard.ts`, `AdButton.ts`, `SimpleButton.ts`, `FloatingText.ts` | Reusable UI prefabs                                              |
| `src/scenes/*.ts`                                                                              | See Scene Keys above                                             |
