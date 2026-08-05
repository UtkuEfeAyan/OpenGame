/**
 * @license
 * Copyright 2025 OpenGame Contributors
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { homedir } from 'node:os';
import {
  ALL_MODALITIES,
  FAL_IMAGE_PRESETS,
  FAL_IMAGE_PRESET_IDS,
  getAllProvidersStatus,
  isFalImagePresetId,
  matchFalImagePreset,
  type FalImagePresetId,
  type Modality,
} from '@opengame/opengame-core';
import {
  type CommandContext,
  type SlashCommand,
  CommandKind,
} from './types.js';
import { MessageType } from '../types.js';
import { SettingScope } from '../../config/settings.js';

const QWEN_DIR = '.qwen';

const HELP_TEXT = `OpenGame AI keys & fal image presets
====================================

Usage:
  /aikeys                         show current provider status
  /aikeys preset <name>           switch fal IMAGE model preset
  /aikeys fal-key <key>           set fal API key for image + video
  /aikeys key <modality> <key>    set API key for one modality
  /aikeys model <modality> <id>   set model/endpoint for one modality

Presets (image only — video stays on fal MiniMax unless you change it):
  schnell   FLUX.1 [schnell]     cheap/fast prototyping (default)
  turbo     FLUX.2 [dev] Turbo   crisp text + detail
  klein     FLUX.2 [klein] 9B    compact FLUX.2 balance

Modalities: ${ALL_MODALITIES.join(', ')}

Examples:
  /aikeys preset schnell
  /aikeys preset turbo
  /aikeys fal-key <key_id>:<key_secret>
  /aikeys key reasoning sk-...
  /aikeys model reasoning kimi-k2.7-code
`;

function findEnvFile(startDir: string): string | null {
  let currentDir = path.resolve(startDir);
  while (true) {
    const geminiEnvPath = path.join(currentDir, QWEN_DIR, '.env');
    if (fs.existsSync(geminiEnvPath)) {
      return geminiEnvPath;
    }
    const envPath = path.join(currentDir, '.env');
    if (fs.existsSync(envPath)) {
      return envPath;
    }
    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir || !parentDir) {
      const homeGeminiEnvPath = path.join(homedir(), QWEN_DIR, '.env');
      if (fs.existsSync(homeGeminiEnvPath)) {
        return homeGeminiEnvPath;
      }
      const homeEnvPath = path.join(homedir(), '.env');
      if (fs.existsSync(homeEnvPath)) {
        return homeEnvPath;
      }
      return null;
    }
    currentDir = parentDir;
  }
}

/** Upsert KEY=value lines in a dotenv file. Creates the file if missing. */
export function upsertEnvVars(
  filePath: string,
  updates: Record<string, string>,
): void {
  let content = fs.existsSync(filePath)
    ? fs.readFileSync(filePath, 'utf8')
    : '';
  if (content.length > 0 && !content.endsWith('\n')) {
    content += '\n';
  }

  for (const [key, value] of Object.entries(updates)) {
    const line = `${key}=${value}`;
    const re = new RegExp(`^${key}=.*$`, 'm');
    if (re.test(content)) {
      content = content.replace(re, line);
    } else {
      content += `${line}\n`;
    }
  }

  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, content, 'utf8');
}

function applyEnvUpdates(updates: Record<string, string>): {
  envPath: string | null;
} {
  for (const [key, value] of Object.entries(updates)) {
    process.env[key] = value;
  }

  const envPath = findEnvFile(process.cwd());
  if (envPath) {
    upsertEnvVars(envPath, updates);
  }
  return { envPath };
}

function maskSecret(value: string | undefined): string {
  if (!value) {
    return '(unset)';
  }
  if (value.length <= 8) {
    return '****';
  }
  return `${value.slice(0, 4)}…${value.slice(-4)}`;
}

function isModality(value: string): value is Modality {
  return (ALL_MODALITIES as readonly string[]).includes(value);
}

function envVar(modality: Modality, suffix: string): string {
  return `OPENGAME_${modality.toUpperCase()}_${suffix}`;
}

