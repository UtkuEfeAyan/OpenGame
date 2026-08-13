import Phaser from 'phaser';
import { GameState } from '../GameState.js';
import * as utils from '../utils.js';
import gameConfig from '../gameConfig.json';

interface AchievementData {
  id: string;
  description: string;
  reward: number | string;
  progress: number;
  target: number;
  completed: boolean;
  claimed: boolean;
}

export class AchievementsScene extends Phaser.Scene {
  private gs!: GameState;
  private uiContainer!: Phaser.GameObjects.DOMElement;

  constructor() {
    super({ key: 'AchievementsScene' });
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
      .rectangle(cam.width / 2, cam.height / 2, cam.width, cam.height, 0x1a0a2e)
      .setDepth(0);
    this.add
      .rectangle(
        cam.width / 2,
        cam.height / 2,
        cam.width,
        cam.height,
        0x6c5ce7,
        0.08,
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
          <div style="font-size: 22px; font-weight: 900; color: white; text-shadow: 2px 2px 0 rgba(0,0,0,0.5);">🏆 ACHIEVEMENTS</div>
          <div class="bg-black/50 rounded-full px-3 py-1 flex items-center gap-1">
            <span style="color: #f9ca24; font-size: 16px;">🪙</span>
            <span id="ach-gold" style="color: #f9ca24; font-size: 16px; font-weight: bold;">${this.gs.gold}</span>
          </div>
        </div>

        <!-- Achievement list -->
        <div id="ach-list" class="flex-grow overflow-y-auto px-3 pb-4 pointer-events-auto" style="scrollbar-width: thin;"></div>
      </div>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);
    this.renderAchievements();

    const node = this.uiContainer.node as HTMLElement;
    node.querySelector('#btn-back')?.addEventListener('click', () => {
      this.playSfx('sfx_click');
      this.scene.start('TitleScreen');
    });
  }

  private getAchievements(): AchievementData[] {
    const achCfg = (gameConfig as any).achievementConfig;
    const achievements: AchievementData[] = [];

    for (const [id, cfg] of Object.entries(achCfg)) {
      const config = cfg as any;
      const condition = config.condition.value as string;
      const reward = config.reward.value;
      const claimed = this.gs.achievementsClaimed.includes(id);

      let progress = 0;
      let target = 1;

      if (condition.includes('totalFishCaught')) {
        const num = parseInt(condition.split('>=')[1]?.trim() || '1');
        target = num;
        progress = Math.min(this.gs.getTotalFishCaught(), target);
      } else if (condition.includes('sum(common fish)')) {
        const num = parseInt(condition.split('>=')[1]?.trim() || '50');
        target = num;
        progress = Math.min(
          this.gs.getFishCount('common_bass') +
            this.gs.getFishCount('common_perch'),
          target,
        );
      } else if (condition.includes('sum(rare fish)')) {
        const num = parseInt(condition.split('>=')[1]?.trim() || '10');
        target = num;
        progress = Math.min(
          this.gs.getFishCount('rare_salmon') +
            this.gs.getFishCount('rare_pike'),
          target,
        );
      } else if (condition.includes('totalGoldEarned')) {
        const num = parseInt(condition.split('>=')[1]?.trim() || '5000');
        target = num;
        progress = Math.min(this.gs.totalGoldEarned, target);
      } else if (condition.includes('legendary_whale')) {
        const num = parseInt(condition.split('>=')[1]?.trim() || '1');
        target = num;
        progress = Math.min(this.gs.getFishCount('legendary_whale'), target);
      } else if (condition.includes('videosWatched')) {
        const num = parseInt(condition.split('>=')[1]?.trim() || '20');
        target = num;
        progress = Math.min(this.gs.videosWatched, target);
      }

      const completed = progress >= target;

      achievements.push({
        id,
        description: config.description,
        reward,
        progress,
        target,
        completed,
        claimed,
      });
    }

    return achievements;
  }

