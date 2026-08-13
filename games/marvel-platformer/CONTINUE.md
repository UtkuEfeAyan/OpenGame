IMPORTANT: Providers are now:

- image fal/fal-ai/flux/schnell
- video fal/fal-ai/minimax/video-01/image-to-video
- reasoning/audio openai-compat/kimi-k2.7-code

Earlier GenerateAssets failed with "missing video API key" because model_type=fal
incorrectly required video without a key. That is fixed. Retry visual assets.

Continue "Avengers: Infinity Strike". Re-generate ALL missing visual/animation
assets with fal (backgrounds, tilesets, character sheets, portraits, projectiles).
Then finish tilemaps, heroes, enemies, levels, HUD, and make it playable.
Skip re-scaffolding and skip rewriting GAME_DESIGN.md.
If a subagent connection-fails, continue yourself.
