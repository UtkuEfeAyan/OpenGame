import Phaser from 'phaser';
import { FishingEconomyManager } from '../systems/FishingEconomyManager';
import { SimpleButton } from '../ui/SimpleButton';
import { CurrencyDisplay } from '../ui/CurrencyDisplay';
import { FloatingText } from '../ui/FloatingText';
import { FISH_ROSTER, getTierName, type FishDef } from '../data/FishRoster';

const TIER_COLORS: Record<number, number> = {
  1: 0x4ade80,
  2: 0x38bdf8,
  3: 0xa78bfa,
  4: 0xf97316,
  5: 0xffd35c,
};

/**
 * FISH LOCKER - Buy fish species and equip them to the rod's slots
 *
 * Every species must be bought once with gold. Owned species can then be
 * equipped, up to the active rod's slot count -- only equipped fish can be
 * caught by clicking in the ClickerScene.
 */
export class FishDexScene extends Phaser.Scene {
  private economy!: FishingEconomyManager;
  private goldDisplay!: CurrencyDisplay;
  private headerText!: Phaser.GameObjects.Text;
  private cardLayer!: Phaser.GameObjects.Container;

  constructor() {
    super({ key: 'FishDexScene' });
  }

  create(): void {
    this.economy = FishingEconomyManager.getInstance();
    this.economy.init();
    this.createBackground();
    this.cardLayer = this.add.container(0, 0);
    this.renderGrid();
  }