  private renderAchievements(): void {
    const node = this.uiContainer.node as HTMLElement;
    const container = node.querySelector('#ach-list') as HTMLElement;
    if (!container) return;

    const achievements = this.getAchievements();

    container.innerHTML = achievements
      .map((ach) => {
        const pct = Math.min(100, (ach.progress / ach.target) * 100);
        const isSkinReward = typeof ach.reward === 'string';
        const rewardText = isSkinReward ? `🌈 Skin` : `🪙 ${ach.reward}`;

        let btnHtml = '';
        if (ach.claimed) {
          btnHtml = `<span class="px-3 py-2 rounded-lg text-xs font-bold" style="background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.4);">Claimed</span>`;
        } else if (ach.completed) {
          btnHtml = `<button data-action="claim" data-id="${ach.id}" class="ach-claim-btn px-3 py-2 rounded-lg text-xs font-bold active:scale-95" style="background: linear-gradient(135deg, #f9ca24, #f0932b); color: #2d1b00; box-shadow: 0 2px 0 #c47f17;">Claim!</button>`;
        }

        return `
        <div class="rounded-xl p-3 mb-2" style="background: ${ach.claimed ? 'rgba(255,255,255,0.05)' : ach.completed ? 'rgba(249,202,36,0.15)' : 'rgba(255,255,255,0.08)'}; border: 1px solid ${ach.completed && !ach.claimed ? 'rgba(249,202,36,0.4)' : 'rgba(255,255,255,0.08)'};">
          <div class="flex items-center gap-3">
            <div class="text-2xl" style="flex-shrink: 0;">${ach.claimed ? '✅' : ach.completed ? '🎉' : '🏆'}</div>
            <div class="flex-grow min-w-0">
              <div class="flex justify-between items-center">
                <span style="color: white; font-weight: bold; font-size: 14px;">${ach.description}</span>
                <span style="color: #f9ca24; font-size: 12px; flex-shrink: 0; margin-left: 8px;">${rewardText}</span>
              </div>
              <div class="flex items-center gap-2 mt-1">
                <div class="flex-grow rounded-full overflow-hidden" style="height: 6px; background: rgba(255,255,255,0.15);">
                  <div style="width: ${pct}%; height: 100%; background: ${ach.completed ? '#f9ca24' : '#3dc1d3'}; border-radius: 4px; transition: width 0.3s;"></div>
                </div>
                <span style="color: rgba(255,255,255,0.5); font-size: 11px; flex-shrink: 0;">${ach.progress}/${ach.target}</span>
              </div>
            </div>
            ${btnHtml}
          </div>
        </div>
      `;
      })
      .join('');

    container.querySelectorAll('.ach-claim-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const id = (e.currentTarget as HTMLElement).dataset.id;
        if (id) this.claimAchievement(id);
      });
    });
  }

  private claimAchievement(id: string): void {
    if (this.gs.achievementsClaimed.includes(id)) return;

    const achCfg = (gameConfig as any).achievementConfig[id];
    if (!achCfg) return;

    const reward = achCfg.reward.value;

    this.gs.achievementsClaimed.push(id);

    if (typeof reward === 'string') {
      if (!this.gs.ownedSkins.includes(reward)) {
        this.gs.ownedSkins.push(reward);
      }
    } else {
      this.gs.addGold(reward);
    }

    this.gs.save();
    this.playSfx('sfx_unlock');
    this.playSfx('sfx_coin');

    this.updateGoldDisplay();
    this.renderAchievements();
  }

  private updateGoldDisplay(): void {
    const node = this.uiContainer.node as HTMLElement;
    const el = node.querySelector('#ach-gold') as HTMLElement;
    if (el) el.textContent = `${this.gs.gold}`;
  }

  private playSfx(key: string): void {
    if (this.cache.audio.exists(key)) {
      this.sound.play(key, { volume: 0.5 });
    }
  }
}
