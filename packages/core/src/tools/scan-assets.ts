import {
  BaseDeclarativeTool,
  BaseToolInvocation,
  Kind,
  type ToolInvocation,
  type ToolResult,
} from './tools.js';
import type { Config } from '../config/config.js';
import { ToolNames, ToolDisplayNames } from './tool-names.js';
import * as fs from 'fs/promises';
import * as path from 'path';

interface ScanAssetsParams {
  source_dir: string;
  output_dir_name?: string;
  asset_type?: 'auto' | 'image' | 'audio' | 'background' | 'animation' | 'tileset';
  key_prefix?: string;
}

interface DetectedAsset {
  key: string;
  filePath: string;
  relativePath: string;
  type: 'image' | 'audio';
  category: 'background' | 'image' | 'animation' | 'audio' | 'tileset';
  animationGroup?: string;
  animationFrame?: number;
  width?: number;
  height?: number;
}

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.bmp']);
const AUDIO_EXTENSIONS = new Set(['.wav', '.mp3', '.ogg', '.m4a']);
const ANIMATION_FRAME_PATTERN = /_(\d{2,3})$/;

class ScanAssetsInvocation extends BaseToolInvocation<ScanAssetsParams, ToolResult> {
  constructor(
    private config: Config,
    params: ScanAssetsParams,
  ) {
    super(params);
  }

  getDescription(): string {
    return `Scanning '${this.params.source_dir}' for game assets...`;
  }

  async execute(_signal: AbortSignal): Promise<ToolResult> {
    const workspaceDir = this.config.getWorkspaceContext().getDirectories()[0];
    const sourceDir = path.isAbsolute(this.params.source_dir)
      ? this.params.source_dir
      : path.join(workspaceDir, this.params.source_dir);

    const targetDirName = this.params.output_dir_name || path.join('public', 'assets');
    const absoluteAssetsDir = path.join(workspaceDir, targetDirName);
    const assetPackPath = path.join(absoluteAssetsDir, 'asset-pack.json');

    try {
      await fs.access(sourceDir);
    } catch {
      return {
        llmContent: `Error: Source directory '${sourceDir}' does not exist.`,
        returnDisplay: `**Scan Failed**\n\nDirectory not found: ${sourceDir}`,
        error: { message: `Source directory not found: ${sourceDir}` },
      };
    }

    const detectedAssets = await this.scanDirectory(sourceDir, '');
    if (detectedAssets.length === 0) {
      return {
        llmContent: `No supported asset files found in '${sourceDir}'. Supported formats: PNG, JPG, WEBP, BMP (images), WAV, MP3, OGG (audio).`,
        returnDisplay: `**No Assets Found**\n\nNo supported files in: ${sourceDir}`,
        error: { message: 'No supported asset files found' },
      };
    }

    await fs.mkdir(absoluteAssetsDir, { recursive: true });

    const copiedAssets: DetectedAsset[] = [];
    for (const asset of detectedAssets) {
      const destPath = path.join(absoluteAssetsDir, asset.relativePath);
      await fs.mkdir(path.dirname(destPath), { recursive: true });
      await fs.copyFile(asset.filePath, destPath);
      copiedAssets.push({
        ...asset,
        relativePath: asset.relativePath,
      });
    }

    const assetPack = this.buildAssetPack(copiedAssets);
    await fs.writeFile(assetPackPath, JSON.stringify(assetPack, null, 2));

    const animationsJson = this.buildAnimationsJson(copiedAssets);
    if (Object.keys(animationsJson.anims).length > 0) {
      const animPath = path.join(absoluteAssetsDir, 'animations.json');
      await fs.writeFile(animPath, JSON.stringify(animationsJson, null, 2));
    }

    const summary = this.buildSummary(copiedAssets);
    const instruction = this.buildInstruction(copiedAssets, targetDirName, assetPack, animationsJson);

    return {
      llmContent: instruction,
      returnDisplay: summary,
    };
  }

