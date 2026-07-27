import Phaser from 'phaser';
import { FishingEconomyManager } from '../systems/FishingEconomyManager';
import { AdManager } from '../systems/AdManager';
import { CurrencyDisplay } from '../ui/CurrencyDisplay';
import { AdButton } from '../ui/AdButton';
import { SimpleButton } from '../ui/SimpleButton';
import { pulse } from '../ui/TweenPresets';
import adConfig from '../gameConfig.json';

/**
 * DOCK SCENE - The idle-fishing hub
 *
 * Everything loops back here: currencies, rod status, and navigation to
 * Go Fishing / Rod Shop / Fish Dex / Prestige, plus the three rewarded-ad
 * reward buttons (gold, diamonds, 2x boost).
 */
export class DockScene extends Phaser.Scene {
  private economy!: FishingEconomyManager;
  private goldDisplay!: CurrencyDisplay;
  private diamondDisplay!: CurrencyDisplay;
  private rodLabel!: Phaser.GameObjects.Text;
  private boostLabel!: Phaser.GameObjects.Text;
  private adGoldBtn!: AdButton;
  private adDiamondBtn!: AdButton;
  private adBoostBtn!: AdButton;
  private freeRodBtn?: AdButton;
  private prestigeBtn!: SimpleButton;

  constructor() {
    super({ key: 'DockScene' });
  }

  create(): void {
    this.economy = FishingEconomyManager.getInstance();
    this.economy.init();

    // Stop any menu music left playing from the title screen -- the dock
    // hub plays no background music by design.
    if (this.sound.get('dock_bgm')) {
      this.sound.get('dock_bgm')!.stop();
    }

    this.createBackground();
    this.createHeader();
    this.createGoFishingButton();
    this.createNavRow();
    this.createAdRow();
  }

  update(): void {
    this.refreshDynamicUI();
  }

  // -- Setup --

