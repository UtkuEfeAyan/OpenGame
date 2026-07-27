import Phaser from 'phaser';
import { FishingEconomyManager } from '../systems/FishingEconomyManager';
import { SimpleButton } from '../ui/SimpleButton';
import { popIn } from '../ui/TweenPresets';

/**
 * PRESTIGE CONFIRM SCENE - "Set Sail for New Waters"
 *
 * Resets Gold + rods back to the Twig Rod in exchange for permanent
 * Captain Points (a lifetime gold/diamond gain multiplier). Diamonds and
 * the Fish Dex are kept, so prestiging always nets a long-term benefit.
 */
export class PrestigeConfirmScene extends Phaser.Scene {
  private economy!: FishingEconomyManager;

  constructor() {
    super({ key: 'PrestigeConfirmScene' });
  }

  create(): void {
    this.economy = FishingEconomyManager.getInstance();
    const cam = this.cameras.main;

    this.add.rectangle(
      cam.width / 2,
      cam.height / 2,
      cam.width,
      cam.height,
      0x0a1a2e,
    );
    if (this.textures.exists('ocean_surface_bg')) {
      const bg = this.add.image(
        cam.width / 2,
        cam.height / 2,
        'ocean_surface_bg',
      );
      bg.setDisplaySize(cam.width, cam.height);
      bg.setAlpha(0.4);
    }

    if (!this.economy.canPrestige()) {
      this.createIneligibleUI();
      return;
    }

    const title = this.add
      .text(cam.width / 2, 90, 'SET SAIL FOR NEW WATERS?', {
        fontSize: '32px',
        fontFamily: 'Arial',
        color: '#ffd35c',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 5,
      })
      .setOrigin(0.5);
    popIn(this, title, 300);

    const gain = this.economy.previewPrestigeGain();
    const currentBonus = this.economy.getPrestigeBonusPercent();
    const newBonus = Math.round((this.economy.getCaptainPoints() + gain) * 5);

    const panel = this.add.rectangle(
      cam.width / 2,
      cam.height / 2 - 10,
      620,
      320,
      0x0d1f3a,
      0.92,
    );
    panel.setStrokeStyle(2, 0xffd35c, 0.7);

    this.add
      .text(
        cam.width / 2,
        cam.height / 2 - 140,
        `Lifetime Gold Earned: ${this.economy.getLifetimeGold().toLocaleString()}`,
        {
          fontSize: '16px',
          fontFamily: 'Arial',
          color: '#cfe8ff',
        },
      )
      .setOrigin(0.5);

    this.add
      .text(cam.width / 2, cam.height / 2 - 100, `+${gain} Captain Points`, {
        fontSize: '30px',
        fontFamily: 'Arial',
        color: '#8fff8f',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.add
      .text(
        cam.width / 2,
        cam.height / 2 - 60,
        `Permanent gold/diamond bonus: ${currentBonus}% → ${newBonus}%`,
        {
          fontSize: '16px',
          fontFamily: 'Arial',
          color: '#ffe066',
        },
      )
      .setOrigin(0.5);

    const keepList = [
      '✓ Keep: Diamonds, Fish Dex, Captain Points',
      '✗ Reset: Gold, all owned rods (back to Twig Rod)',
    ];
    keepList.forEach((line, i) => {
      this.add
        .text(cam.width / 2, cam.height / 2 + 10 + i * 26, line, {
          fontSize: '15px',
          fontFamily: 'Arial',
          color: line.startsWith('✓') ? '#8fff8f' : '#ff8f8f',
        })
        .setOrigin(0.5);
    });

    const confirmBtn = new SimpleButton(
      this,
      cam.width / 2 - 130,
      cam.height - 100,
      'SET SAIL',
      {
        width: 220,
        height: 64,
        textureKey: 'btn_red',
      },
    );
    confirmBtn.on('clicked', () => this.doPrestige());

    const cancelBtn = new SimpleButton(
      this,
      cam.width / 2 + 130,
      cam.height - 100,
      'STAY HERE',
      {
        width: 220,
        height: 64,
        textureKey: 'btn_grey',
      },
    );
    cancelBtn.on('clicked', () => this.scene.start('DockScene'));
  }

  private createIneligibleUI(): void {
    const cam = this.cameras.main;
    this.add
      .text(cam.width / 2, cam.height / 2 - 40, 'Not ready to prestige yet.', {
        fontSize: '26px',
        fontFamily: 'Arial',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.add
      .text(
        cam.width / 2,
        cam.height / 2,
        'Earn more lifetime gold by fishing before you can set sail.',
        {
          fontSize: '15px',
          fontFamily: 'Arial',
          color: '#cfe8ff',
        },
      )
      .setOrigin(0.5);
    const backBtn = new SimpleButton(
      this,
      cam.width / 2,
      cam.height / 2 + 80,
      'BACK TO DOCK',
      {
        width: 220,
        height: 60,
        textureKey: 'btn_green',
      },
    );
    backBtn.on('clicked', () => this.scene.start('DockScene'));
  }

  private doPrestige(): void {
    const gained = this.economy.doPrestige();
    if (this.cache.audio.exists('prestige_sfx')) {
      this.sound.play('prestige_sfx', { volume: 0.7 });
    }
    const cam = this.cameras.main;
    this.children.removeAll();
    this.add.rectangle(
      cam.width / 2,
      cam.height / 2,
      cam.width,
      cam.height,
      0x0a1a2e,
    );
    const text = this.add
      .text(
        cam.width / 2,
        cam.height / 2,
        `+${gained} Captain Points!\nWelcome to new waters, Captain.`,
        {
          fontSize: '28px',
          fontFamily: 'Arial',
          color: '#ffd35c',
          fontStyle: 'bold',
          align: 'center',
        },
      )
      .setOrigin(0.5);
    popIn(this, text, 400);
    this.time.delayedCall(2200, () => this.scene.start('DockScene'));
  }
}
