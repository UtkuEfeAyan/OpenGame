/**
 * @license
 * Copyright 2025 OpenGame Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Named fal.ai image-model presets so users can switch between cheap
 * prototyping (FLUX.1 schnell) and higher-quality FLUX.2 variants without
 * memorizing endpoint ids.
 *
 * Video stays on a separate fal video endpoint (MiniMax by default); these
 * presets only change the IMAGE generation + edit endpoints.
 */

export type FalImagePresetId = 'schnell' | 'turbo' | 'klein';

export interface FalImagePreset {
  id: FalImagePresetId;
  /** Short label for slash-command help / status. */
  label: string;
  /** One-line description (cost / quality tradeoff). */
  description: string;
  /** fal text-to-image endpoint id (`https://fal.run/<id>`). */
  generationModel: string;
  /** fal image-edit / image-to-image endpoint id. */
  editModel: string;
}

export const FAL_IMAGE_PRESETS: Record<FalImagePresetId, FalImagePreset> = {
  schnell: {
    id: 'schnell',
    label: 'FLUX.1 [schnell]',
    description:
      'Fast cheap prototyping (1–4 steps). Best for bulk sprites / icons.',
    generationModel: 'fal-ai/flux/schnell',
    editModel: 'fal-ai/flux/dev/image-to-image',
  },
  turbo: {
    id: 'turbo',
    label: 'FLUX.2 [dev] Turbo',
    description:
      'Best overall balance — crisp text/UI, sharp materials (~$0.008–0.021/MP).',
    generationModel: 'fal-ai/flux-2/turbo',
    editModel: 'fal-ai/flux-2/turbo/edit',
  },
  klein: {
    id: 'klein',
    label: 'FLUX.2 [klein] 9B',
    description:
      'Compact FLUX.2 — strong text rendering and detail at turbo-ish cost.',
    generationModel: 'fal-ai/flux-2/klein/9b',
    editModel: 'fal-ai/flux-2/klein/9b/edit',
  },
};

export const FAL_IMAGE_PRESET_IDS = Object.keys(
  FAL_IMAGE_PRESETS,
) as FalImagePresetId[];

export function isFalImagePresetId(value: string): value is FalImagePresetId {
  return value === 'schnell' || value === 'turbo' || value === 'klein';
}

/**
 * Resolve which named preset (if any) matches a generation model id.
 * Returns undefined when the user set a custom fal endpoint.
 */
export function matchFalImagePreset(
  generationModel: string | undefined,
): FalImagePreset | undefined {
  if (!generationModel) {
    return undefined;
  }
  for (const preset of Object.values(FAL_IMAGE_PRESETS)) {
    if (preset.generationModel === generationModel) {
      return preset;
    }
  }
  return undefined;
}

/**
 * Pick the fal image-edit endpoint that pairs with a generation model.
 * Falls back to the classic FLUX.1 edit endpoint when unknown.
 */
export function falEditModelForGeneration(
  generationModel: string | undefined,
): string {
  const matched = matchFalImagePreset(generationModel);
  if (matched) {
    return matched.editModel;
  }
  if (generationModel?.includes('flux-2/turbo')) {
    return 'fal-ai/flux-2/turbo/edit';
  }
  if (generationModel?.includes('flux-2/klein')) {
    return 'fal-ai/flux-2/klein/9b/edit';
  }
  return FAL_IMAGE_PRESETS.schnell.editModel;
}
