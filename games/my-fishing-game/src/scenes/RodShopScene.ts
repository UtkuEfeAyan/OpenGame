import Phaser from 'phaser';
import { FishingEconomyManager } from '../systems/FishingEconomyManager';
import { RodCard, type RodCardState } from '../ui/RodCard';
import { CurrencyDisplay } from '../ui/CurrencyDisplay';
import { SimpleButton } from '../ui/SimpleButton';
import { ROD_ROSTER } from '../data/FishRoster';

/**
 * ROD SHOP SCENE - Buy/equip the 6 rod tiers
 */
export class RodShopScene extends Phaser.Scene {
  private economy!: FishingEconomyManager;
  private goldDisplay!: CurrencyDisplay;
  private diamondDisplay!: CurrencyDisplay;

  constructor() {
    super({ key: 'RodShopScene' });
  }

  create(): void {
    this.economy = FishingEconomyManager.getInstance();
    this.createBackground();
    this.createHeader();
    this.createRodGrid();
  }

  private createBackground(): void {
    const cam = this.cameras.main;
    if (this.textures.exists('shop_bg')) {
      const bg = this.add.image(cam.width / 2, cam.height / 2, 'shop_bg');
      bg.setDisplaySize(cam.width, cam.height);
    } else {
      this.add.rectangle(
        cam.width / 2,
        cam.height / 2,
        cam.width,
        cam.height,
        0x2a1e14,
      );
    }
    this.add.rectangle(
      cam.width / 2,
      cam.height / 2,
      cam.width,
      cam.height,
      0x000000,
      0.35,
    );

    this.add
      .text(cam.width / 2, 26, 'ROD SHOP', {
        fontSize: '30px',
        fontFamily: 'Arial',
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0);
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

    const backBtn = new SimpleButton(this, cam.width - 100, 84, 'BACK', {
      width: 140,
      height: 48,
      textureKey: 'btn_grey',
      fontSize: '15px',
    });
    backBtn.on('clicked', () => this.scene.start('DockScene'));
  }

  private createRodGrid(): void {
    const cam = this.cameras.main;
    const cols = 3;
    const cardW = 250;
    const cardH = 280;
    const startX = cam.width / 2 - ((cols - 1) * cardW) / 2;
    const startY = 260;
    const activeRodId = this.economy.getActiveRodId();

    ROD_ROSTER.forEach((rod, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * cardW;
      const y = startY + row * (cardH + 20);

      let state: RodCardState;
      if (this.economy.isRodOwned(rod.id)) {
        state = rod.id === activeRodId ? 'owned-equipped' : 'owned';
      } else {
        const canAfford =
          rod.currency === 'gold'
            ? this.economy.getGold() >= rod.cost
            : this.economy.getDiamonds() >= rod.cost;
        state = canAfford ? 'affordable' : 'locked';
      }

      const card = new RodCard(this, x, y, rod, state, {
        width: cardW - 20,
        height: cardH,
      });
      card.on('buy', () => {
        if (this.economy.buyRod(rod.id)) {
          if (this.cache.audio.exists('rod_buy_sfx')) {
            this.sound.play('rod_buy_sfx', { volume: 0.6 });
          }
          this.scene.restart();
        }
      });
      card.on('equip', () => {
        this.economy.equipRod(rod.id);
        if (this.cache.audio.exists('click_sfx')) {
          this.sound.play('click_sfx', { volume: 0.4 });
        }
        this.scene.restart();
      });
    });
  }
}
