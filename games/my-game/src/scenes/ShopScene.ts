import Phaser from 'phaser';
import { GameState } from '../GameState.js';
import * as utils from '../utils.js';
import gameConfig from '../gameConfig.json';

type ShopTab = 'rods' | 'hooks' | 'skins';

const ROD_DISPLAY: Record<
  string,
  { name: string; emoji: string; color: string }
> = {
  basic: { name: 'Basic Rod', emoji: '🎣', color: '#8B4513' },
  silver: { name: 'Silver Rod', emoji: '🎣', color: '#C0C0C0' },
  gold: { name: 'Gold Rod', emoji: '🎣', color: '#FFD700' },
  diamond: { name: 'Diamond Rod', emoji: '🎣', color: '#B9F2FF' },
};

const HOOK_DISPLAY: Record<string, { name: string; emoji: string }> = {
  basic: { name: 'Basic Hook', emoji: '🪝' },
  steel: { name: 'Steel Hook', emoji: '🪝' },
  golden: { name: 'Golden Hook', emoji: '🪝' },
};

const SKIN_DISPLAY: Record<string, { name: string; emoji: string }> = {
  bobber_gold: { name: 'Gold Bobber', emoji: '🔴' },
  bobber_neon: { name: 'Neon Bobber', emoji: '🟢' },
  rod_rainbow: { name: 'Rainbow Rod', emoji: '🌈' },
};

export class ShopScene extends Phaser.Scene {
  private gs!: GameState;
  private uiContainer!: Phaser.GameObjects.DOMElement;
  private activeTab: ShopTab = 'rods';

  constructor() {
    super({ key: 'ShopScene' });
  }

  init(): void {
    this.gs = GameState.getInstance();
    this.activeTab = 'rods';
  }

  create(): void {
    const cam = this.cameras.main;
    this.createBackground(cam);
    this.createDOMUI();
    this.renderTab();
  }

  private createBackground(cam: Phaser.Cameras.Scene2D.Camera): void {
    const bgKey = 'shop_bg';
    if (this.textures.exists(bgKey)) {
      const bg = this.add.image(cam.width / 2, cam.height / 2, bgKey);
      bg.setDisplaySize(cam.width, cam.height);
      bg.setDepth(0);
    } else {
      this.add
        .rectangle(
          cam.width / 2,
          cam.height / 2,
          cam.width,
          cam.height,
          0x2c1810,
        )
        .setDepth(0);
    }
    this.add
      .rectangle(
        cam.width / 2,
        cam.height / 2,
        cam.width,
        cam.height,
        0x000000,
        0.4,
      )
      .setDepth(1);
  }