  private createBackground(): void {
    const cam = this.cameras.main;
    if (this.textures.exists('ocean_surface_bg')) {
      const bg = this.add.image(
        cam.width / 2,
        cam.height / 2,
        'ocean_surface_bg',
      );
      bg.setDisplaySize(cam.width, cam.height);
    } else {
      this.add.rectangle(
        cam.width / 2,
        cam.height / 2,
        cam.width,
        cam.height,
        0x0a3d62,
      );
    }
    const overlay = this.add.rectangle(
      cam.width / 2,
      cam.height / 2,
      cam.width,
      cam.height,
      0x000000,
      0.15,
    );
    overlay.setDepth(1);

    this.add
      .text(cam.width / 2, 34, 'THE DOCK', {
        fontSize: '28px',
        fontFamily: 'Arial',
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(50);
  }

  private createHeader(): void {
    const cam = this.cameras.main;
    this.goldDisplay = new CurrencyDisplay(this, 40, 84, {
      iconKey: 'gold_icon',
      initialValue: this.economy.getGold(),
    });

    this.diamondDisplay = new CurrencyDisplay(this, 250, 84, {
      iconKey: 'diamond_icon',
      initialValue: this.economy.getDiamonds(),
    });

    const rod = this.economy.getActiveRod();
    if (this.textures.exists('rod_icon')) {
      const icon = this.add.image(cam.width - 150, 84, 'rod_icon');
      icon.setDisplaySize(22, 44);
      icon.setTint(rod.tint);
      icon.setDepth(200);
    }
    this.rodLabel = this.add
      .text(cam.width - 130, 84, rod.name, {
        fontSize: '16px',
        fontFamily: 'Arial',
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0, 0.5)
      .setDepth(200);

    this.boostLabel = this.add
      .text(cam.width / 2, 130, '', {
        fontSize: '16px',
        fontFamily: 'Arial',
        color: '#ffe066',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(200);
  }

  private createGoFishingButton(): void {
    const cam = this.cameras.main;
    const btn = new SimpleButton(this, cam.width / 2, 300, 'GO FISHING!', {
      width: 320,
      height: 100,
      textureKey: 'btn_blue',
      fontSize: '32px',
    });
    pulse(this, btn, 0.98, 1.02, 1200);
    btn.on('clicked', () => {
      if (this.cache.audio.exists('splash_sfx')) {
        this.sound.play('splash_sfx', { volume: 0.5 });
      }
      this.cameras.main.fadeOut(300, 0, 10, 30);
      this.time.delayedCall(300, () => this.scene.start('ClickerScene'));
    });

    const rod = this.economy.getActiveRod();
    const equipped = this.economy.getEquippedFishIds().length;
    this.add
      .text(
        cam.width / 2,
        365,
        `${rod.name}  •  ${equipped} / ${rod.fishSlots} fish slots equipped`,
        {
          fontSize: '14px',
          fontFamily: 'Arial',
          color: '#cfe8ff',
        },
      )
      .setOrigin(0.5);
  }

  private createNavRow(): void {
    const cam = this.cameras.main;
    const y = 460;
    const shopBtn = new SimpleButton(this, cam.width / 2 - 240, y, 'ROD SHOP', {
      width: 200,
      height: 70,
      textureKey: 'btn_green',
    });
    shopBtn.on('clicked', () => this.scene.start('RodShopScene'));

    const dexBtn = new SimpleButton(this, cam.width / 2, y, 'FISH LOCKER', {
      width: 200,
      height: 70,
      textureKey: 'btn_yellow',
    });
    dexBtn.on('clicked', () => this.scene.start('FishDexScene'));

    const canPrestige = this.economy.canPrestige();
    this.prestigeBtn = new SimpleButton(
      this,
      cam.width / 2 + 240,
      y,
      canPrestige ? 'SET SAIL\n(PRESTIGE)' : 'PRESTIGE\n(LOCKED)',
      {
        width: 200,
        height: 70,
        textureKey: canPrestige ? 'btn_red' : 'btn_grey',
        fontSize: '15px',
        disabled: !canPrestige,
      },
    );
    this.prestigeBtn.on('clicked', () =>
      this.scene.start('PrestigeConfirmScene'),
    );
  }

  private createAdRow(): void {
    const cam = this.cameras.main;
    const y = 620;
    const cfg = (adConfig as any).adConfig;

    this.adGoldBtn = new AdButton(this, cam.width / 2 - 300, y, {
      label: `+${cfg.goldRewardAmount.value} GOLD`,
      subLabel: 'Watch Ad',
      iconKey: 'gold_icon',
      accentColor: 0xffd35c,
    });
    this.adGoldBtn.on('clicked', () => this.handleWatchAd('gold_bonus'));

    this.adDiamondBtn = new AdButton(this, cam.width / 2, y, {
      label: `+${cfg.diamondRewardAmount.value} DIAMONDS`,
      subLabel: 'Watch Ad',
      iconKey: 'diamond_icon',
      accentColor: 0x66d9ff,
    });
    this.adDiamondBtn.on('clicked', () => this.handleWatchAd('diamond_bonus'));

    this.adBoostBtn = new AdButton(this, cam.width / 2 + 300, y, {
      label: `2x GOLD (${Math.round(cfg.boostDurationSec.value / 60)}m)`,
      subLabel: 'Watch Ad',
      accentColor: 0x8fff8f,
    });
    this.adBoostBtn.on('clicked', () => this.handleWatchAd('boost'));

    if (
      !this.economy.hasClaimedFreeRodAd() &&
      !this.economy.isRodOwned('bamboo')
    ) {
      this.freeRodBtn = new AdButton(this, cam.width / 2, y + 90, {
        label: 'FREE BAMBOO ROD',
        subLabel: 'Watch Ad (one time)',
        iconKey: 'rod_icon',
        accentColor: 0xff9f6e,
      });
      this.freeRodBtn.on('clicked', () => this.handleWatchAd('free_rod'));
    }
  }

  // -- Ads --

  private async handleWatchAd(
    placementId: 'gold_bonus' | 'diamond_bonus' | 'boost' | 'free_rod',
  ): Promise<void> {
    if (this.economy.isAdOnCooldown(placementId)) return;
    const cfg = (adConfig as any).adConfig;

    const granted = await AdManager.getInstance().showRewardedAd(
      this,
      placementId,
    );
    if (!granted) return;

    switch (placementId) {
      case 'gold_bonus': {
        const amount = this.economy.addGold(cfg.goldRewardAmount.value);
        this.goldDisplay.setValue(this.economy.getGold());
        this.floatReward(`+${amount} GOLD`, '#ffe066');
        this.economy.startAdCooldown(placementId, cfg.adCooldownSec.value);
        break;
      }
      case 'diamond_bonus': {
        const amount = this.economy.addDiamonds(cfg.diamondRewardAmount.value);
        this.diamondDisplay.setValue(this.economy.getDiamonds());
        this.floatReward(`+${amount} DIAMONDS`, '#66d9ff');
        this.economy.startAdCooldown(placementId, cfg.adCooldownSec.value);
        break;
      }
      case 'boost': {
        this.economy.applyBoost(cfg.boostDurationSec.value);
        this.floatReward('2x GOLD ACTIVATED!', '#8fff8f');
        this.economy.startAdCooldown(placementId, cfg.adCooldownSec.value);
        break;
      }
      case 'free_rod': {
        this.economy.claimFreeRodAd();
        this.floatReward('BAMBOO ROD UNLOCKED!', '#ff9f6e');
        this.freeRodBtn?.destroy();
        this.freeRodBtn = undefined;
        break;
      }
    }
    if (this.cache.audio.exists('ad_reward_sfx')) {
      this.sound.play('ad_reward_sfx', { volume: 0.5 });
    }
  }

  private floatReward(text: string, color: string): void {
    const cam = this.cameras.main;
    const t = this.add
      .text(cam.width / 2, cam.height / 2, text, {
        fontSize: '32px',
        fontFamily: 'Arial',
        color,
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(500);
    this.tweens.add({
      targets: t,
      y: t.y - 80,
      alpha: 0,
      duration: 1400,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    });
  }

  private refreshDynamicUI(): void {
    this.adGoldBtn.setCooldown(
      this.economy.getAdCooldownRemainingMs('gold_bonus'),
    );
    this.adDiamondBtn.setCooldown(
      this.economy.getAdCooldownRemainingMs('diamond_bonus'),
    );
    this.adBoostBtn.setCooldown(this.economy.getAdCooldownRemainingMs('boost'));

    if (this.economy.isBoostActive()) {
      const secs = Math.ceil(this.economy.getBoostRemainingMs() / 1000);
      this.boostLabel.setText(`⚡ 2x GOLD ACTIVE: ${secs}s`);
    } else if (this.boostLabel.text !== '') {
      this.boostLabel.setText('');
    }
  }
}
