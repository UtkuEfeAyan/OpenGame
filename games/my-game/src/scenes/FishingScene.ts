import Phaser from 'phaser';
import { GameState } from '../GameState.js';
import * as utils from '../utils.js';
import gameConfig from '../gameConfig.json';

type FishingState = 'idle' | 'casting' | 'waiting' | 'bite' | 'catch' | 'fail';

const FISH_DATA: Record<
  string,
  { key: string; name: string; goldValue: number; rarity: string }
> = {
  common_bass: {
    key: 'fish_common_bass',
    name: 'Bass',
    goldValue: 10,
    rarity: 'common',
  },
  common_perch: {
    key: 'fish_common_perch',
    name: 'Perch',
    goldValue: 8,
    rarity: 'common',
  },
  uncommon_trout: {
    key: 'fish_uncommon_trout',
    name: 'Trout',
    goldValue: 30,
    rarity: 'uncommon',
  },
  uncommon_catfish: {
    key: 'fish_uncommon_catfish',
    name: 'Catfish',
    goldValue: 35,
    rarity: 'uncommon',
  },
  rare_salmon: {
    key: 'fish_rare_salmon',
    name: 'Salmon',
    goldValue: 100,
    rarity: 'rare',
  },
  rare_pike: {
    key: 'fish_rare_pike',
    name: 'Pike',
    goldValue: 120,
    rarity: 'rare',
  },
  epic_goldfish: {
    key: 'fish_epic_goldfish',
    name: 'Goldfish',
    goldValue: 500,
    rarity: 'epic',
  },
  legendary_whale: {
    key: 'fish_legendary_whale',
    name: 'Whale',
    goldValue: 2000,
    rarity: 'legendary',
  },
};

const RARITY_COLORS: Record<string, string> = {
  common: '#a0a0a0',
  uncommon: '#2ecc71',
  rare: '#3498db',
  epic: '#9b59b6',
  legendary: '#f9ca24',
};

export class FishingScene extends Phaser.Scene {
  private gs!: GameState;
  private fishingState: FishingState = 'idle';
  private bobber!: Phaser.GameObjects.Image;
  private fishingLine!: Phaser.GameObjects.Graphics;
  private rodTipX: number = 0;
  private rodTipY: number = 0;
  private bobberBaseY: number = 0;
  private catchTimer?: Phaser.Time.TimerEvent;
  private waitTimer?: Phaser.Time.TimerEvent;
  private uiContainer!: Phaser.GameObjects.DOMElement;
  private lastCaughtFish: string = '';
  private bgMusic?: Phaser.Sound.BaseSound;
  private bubbleTimer?: Phaser.Time.TimerEvent;
  private activeFishSprite?: Phaser.GameObjects.Image;

  constructor() {
    super({ key: 'FishingScene' });
  }

  init(): void {
    this.gs = GameState.getInstance();
    this.fishingState = 'idle';
    this.lastCaughtFish = '';
  }

  create(): void {
    const cam = this.cameras.main;

    this.createBackground(cam);
    this.createFishingElements(cam);
    this.createBubbleEffect(cam);
    this.initSounds();
    this.createDOMUI(cam);

    this.events.once('shutdown', () => {
      this.cleanup();
    });
  }

