/**
 * @license
 * Copyright 2025 OpenGame Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { aiKeysCommand, upsertEnvVars } from './aiKeysCommand.js';
import { createMockCommandContext } from '../../test-utils/mockCommandContext.js';
import { MessageType } from '../types.js';

describe('upsertEnvVars', () => {
  let tmpDir: string;
  let envPath: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aikeys-'));
    envPath = path.join(tmpDir, '.env');
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('creates and updates dotenv keys', () => {
    upsertEnvVars(envPath, { FOO: '1' });
    expect(fs.readFileSync(envPath, 'utf8')).toContain('FOO=1');
    upsertEnvVars(envPath, { FOO: '2', BAR: 'x' });
    const text = fs.readFileSync(envPath, 'utf8');
    expect(text).toContain('FOO=2');
    expect(text).toContain('BAR=x');
    expect(text.match(/^FOO=/gm)?.length).toBe(1);
  });
});

describe('aiKeysCommand', () => {
  const originalEnv = { ...process.env };
  let tmpDir: string;
  let cwdSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aikeys-cmd-'));
    fs.writeFileSync(
      path.join(tmpDir, '.env'),
      'OPENGAME_IMAGE_PROVIDER=fal\n',
    );
    cwdSpy = vi.spyOn(process, 'cwd').mockReturnValue(tmpDir);
    process.env['OPENGAME_IMAGE_PROVIDER'] = 'fal';
    process.env['OPENGAME_IMAGE_MODEL'] = 'fal-ai/flux/schnell';
  });

  afterEach(() => {
    cwdSpy.mockRestore();
    fs.rmSync(tmpDir, { recursive: true, force: true });
    process.env = { ...originalEnv };
  });

  it('shows status by default', async () => {
    const context = createMockCommandContext();
    await aiKeysCommand.action?.(context, '');
    expect(context.ui.addItem).toHaveBeenCalled();
    const call = vi.mocked(context.ui.addItem).mock.calls[0]?.[0] as {
      type: string;
      text: string;
    };
    expect(call.type).toBe(MessageType.INFO);
    expect(call.text).toMatch(/Fal image preset/i);
  });

  it('switches to turbo preset and persists .env', async () => {
    const context = createMockCommandContext();
    await aiKeysCommand.action?.(context, 'preset turbo');
    expect(process.env['OPENGAME_IMAGE_MODEL']).toBe('fal-ai/flux-2/turbo');
    expect(process.env['OPENGAME_IMAGE_EDIT_MODEL']).toBe(
      'fal-ai/flux-2/turbo/edit',
    );
    const envText = fs.readFileSync(path.join(tmpDir, '.env'), 'utf8');
    expect(envText).toContain('OPENGAME_IMAGE_MODEL=fal-ai/flux-2/turbo');
    expect(context.services.settings.setValue).toHaveBeenCalled();
  });

  it('sets fal key for image and video', async () => {
    const context = createMockCommandContext();
    const key =
      '11111111-1111-1111-1111-111111111111:abcdefabcdefabcdefabcdefabcdefab';
    await aiKeysCommand.action?.(context, `fal-key ${key}`);
    expect(process.env['OPENGAME_IMAGE_API_KEY']).toBe(key);
    expect(process.env['OPENGAME_VIDEO_API_KEY']).toBe(key);
    expect(process.env['FAL_KEY']).toBe(key);
  });
});
