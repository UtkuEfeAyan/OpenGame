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

interface DiscoverAssetsParams {
  game_concept: string;
  asset_type?: 'visual' | 'audio' | 'all';
  show_full_inventory?: boolean;
}

interface AssetPack {
  name: string;
  path: string;
  type: 'visual' | 'audio';
  fileCount: number;
  keywords: string[];
  description: string;
}

interface AssetMatch {
  pack: AssetPack;
  relevanceScore: number;
  matchedKeywords: string[];
  suggestion: string;
}

const KEYWORD_MAP: Record<string, string[]> = {
  'sci-fi': ['sci-fi', 'space', 'alien', 'robot', 'futuristic', 'cyber', 'tech'],
  'space': ['space', 'planet', 'star', 'galaxy', 'rocket', 'spaceship', 'astronaut'],
  'fantasy': ['fantasy', 'magic', 'dragon', 'wizard', 'castle', 'medieval', 'rpg'],
  'medieval': ['medieval', 'castle', 'knight', 'sword', 'shield', 'kingdom'],
  'pirate': ['pirate', 'ship', 'ocean', 'sea', 'treasure', 'island', 'watercraft'],
  'fishing': ['fish', 'ocean', 'sea', 'water', 'boat', 'fishing'],
  'platformer': ['platformer', 'character', 'jump', 'adventure'],
  'tower-defense': ['tower', 'defense', 'enemy', 'wave', 'strategy'],
  'rpg': ['rpg', 'character', 'quest', 'adventure', 'dungeon'],
  'arcade': ['arcade', 'retro', 'pixel', 'classic'],
  'puzzle': ['puzzle', 'logic', 'match', 'grid'],
  'ui': ['ui', 'interface', 'button', 'menu', 'hud'],
  'music': ['music', 'audio', 'sound', 'bgm', 'melody'],
  'sfx': ['sfx', 'sound', 'effect', 'impact', 'click'],
  'nature': ['nature', 'tree', 'forest', 'grass', 'plant'],
  'vehicles': ['car', 'vehicle', 'transport', 'truck', 'bus'],
};

class DiscoverAssetsInvocation extends BaseToolInvocation<DiscoverAssetsParams, ToolResult> {
  constructor(
    private config: Config,
    params: DiscoverAssetsParams,
  ) {
    super(params);
  }

  getDescription(): string {
    return `Discovering assets for: ${this.params.game_concept}`;
  }

  async execute(_signal: AbortSignal): Promise<ToolResult> {
    const projectRoot = this.config.getProjectRoot();
    const assetsRoot = path.join(projectRoot, '..', 'assets');
    
    const visualAssetsDir = path.join(assetsRoot, 'Visual Assets');
    const audioAssetsDir = path.join(assetsRoot, 'Audio Assets');

    const allPacks: AssetPack[] = [];

    const assetType = this.params.asset_type || 'all';

    if (assetType === 'visual' || assetType === 'all') {
      const visualPacks = await this.scanAssetDirectory(visualAssetsDir, 'visual');
      allPacks.push(...visualPacks);
    }

    if (assetType === 'audio' || assetType === 'all') {
      const audioPacks = await this.scanAssetDirectory(audioAssetsDir, 'audio');
      allPacks.push(...audioPacks);
    }

    if (this.params.show_full_inventory) {
      return this.showFullInventory(allPacks);
    }

    const matches = this.matchAssetsToConcept(allPacks, this.params.game_concept);
    return this.formatMatchResults(matches, allPacks.length);
  }