  private createBackground(cam: Phaser.Cameras.Scene2D.Camera): void {
    if (this.textures.exists('fishing_bg')) {
      const bg = this.add.image(cam.width / 2, cam.height / 2, 'fishing_bg');
      bg.setDisplaySize(cam.width, cam.height);
      bg.setDepth(0);
    } else {
      this.add
        .rectangle(0, 0, cam.width, cam.height, 0x0a3d62)
        .setOrigin(0)
        .setDepth(0);
      const waterGrad = this.add
        .rectangle(0, 200, cam.width, cam.height - 200, 0x0c2461, 0.5)
        .setOrigin(0)
        .setDepth(0);
    }

    if (this.textures.exists('terrain_sand')) {
      for (let x = 0; x < cam.width; x += 120) {
        this.add
          .image(x + 60, cam.height - 60, 'terrain_sand')
          .setScale(2.5)
          .setDepth(1);
      }
    }

    const decoKeys = ['seaweed_1', 'seaweed_2', 'seaweed_3'];
    for (let i = 0; i < 5; i++) {
      const key = decoKeys[i % decoKeys.length];
      if (!this.textures.exists(key)) continue;
      const sw = this.add
        .image(60 + i * 110, cam.height - 80, key)
        .setDepth(2)
        .setAlpha(0.7);
      sw.setScale(2 + Math.random() * 1);
      this.tweens.add({
        targets: sw,
        angle: { from: -5, to: 5 },
        duration: 2000 + Math.random() * 1000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    if (this.textures.exists('rock_deco_1')) {
      this.add
        .image(80, cam.height - 70, 'rock_deco_1')
        .setScale(2.5)
        .setDepth(2);
      this.add
        .image(cam.width - 80, cam.height - 65, 'rock_deco_1')
        .setScale(2)
        .setDepth(2);
    }
  }

  private createFishingElements(cam: Phaser.Cameras.Scene2D.Camera): void {
    this.rodTipX = cam.width * 0.65;
    this.rodTipY = 120;
    this.bobberBaseY = cam.height * 0.4;

    const rod = this.add.graphics().setDepth(5);
    rod.lineStyle(4, 0x8b4513, 1);
    rod.beginPath();
    rod.moveTo(cam.width * 0.85, cam.height * 0.65);
    rod.lineTo(this.rodTipX, this.rodTipY);
    rod.strokePath();
    rod.lineStyle(2, 0xaaaaaa, 0.6);
    rod.beginPath();
    rod.moveTo(this.rodTipX, this.rodTipY);
    rod.lineTo(this.rodTipX + 5, this.rodTipY + 30);
    rod.strokePath();

    this.fishingLine = this.add.graphics().setDepth(4);

    if (this.textures.exists('bobber_default')) {
      this.bobber = this.add
        .image(this.rodTipX, this.rodTipY + 30, 'bobber_default')
        .setScale(2)
        .setDepth(6)
        .setVisible(false);
    } else {
      const g = this.add.graphics().setDepth(6);
      g.fillStyle(0xff0000, 1);
      g.fillCircle(0, 0, 8);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(0, -6, 5);
      g.generateTexture('bobber_tex', 20, 20);
      g.destroy();
      this.bobber = this.add
        .image(this.rodTipX, this.rodTipY + 30, 'bobber_tex')
        .setDepth(6)
        .setVisible(false);
    }
  }

  private createBubbleEffect(cam: Phaser.Cameras.Scene2D.Camera): void {
    this.bubbleTimer = this.time.addEvent({
      delay: 2000,
      loop: true,
      callback: () => {
        if (this.textures.exists('bubble')) {
          const bx = 50 + Math.random() * (cam.width - 100);
          const bubble = this.add
            .image(bx, cam.height - 80, 'bubble')
            .setScale(1 + Math.random() * 0.5)
            .setDepth(3)
            .setAlpha(0.4);
          this.tweens.add({
            targets: bubble,
            y: 100 + Math.random() * 200,
            x: bubble.x + (Math.random() - 0.5) * 40,
            alpha: 0,
            duration: 3000 + Math.random() * 2000,
            onComplete: () => bubble.destroy(),
          });
        }
      },
    });
  }

  private initSounds(): void {
    if (this.cache.audio.exists('bgm_lake')) {
      this.bgMusic = this.sound.add('bgm_lake', { volume: 0.2, loop: true });
      this.bgMusic.play();
    }
  }

  private createDOMUI(cam: Phaser.Cameras.Scene2D.Camera): void {
    const uiHTML = `
      <div class="fixed top-0 left-0 w-full h-full flex flex-col pointer-events-none" style="font-family: Arial, sans-serif;">
        <!-- Top bar -->
        <div class="flex justify-between items-start p-3">
          <button id="btn-back" class="pointer-events-auto rounded-full w-10 h-10 flex items-center justify-center text-xl font-bold active:scale-90"
            style="background: rgba(0,0,0,0.5); color: white; border: 2px solid rgba(255,255,255,0.3);">
            ←
          </button>
          <div class="bg-black/50 rounded-full px-4 py-2 flex items-center gap-2">
            <span style="color: #f9ca24; font-size: 18px;">🪙</span>
            <span id="fish-gold" style="color: #f9ca24; font-size: 18px; font-weight: bold;">${this.gs.gold}</span>
          </div>
        </div>

        <!-- Status text -->
        <div class="flex-grow flex items-center justify-center">
          <div id="status-text" class="pointer-events-none" style="font-size: 28px; font-weight: 900; color: white; text-shadow: 2px 2px 4px rgba(0,0,0,0.8); opacity: 0; transition: opacity 0.3s;"></div>
        </div>

        <!-- Multiplier indicator -->
        <div id="multiplier-badge" class="flex justify-center" style="display: none;">
          <div class="bg-yellow-500/80 rounded-full px-4 py-1 text-sm font-bold" style="color: #2d1b00;">
            2x GOLD ACTIVE
          </div>
        </div>

        <!-- Catch result -->
        <div id="catch-result" class="flex flex-col items-center gap-2 pointer-events-none" style="display: none; position: absolute; top: 35%; left: 50%; transform: translate(-50%, -50%);">
          <div id="catch-fish-name" style="font-size: 24px; font-weight: 900; color: white; text-shadow: 2px 2px 4px rgba(0,0,0,0.8);"></div>
          <div id="catch-gold" style="font-size: 20px; font-weight: bold; color: #f9ca24; text-shadow: 1px 1px 2px rgba(0,0,0,0.8);"></div>
        </div>

        <!-- Bottom controls -->
        <div class="flex flex-col items-center gap-3 pb-6 pt-3 pointer-events-auto">
          <button id="btn-cast" class="px-12 py-4 rounded-2xl text-2xl font-bold transition-all active:scale-95"
            style="background: linear-gradient(135deg, #f9ca24, #f0932b); color: #2d1b00; border: 3px solid #f0932b; box-shadow: 0 4px 0 #c47f17;">
            🎣 CAST
          </button>
          <div class="flex gap-2">
            <button id="btn-vid" class="pointer-events-auto px-4 py-2 rounded-xl text-sm font-bold active:scale-95"
              style="background: rgba(108,92,231,0.8); color: white; border: 2px solid #6c5ce7;">
              🎬 Watch Ad
            </button>
          </div>
          <div class="flex gap-2 mt-1">
            <button id="btn-nav-shop" class="px-3 py-2 rounded-lg text-xs font-bold active:scale-95"
              style="background: rgba(0,0,0,0.5); color: #3dc1d3; border: 1px solid #3dc1d3;">🛒</button>
            <button id="btn-nav-fish" class="px-3 py-2 rounded-lg text-xs font-bold active:scale-95"
              style="background: rgba(0,0,0,0.5); color: #3dc1d3; border: 1px solid #3dc1d3;">🐠</button>
            <button id="btn-nav-award" class="px-3 py-2 rounded-lg text-xs font-bold active:scale-95"
              style="background: rgba(0,0,0,0.5); color: #3dc1d3; border: 1px solid #3dc1d3;">🏆</button>
            <button id="btn-nav-video" class="px-3 py-2 rounded-lg text-xs font-bold active:scale-95"
              style="background: rgba(0,0,0,0.5); color: #3dc1d3; border: 1px solid #3dc1d3;">🎬</button>
          </div>
        </div>
      </div>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);
    this.setupUIListeners();
    this.updateMultiplierBadge();
  }

  private setupUIListeners(): void {
    const node = this.uiContainer.node as HTMLElement;

    node.querySelector('#btn-back')?.addEventListener('click', () => {
      this.playSfx('sfx_click');
      this.cleanup();
      this.scene.start('TitleScreen');
    });

    node.querySelector('#btn-cast')?.addEventListener('click', () => {
      this.onCastClicked();
    });

    node.querySelector('#btn-vid')?.addEventListener('click', () => {
      this.playSfx('sfx_click');
      this.scene.start('VideoRewardScene');
    });

    node.querySelector('#btn-nav-shop')?.addEventListener('click', () => {
      this.playSfx('sfx_click');
      this.scene.start('ShopScene');
    });
    node.querySelector('#btn-nav-fish')?.addEventListener('click', () => {
      this.playSfx('sfx_click');
      this.scene.start('CollectionScene');
    });
    node.querySelector('#btn-nav-award')?.addEventListener('click', () => {
      this.playSfx('sfx_click');
      this.scene.start('AchievementsScene');
    });
    node.querySelector('#btn-nav-video')?.addEventListener('click', () => {
      this.playSfx('sfx_click');
      this.scene.start('VideoRewardScene');
    });
  }

  private onCastClicked(): void {
    if (this.fishingState !== 'idle') return;
    this.startCasting();
  }

  private startCasting(): void {
    this.fishingState = 'casting';
    this.playSfx('sfx_cast');
    this.setStatus('Casting...');
    this.setCastButtonEnabled(false);
    this.hideCatchResult();

    const cam = this.cameras.main;
    const targetX = cam.width * 0.35 + Math.random() * cam.width * 0.3;
    const targetY = cam.height * 0.35 + Math.random() * cam.height * 0.15;
    this.bobberBaseY = targetY;

    this.bobber
      .setPosition(this.rodTipX, this.rodTipY + 30)
      .setVisible(true)
      .setAlpha(1);

    this.tweens.add({
      targets: this.bobber,
      x: targetX,
      y: targetY,
      duration: gameConfig.fishingConfig.castDuration.value,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.drawFishingLine();
        this.startWaiting();
      },
    });

    this.tweens.add({
      targets: this.bobber,
      scaleX: this.bobber.scaleX * 0.8,
      scaleY: this.bobber.scaleY * 0.8,
      duration: 300,
      yoyo: true,
      repeat: 2,
    });
  }

  private startWaiting(): void {
    this.fishingState = 'waiting';
    this.setStatus('Waiting for a bite...');

    this.tweens.add({
      targets: this.bobber,
      y: this.bobber.y - 5,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const waitTime =
      gameConfig.fishingConfig.waitMinTime.value +
      Math.random() *
        (gameConfig.fishingConfig.waitMaxTime.value -
          gameConfig.fishingConfig.waitMinTime.value);

    this.waitTimer = this.time.delayedCall(waitTime, () => {
      this.startBite();
    });
  }

  private startBite(): void {
    this.fishingState = 'bite';
    this.setStatus('🐟 TAP NOW! 🐟');
    this.playSfx('sfx_catch');

    this.tweens.add({
      targets: this.bobber,
      y: this.bobber.y + 20,
      duration: 150,
      yoyo: true,
      repeat: 5,
      ease: 'Power2',
    });

    const catchWindow = gameConfig.fishingConfig.catchWindow.value;
    let caught = false;

    const onTap = () => {
      if (this.fishingState !== 'bite') return;
      caught = true;
      this.input.off('pointerdown', onTap);
      if (this.catchTimer) this.catchTimer.remove();
      this.onCatchSuccess();
    };

    this.input.once('pointerdown', onTap);

    this.catchTimer = this.time.delayedCall(catchWindow, () => {
      if (!caught && this.fishingState === 'bite') {
        this.input.off('pointerdown', onTap);
        this.onCatchFail();
      }
    });
  }

  private onCatchSuccess(): void {
    this.fishingState = 'catch';
    const fishId = this.selectFish();
    this.lastCaughtFish = fishId;
    const fish = FISH_DATA[fishId];

    this.gs.addFishCaught(fishId);
    let goldEarned = fish.goldValue;
    const rodConfig = (gameConfig as any).rodConfig[this.gs.currentRodId];
    if (rodConfig) {
      goldEarned = Math.floor(
        goldEarned * (1 + rodConfig.catchBonus.value / 100),
      );
    }
    if (this.gs.goldMultiplierActive) {
      goldEarned *= gameConfig.economyConfig.videoAdGoldMultiplier.value;
      this.gs.goldMultiplierActive = false;
    }
    this.gs.addGold(goldEarned);

    this.playSfx('sfx_coin');
    this.setStatus('');
    this.showCatchResult(fish.name, goldEarned, fish.rarity);

    if (this.textures.exists(fish.key)) {
      const cam = this.cameras.main;
      this.activeFishSprite = this.add
        .image(this.bobber.x, this.bobber.y, fish.key)
        .setScale(3)
        .setDepth(7)
        .setAlpha(0);
      this.tweens.add({
        targets: this.activeFishSprite,
        alpha: 1,
        y: cam.height * 0.3,
        scale: 4,
        duration: 600,
        ease: 'Back.easeOut',
      });
      this.tweens.add({
        targets: this.activeFishSprite,
        x: this.activeFishSprite.x + (Math.random() - 0.5) * 40,
        duration: 300,
        yoyo: true,
        repeat: 3,
      });
    }

    this.tweens.add({
      targets: this.bobber,
      x: this.rodTipX,
      y: this.rodTipY + 30,
      alpha: 0,
      duration: 800,
      delay: 1500,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.bobber.setVisible(false);
        this.fishingLine.clear();
        if (this.activeFishSprite) {
          this.tweens.add({
            targets: this.activeFishSprite,
            alpha: 0,
            y: this.activeFishSprite.y - 50,
            duration: 800,
            delay: 500,
            onComplete: () => {
              this.activeFishSprite?.destroy();
              this.activeFishSprite = undefined;
            },
          });
        }
        this.resetToIdle();
      },
    });

    this.updateGoldDisplay();
    this.updateMultiplierBadge();
  }

  private onCatchFail(): void {
    this.fishingState = 'fail';
    this.setStatus('Fish escaped!');
    this.playSfx('sfx_fail');

    this.tweens.add({
      targets: this.bobber,
      alpha: 0,
      duration: 500,
    });

    this.time.delayedCall(
      gameConfig.fishingConfig.failCooldown.value + 1000,
      () => {
        this.bobber.setVisible(false);
        this.fishingLine.clear();
        this.resetToIdle();
      },
    );
  }

  private resetToIdle(): void {
    this.fishingState = 'idle';
    this.setStatus('');
    this.hideCatchResult();
    this.setCastButtonEnabled(true);
  }

  private selectFish(): string {
    const rodId = this.gs.currentRodId;
    const hookId = this.gs.currentHookId;
    const rodCfg = (gameConfig as any).rodConfig[rodId];
    const hookCfg = (gameConfig as any).hookConfig[hookId];
    const hasRareAccess = rodCfg?.rareFishAccess?.value ?? false;
    const qualityBonus = hookCfg?.qualityBonus?.value ?? 0;

    const available: string[] = [];
    for (const [id, cfg] of Object.entries((gameConfig as any).fishConfig) as [
      string,
      any,
    ][]) {
      const rarity = cfg.rarity.value;
      if (
        (rarity === 'rare' || rarity === 'epic' || rarity === 'legendary') &&
        !hasRareAccess
      )
        continue;

      const req = cfg.unlockRequirement.value;
      if (req) {
        const hasEnough = this.gs.getFishCount(req.fish) >= req.count;
        if (!hasEnough) continue;
      }
      available.push(id);
    }

    if (available.length === 0) {
      return 'common_bass';
    }

    const rarityWeights: Record<string, number> = {
      common: 50 + qualityBonus,
      uncommon: 30 + qualityBonus / 2,
      rare: 15 + qualityBonus / 3,
      epic: 4 + qualityBonus / 4,
      legendary: 1 + qualityBonus / 5,
    };

    const weighted = available.map((id) => ({
      id,
      weight:
        rarityWeights[(gameConfig as any).fishConfig[id].rarity.value] || 10,
    }));

    const totalWeight = weighted.reduce((sum, w) => sum + w.weight, 0);
    let rand = Math.random() * totalWeight;
    for (const w of weighted) {
      rand -= w.weight;
      if (rand <= 0) return w.id;
    }
    return available[0];
  }

  private drawFishingLine(): void {
    this.fishingLine.clear();
    this.fishingLine.lineStyle(1, 0xcccccc, 0.6);
    this.fishingLine.beginPath();
    this.fishingLine.moveTo(this.rodTipX, this.rodTipY + 30);
    this.fishingLine.lineTo(this.bobber.x, this.bobber.y);
    this.fishingLine.strokePath();
  }

  private setStatus(text: string): void {
    const node = this.uiContainer.node as HTMLElement;
    const el = node.querySelector('#status-text') as HTMLElement;
    if (el) {
      el.textContent = text;
      el.style.opacity = text ? '1' : '0';
    }
  }

  private showCatchResult(name: string, gold: number, rarity: string): void {
    const node = this.uiContainer.node as HTMLElement;
    const container = node.querySelector('#catch-result') as HTMLElement;
    const nameEl = node.querySelector('#catch-fish-name') as HTMLElement;
    const goldEl = node.querySelector('#catch-gold') as HTMLElement;
    if (container) container.style.display = 'flex';
    if (nameEl) {
      nameEl.textContent = `🐟 ${name} caught!`;
      nameEl.style.color = RARITY_COLORS[rarity] || '#ffffff';
    }
    if (goldEl) goldEl.textContent = `+${gold} 🪙`;
  }

  private hideCatchResult(): void {
    const node = this.uiContainer.node as HTMLElement;
    const container = node.querySelector('#catch-result') as HTMLElement;
    if (container) container.style.display = 'none';
  }

  private updateGoldDisplay(): void {
    const node = this.uiContainer.node as HTMLElement;
    const el = node.querySelector('#fish-gold') as HTMLElement;
    if (el) el.textContent = `${this.gs.gold}`;
  }

  private updateMultiplierBadge(): void {
    const node = this.uiContainer.node as HTMLElement;
    const badge = node.querySelector('#multiplier-badge') as HTMLElement;
    if (badge)
      badge.style.display = this.gs.goldMultiplierActive ? 'flex' : 'none';
  }

  private setCastButtonEnabled(enabled: boolean): void {
    const node = this.uiContainer.node as HTMLElement;
    const btn = node.querySelector('#btn-cast') as HTMLElement;
    if (btn) {
      btn.style.opacity = enabled ? '1' : '0.5';
      btn.style.pointerEvents = enabled ? 'auto' : 'none';
    }
  }

  private playSfx(key: string): void {
    if (this.cache.audio.exists(key)) {
      this.sound.play(key, { volume: 0.5 });
    }
  }

  private cleanup(): void {
    if (this.bgMusic) this.bgMusic.stop();
    if (this.catchTimer) this.catchTimer.remove();
    if (this.waitTimer) this.waitTimer.remove();
    if (this.bubbleTimer) this.bubbleTimer.remove();
  }
}