  private async scanDirectory(dirPath: string, relativeBase: string): Promise<DetectedAsset[]> {
    const results: DetectedAsset[] = [];
    const entries = await fs.readdir(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      const relativePath = path.join(relativeBase, entry.name);

      if (entry.isDirectory()) {
        const subAssets = await this.scanDirectory(fullPath, relativePath);
        results.push(...subAssets);
        continue;
      }

      if (!entry.isFile()) continue;

      const ext = path.extname(entry.name).toLowerCase();
      const baseName = path.basename(entry.name, path.extname(entry.name));

      if (IMAGE_EXTENSIONS.has(ext)) {
        const category = this.classifyImage(baseName, relativeBase);
        const frameMatch = baseName.match(ANIMATION_FRAME_PATTERN);
        
        let width: number | undefined;
        let height: number | undefined;
        if (ext === '.png') {
          const dimensions = await this.getPngDimensions(fullPath);
          width = dimensions?.width;
          height = dimensions?.height;
        }
        
        const asset: DetectedAsset = {
          key: baseName,
          filePath: fullPath,
          relativePath,
          type: 'image',
          category: category.category,
          animationGroup: category.animGroup,
          animationFrame: frameMatch ? parseInt(frameMatch[1], 10) : undefined,
          width,
          height,
        };
        results.push(asset);
      } else if (AUDIO_EXTENSIONS.has(ext)) {
        results.push({
          key: baseName,
          filePath: fullPath,
          relativePath,
          type: 'audio',
          category: 'audio',
        });
      }
    }

    return results;
  }

  private async getPngDimensions(filePath: string): Promise<{ width: number; height: number } | null> {
    try {
      const buffer = await fs.readFile(filePath);
      if (buffer.length < 24) return null;
      
      const signature = buffer.slice(0, 8).toString('hex');
      if (signature !== '89504e470d0a1a0a') return null;
      
      const width = buffer.readUInt32BE(16);
      const height = buffer.readUInt32BE(20);
      
      return { width, height };
    } catch {
      return null;
    }
  }

  private classifyImage(
    baseName: string,
    relativeBase: string,
  ): { category: 'background' | 'image' | 'animation' | 'tileset'; animGroup?: string } {
    const lower = baseName.toLowerCase();
    const dirLower = relativeBase.toLowerCase();

    if (dirLower.includes('background') || dirLower.includes('bg') || lower.includes('_bg') || lower.endsWith('_background')) {
      return { category: 'background' };
    }

    if (dirLower.includes('tileset') || dirLower.includes('tile') || lower.includes('tileset')) {
      return { category: 'tileset' };
    }

    const frameMatch = baseName.match(ANIMATION_FRAME_PATTERN);
    if (frameMatch) {
      const groupName = baseName.replace(ANIMATION_FRAME_PATTERN, '');
      const parts = groupName.split('_');
      const animName = parts[parts.length - 1];
      const animActions = ['idle', 'run', 'walk', 'jump', 'fall', 'attack', 'die', 'death', 'hurt', 'hit', 'shoot', 'cast', 'fly', 'hover', 'slide', 'dash'];
      if (animActions.includes(animName.toLowerCase())) {
        return { category: 'animation', animGroup: groupName };
      }
      return { category: 'animation', animGroup: groupName };
    }

    if (dirLower.includes('animation') || dirLower.includes('anim') || dirLower.includes('sprite')) {
      return { category: 'animation', animGroup: baseName };
    }

    return { category: 'image' };
  }

  private buildAssetPack(assets: DetectedAsset[]): Record<string, { files: Array<{ type: string; key: string; url: string }> }> {
    const pack: Record<string, { files: Array<{ type: string; key: string; url: string }> }> = {};

    const sectionMap: Record<string, string> = {
      background: 'images',
      image: 'images',
      animation: 'images',
      audio: 'audio',
      tileset: 'images',
    };

    const processedAnimFrames = new Set<string>();

    for (const asset of assets) {
      const section = sectionMap[asset.category] || 'images';

      if (!pack[section]) {
        pack[section] = { files: [] };
      }

      if (asset.category === 'animation' && asset.animationGroup) {
        if (processedAnimFrames.has(asset.key)) continue;
        processedAnimFrames.add(asset.key);
      }

      let fileType: string = asset.type;
      if (asset.category === 'tileset') {
        fileType = 'image';
      }

      const url = asset.relativePath.replace(/\\/g, '/');
      
      const existing = pack[section].files.find((f) => f.key === asset.key);
      if (!existing) {
        pack[section].files.push({ type: fileType, key: asset.key, url });
      }
    }

    return pack;
  }

