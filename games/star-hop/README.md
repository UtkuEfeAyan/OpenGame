# Star Hop

Kid-friendly 4-room Metroidvania platformer (ages ~5–8). Jump, collect stars, unlock double jump, stomp the mini-boss, win.

## Run

```bash
cd games/star-hop
npm install
npm run dev
```

Open the printed local URL (port 8080).

## Controls

- **Move:** Arrow keys / WASD / on-screen ← →
- **Jump:** Space / W / ↑ / on-screen ↑ (double jump after the pink heart)
- **Goal:** Collect stars, beat the boss, grab the victory star

## Rooms

1. Sunny Cavern → 2. Fungal Tunnels (double-jump heart) → 3. Crystal Shaft (high ledge) → 4. Boss Arena

## Assets

Gameplay sprites come from **Kenney Space Kit** Side-view characters under `public/assets/Side/` (astronaut player, alien enemies). Icons (stars, hearts, flowers) are small canvas-drawn helpers. Audio is in `public/assets/game/`.

## Continue with OpenGame

```bash
cd /Users/mr.x/OpenGame/games/star-hop
node ../../scripts/start.js
```

Prefer Kenney packs via `discover_assets` / `scan_assets` instead of Fal when quota is tight.