function showStatus(context: CommandContext): void {
  const providers = context.services.config?.getOpenGameProviders();
  const statuses = getAllProvidersStatus(providers);
  const imageModel = process.env['OPENGAME_IMAGE_MODEL'];
  const preset = matchFalImagePreset(imageModel);

  const lines: string[] = [
    'OpenGame AI providers',
    '=====================',
    '',
  ];

  for (const s of statuses) {
    const glyph = s.configured ? '[ok]' : '[--]';
    lines.push(
      `${glyph} ${s.modality.padEnd(9)}  provider=${s.provider ?? '-'}  model=${s.model ?? '-'}`,
    );
  }

  lines.push('');
  if (preset) {
    lines.push(`Fal image preset: ${preset.id} (${preset.label})`);
    lines.push(`  ${preset.description}`);
  } else if (process.env['OPENGAME_IMAGE_PROVIDER'] === 'fal') {
    lines.push(
      `Fal image preset: custom (${imageModel ?? 'no OPENGAME_IMAGE_MODEL'})`,
    );
  } else {
    lines.push('Fal image preset: (image provider is not fal)');
  }

  lines.push('');
  lines.push(
    `Fal key (FAL_KEY / image): ${maskSecret(process.env['FAL_KEY'] ?? process.env['OPENGAME_IMAGE_API_KEY'])}`,
  );
  lines.push('');
  lines.push('Switch with: /aikeys preset schnell|turbo|klein');
  lines.push(
    'Keys with:   /aikeys fal-key <key>   or   /aikeys key <modality> <key>',
  );
  lines.push('Help:        /aikeys help');

  context.ui.addItem(
    { type: MessageType.INFO, text: lines.join('\n') },
    Date.now(),
  );
}

function persistProviderSettings(
  context: CommandContext,
  modality: Modality,
  patch: {
    provider?: string;
    apiKey?: string;
    baseUrl?: string;
    model?: string;
  },
): void {
  const settings = context.services.settings;
  const current =
    (settings.merged.openGame?.providers as
      Record<string, Record<string, string>> | undefined) ?? {};
  const next = {
    ...current,
    [modality]: {
      ...(current[modality] ?? {}),
      ...patch,
    },
  };
  settings.setValue(SettingScope.User, 'openGame.providers', next);
}

function applyPreset(
  context: CommandContext,
  presetId: FalImagePresetId,
): void {
  const preset = FAL_IMAGE_PRESETS[presetId];
  const updates: Record<string, string> = {
    OPENGAME_IMAGE_PROVIDER: 'fal',
    OPENGAME_IMAGE_BASE_URL: 'https://fal.run',
    OPENGAME_IMAGE_MODEL: preset.generationModel,
    OPENGAME_IMAGE_EDIT_MODEL: preset.editModel,
  };

  // Keep video on fal if already configured / or when a fal key exists.
  if (
    process.env['OPENGAME_VIDEO_PROVIDER'] === 'fal' ||
    process.env['OPENGAME_IMAGE_API_KEY'] ||
    process.env['FAL_KEY']
  ) {
    updates['OPENGAME_VIDEO_PROVIDER'] =
      process.env['OPENGAME_VIDEO_PROVIDER'] ?? 'fal';
    updates['OPENGAME_VIDEO_BASE_URL'] =
      process.env['OPENGAME_VIDEO_BASE_URL'] ?? 'https://fal.run';
    if (!process.env['OPENGAME_VIDEO_MODEL']) {
      updates['OPENGAME_VIDEO_MODEL'] =
        'fal-ai/minimax/video-01/image-to-video';
    }
  }

  const { envPath } = applyEnvUpdates(updates);
  persistProviderSettings(context, 'image', {
    provider: 'fal',
    baseUrl: 'https://fal.run',
    model: preset.generationModel,
  });

  const where = envPath ? ` and saved to ${envPath}` : '';
  context.ui.addItem(
    {
      type: MessageType.INFO,
      text: [
        `Fal image preset → ${preset.id} (${preset.label})`,
        `  generation: ${preset.generationModel}`,
        `  edit:       ${preset.editModel}`,
        `  ${preset.description}`,
        `Applied for this session${where}.`,
        '',
        'Note: video still uses OPENGAME_VIDEO_MODEL (default MiniMax on fal).',
        'FLUX presets are image-only.',
      ].join('\n'),
    },
    Date.now(),
  );
}

