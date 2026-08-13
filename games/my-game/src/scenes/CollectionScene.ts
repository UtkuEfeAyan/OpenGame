import Phaser from 'phaser';
import { GameState } from '../GameState.js';
import * as utils from '../utils.js';
import gameConfig from '../gameConfig.json';

const FISH_INFO: Record<
  string,
  { key: string; name: string; rarity: string; goldValue: number }
> = {
  common_bass: {
    key: 'fish_common_bass',
    name: 'Bass',
    rarity: 'common',
    goldValue: 10,
  },
  common_perch: {
    key: 'fish_common_perch',
    name: 'Perch',
    rarity: 'common',
    goldValue: 8,
  },
  uncommon_trout: {
    key: 'fish_uncommon_trout',
    name: 'Trout',
    rarity: 'uncommon',
    goldValue: 30,
  },
  uncommon_catfish: {
    key: 'fish_uncommon_catfish',
    name: 'Catfish',
    rarity: 'uncommon',
    goldValue: 35,
  },
  rare_salmon: {
    key: 'fish_rare_salmon',
    name: 'Salmon',
    rarity: 'rare',
    goldValue: 100,
  },
  rare_pike: {
    key: 'fish_rare_pike',
    name: 'Pike',
    rarity: 'rare',
    goldValue: 120,
  },
  epic_goldfish: {
    key: 'fish_epic_goldfish',
    name: 'Goldfish',
    rarity: 'epic',
    goldValue: 500,
  },
  legendary_whale: {
    key: 'fish_legendary_whale',
    name: 'Whale',
    rarity: 'legendary',
    goldValue: 2000,
  },
};

const RARITY_COLORS: Record<string, string> = {
  common: '#a0a0a0',
  uncommon: '#2ecc71',
  rare: '#3498db',
  epic: '#9b59b6',
  legendary: '#f9ca24',
};

const RARITY_BG: Record<string, string> = {
  common: 'rgba(160,160,160,0.15)',
  uncommon: 'rgba(46,204,113,0.15)',
  rare: 'rgba(52,152,219,0.15)',
  epic: 'rgba(155,89,182,0.15)',
  legendary: 'rgba(249,202,36,0.15)',
};