  private buildAnimationsJson(assets: DetectedAsset[]): { anims: Array<{ key: string; type: string; frames: Array<{ key: string; duration: number }>; repeat: number; originX: number; originY: number }> } {
    const animGroups = new Map<string, DetectedAsset[]>();

    for (const asset of assets) {
      if (asset.category === 'animation' && asset.animationGroup) {
        const group = asset.animationGroup;
        if (!animGroups.has(group)) {
          animGroups.set(group, []);
        }
        animGroups.get(group)!.push(asset);
      }
    }

    const anims: Array<{ key: string; type: string; frames: Array<{ key: string; duration: number }>; repeat: number; originX: number; originY: number }> = [];

    for (const [groupName, frames] of animGroups) {
      const sortedFrames = frames.sort((a, b) => (a.animationFrame || 0) - (b.animationFrame || 0));

      const parts = groupName.split('_');
      const entityName = parts[0];
      const actionName = parts.slice(1).join('_');

      const animKey = `${entityName}_${actionName}_anim`;

      anims.push({
        key: animKey,
        type: 'frame',
        frames: sortedFrames.map((f) => ({
          key: f.key,
          duration: 150,
        })),
        repeat: -1,
        originX: 0.5,
        originY: 1.0,
      });
    }

    return { anims };
  }

  private buildSummary(assets: DetectedAsset[]): string {
    const byCategory: Record<string, number> = {};
    for (const a of assets) {
      byCategory[a.category] = (byCategory[a.category] || 0) + 1;
    }

    const lines = ['**Assets Scanned & Imported**\n'];
    lines.push(`| Category | Count |`);
    lines.push(`|----------|-------|`);
    for (const [cat, count] of Object.entries(byCategory).sort()) {
      lines.push(`| ${cat} | ${count} |`);
    }
    lines.push(`\n**Total**: ${assets.length} files`);

    const animGroups = new Set(assets.filter((a) => a.animationGroup).map((a) => a.animationGroup!));
    if (animGroups.size > 0) {
      lines.push(`\n**Animation groups detected**: ${[...animGroups].join(', ')}`);
    }

    const smallAssets = assets.filter((a) => a.width && a.height && (a.width < 128 || a.height < 128));
    if (smallAssets.length > 0) {
      lines.push(`\n**⚠️ Small Assets Detected** (${smallAssets.length} files):`);
      lines.push(`These assets are smaller than 128x128px and may need scaling in your game code:`);
      for (const asset of smallAssets.slice(0, 10)) {
        lines.push(`- \`${asset.key}\`: ${asset.width}x${asset.height}px`);
      }
      if (smallAssets.length > 10) {
        lines.push(`- ... and ${smallAssets.length - 10} more`);
      }
      lines.push(`\n**Recommended scale factors for 540x960 screen:**`);
      lines.push(`- 64x64 assets: use setScale(2-3)`);
      lines.push(`- 128x128 assets: use setScale(1-2)`);
      lines.push(`- 256x256+ assets: use setScale(0.5-1)`);
    }

    return lines.join('\n');
  }