  private createBackground(): void {
    const cam = this.cameras.main;
    if (this.textures.exists('underwater_bg')) {
      const bg = this.add.image(cam.width / 2, cam.height / 2, 'underwater_bg');
      bg.setDisplaySize(cam.width, cam.height);
    } else {
      this.add.rectangle(
        cam.width / 2,
        cam.height / 2,
        cam.width,
        cam.height,
        0x03325a,
      );
    }
    this.add.rectangle(
      cam.width / 2,
      cam.height / 2,
      cam.width,
      cam.height,
      0x000000,
      0.45,
    );

    this.add
      .text(cam.width / 2, 16, 'FISH LOCKER', {
        fontSize: '26px',
        fontFamily: 'Arial',
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0);

    this.headerText = this.add
      .text(cam.width / 2, 50, '', {
        fontSize: '15px',
        fontFamily: 'Arial',
        color: '#ffe066',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0);

    this.goldDisplay = new CurrencyDisplay(this, 90, 34, {
      iconKey: 'gold_icon',
      initialValue: this.economy.getGold(),
    });

    const backBtn = new SimpleButton(this, cam.width - 100, 34, 'BACK', {
      width: 140,
      height: 48,
      textureKey: 'btn_grey',
      fontSize: '15px',
    });
    backBtn.on('clicked', () => this.scene.start('DockScene'));
  }

  /** Rebuilt from scratch after every buy/equip so state stays in sync. */
  private renderGrid(): void {
    this.cardLayer.removeAll(true);

    const cam = this.cameras.main;
    const rod = this.economy.getActiveRod();
    const equippedCount = this.economy.getEquippedFishIds().length;
    const owned = this.economy.getUnlockedFish().length;

    this.headerText.setText(
      `${rod.name}  •  ${equippedCount} / ${rod.fishSlots} slots equipped  •  ${owned} / ${FISH_ROSTER.length} species owned`,
    );
    this.goldDisplay.setValue(this.economy.getGold(), false);

    const cols = 5;
    const cardW = 190;
    const cardH = 148;
    const startX = cam.width / 2 - ((cols - 1) * cardW) / 2;
    const startY = 152;

    FISH_ROSTER.forEach((fish, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      this.createCard(
        fish,
        startX + col * cardW,
        startY + row * cardH,
        cardW,
        cardH,
      );
    });
  }

  private createCard(
    fish: FishDef,
    x: number,
    y: number,
    cardW: number,
    cardH: number,
  ): void {
    const unlocked = this.economy.isFishUnlocked(fish.id);
    const equipped = this.economy.isFishEquipped(fish.id);
    const canAfford = this.economy.getGold() >= fish.unlockCost;

    const card = this.add.rectangle(
      x,
      y,
      cardW - 14,
      cardH - 14,
      0x0d1f3a,
      0.92,
    );
    card.setStrokeStyle(
      equipped ? 4 : 2,
      equipped ? 0x8fff8f : unlocked ? TIER_COLORS[fish.tier] : 0x333844,
    );
    card.setInteractive({ useHandCursor: true });
    card.on('pointerdown', () => this.onCardTapped(fish));
    this.cardLayer.add(card);

    if (unlocked && this.textures.exists(fish.spriteKey)) {
      const icon = this.add.image(x, y - 40, fish.spriteKey);
      icon.setDisplaySize(46, 46);
      if (fish.tint !== undefined) icon.setTint(fish.tint);
      this.cardLayer.add(icon);
    } else {
      const mark = this.add
        .text(x, y - 40, '?', {
          fontSize: '34px',
          fontFamily: 'Arial',
          color: '#555c6e',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      this.cardLayer.add(mark);
    }

    const nameText = this.add
      .text(x, y - 12, unlocked ? fish.name : '???', {
        fontSize: '13px',
        fontFamily: 'Arial',
        color: unlocked ? '#ffffff' : '#555c6e',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: cardW - 30 },
      })
      .setOrigin(0.5, 0);
    this.cardLayer.add(nameText);

    const tierText = this.add
      .text(
        x,
        y + 8,
        `${getTierName(fish.tier)}  •  ${fish.baseValue}g / catch`,
        {
          fontSize: '10px',
          fontFamily: 'Arial',
          color: unlocked ? '#cfe8ff' : '#3f4658',
        },
      )
      .setOrigin(0.5, 0);
    this.cardLayer.add(tierText);

    if (unlocked) {
      const status = this.add
        .text(x, y + 30, equipped ? 'EQUIPPED' : 'TAP TO EQUIP', {
          fontSize: '13px',
          fontFamily: 'Arial',
          color: equipped ? '#8fff8f' : '#9fb4cc',
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0);
      this.cardLayer.add(status);

      const caught = this.add
        .text(x, y + 48, `Caught: ${this.economy.getCatchCount(fish.id)}`, {
          fontSize: '10px',
          fontFamily: 'Arial',
          color: '#7d8ba3',
        })
        .setOrigin(0.5, 0);
      this.cardLayer.add(caught);
    } else {
      const price = this.add
        .text(x, y + 32, `BUY: ${fish.unlockCost.toLocaleString()}g`, {
          fontSize: '14px',
          fontFamily: 'Arial',
          color: canAfford ? '#ffe066' : '#77694a',
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0);
      this.cardLayer.add(price);
    }
  }

  private onCardTapped(fish: FishDef): void {
    if (!this.economy.isFishUnlocked(fish.id)) {
      this.tryBuy(fish);
      return;
    }

    const changed = this.economy.toggleEquip(fish.id);
    if (!changed) {
      FloatingText.show(
        this,
        this.cameras.main.width / 2,
        108,
        'ALL SLOTS FULL - unequip one first',
        { color: '#ff6666', fontSize: '18px', duration: 900 },
      );
      return;
    }

    if (this.cache.audio.exists('click_sfx')) {
      this.sound.play('click_sfx', { volume: 0.35 });
    }
    this.renderGrid();
  }

  private tryBuy(fish: FishDef): void {
    if (!this.economy.buyFish(fish.id)) {
      FloatingText.show(
        this,
        this.cameras.main.width / 2,
        108,
        `NOT ENOUGH GOLD (${fish.unlockCost.toLocaleString()}g)`,
        { color: '#ff6666', fontSize: '18px', duration: 900 },
      );
      return;
    }

    if (this.cache.audio.exists('rod_buy_sfx')) {
      this.sound.play('rod_buy_sfx', { volume: 0.5 });
    }
    FloatingText.show(
      this,
      this.cameras.main.width / 2,
      108,
      `${fish.name} UNLOCKED!`,
      {
        color: '#8fff8f',
        fontSize: '20px',
        duration: 1000,
        bounce: true,
      },
    );
    this.renderGrid();
  }
}