  private async scanAssetDirectory(dirPath: string, type: 'visual' | 'audio'): Promise<AssetPack[]> {
    const packs: AssetPack[] = [];
    
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
        
        const packPath = path.join(dirPath, entry.name);
        const fileCount = await this.countFiles(packPath);
        const keywords = this.extractKeywords(entry.name);
        const description = this.generateDescription(entry.name, type);
        
        packs.push({
          name: entry.name,
          path: packPath,
          type,
          fileCount,
          keywords,
          description,
        });
      }
    } catch (error) {
      console.warn(`Could not scan ${dirPath}:`, error);
    }
    
    return packs;
  }

  private async countFiles(dirPath: string): Promise<number> {
    let count = 0;
    
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);
        
        if (entry.isDirectory()) {
          count += await this.countFiles(fullPath);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if (['.png', '.jpg', '.jpeg', '.wav', '.mp3', '.ogg'].includes(ext)) {
            count++;
          }
        }
      }
    } catch {
      // ignore errors
    }
    
    return count;
  }

  private extractKeywords(packName: string): string[] {
    const normalized = packName.toLowerCase().replace(/[._-]/g, ' ');
    const keywords: string[] = [];
    
    for (const [category, terms] of Object.entries(KEYWORD_MAP)) {
      for (const term of terms) {
        if (normalized.includes(term)) {
          keywords.push(category);
          break;
        }
      }
    }
    
    if (normalized.includes('kenney')) {
      keywords.push('kenney');
    }
    
    return keywords;
  }

  private generateDescription(packName: string, type: 'visual' | 'audio'): string {
    const normalized = packName.toLowerCase();
    
    if (type === 'visual') {
      if (normalized.includes('platformer')) return 'Platformer game assets (characters, tiles, items)';
      if (normalized.includes('space')) return 'Space-themed assets (planets, ships, aliens)';
      if (normalized.includes('sci-fi')) return 'Science fiction assets (tech, robots, futuristic)';
      if (normalized.includes('fish')) return 'Fishing and aquatic assets (fish, water, boats)';
      if (normalized.includes('tower')) return 'Tower defense assets (towers, enemies, projectiles)';
      if (normalized.includes('rpg')) return 'RPG assets (characters, items, UI)';
      if (normalized.includes('ui')) return 'User interface assets (buttons, panels, icons)';
      if (normalized.includes('pixel')) return 'Pixel art style assets';
      if (normalized.includes('castle')) return 'Medieval castle assets';
      if (normalized.includes('pirate')) return 'Pirate-themed assets';
      if (normalized.includes('nature') || normalized.includes('forest')) return 'Nature and forest assets';
      if (normalized.includes('vehicle') || normalized.includes('car')) return 'Vehicle assets';
      return 'Visual game assets';
    } else {
      if (normalized.includes('sci-fi')) return 'Science fiction sound effects';
      if (normalized.includes('rpg')) return 'RPG sound effects and music';
      if (normalized.includes('impact')) return 'Impact and hit sound effects';
      if (normalized.includes('interface') || normalized.includes('ui')) return 'UI and interface sounds';
      if (normalized.includes('music')) return 'Music tracks and jingles';
      if (normalized.includes('digital')) return 'Digital and electronic sounds';
      if (normalized.includes('casino')) return 'Casino game sounds';
      return 'Audio assets';
    }
  }

  private matchAssetsToConcept(packs: AssetPack[], concept: string): AssetMatch[] {
    const conceptLower = concept.toLowerCase();
    const conceptWords = conceptLower.split(/\s+/);
    const matches: AssetMatch[] = [];
    
    for (const pack of packs) {
      let score = 0;
      const matchedKeywords: string[] = [];
      
      for (const word of conceptWords) {
        if (pack.name.toLowerCase().includes(word)) {
          score += 10;
          matchedKeywords.push(word);
        }
        
        for (const keyword of pack.keywords) {
          if (KEYWORD_MAP[keyword]?.includes(word)) {
            score += 5;
            matchedKeywords.push(keyword);
          }
        }
      }
      
      if (score > 0) {
        const suggestion = this.generateSuggestion(pack, concept);
        matches.push({
          pack,
          relevanceScore: score,
          matchedKeywords: [...new Set(matchedKeywords)],
          suggestion,
        });
      }
    }
    
    matches.sort((a, b) => b.relevanceScore - a.relevanceScore);
    return matches.slice(0, 10);
  }

  private generateSuggestion(pack: AssetPack, concept: string): string {
    const type = pack.type;
    
    if (type === 'visual') {
      if (pack.keywords.includes('platformer')) {
        return `Use for player characters, enemies, and platform tiles in your ${concept} game`;
      }
      if (pack.keywords.includes('space') || pack.keywords.includes('sci-fi')) {
        return `Perfect for spaceships, aliens, and futuristic elements in ${concept}`;
      }
      if (pack.keywords.includes('ui')) {
        return `Use for game menus, HUD, buttons, and interface elements`;
      }
      return `Visual assets for ${concept} game elements`;
    } else {
      if (pack.keywords.includes('sfx') || pack.keywords.includes('impact')) {
        return `Sound effects for actions, collisions, and interactions`;
      }
      if (pack.keywords.includes('music')) {
        return `Background music tracks for ${concept} game`;
      }
      return `Audio assets for ${concept} game`;
    }
  }

  private formatMatchResults(matches: AssetMatch[], totalPacks: number): ToolResult {
    if (matches.length === 0) {
      return {
        llmContent: `No matching assets found for "${this.params.game_concept}". Use show_full_inventory: true to see all available assets.`,
        returnDisplay: `**No Matching Assets Found**\n\nNo assets matched "${this.params.game_concept}".\n\nTip: Try broader terms like "sci-fi", "fantasy", "platformer", or use show_full_inventory: true to see all ${totalPacks} available packs.`,
      };
    }

    const visualMatches = matches.filter(m => m.pack.type === 'visual');
    const audioMatches = matches.filter(m => m.pack.type === 'audio');

    let content = `<asset-discovery-results>\nGame Concept: ${this.params.game_concept}\nTotal Packs Available: ${totalPacks}\nMatching Packs: ${matches.length}\n\n`;
    
    content += `## Visual Assets (${visualMatches.length} matches)\n\n`;
    for (const match of visualMatches) {
      content += `### ${match.pack.name}\n`;
      content += `- **Files**: ${match.pack.fileCount}\n`;
      content += `- **Path**: \`${match.pack.path}\`\n`;
      content += `- **Description**: ${match.pack.description}\n`;
      content += `- **Matched Keywords**: ${match.matchedKeywords.join(', ')}\n`;
      content += `- **Suggestion**: ${match.suggestion}\n\n`;
    }
    
    content += `## Audio Assets (${audioMatches.length} matches)\n\n`;
    for (const match of audioMatches) {
      content += `### ${match.pack.name}\n`;
      content += `- **Files**: ${match.pack.fileCount}\n`;
      content += `- **Path**: \`${match.pack.path}\`\n`;
      content += `- **Description**: ${match.pack.description}\n`;
      content += `- **Matched Keywords**: ${match.matchedKeywords.join(', ')}\n`;
      content += `- **Suggestion**: ${match.suggestion}\n\n`;
    }
    
    content += `</asset-discovery-results>\n\n`;
    content += `<system-reminder>\nASSETS DISCOVERED\n\n`;
    content += `Found ${matches.length} asset packs matching "${this.params.game_concept}".\n\n`;
    content += `## Next Steps\n\n`;
    content += `1. **Choose assets**: Tell the user which packs to use, or ask them to pick\n`;
    content += `2. **Scan selected assets**: Use \`scan_assets\` tool with the chosen pack paths\n`;
    content += `3. **Build game**: Use the scanned assets in your Phaser implementation\n\n`;
    content += `## Example Commands\n\n`;
    content += `\`\`\`\n`;
    content += `# Scan specific visual pack\n`;
    content += `scan_assets({ source_dir: "../assets/Visual Assets/kenney_sci-fi-rts" })\n\n`;
    content += `# Scan multiple packs\n`;
    content += `scan_assets({ source_dir: "../assets/Visual Assets/kenney_space-kit" })\n`;
    content += `scan_assets({ source_dir: "../assets/Audio Assets/kenney_sci-fi-sounds" })\n`;
    content += `\`\`\`\n\n`;
    content += `</system-reminder>`;

    const display = this.formatDisplay(matches);

    return {
      llmContent: content,
      returnDisplay: display,
    };
  }

  private formatDisplay(matches: AssetMatch[]): string {
    let display = `**Asset Discovery Results**\n\n`;
    display += `Found ${matches.length} matching asset packs\n\n`;
    
    const visualMatches = matches.filter(m => m.pack.type === 'visual');
    const audioMatches = matches.filter(m => m.pack.type === 'audio');
    
    if (visualMatches.length > 0) {
      display += `### Visual Assets\n\n`;
      for (const match of visualMatches) {
        display += `- **${match.pack.name}** (${match.pack.fileCount} files)\n`;
        display += `  ${match.pack.description}\n`;
        display += `  Keywords: ${match.matchedKeywords.join(', ')}\n\n`;
      }
    }
    
    if (audioMatches.length > 0) {
      display += `### Audio Assets\n\n`;
      for (const match of audioMatches) {
        display += `- **${match.pack.name}** (${match.pack.fileCount} files)\n`;
        display += `  ${match.pack.description}\n`;
        display += `  Keywords: ${match.matchedKeywords.join(', ')}\n\n`;
      }
    }
    
    display += `\n**Next**: Choose which packs to use, then call \`scan_assets\` to import them.`;
    
    return display;
  }

  private showFullInventory(allPacks: AssetPack[]): ToolResult {
    const visualPacks = allPacks.filter(p => p.type === 'visual');
    const audioPacks = allPacks.filter(p => p.type === 'audio');
    
    let content = `<full-asset-inventory>\n`;
    content += `Total Visual Packs: ${visualPacks.length}\n`;
    content += `Total Audio Packs: ${audioPacks.length}\n\n`;
    
    content += `## Visual Asset Packs\n\n`;
    for (const pack of visualPacks) {
      content += `- **${pack.name}** (${pack.fileCount} files) - ${pack.description}\n`;
    }
    
    content += `\n## Audio Asset Packs\n\n`;
    for (const pack of audioPacks) {
      content += `- **${pack.name}** (${pack.fileCount} files) - ${pack.description}\n`;
    }
    
    content += `</full-asset-inventory>`;
    
    const display = `**Full Asset Inventory**\n\n` +
      `**Visual**: ${visualPacks.length} packs\n` +
      `**Audio**: ${audioPacks.length} packs\n\n` +
      `Use discover_assets with a game concept to find matching packs.`;
    
    return {
      llmContent: content,
      returnDisplay: display,
    };
  }
}

