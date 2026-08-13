import Phaser from 'phaser';
import { GameState } from '../GameState.js';
import * as utils from '../utils.js';

export class TitleScreen extends Phaser.Scene {
  private uiContainer!: Phaser.GameObjects.DOMElement;
  private bgMusic?: Phaser.Sound.BaseSound;

  constructor() {
    super({ key: 'TitleScreen' });
  }

  create(): void {
    const gs = GameState.getInstance();
    this.createBackground();
    this.createDOMUI(gs);
    this.initSounds();

    this.events.once('shutdown', () => {
      if (this.bgMusic) this.bgMusic.stop();
    });
  }

  private createBackground(): void {
    const cam = this.cameras.main;
    const bgKey = 'fishing_bg';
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
          0x0a3d62,
        )
        .setDepth(0);
    }

    const overlay = this.add.rectangle(
      cam.width / 2,
      cam.height / 2,
      cam.width,
      cam.height,
      0x000000,
      0.25,
    );
    overlay.setDepth(1);

    this.addSwimmingFish();
  }

  private addSwimmingFish(): void {
    const cam = this.cameras.main;
    const fishKeys = [
      'fish_common_bass',
      'fish_common_perch',
      'fish_uncommon_trout',
      'fish_rare_salmon',
    ];
    for (let i = 0; i < 4; i++) {
      const key = fishKeys[i % fishKeys.length];
      if (!this.textures.exists(key)) continue;
      const y = 200 + i * 160;
      const fish = this.add.image(-60, y, key).setDepth(2).setAlpha(0.5);
      fish.setScale(2 + Math.random() * 1);
      this.tweens.add({
        targets: fish,
        x: cam.width + 60,
        duration: 8000 + i * 3000,
        repeat: -1,
        delay: i * 2000,
        onRepeat: () => {
          fish.x = -60;
          fish.y = 200 + Math.random() * 500;
        },
      });
    }
  }

  private createDOMUI(gs: GameState): void {
    const uiHTML = `
      <div class="fixed top-0 left-0 w-full h-full flex flex-col items-center pointer-events-none" style="font-family: Arial, sans-serif;">

        <!-- Gold display -->
        <div class="w-full flex justify-end p-3 pointer-events-none">
          <div class="bg-black/50 rounded-full px-4 py-2 flex items-center gap-2">
            <span style="color: #f9ca24; font-size: 20px;">🪙</span>
            <span id="title-gold" style="color: #f9ca24; font-size: 20px; font-weight: bold;">${gs.gold}</span>
          </div>
        </div>

        <!-- Title -->
        <div class="flex-grow flex flex-col items-center justify-center pointer-events-none">
          <div style="font-size: 52px; font-weight: 900; color: #ffffff; text-shadow: 3px 3px 0 #0a3d62, 0 0 20px rgba(61,193,211,0.5); letter-spacing: 2px;">
            Cast &amp; Cash
          </div>
          <div style="font-size: 18px; color: #3dc1d3; margin-top: 8px; letter-spacing: 4px;">
            🎣 FISHING ADVENTURE 🐟
          </div>
        </div>

        <!-- Buttons -->
        <div class="flex flex-col items-center gap-3 pb-10 pointer-events-auto w-full px-8">
          <button id="btn-play" class="w-full py-4 rounded-2xl text-2xl font-bold transition-all active:scale-95"
            style="background: linear-gradient(135deg, #f9ca24, #f0932b); color: #2d1b00; border: 3px solid #f0932b; box-shadow: 0 4px 0 #c47f17;">
            🎣 PLAY
          </button>
          <div class="flex gap-3 w-full">
            <button id="btn-shop" class="flex-1 py-3 rounded-xl text-lg font-bold transition-all active:scale-95"
              style="background: linear-gradient(135deg, #3dc1d3, #0a3d62); color: white; border: 2px solid #3dc1d3; box-shadow: 0 3px 0 #0a3d62;">
              🛒 Shop
            </button>
            <button id="btn-collection" class="flex-1 py-3 rounded-xl text-lg font-bold transition-all active:scale-95"
              style="background: linear-gradient(135deg, #3dc1d3, #0a3d62); color: white; border: 2px solid #3dc1d3; box-shadow: 0 3px 0 #0a3d62;">
              🐠 Fish
            </button>
          </div>
          <div class="flex gap-3 w-full">
            <button id="btn-achievements" class="flex-1 py-3 rounded-xl text-lg font-bold transition-all active:scale-95"
              style="background: linear-gradient(135deg, #e056a0, #6c5ce7); color: white; border: 2px solid #e056a0; box-shadow: 0 3px 0 #4a3aad;">
              🏆 Awards
            </button>
            <button id="btn-video" class="flex-1 py-3 rounded-xl text-lg font-bold transition-all active:scale-95"
              style="background: linear-gradient(135deg, #6c5ce7, #341f97); color: white; border: 2px solid #6c5ce7; box-shadow: 0 3px 0 #1e0f5c;">
              🎬 Videos
            </button>
          </div>
        </div>
      </div>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);

    const node = this.uiContainer.node as HTMLElement;
    const playBtn = node.querySelector('#btn-play') as HTMLElement;
    const shopBtn = node.querySelector('#btn-shop') as HTMLElement;
    const collectionBtn = node.querySelector('#btn-collection') as HTMLElement;
    const achievementsBtn = node.querySelector(
      '#btn-achievements',
    ) as HTMLElement;
    const videoBtn = node.querySelector('#btn-video') as HTMLElement;

    playBtn?.addEventListener('click', () => this.navigate('FishingScene'));
    shopBtn?.addEventListener('click', () => this.navigate('ShopScene'));
    collectionBtn?.addEventListener('click', () =>
      this.navigate('CollectionScene'),
    );
    achievementsBtn?.addEventListener('click', () =>
      this.navigate('AchievementsScene'),
    );
    videoBtn?.addEventListener('click', () =>
      this.navigate('VideoRewardScene'),
    );
  }

  private navigate(sceneKey: string): void {
    this.playClickSound();
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.time.delayedCall(300, () => {
      this.scene.start(sceneKey);
    });
  }

  private initSounds(): void {
    if (this.cache.audio.exists('bgm_lake')) {
      this.bgMusic = this.sound.add('bgm_lake', { volume: 0.3, loop: true });
      this.bgMusic.play();
    }
  }

  private playClickSound(): void {
    if (this.cache.audio.exists('sfx_click')) {
      this.sound.play('sfx_click', { volume: 0.5 });
    }
  }
}
