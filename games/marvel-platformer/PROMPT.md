# Create "Avengers: Infinity Strike"

I want to create a highly polished Marvel-themed Action Platformer. The game must capture the epic, cinematic scale of the Marvel Universe, in favor of a hardcore arcade brawler style.

Please follow the Platformer Archetype workflow. Use OpenGame's platformer template module (BaseLevelScene, BasePlayer, BaseEnemy, PlatformerMovement, PatrolAI, ChaseAI, skill behaviors). Generate all sprites and backgrounds with the image tools.

## 1. Game Concept & Art Direction

- **Genre:** Side-scrolling Action Platformer / Arcade Brawler.
- **Visual Style:** Late-90s Capcom Arcade Pixel Art. Authentic Marvel comic book color palette. High contrast shading, thick dramatic outlines, crisp pixel-perfect edges.
- **VFX & Juice:** Heavy use of screen shake, hit-stop (brief pause on impact), glowing particle effects (repulsor beams, lightning, gamma radiation), and dynamic lighting.

## 2. Controls (Keyboard)

- A / D: Move Left / Right.
- W / Space: Jump (Can Double Jump for Iron Man & Thor).
- K (Basic Attack): Primary melee or quick ranged combo.
- L (Special Skill): Signature hero ability (Short cooldown).
- Q (Ultimate): Devastating screen-clearing ultimate (Requires full energy / long cooldown).

## 3. Character Roster (Selectable Heroes)

### A. Iron Man (Mark VII Armor)

- **Visual:** Sleek metallic red and gold armor, glowing blue arc reactor and eyes. Hovering slightly during idle.
- **Basic (K):** Repulsor Blast - Fires rapid blue energy projectiles horizontally.
- **Skill (L):** Micro-Missiles - Launches a spread of 3 tracking missiles that explode on impact (AoE damage).
- **Ultimate (Q):** Unibeam - Plants feet and fires a massive cylindrical blue laser from his chest, destroying everything in its path.

### B. Thor (God of Thunder)

- **Visual:** Asgardian armor, flowing red cape, crackling with blue/white electricity. Wields Mjolnir.
- **Basic (K):** Mjolnir Strike - Heavy hammer swings.
- **Skill (L):** Hammer Throw - Throws Mjolnir forward like a boomerang, hitting enemies on the way out and the way back.
- **Ultimate (Q):** Thunder's Wrath - Leaps into the air and slams Mjolnir into the ground, calling down massive vertical lightning bolts across the entire screen.

### C. The Hulk (The Incredible)

- **Visual:** Towering, hyper-muscular green giant with torn purple pants. Takes up 2x the screen space of other heroes.
- **Basic (K):** Gamma Smash - Devastating punches. Slow but very high damage.
- **Skill (L):** Hulk Charge - Rushes forward with shoulder lowered, ignoring enemy projectiles and knocking back all enemies in his path.
- **Ultimate (Q):** Earthquake Slam - Smashes the ground with both fists. Massive screen shake, causing the ground floor to deal high damage to all grounded enemies.

## 4. Epic Level Design & Environments

The game features 3 distinct stages, moving from Earth to the cosmos.

### Level 1: The Battle of New York (City Ruins)

- **Terrain:** Destroyed asphalt, crushed yellow taxi cabs acting as platforms.
- **Background (3-Layers Parallax):**
  - Far: Bright blue sky with a swirling alien wormhole portal.
  - Mid: Stark Tower with the glowing "A" logo, surrounded by smoking skyscrapers.
  - Near: Broken bridge railings and burning debris.
- **Enemies:** Ultron Sentries (Standard Enemy).

### Level 2: S.H.I.E.L.D. Helicarrier (Internal Breach)

- **Terrain:** Steel grating floors, multi-level indoor catwalks, and containment cells.
- **Background (3-Layers Parallax):**
  - Far: Massive reinforced glass viewports showing the high-altitude blue sky and fast-moving clouds outside.
  - Mid: Deep, cavernous hangar bays featuring parked Quinjets and giant glowing blue energy cores.
  - Near: Dark metallic structural pillars, flashing red alarm lights, and hanging industrial cables.
- **Enemies:** Ultron Sentries (Standard Enemy).

### Level 3: Ruins of Titan (The Final Stand)

- **Terrain:** Jagged purple/black alien rock formations, floating gravity-defying asteroids.
- **Background (3-Layers Parallax):**
  - Far: Deep space void, purple cosmic nebula, shattered moons.
  - Mid: Crashed Q-Ship (alien donut ship) buried in the dirt.
  - Near: Ominous floating rocks and golden dust particles.
- **Boss Fight:** Thanos.

## 5. Enemies & Bosses

### Standard Enemy: Ultron Sentry

- **Visual:** Silver robotic humanoid with glowing red eyes and exposed metallic joints.
- **AI Logic:** Basic patrol AI (strictly ground-based, no flying). Marches relentlessly towards the player when in range to deliver heavy metallic punches (Melee). Used in both Level 1 and Level 2 to unify the robotic threat.

### Boss Fight: Thanos (The Mad Titan)

- **Visual:** Huge, imposing figure in golden armor, wearing the Infinity Gauntlet. The stones glow brightly.
- **AI Logic:** Does not patrol. Aggressively targets the player. High HP.
- **Attacks:**
  - Power Punch (Melee): A heavy, slow punch with a purple glow (Power Stone).
  - Space Dash (Skill): Turns into blue smoke and teleports instantly behind the player, followed by a strike (Space Stone).

## 6. UI & HUD (Marvel Style)

- **Portraits:** Highly detailed pixel-art face of the chosen hero in the top-left corner.
- **Health Bar:** Angled, aggressive comic-book style frames (metallic gray and gold borders). Bright green health that turns red when low.
- **Energy/Ult Bar:** A glowing blue meter underneath the health bar that charges up.
- **Text:** Damage numbers should use a bold, comic-book "BAM!" or "POW!" style font (yellow with black outline).

## 7. Asset Generation Constraints (For the Agent)

- Ensure ALL character sprite sheets (Player, Ultron Sentry, Thanos) contain: idle, walk (or run), attack_basic, attack_skill, and attack_ult (if applicable).
- Backgrounds must explicitly follow the 3-layer parallax structure described above to give a cinematic 3D depth to the 2D plane.
- Generate all art with the image generation tools (fal), then wire them into asset-pack.json.
- Make the game playable end-to-end in the browser.