  private createDOMUI(): void {
    const uiHTML = `
      <div class="fixed top-0 left-0 w-full h-full flex flex-col pointer-events-none" style="font-family: Arial, sans-serif;">
        <!-- Top bar -->
        <div class="flex justify-between items-center p-3 pointer-events-auto">
          <button id="btn-back" class="rounded-full w-10 h-10 flex items-center justify-center text-xl font-bold active:scale-90"
            style="background: rgba(0,0,0,0.5); color: white; border: 2px solid rgba(255,255,255,0.3);">←</button>
          <div style="font-size: 24px; font-weight: 900; color: white; text-shadow: 2px 2px 0 rgba(0,0,0,0.5);">🛒 SHOP</div>
          <div class="bg-black/50 rounded-full px-3 py-1 flex items-center gap-1">
            <span style="color: #f9ca24; font-size: 16px;">🪙</span>
            <span id="shop-gold" style="color: #f9ca24; font-size: 16px; font-weight: bold;">${this.gs.gold}</span>
          </div>
        </div>

        <!-- Tabs -->
        <div class="flex gap-1 px-3 mt-2 pointer-events-auto">
          <button data-tab="rods" class="shop-tab flex-1 py-2 rounded-t-xl text-sm font-bold transition-all"
            style="background: rgba(61,193,211,0.8); color: white;">🎣 Rods</button>
          <button data-tab="hooks" class="shop-tab flex-1 py-2 rounded-t-xl text-sm font-bold transition-all"
            style="background: rgba(61,193,211,0.3); color: rgba(255,255,255,0.6);">🪝 Hooks</button>
          <button data-tab="skins" class="shop-tab flex-1 py-2 rounded-t-xl text-sm font-bold transition-all"
            style="background: rgba(61,193,211,0.3); color: rgba(255,255,255,0.6);">✨ Skins</button>
        </div>

        <!-- Content area -->
        <div id="shop-content" class="flex-grow overflow-y-auto px-3 pb-4 pointer-events-auto" style="scrollbar-width: thin;"></div>
      </div>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);
    this.setupListeners();
  }

  private setupListeners(): void {
    const node = this.uiContainer.node as HTMLElement;

    node.querySelector('#btn-back')?.addEventListener('click', () => {
      this.playSfx('sfx_click');
      this.scene.start('TitleScreen');
    });

    node.querySelectorAll('.shop-tab').forEach((tab) => {
      tab.addEventListener('click', (e) => {
        this.playSfx('sfx_click');
        this.activeTab = (e.currentTarget as HTMLElement).dataset
          .tab as ShopTab;
        this.updateTabStyles();
        this.renderTab();
      });
    });
  }

  private updateTabStyles(): void {
    const node = this.uiContainer.node as HTMLElement;
    node.querySelectorAll('.shop-tab').forEach((tab) => {
      const isActive = (tab as HTMLElement).dataset.tab === this.activeTab;
      (tab as HTMLElement).style.background = isActive
        ? 'rgba(61,193,211,0.8)'
        : 'rgba(61,193,211,0.3)';
      (tab as HTMLElement).style.color = isActive
        ? 'white'
        : 'rgba(255,255,255,0.6)';
    });
  }

  private renderTab(): void {
    const node = this.uiContainer.node as HTMLElement;
    const content = node.querySelector('#shop-content') as HTMLElement;
    if (!content) return;

    switch (this.activeTab) {
      case 'rods':
        content.innerHTML = this.renderRods();
        break;
      case 'hooks':
        content.innerHTML = this.renderHooks();
        break;
      case 'skins':
        content.innerHTML = this.renderSkins();
        break;
    }

    this.attachItemListeners(content);
  }

  private renderRods(): string {
    const rods = (gameConfig as any).rodConfig;
    return Object.entries(rods)
      .map(([id, cfg]: [string, any]) => {
        const display = ROD_DISPLAY[id] || {
          name: id,
          emoji: '🎣',
          color: '#fff',
        };
        const owned = this.gs.ownedRods.includes(id);
        const equipped = this.gs.currentRodId === id;
        const cost = cfg.cost.value;
        const bonus = cfg.catchBonus.value;
        const rareAccess = cfg.rareFishAccess.value;

        let btnHtml = '';
        if (equipped) {
          btnHtml = `<span class="px-4 py-2 rounded-lg text-sm font-bold" style="background: #2ecc71; color: white;">✅ Equipped</span>`;
        } else if (owned) {
          btnHtml = `<button data-action="equip-rod" data-id="${id}" class="shop-btn px-4 py-2 rounded-lg text-sm font-bold active:scale-95" style="background: #3498db; color: white;">Equip</button>`;
        } else {
          const canAfford = this.gs.gold >= cost;
          btnHtml = `<button data-action="buy-rod" data-id="${id}" class="shop-btn px-4 py-2 rounded-lg text-sm font-bold active:scale-95" style="background: ${canAfford ? '#f9ca24' : '#666'}; color: ${canAfford ? '#2d1b00' : '#999'};" ${canAfford ? '' : 'disabled'}>Buy 🪙${cost}</button>`;
        }

        return `
        <div class="rounded-xl p-3 mb-2 flex items-center gap-3" style="background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.15);">
          <div class="text-3xl" style="color: ${display.color};">${display.emoji}</div>
          <div class="flex-grow">
            <div style="color: white; font-weight: bold; font-size: 16px;">${display.name}</div>
            <div style="color: rgba(255,255,255,0.7); font-size: 12px;">+${bonus}% catch | ${rareAccess ? '🐟 Rare+' : '🐟 Common'}</div>
          </div>
          ${btnHtml}
        </div>
      `;
      })
      .join('');
  }

  private renderHooks(): string {
    const hooks = (gameConfig as any).hookConfig;
    return Object.entries(hooks)
      .map(([id, cfg]: [string, any]) => {
        const display = HOOK_DISPLAY[id] || { name: id, emoji: '🪝' };
        const owned = this.gs.ownedHooks.includes(id);
        const equipped = this.gs.currentHookId === id;
        const cost = cfg.cost.value;
        const bonus = cfg.qualityBonus.value;

        let btnHtml = '';
        if (equipped) {
          btnHtml = `<span class="px-4 py-2 rounded-lg text-sm font-bold" style="background: #2ecc71; color: white;">✅ Equipped</span>`;
        } else if (owned) {
          btnHtml = `<button data-action="equip-hook" data-id="${id}" class="shop-btn px-4 py-2 rounded-lg text-sm font-bold active:scale-95" style="background: #3498db; color: white;">Equip</button>`;
        } else {
          const canAfford = this.gs.gold >= cost;
          btnHtml = `<button data-action="buy-hook" data-id="${id}" class="shop-btn px-4 py-2 rounded-lg text-sm font-bold active:scale-95" style="background: ${canAfford ? '#f9ca24' : '#666'}; color: ${canAfford ? '#2d1b00' : '#999'};" ${canAfford ? '' : 'disabled'}>Buy 🪙${cost}</button>`;
        }

        return `
        <div class="rounded-xl p-3 mb-2 flex items-center gap-3" style="background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.15);">
          <div class="text-3xl">${display.emoji}</div>
          <div class="flex-grow">
            <div style="color: white; font-weight: bold; font-size: 16px;">${display.name}</div>
            <div style="color: rgba(255,255,255,0.7); font-size: 12px;">+${bonus}% quality</div>
          </div>
          ${btnHtml}
        </div>
      `;
      })
      .join('');
  }

  private renderSkins(): string {
    const skins = (gameConfig as any).skinConfig;
    return Object.entries(skins)
      .map(([id, cfg]: [string, any]) => {
        const display = SKIN_DISPLAY[id] || { name: id, emoji: '✨' };
        const owned = this.gs.ownedSkins.includes(id);
        const equipped = this.gs.activeSkinId === id;
        const unlockType = cfg.unlockType.value;

        let statusHtml = '';
        if (equipped) {
          statusHtml = `<span class="px-4 py-2 rounded-lg text-sm font-bold" style="background: #2ecc71; color: white;">✅ Active</span>`;
        } else if (owned) {
          statusHtml = `<button data-action="equip-skin" data-id="${id}" class="shop-btn px-4 py-2 rounded-lg text-sm font-bold active:scale-95" style="background: #3498db; color: white;">Equip</button>`;
        } else {
          if (unlockType === 'purchase') {
            const cost = cfg.cost.value;
            const canAfford = this.gs.gold >= cost;
            statusHtml = `<button data-action="buy-skin" data-id="${id}" class="shop-btn px-4 py-2 rounded-lg text-sm font-bold active:scale-95" style="background: ${canAfford ? '#f9ca24' : '#666'}; color: ${canAfford ? '#2d1b00' : '#999'};" ${canAfford ? '' : 'disabled'}>Buy 🪙${cost}</button>`;
          } else if (unlockType === 'video') {
            const needed = cfg.videoProgressNeeded.value;
            const progress = this.gs.videoSkinProgress;
            const pct = Math.min(100, (progress / needed) * 100);
            statusHtml = `
            <div class="flex flex-col items-end gap-1">
              <div class="rounded-full overflow-hidden" style="width: 80px; height: 8px; background: rgba(255,255,255,0.2);">
                <div style="width: ${pct}%; height: 100%; background: #6c5ce7; border-radius: 4px;"></div>
              </div>
              <span style="color: rgba(255,255,255,0.6); font-size: 10px;">${progress}/${needed} videos</span>
            </div>
          `;
          } else if (unlockType === 'achievement') {
            const achId = cfg.achievementId.value;
            const achCfg = (gameConfig as any).achievementConfig[achId];
            statusHtml = `<span style="color: rgba(255,255,255,0.5); font-size: 11px;">🏆 ${achCfg?.description || achId}</span>`;
          }
        }

        return `
        <div class="rounded-xl p-3 mb-2 flex items-center gap-3" style="background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.15);">
          <div class="text-3xl">${display.emoji}</div>
          <div class="flex-grow">
            <div style="color: white; font-weight: bold; font-size: 16px;">${display.name}</div>
            <div style="color: rgba(255,255,255,0.7); font-size: 12px;">${unlockType === 'purchase' ? '💰 Purchase' : unlockType === 'video' ? '🎬 Watch videos' : '🏆 Achievement'}</div>
          </div>
          ${statusHtml}
        </div>
      `;
      })
      .join('');
  }

  private attachItemListeners(content: HTMLElement): void {
    content.querySelectorAll('.shop-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const target = e.currentTarget as HTMLElement;
        const action = target.dataset.action;
        const id = target.dataset.id;
        if (!action || !id) return;
        this.handleAction(action, id);
      });
    });
  }

  private handleAction(action: string, id: string): void {
    this.playSfx('sfx_click');

    switch (action) {
      case 'buy-rod': {
        const cost = (gameConfig as any).rodConfig[id]?.cost.value;
        if (cost !== undefined && this.gs.spendGold(cost)) {
          this.gs.ownedRods.push(id);
          this.gs.currentRodId = id;
          this.playSfx('sfx_unlock');
        }
        break;
      }
      case 'equip-rod':
        this.gs.currentRodId = id;
        break;
      case 'buy-hook': {
        const cost = (gameConfig as any).hookConfig[id]?.cost.value;
        if (cost !== undefined && this.gs.spendGold(cost)) {
          this.gs.ownedHooks.push(id);
          this.gs.currentHookId = id;
          this.playSfx('sfx_unlock');
        }
        break;
      }
      case 'equip-hook':
        this.gs.currentHookId = id;
        break;
      case 'buy-skin': {
        const cost = (gameConfig as any).skinConfig[id]?.cost.value;
        if (cost !== undefined && this.gs.spendGold(cost)) {
          this.gs.ownedSkins.push(id);
          this.gs.activeSkinId = id;
          this.playSfx('sfx_unlock');
        }
        break;
      }
      case 'equip-skin':
        this.gs.activeSkinId = id;
        break;
    }

    this.updateGoldDisplay();
    this.renderTab();
  }

  private updateGoldDisplay(): void {
    const node = this.uiContainer.node as HTMLElement;
    const el = node.querySelector('#shop-gold') as HTMLElement;
    if (el) el.textContent = `${this.gs.gold}`;
  }

  private playSfx(key: string): void {
    if (this.cache.audio.exists(key)) {
      this.sound.play(key, { volume: 0.5 });
    }
  }
}
