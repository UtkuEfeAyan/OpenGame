import Phaser from 'phaser';
import { GameState } from '../GameState.js';
import * as utils from '../utils.js';
import gameConfig from '../gameConfig.json';

export class VideoRewardScene extends Phaser.Scene {
  private gs!: GameState;
  private uiContainer!: Phaser.GameObjects.DOMElement;
  private watchingAd: boolean = false;

  constructor() {
    super({ key: 'VideoRewardScene' });
  }

  init(): void {
    this.gs = GameState.getInstance();
    this.watchingAd = false;
  }

  create(): void {
    const cam = this.cameras.main;
    this.createBackground(cam);
    this.createDOMUI();
  }

  private createBackground(cam: Phaser.Cameras.Scene2D.Camera): void {
    this.add
      .rectangle(cam.width / 2, cam.height / 2, cam.width, cam.height, 0x1e0f5c)
      .setDepth(0);
    const glow = this.add
      .rectangle(
        cam.width / 2,
        cam.height * 0.3,
        cam.width,
        cam.height * 0.4,
        0x6c5ce7,
        0.15,
      )
      .setDepth(0);
  }

  private createDOMUI(): void {
    const uiHTML = `
      <div class="fixed top-0 left-0 w-full h-full flex flex-col pointer-events-none" style="font-family: Arial, sans-serif;">
        <!-- Top bar -->
        <div class="flex justify-between items-center p-3 pointer-events-auto">
          <button id="btn-back" class="rounded-full w-10 h-10 flex items-center justify-center text-xl font-bold active:scale-90"
            style="background: rgba(0,0,0,0.5); color: white; border: 2px solid rgba(255,255,255,0.3);">←</button>
          <div style="font-size: 22px; font-weight: 900; color: white; text-shadow: 2px 2px 0 rgba(0,0,0,0.5);">🎬 VIDEO REWARDS</div>
          <div class="bg-black/50 rounded-full px-3 py-1 flex items-center gap-1">
            <span style="color: #f9ca24; font-size: 16px;">🪙</span>
            <span id="vid-gold" style="color: #f9ca24; font-size: 16px; font-weight: bold;">${this.gs.gold}</span>
          </div>
        </div>

        <!-- Stats -->
        <div class="flex justify-center px-4 mt-2 pointer-events-none">
          <div class="bg-white/10 rounded-xl px-4 py-2 flex gap-4">
            <div class="text-center">
              <div style="color: rgba(255,255,255,0.5); font-size: 11px;">Videos Watched</div>
              <div id="vid-count" style="color: white; font-size: 20px; font-weight: bold;">${this.gs.videosWatched}</div>
            </div>
          </div>
        </div>

        <!-- Reward options -->
        <div class="flex-grow flex flex-col justify-center gap-3 px-4 pb-6 pointer-events-auto">

          <div class="rounded-2xl p-4 flex items-center gap-3" style="background: linear-gradient(135deg, rgba(249,202,36,0.2), rgba(240,147,43,0.2)); border: 2px solid rgba(249,202,36,0.4);">
            <div class="text-3xl">🪙</div>
            <div class="flex-grow">
              <div style="color: white; font-weight: bold; font-size: 16px;">Free Gold</div>
              <div style="color: #f9ca24; font-size: 13px;">+${gameConfig.economyConfig.videoAdGoldReward.value} gold instantly</div>
            </div>
            <button data-reward="gold" class="watch-btn px-5 py-3 rounded-xl text-sm font-bold active:scale-95"
              style="background: linear-gradient(135deg, #f9ca24, #f0932b); color: #2d1b00; border: 2px solid #f0932b;">
              ▶ WATCH
            </button>
          </div>

          <div class="rounded-2xl p-4 flex items-center gap-3" style="background: linear-gradient(135deg, rgba(52,152,219,0.2), rgba(46,204,113,0.2)); border: 2px solid rgba(52,152,219,0.4);">
            <div class="text-3xl">✨</div>
            <div class="flex-grow">
              <div style="color: white; font-weight: bold; font-size: 16px;">2x Gold Boost</div>
              <div style="color: #3498db; font-size: 13px;">Double gold on next catch</div>
            </div>
            <button data-reward="multiplier" class="watch-btn px-5 py-3 rounded-xl text-sm font-bold active:scale-95"
              style="background: linear-gradient(135deg, #3498db, #2ecc71); color: white; border: 2px solid #3498db;">
              ▶ WATCH
            </button>
          </div>

          <div class="rounded-2xl p-4 flex items-center gap-3" style="background: linear-gradient(135deg, rgba(155,89,182,0.2), rgba(231,76,60,0.2)); border: 2px solid rgba(155,89,182,0.4);">
            <div class="text-3xl">🔓</div>
            <div class="flex-grow">
              <div style="color: white; font-weight: bold; font-size: 16px;">Skip Fish Unlock</div>
              <div style="color: #9b59b6; font-size: 13px;">Progress toward unlocking a fish</div>
            </div>
            <button data-reward="skip" class="watch-btn px-5 py-3 rounded-xl text-sm font-bold active:scale-95"
              style="background: linear-gradient(135deg, #9b59b6, #e74c3c); color: white; border: 2px solid #9b59b6;">
              ▶ WATCH
            </button>
          </div>

          <div class="rounded-2xl p-4 flex items-center gap-3" style="background: linear-gradient(135deg, rgba(108,92,231,0.2), rgba(224,86,160,0.2)); border: 2px solid rgba(108,92,231,0.4);">
            <div class="text-3xl">💎</div>
            <div class="flex-grow">
              <div style="color: white; font-weight: bold; font-size: 16px;">Cosmetic Progress</div>
              <div style="color: #6c5ce7; font-size: 13px;">+${gameConfig.economyConfig.videoAdCosmeticProgress.value}% toward Neon Bobber</div>
            </div>
            <button data-reward="cosmetic" class="watch-btn px-5 py-3 rounded-xl text-sm font-bold active:scale-95"
              style="background: linear-gradient(135deg, #6c5ce7, #e056a0); color: white; border: 2px solid #6c5ce7;">
              ▶ WATCH
            </button>
          </div>
        </div>

        <!-- Ad overlay (hidden by default) -->
        <div id="ad-overlay" class="fixed top-0 left-0 w-full h-full flex flex-col items-center justify-center pointer-events-auto" style="display: none; background: rgba(0,0,0,0.9); z-index: 9999;">
          <div style="color: white; font-size: 20px; font-weight: bold;">📺 Watching Ad...</div>
          <div id="ad-countdown" style="color: #f9ca24; font-size: 48px; font-weight: 900; margin-top: 16px;">3</div>
          <div style="color: rgba(255,255,255,0.5); font-size: 14px; margin-top: 8px;">Reward will be granted after</div>
        </div>

        <!-- Reward popup (hidden by default) -->
        <div id="reward-popup" class="fixed top-0 left-0 w-full h-full flex items-center justify-center pointer-events-auto" style="display: none; background: rgba(0,0,0,0.7); z-index: 9999;">
          <div class="rounded-3xl p-8 flex flex-col items-center gap-4" style="background: linear-gradient(135deg, #1e0f5c, #2d1b6e); border: 3px solid #f9ca24; max-width: 80%;">
            <div id="reward-emoji" style="font-size: 64px;">🎉</div>
            <div id="reward-text" style="color: white; font-size: 22px; font-weight: 900; text-align: center;">Reward!</div>
            <div id="reward-detail" style="color: #f9ca24; font-size: 16px; text-align: center;"></div>
            <button id="reward-ok" class="px-8 py-3 rounded-xl text-lg font-bold active:scale-95"
              style="background: linear-gradient(135deg, #f9ca24, #f0932b); color: #2d1b00; border: 2px solid #f0932b;">
              Awesome!
            </button>
          </div>
        </div>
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

    node.querySelectorAll('.watch-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const reward = (e.currentTarget as HTMLElement).dataset.reward;
        if (reward) this.startWatchingAd(reward);
      });
    });

    node.querySelector('#reward-ok')?.addEventListener('click', () => {
      this.playSfx('sfx_click');
      const popup = node.querySelector('#reward-popup') as HTMLElement;
      if (popup) popup.style.display = 'none';
    });
  }

  private startWatchingAd(rewardType: string): void {
    if (this.watchingAd) return;
    this.watchingAd = true;
    this.playSfx('sfx_click');

    const node = this.uiContainer.node as HTMLElement;
    const overlay = node.querySelector('#ad-overlay') as HTMLElement;
    const countdown = node.querySelector('#ad-countdown') as HTMLElement;
    if (overlay) overlay.style.display = 'flex';

    let count = 3;
    if (countdown) countdown.textContent = `${count}`;

    const timer = this.time.addEvent({
      delay: 1000,
      repeat: 2,
      callback: () => {
        count--;
        if (countdown) countdown.textContent = `${count}`;
      },
    });

    this.time.delayedCall(3000, () => {
      timer.remove();
      if (overlay) overlay.style.display = 'none';
      this.grantReward(rewardType);
      this.watchingAd = false;
    });
  }

  private grantReward(rewardType: string): void {
    const node = this.uiContainer.node as HTMLElement;
    const popup = node.querySelector('#reward-popup') as HTMLElement;
    const emoji = node.querySelector('#reward-emoji') as HTMLElement;
    const text = node.querySelector('#reward-text') as HTMLElement;
    const detail = node.querySelector('#reward-detail') as HTMLElement;

    this.gs.watchVideo();
    this.playSfx('sfx_video_reward');

    switch (rewardType) {
      case 'gold': {
        const amount = gameConfig.economyConfig.videoAdGoldReward.value;
        this.gs.addGold(amount);
        if (emoji) emoji.textContent = '🪙';
        if (text) text.textContent = 'Gold Earned!';
        if (detail) detail.textContent = `+${amount} gold`;
        break;
      }
      case 'multiplier': {
        this.gs.goldMultiplierActive = true;
        if (emoji) emoji.textContent = '✨';
        if (text) text.textContent = '2x Gold Active!';
        if (detail) detail.textContent = 'Next catch gives double gold';
        break;
      }
      case 'skip': {
        if (emoji) emoji.textContent = '🔓';
        if (text) text.textContent = 'Unlock Progress!';
        if (detail) detail.textContent = 'Progress saved toward fish unlock';
        break;
      }
      case 'cosmetic': {
        const progress = gameConfig.economyConfig.videoAdCosmeticProgress.value;
        this.gs.videoSkinProgress += 1;
        const needed =
          (gameConfig as any).skinConfig.bobber_neon?.videoProgressNeeded
            ?.value || 4;
        if (
          this.gs.videoSkinProgress >= needed &&
          !this.gs.ownedSkins.includes('bobber_neon')
        ) {
          this.gs.ownedSkins.push('bobber_neon');
          if (emoji) emoji.textContent = '💎';
          if (text) text.textContent = 'Neon Bobber Unlocked!';
          if (detail) detail.textContent = 'Check your skins in the shop!';
          this.playSfx('sfx_unlock');
        } else {
          const pct = Math.min(100, (this.gs.videoSkinProgress / needed) * 100);
          if (emoji) emoji.textContent = '💎';
          if (text) text.textContent = 'Cosmetic Progress!';
          if (detail)
            detail.textContent = `Neon Bobber: ${Math.floor(pct)}% complete`;
        }
        break;
      }
    }

    this.gs.save();
    this.updateDisplays();

    if (popup) popup.style.display = 'flex';
  }

  private updateDisplays(): void {
    const node = this.uiContainer.node as HTMLElement;
    const goldEl = node.querySelector('#vid-gold') as HTMLElement;
    const countEl = node.querySelector('#vid-count') as HTMLElement;
    if (goldEl) goldEl.textContent = `${this.gs.gold}`;
    if (countEl) countEl.textContent = `${this.gs.videosWatched}`;
  }

  private playSfx(key: string): void {
    if (this.cache.audio.exists(key)) {
      this.sound.play(key, { volume: 0.5 });
    }
  }
}
