/**
 * @license
 * Copyright 2025 OpenGame Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import {
  FAL_IMAGE_PRESETS,
  falEditModelForGeneration,
  isFalImagePresetId,
  matchFalImagePreset,
} from './falPresets.js';

describe('falPresets', () => {
  it('recognizes preset ids', () => {
    expect(isFalImagePresetId('schnell')).toBe(true);
    expect(isFalImagePresetId('turbo')).toBe(true);
    expect(isFalImagePresetId('klein')).toBe(true);
    expect(isFalImagePresetId('nope')).toBe(false);
  });

  it('matches generation models to presets', () => {
    expect(matchFalImagePreset('fal-ai/flux/schnell')?.id).toBe('schnell');
    expect(matchFalImagePreset('fal-ai/flux-2/turbo')?.id).toBe('turbo');
    expect(matchFalImagePreset('fal-ai/flux-2/klein/9b')?.id).toBe('klein');
    expect(matchFalImagePreset('fal-ai/custom')).toBeUndefined();
  });

  it('derives edit endpoints', () => {
    expect(
      falEditModelForGeneration(FAL_IMAGE_PRESETS.schnell.generationModel),
    ).toBe(FAL_IMAGE_PRESETS.schnell.editModel);
    expect(falEditModelForGeneration('fal-ai/flux-2/turbo')).toBe(
      'fal-ai/flux-2/turbo/edit',
    );
    expect(falEditModelForGeneration('fal-ai/flux-2/klein/9b')).toBe(
      'fal-ai/flux-2/klein/9b/edit',
    );
    expect(falEditModelForGeneration('fal-ai/unknown')).toBe(
      FAL_IMAGE_PRESETS.schnell.editModel,
    );
  });
});