const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export class CollectionScene extends Phaser.Scene {
  private gs!: GameState;
  private uiContainer!: Phaser.GameObjects.DOMElement;

  constructor() {
    super({ key: 'CollectionScene' });
  }

  init(): void {
    this.gs = GameState.getInstance();
  }

  create(): void {
    const cam = this.cameras.main;
    this.createBackground(cam);
    this.createDOMUI();
  }

  private createBackground(cam: Phaser.Cameras.Scene2D.Camera): void {
    this.add
      .rectangle(cam.width / 2, cam.height / 2, cam.width, cam.height, 0x0a3d62)
      .setDepth(0);
    const overlay = this.add
      .rectangle(0, 0, cam.width, cam.height, 0x0c2461, 0.5)
      .setOrigin(0)
      .setDepth(0);
  }

  private createDOMUI(): void {
    const uiHTML = `
      <div class="fixed top-0 left-0 w-full h-full flex flex-col pointer-events-none" style="font-family: Arial, sans-serif;">
        <!-- Top bar -->
        <div class="flex justify-between items-center p-3 pointer-events-auto">
          <button id="btn-back" class="rounded-full w-10 h-10 flex items-center justify-center text-xl font-bold active:scale-90"
            style="background: rgba(0,0,0,0.5); color: white; border: 2px solid rgba(255,255,255,0.3);">←</button>
          <div style="font-size: 22px; font-weight: 900; color: white; text-shadow: 2px 2px 0 rgba(0,0,0,0.5);">🐠 COLLECTION</div>
          <div class="bg-black/50 rounded-full px-3 py-1 flex items-center gap-1">
            <span style="color: #f9ca24; font-size: 16px;">🪙</span>
            <span id="coll-gold" style="color: #f9ca24; font-size: 16px; font-weight: bold;">${this.gs.gold}</span>
          </div>
        </div>

        <!-- Fish list -->
        <div id="fish-list" class="flex-grow overflow-y-auto px-3 pb-4 pointer-events-auto" style="scrollbar-width: thin;"></div>
      </div>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);
    this.renderFishList();

    const node = this.uiContainer.node as HTMLElement;
    node.querySelector('#btn-back')?.addEventListener('click', () => {
      this.playSfx('sfx_click');
      this.scene.start('TitleScreen');
    });
  }

  private renderFishList(): void {
    const node = this.uiContainer.node as HTMLElement;
    const container = node.querySelector('#fish-list') as HTMLElement;
    if (!container) return;

    let html = '';

    for (const rarity of RARITY_ORDER) {
      const fishInRarity = Object.entries(FISH_INFO).filter(
        ([, info]) => info.rarity === rarity,
      );
      if (fishInRarity.length === 0) continue;

      html += `<div style="color: ${RARITY_COLORS[rarity]}; font-size: 14px; font-weight: bold; margin: 12px 0 6px 4px; text-transform: uppercase; letter-spacing: 2px;">${rarity}</div>`;

      for (const [id, info] of fishInRarity) {
        const count = this.gs.getFishCount(id);
        const fishCfg = (gameConfig as any).fishConfig[id];
        const req = fishCfg?.unlockRequirement.value;
        const isUnlocked = count > 0 || !req;

        let reqText = '';
        if (req) {
          const reqFishName = FISH_INFO[req.fish]?.name || req.fish;
          const reqCount = req.count;
          const haveCount = this.gs.getFishCount(req.fish);
          const met = haveCount >= reqCount;
          reqText = met
            ? `<span style="color: #2ecc71;">✅ Unlocked!</span>`
            : `<span style="color: rgba(255,255,255,0.5);">Catch ${reqCount} ${reqFishName} (${haveCount}/${reqCount})</span>`;
        } else {
          reqText = `<span style="color: #2ecc71;">Available</span>`;
        }

        const hasAsset = this.textures.exists(info.key);

        html += `
          <div class="rounded-xl p-3 mb-2 flex items-center gap-3" style="background: ${RARITY_BG[rarity]}; border: 1px solid ${isUnlocked ? RARITY_COLORS[rarity] + '40' : 'rgba(255,255,255,0.08)'};">
            <div class="flex items-center justify-center rounded-lg overflow-hidden" style="width: 60px; height: 60px; background: rgba(0,0,0,0.3); flex-shrink: 0;">
              ${
                hasAsset && isUnlocked
                  ? `<div style="font-size: 32px;">${this.getFishEmoji(rarity)}</div>`
                  : `<div style="font-size: 28px; opacity: 0.3;">🔒</div>`
              }
            </div>
            <div class="flex-grow min-w-0">
              <div style="color: ${isUnlocked ? 'white' : 'rgba(255,255,255,0.4)'}; font-weight: bold; font-size: 15px;">
                ${isUnlocked ? info.name : '???'}
              </div>
              <div style="color: rgba(255,255,255,0.6); font-size: 12px;">
                ${isUnlocked ? `🪙 ${info.goldValue} | Caught: ${count}` : reqText}
              </div>
            </div>
            ${isUnlocked ? `<div style="color: ${RARITY_COLORS[rarity]}; font-size: 12px; font-weight: bold;">×${count}</div>` : ''}
          </div>
        `;
      }
    }

    container.innerHTML = html;
  }

  private getFishEmoji(rarity: string): string {
    switch (rarity) {
      case 'common':
        return '🐟';
      case 'uncommon':
        return '🐠';
      case 'rare':
        return '🐡';
      case 'epic':
        return '✨🐟';
      case 'legendary':
        return '🐋';
      default:
        return '🐟';
    }
  }

  private playSfx(key: string): void {
    if (this.cache.audio.exists(key)) {
      this.sound.play(key, { volume: 0.5 });
    }
  }
}