function applyFalKey(context: CommandContext, key: string): void {
  const updates: Record<string, string> = {
    FAL_KEY: key,
    OPENGAME_IMAGE_PROVIDER: 'fal',
    OPENGAME_IMAGE_API_KEY: key,
    OPENGAME_IMAGE_BASE_URL:
      process.env['OPENGAME_IMAGE_BASE_URL'] ?? 'https://fal.run',
    OPENGAME_IMAGE_MODEL:
      process.env['OPENGAME_IMAGE_MODEL'] ??
      FAL_IMAGE_PRESETS.schnell.generationModel,
    OPENGAME_VIDEO_PROVIDER: 'fal',
    OPENGAME_VIDEO_API_KEY: key,
    OPENGAME_VIDEO_BASE_URL:
      process.env['OPENGAME_VIDEO_BASE_URL'] ?? 'https://fal.run',
    OPENGAME_VIDEO_MODEL:
      process.env['OPENGAME_VIDEO_MODEL'] ??
      'fal-ai/minimax/video-01/image-to-video',
  };

  const { envPath } = applyEnvUpdates(updates);
  persistProviderSettings(context, 'image', {
    provider: 'fal',
    apiKey: key,
    baseUrl: updates['OPENGAME_IMAGE_BASE_URL'],
    model: updates['OPENGAME_IMAGE_MODEL'],
  });
  persistProviderSettings(context, 'video', {
    provider: 'fal',
    apiKey: key,
    baseUrl: updates['OPENGAME_VIDEO_BASE_URL'],
    model: updates['OPENGAME_VIDEO_MODEL'],
  });

  const where = envPath ? ` and saved to ${envPath}` : '';
  context.ui.addItem(
    {
      type: MessageType.INFO,
      text: `Fal API key updated for image + video (${maskSecret(key)})${where}.`,
    },
    Date.now(),
  );
}

function applyModalityKey(
  context: CommandContext,
  modality: Modality,
  key: string,
): void {
  const updates: Record<string, string> = {
    [envVar(modality, 'API_KEY')]: key,
  };
  if (modality === 'image' || modality === 'video') {
    updates['FAL_KEY'] = key;
  }
  const { envPath } = applyEnvUpdates(updates);
  persistProviderSettings(context, modality, { apiKey: key });

  const where = envPath ? ` and saved to ${envPath}` : '';
  context.ui.addItem(
    {
      type: MessageType.INFO,
      text: `${modality} API key updated (${maskSecret(key)})${where}.`,
    },
    Date.now(),
  );
}

function applyModalityModel(
  context: CommandContext,
  modality: Modality,
  model: string,
): void {
  const updates: Record<string, string> = {
    [envVar(modality, 'MODEL')]: model,
  };
  if (
    modality === 'image' &&
    process.env['OPENGAME_IMAGE_PROVIDER'] === 'fal'
  ) {
    const preset = matchFalImagePreset(model);
    if (preset) {
      updates['OPENGAME_IMAGE_EDIT_MODEL'] = preset.editModel;
    }
  }
  const { envPath } = applyEnvUpdates(updates);
  persistProviderSettings(context, modality, { model });

  const where = envPath ? ` and saved to ${envPath}` : '';
  context.ui.addItem(
    {
      type: MessageType.INFO,
      text: `${modality} model → ${model}${where}.`,
    },
    Date.now(),
  );
}