export class DiscoverAssetsTool extends BaseDeclarativeTool<DiscoverAssetsParams, ToolResult> {
  static readonly Name: string = ToolNames.DISCOVER_ASSETS;

  constructor(private config: Config) {
    super(
      ToolNames.DISCOVER_ASSETS,
      ToolDisplayNames.DISCOVER_ASSETS,
      `Scans OpenGame's asset library (Visual Assets + Audio Assets) and finds packs matching your game concept.
Shows available Kenney asset packs with file counts, descriptions, and suggestions.
Use this to discover what assets you have before building a game.

Examples:
- discover_assets({ game_concept: "sci-fi space shooter" })
- discover_assets({ game_concept: "fishing game", asset_type: "visual" })
- discover_assets({ game_concept: "fantasy RPG", show_full_inventory: true })`,
      Kind.Search,
      {
        type: 'object',
        properties: {
          game_concept: {
            type: 'string',
            description: 'Description of your game concept (e.g., "sci-fi space shooter", "fishing game", "fantasy RPG")',
          },
          asset_type: {
            type: 'string',
            enum: ['visual', 'audio', 'all'],
            description: 'Filter by asset type. Default: "all" (shows both visual and audio)',
          },
          show_full_inventory: {
            type: 'boolean',
            description: 'If true, show all available asset packs instead of matching to concept',
          },
        },
        required: ['game_concept'],
      },
      false,
      true,
    );
  }

  protected createInvocation(
    params: DiscoverAssetsParams,
  ): ToolInvocation<DiscoverAssetsParams, ToolResult> {
    return new DiscoverAssetsInvocation(this.config, params);
  }
}
