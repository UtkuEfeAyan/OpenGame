/**
 * @license
 * Copyright 2025 Qwen
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createImageService, FalImageService } from './assetImageService.js';
import type { ImageModelConfig } from '../tools/generate-assets-types.js';

const FAL_CONFIG: ImageModelConfig = {
  apiKey: 'key-id:key-secret',
  baseUrl: 'https://fal.run',
  modelType: 'fal',
  modelNameGeneration: 'fal-ai/flux/schnell',
  modelNameEditing: 'fal-ai/flux/dev/image-to-image',
};

function mockFetchOnce(body: unknown, ok = true, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('FalImageService', () => {
  beforeEach(() => {
    // The service logs progress; keep test output clean.
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('is selected by the factory for the fal provider', () => {
    expect(createImageService(FAL_CONFIG)).toBeInstanceOf(FalImageService);
  });

  it('posts to fal.run/<model> with Key auth and returns the image URL', async () => {
    const fetchMock = mockFetchOnce({
      images: [{ url: 'https://fal.media/files/abc.png' }],
    });

    const url = await new FalImageService(FAL_CONFIG).generateImage(
      'a fish',
      '512x512',
    );

    expect(url).toBe('https://fal.media/files/abc.png');

    const [calledUrl, init] = fetchMock.mock.calls[0];
    expect(calledUrl).toBe('https://fal.run/fal-ai/flux/schnell');
    // fal uses `Key`, not `Bearer` — this is the whole reason it isn't
    // routed through the openai-compat service.
    expect(init.headers.Authorization).toBe('Key key-id:key-secret');
    expect(JSON.parse(init.body)).toMatchObject({
      prompt: 'a fish',
      image_size: { width: 512, height: 512 },
      num_images: 1,
    });
  });

  it('accepts the legacy 1024*1024 size spelling', async () => {
    const fetchMock = mockFetchOnce({ images: [{ url: 'https://x/y.png' }] });

    await new FalImageService(FAL_CONFIG).generateImage('a fish', '1024*1024');

    expect(JSON.parse(fetchMock.mock.calls[0][1].body).image_size).toEqual({
      width: 1024,
      height: 1024,
    });
  });

  it('routes edits to the separate image-to-image endpoint', async () => {
    const fetchMock = mockFetchOnce({ images: [{ url: 'https://x/e.png' }] });

    await new FalImageService(FAL_CONFIG).editImage(
      'https://x/ref.png',
      'make it blue',
    );

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://fal.run/fal-ai/flux/dev/image-to-image',
    );
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
      prompt: 'make it blue',
      image_url: 'https://x/ref.png',
    });
  });

  it('throws when fal returns no image', async () => {
    mockFetchOnce({ detail: 'something went wrong' });

    await expect(
      new FalImageService(FAL_CONFIG).generateImage('a fish'),
    ).rejects.toThrow(/no image URL/);
  });
});