  private buildInstruction(
    assets: DetectedAsset[],
    targetDirName: string,
    assetPack: Record<string, { files: Array<{ type: string; key: string; url: string }> }>,
    animationsJson: { anims: Array<{ key: string; frames: Array<{ key: string; duration: number }> }> },
  ): string {
    const allKeys = assets.map((a) => a.key);
    const sections = Object.keys(assetPack);

    let instruction = `<scan-assets-result>
Source directory scanned: '${this.params.source_dir}'
Assets imported to: '${targetDirName}/'
Asset pack written: '${targetDirName}/asset-pack.json'
Total files: ${assets.length}
Sections: ${sections.join(', ')}
All asset keys: ${allKeys.join(', ')}
`;

    if (animationsJson.anims.length > 0) {
      instruction += `Animations JSON written: '${targetDirName}/animations.json'
Animation keys: ${animationsJson.anims.map((a) => a.key).join(', ')}
`;
    }

    const imageAssets = assets.filter((a) => a.type === 'image' && a.width && a.height);
    if (imageAssets.length > 0) {
      instruction += `\nAsset dimensions:\n`;
      for (const asset of imageAssets.slice(0, 20)) {
        instruction += `- ${asset.key}: ${asset.width}x${asset.height}px\n`;
      }
      if (imageAssets.length > 20) {
        instruction += `- ... and ${imageAssets.length - 20} more\n`;
      }
    }

    instruction += `</scan-assets-result>

<system-reminder>
USER ASSETS IMPORTED SUCCESSFULLY

## Available Assets
The user's assets have been copied to '${targetDirName}/' and registered in 'asset-pack.json'.

### Asset Keys by Section:
`;

    for (const [section, data] of Object.entries(assetPack)) {
      instruction += `- **${section}**: ${data.files.map((f) => f.key).join(', ')}\n`;
    }

    if (animationsJson.anims.length > 0) {
      instruction += `\n### Animation Definitions:
${animationsJson.anims.map((a) => `- \`${a.key}\`: ${a.frames.length} frames [${a.frames.map((f) => f.key).join(', ')}]`).join('\n')}
`;
    }

    const smallAssets = assets.filter((a) => a.width && a.height && (a.width < 128 || a.height < 128));
    if (smallAssets.length > 0) {
      instruction += `\n### ⚠️ Scale Recommendations for Small Assets
Detected ${smallAssets.length} assets smaller than 128x128px. These need scaling in your Phaser code:

**For 64x64 assets (like Kenney fish pack):**
\`\`\`typescript
// Use scale factor 2-3 for visibility on 540x960 screen
this.add.image(x, y, 'fish_key').setScale(2.5);
\`\`\`

**Scale factor guidelines:**
- 64x64 assets: setScale(2-3)
- 128x128 assets: setScale(1-2)  
- 256x256+ assets: setScale(0.5-1)

**Common assets that need scaling:**
- Fish sprites (64x64): setScale(2-3)
- Seaweed/decorations (64x64): setScale(2-3)
- Rocks/terrain (64x64): setScale(2-3)
- UI elements: setScale(1-2)
`;
    }

    instruction += `
## Next Steps

### If GAME_DESIGN.md exists:
- Read it for game design specifications
- Use the asset keys above when implementing code
- Apply recommended scale factors for small assets
- Skip asset generation entirely

### If no GDD exists:
- You may still call \`generate_gdd\` to create a game design, but tell it to use the existing assets listed above
- OR proceed directly to coding if the user has described what they want

### Phase 4: Config
- Update \`src/gameConfig.json\` with game-specific values

### Phase 5: Code Implementation
- Use the asset keys from the scan results in your Phaser code
- Load assets via: \`this.load.pack('assetPack', 'assets/asset-pack.json')\`
- Reference sprites by key: \`this.add.image(x, y, 'key_name')\`
- **IMPORTANT**: Apply appropriate scale factors based on asset dimensions
- For 64x64 assets, use setScale(2-3) to make them visible

DO NOT call \`generate_game_assets\` — the user has provided their own assets.
</system-reminder>`;

    return instruction;
  }
}

export class ScanAssetsTool extends BaseDeclarativeTool<ScanAssetsParams, ToolResult> {
  static readonly Name: string = ToolNames.SCAN_ASSETS;

  constructor(private config: Config) {
    super(
      ToolNames.SCAN_ASSETS,
      ToolDisplayNames.SCAN_ASSETS,
      `Scans a user-provided directory for existing game assets (images, audio) and imports them into the project.
Builds asset-pack.json and animations.json automatically by detecting file patterns.
Use this INSTEAD OF generate_game_assets when the user provides their own art/audio.
Supports: PNG, JPG, WEBP, BMP (images), WAV, MP3, OGG (audio).
Auto-detects animation frame sequences (e.g., player_run_01.png, player_run_02.png).`,
      Kind.Fetch,
      {
        type: 'object',
        properties: {
          source_dir: {
            type: 'string',
            description:
              'Path to the directory containing user-provided assets. Can be absolute or relative to project root.',
          },
          output_dir_name: {
            type: 'string',
            description: 'Output directory for imported assets (default: "public/assets")',
          },
          asset_type: {
            type: 'string',
            enum: ['auto', 'image', 'audio', 'background', 'animation', 'tileset'],
            description:
              'Force all files to be classified as this type. Default: "auto" (auto-detect from filename/directory).',
          },
          key_prefix: {
            type: 'string',
            description: 'Optional prefix to prepend to all asset keys (e.g., "hero_" -> "hero_idle_01")',
          },
        },
        required: ['source_dir'],
      },
      false,
      true,
    );
  }

  protected createInvocation(
    params: ScanAssetsParams,
  ): ToolInvocation<ScanAssetsParams, ToolResult> {
    return new ScanAssetsInvocation(this.config, params);
  }
}
