/**
 * ============================================================================
 * AD MANAGER - Rewarded video ad abstraction
 * ============================================================================
 *
 * Wraps a swappable IAdProvider so the game logic never depends on a
 * specific ad SDK. Ships with MockAdProvider, a simulated rewarded-ad
 * overlay (loading -> "playing" countdown -> reward) that always grants
 * the reward. Swapping in a real SDK (e.g. Poki, AdMob) later is a
 * one-line change: replace `new MockAdProvider()` with the real adapter,
 * as long as it implements IAdProvider.
 *
 * USAGE:
 *   const ads = AdManager.getInstance();
 *   const granted = await ads.showRewardedAd(scene, 'gold_bonus');
 *   if (granted) { economy.addGold(100); }
 */

import Phaser from 'phaser';
import * as utils from '../utils';

export type AdRewardType =
  'gold_bonus' | 'diamond_bonus' | 'boost' | 'free_rod';

export interface IAdProvider {
  /**
   * Show a rewarded video ad. Resolves true if the player watched it to
   * completion and should receive the reward, false if skipped/failed.
   */
  showRewardedAd(scene: Phaser.Scene, placementId: string): Promise<boolean>;
}

/**
 * Simulated rewarded ad: draws a full-screen "AD PLAYING" overlay with a
 * countdown, then always resolves true. Good enough to validate the full
 * reward flow end-to-end before a real ad SDK is wired in.
 */
export class MockAdProvider implements IAdProvider {
  private static readonly AD_DURATION_MS = 2500;

  showRewardedAd(scene: Phaser.Scene, placementId: string): Promise<boolean> {
    return new Promise((resolve) => {
      const cam = scene.cameras.main;
      const seconds = Math.ceil(MockAdProvider.AD_DURATION_MS / 1000);

      const html = `
        <div id="mock-ad-overlay" class="fixed inset-0 bg-black flex items-center justify-center z-[3000] pointer-events-auto" style="font-family: Arial, sans-serif;">
          <div class="text-center">
            <div class="text-gray-500 text-sm tracking-widest mb-4">ADVERTISEMENT</div>
            <div class="text-white text-3xl font-bold mb-6">Watching ad for reward&hellip;</div>
            <div id="mock-ad-countdown" class="text-yellow-400 text-6xl font-bold">${seconds}</div>
          </div>
        </div>
      `;
      const dom = utils.initUIDom(scene, html);
      dom.pointerEvents = 'auto';
      dom.setDepth(2000);

      let remaining = seconds;
      const countdownEl = () => document.getElementById('mock-ad-countdown');

      const tick = scene.time.addEvent({
        delay: 1000,
        repeat: seconds - 1,
        callback: () => {
          remaining -= 1;
          const el = countdownEl();
          if (el) el.textContent = String(Math.max(0, remaining));
        },
      });

      scene.time.delayedCall(MockAdProvider.AD_DURATION_MS, () => {
        tick.remove();
        dom.destroy();
        resolve(true);
      });

      void placementId; // reserved for real SDK placement routing
    });
  }
}

export class AdManager {
  private static instance: AdManager;
  private provider: IAdProvider;

  private constructor(provider: IAdProvider) {
    this.provider = provider;
  }

  static getInstance(): AdManager {
    if (!AdManager.instance) {
      AdManager.instance = new AdManager(new MockAdProvider());
    }
    return AdManager.instance;
  }

  /** Swap the underlying provider (e.g. to a real SDK adapter). */
  setProvider(provider: IAdProvider): void {
    this.provider = provider;
  }

  async showRewardedAd(
    scene: Phaser.Scene,
    placementId: string,
  ): Promise<boolean> {
    try {
      return await this.provider.showRewardedAd(scene, placementId);
    } catch (e) {
      console.warn('[AdManager] Ad failed to show:', e);
      return false;
    }
  }
}