async function handleAiKeys(
  context: CommandContext,
  args: string,
): Promise<void> {
  const trimmed = args.trim();
  if (!trimmed || trimmed === 'status' || trimmed === 'show') {
    showStatus(context);
    return;
  }
  if (trimmed === 'help' || trimmed === '?') {
    context.ui.addItem({ type: MessageType.INFO, text: HELP_TEXT }, Date.now());
    return;
  }

  const parts = trimmed.split(/\s+/);
  const sub = parts[0]?.toLowerCase();

  if (sub === 'preset') {
    const name = parts[1]?.toLowerCase();
    if (!name || !isFalImagePresetId(name)) {
      context.ui.addItem(
        {
          type: MessageType.ERROR,
          text: `Unknown preset "${parts[1] ?? ''}". Use: ${FAL_IMAGE_PRESET_IDS.join(' | ')}`,
        },
        Date.now(),
      );
      return;
    }
    applyPreset(context, name);
    return;
  }

  if (sub === 'fal-key' || sub === 'falkey' || sub === 'fal') {
    const key = parts.slice(1).join(' ').trim();
    if (!key || !key.includes(':')) {
      context.ui.addItem(
        {
          type: MessageType.ERROR,
          text: 'Usage: /aikeys fal-key <key_id>:<key_secret>',
        },
        Date.now(),
      );
      return;
    }
    applyFalKey(context, key);
    return;
  }

  if (sub === 'key') {
    const modalityArg = parts[1]?.toLowerCase();
    const key = parts.slice(2).join(' ').trim();
    if (!modalityArg || !isModality(modalityArg) || !key) {
      context.ui.addItem(
        {
          type: MessageType.ERROR,
          text: `Usage: /aikeys key <${ALL_MODALITIES.join('|')}> <api-key>`,
        },
        Date.now(),
      );
      return;
    }
    applyModalityKey(context, modalityArg, key);
    return;
  }

  if (sub === 'model') {
    const modalityArg = parts[1]?.toLowerCase();
    const model = parts.slice(2).join(' ').trim();
    if (!modalityArg || !isModality(modalityArg) || !model) {
      context.ui.addItem(
        {
          type: MessageType.ERROR,
          text: `Usage: /aikeys model <${ALL_MODALITIES.join('|')}> <model-id>`,
        },
        Date.now(),
      );
      return;
    }
    applyModalityModel(context, modalityArg, model);
    return;
  }

  context.ui.addItem(
    {
      type: MessageType.ERROR,
      text: `Unknown /aikeys subcommand "${sub}".\n\n${HELP_TEXT}`,
    },
    Date.now(),
  );
}

const presetCommand: SlashCommand = {
  name: 'preset',
  description: 'switch fal image preset: schnell | turbo | klein',
  kind: CommandKind.BUILT_IN,
  action: async (context, args) => {
    await handleAiKeys(context, `preset ${args}`);
  },
  completion: async (_context, partialArg) =>
    FAL_IMAGE_PRESET_IDS.filter((id) =>
      id.startsWith(partialArg.toLowerCase()),
    ),
};

const falKeyCommand: SlashCommand = {
  name: 'fal-key',
  altNames: ['falkey', 'fal'],
  description: 'set fal.ai key for image + video (<id>:<secret>)',
  kind: CommandKind.BUILT_IN,
  action: async (context, args) => {
    await handleAiKeys(context, `fal-key ${args}`);
  },
};

const keyCommand: SlashCommand = {
  name: 'key',
  description: 'set API key for a modality: key <modality> <api-key>',
  kind: CommandKind.BUILT_IN,
  action: async (context, args) => {
    await handleAiKeys(context, `key ${args}`);
  },
  completion: async (_context, partialArg) => {
    const [mod] = partialArg.split(/\s+/);
    if (!mod || !partialArg.includes(' ')) {
      return ALL_MODALITIES.filter((m) =>
        m.startsWith((mod ?? '').toLowerCase()),
      );
    }
    return [];
  },
};

const modelSubCommand: SlashCommand = {
  name: 'model',
  description: 'set model/endpoint for a modality: model <modality> <id>',
  kind: CommandKind.BUILT_IN,
  action: async (context, args) => {
    await handleAiKeys(context, `model ${args}`);
  },
  completion: async (_context, partialArg) => {
    const [mod] = partialArg.split(/\s+/);
    if (!mod || !partialArg.includes(' ')) {
      return ALL_MODALITIES.filter((m) =>
        m.startsWith((mod ?? '').toLowerCase()),
      );
    }
    return [];
  },
};

const helpCommand: SlashCommand = {
  name: 'help',
  altNames: ['?'],
  description: 'show /aikeys usage',
  kind: CommandKind.BUILT_IN,
  action: async (context) => {
    await handleAiKeys(context, 'help');
  },
};

export const aiKeysCommand: SlashCommand = {
  name: 'aikeys',
  altNames: ['keys', 'apikeys', 'fal-preset'],
  description:
    'view/change OpenGame AI API keys and fal image presets (schnell/turbo/klein)',
  kind: CommandKind.BUILT_IN,
  action: async (context, args) => {
    await handleAiKeys(context, args);
  },
  subCommands: [
    presetCommand,
    falKeyCommand,
    keyCommand,
    modelSubCommand,
    helpCommand,
  ],
};
