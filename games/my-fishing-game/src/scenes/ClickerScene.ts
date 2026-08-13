import Phaser from 'phaser';
import { FishingEconomyManager } from '../systems/FishingEconomyManager';
import { CurrencyDisplay } from '../ui/CurrencyDisplay';
import { SimpleButton } from '../ui/SimpleButton';
import { FloatingText } from '../ui/FloatingText';
import { pickWeightedFish, type FishDef } from '../data/FishRoster';
import gameConfigJson from '../gameConfig.json';

const clickerConfig = gameConfigJson.clickerConfig;

/** Minimum gap between catch sounds so rapid clicking does not spam audio. */
const SFX_THROTTLE_MS = clickerConfig.catchSfxThrottleMs.value;
/** Total travel time from the splash to the crate. */
const FLIGHT_MS = clickerConfig.fishFlightMs.value;

/**
 * CLICKER SCENE - The whole game loop in one screen
 *
 * Click the water (or the CAST button) to catch one random fish from the
 * species currently equipped to your rod. Each catch splashes out of the
 * water, arcs into the boat's crate, and pays out its gold. There is no
 * fail state and no cooldown -- clicks always land, and several catches can
 * be in flight at once.
 */
export class ClickerScene extends Phaser.Scene {
  private economy!: FishingEconomyManager;
  private goldDisplay!: CurrencyDisplay;
  private diamondDisplay!: CurrencyDisplay;
  private rodLabel!: Phaser.GameObjects.Text;
  private emptyRosterHint?: Phaser.GameObjects.Text;
  private slotIcons: Phaser.GameObjects.Image[] = [];

  private rodTip = new Phaser.Math.Vector2();
  private crate = new Phaser.Math.Vector2();
  private lastSfxAt = 0;

  constructor() {
    super({ key: 'ClickerScene' });
  }

  create(): void {
    this.economy = FishingEconomyManager.getInstance();
    this.economy.init();
    this.slotIcons = [];
    this.lastSfxAt = 0;

    this.createBackground();
    this.createBoat();
    this.createHud();
    this.createCastArea();
    this.refreshRoster();
  }

  // -- Setup --

  private createBackground(): void {
    const cam = this.cameras.main;
    const waterTop = cam.height * 0.42;

    if (this.textures.exists('ocean_surface_bg')) {
      const sky = this.add.image(
        cam.width / 2,
        waterTop / 2,
        'ocean_surface_bg',
      );
      sky.setDisplaySize(cam.width, waterTop);
    } else {
      this.add.rectangle(
        cam.width / 2,
        waterTop / 2,
        cam.width,
        waterTop,
        0x1b3b63,
      );
    }

    if (this.textures.exists('underwater_bg')) {
      const water = this.add.image(
        cam.width / 2,
        waterTop + (cam.height - waterTop) / 2,
        'underwater_bg',
      );
      water.setDisplaySize(cam.width, cam.height - waterTop);
    } else {
      this.add.rectangle(
        cam.width / 2,
        waterTop + (cam.height - waterTop) / 2,
        cam.width,
        cam.height - waterTop,
        0x03325a,
      );
    }

    // Waterline highlight
    this.add.rectangle(cam.width / 2, waterTop, cam.width, 6, 0x9fd8ff, 0.5);

    // A few drifting bubbles for life
    const bubbleKeys = ['bubble_a', 'bubble_b', 'bubble_c'].filter((k) =>
      this.textures.exists(k),
    );
    if (bubbleKeys.length > 0) {
      for (let i = 0; i < 10; i++) {
        const key = Phaser.Utils.Array.GetRandom(bubbleKeys);
        const bubble = this.add.image(
          Phaser.Math.Between(40, cam.width - 40),
          Phaser.Math.Between(waterTop + 40, cam.height - 30),
          key,
        );
        bubble.setDisplaySize(
          Phaser.Math.Between(10, 22),
          Phaser.Math.Between(10, 22),
        );
        bubble.setAlpha(0.35);
        this.tweens.add({
          targets: bubble,
          y: waterTop + 20,
          alpha: 0,
          duration: Phaser.Math.Between(4000, 9000),
          delay: Phaser.Math.Between(0, 4000),
          repeat: -1,
          repeatDelay: Phaser.Math.Between(500, 2500),
          onRepeat: () => {
            bubble.y = Phaser.Math.Between(cam.height - 120, cam.height - 30);
            bubble.x = Phaser.Math.Between(40, cam.width - 40);
            bubble.setAlpha(0.35);
          },
        });
      }
    }
  }

  /**
   * A rowboat floating on the waterline with the seal angler sitting in it.
   * The seal's rod points left over the water; the boat itself is the crate
   * every catch flies into.
   */
  private createBoat(): void {
    const cam = this.cameras.main;
    const waterTop = cam.height * 0.42;

    const boatW = 300;
    const boatH = 95;
    const boatX = cam.width - boatW / 2 - 60;
    // Sit the hull slightly into the water so it reads as floating.
    const boatY = waterTop + boatH * 0.18;

    const boat = this.add.image(boatX, boatY, 'boat_side');
    boat.setDisplaySize(boatW, boatH);
    boat.setDepth(62);

    // Caught fish land in the hull, behind the boat's near side.
    this.crate.set(boatX + 30, boatY - 18);

    // Seal angler, seated in the boat facing left toward the water.
    const seal = this.add.image(
      boatX + 46,
      boatY - boatH * 0.62,
      'seal_angler',
    );
    seal.setDisplaySize(150, 128);
    seal.setFlipX(true);
    seal.setDepth(61);
    this.tweens.add({
      targets: seal,
      y: seal.y - 4,
      duration: 1700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // The seal's drawn rod already angles up-left; the line drops from its tip.
    const rodTipX = boatX - 118;
    const rodTipY = boatY - boatH * 1.05;
    this.rodTip.set(rodTipX - 40, waterTop + 46);

    const line = this.add.graphics().setDepth(60);
    line.lineStyle(2, 0xf2f2f2, 0.8);
    line.lineBetween(rodTipX, rodTipY, this.rodTip.x, this.rodTip.y);

    // Small bobbing float where the line meets the water.
    const bobber = this.add.circle(this.rodTip.x, this.rodTip.y, 6, 0xff5f5f);
    bobber.setDepth(60);
    this.tweens.add({
      targets: bobber,
      y: bobber.y + 5,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private createHud(): void {
    const cam = this.cameras.main;

    this.goldDisplay = new CurrencyDisplay(this, 90, 34, {
      iconKey: 'gold_icon',
      initialValue: this.economy.getGold(),
    });
    this.diamondDisplay = new CurrencyDisplay(this, 250, 34, {
      iconKey: 'diamond_icon',
      initialValue: this.economy.getDiamonds(),
    });

    this.rodLabel = this.add
      .text(cam.width / 2, 26, '', {
        fontSize: '16px',
        fontFamily: 'Arial',
        color: '#ffe066',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0)
      .setDepth(200);

    const lockerBtn = new SimpleButton(
      this,
      cam.width - 250,
      34,
      'FISH LOCKER',
      {
        width: 160,
        height: 44,
        textureKey: 'btn_blue',
        fontSize: '14px',
      },
    );
    lockerBtn.on('clicked', () => this.scene.start('FishDexScene'));

    const shopBtn = new SimpleButton(this, cam.width - 80, 34, 'ROD SHOP', {
      width: 150,
      height: 44,
      textureKey: 'btn_green',
      fontSize: '14px',
    });
    shopBtn.on('clicked', () => this.scene.start('RodShopScene'));

    const backBtn = new SimpleButton(
      this,
      90,
      cam.height - 40,
      'BACK TO DOCK',
      {
        width: 170,
        height: 46,
        textureKey: 'btn_grey',
        fontSize: '14px',
      },
    );
    backBtn.on('clicked', () => this.scene.start('DockScene'));
  }

  private createCastArea(): void {
    const cam = this.cameras.main;
    const waterTop = cam.height * 0.42;

    // The water is the click target, but it stops short of the button strip:
    // Phaser sorts input by display-list index, and a full-height zone would
    // win hit-tests against buttons nested inside containers.
    const zoneBottom = cam.height - 130;
    const waterZone = this.add
      .zone(
        cam.width / 2,
        (waterTop + zoneBottom) / 2,
        cam.width,
        zoneBottom - waterTop,
      )
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    waterZone.on('pointerdown', () => this.catchFish());

    const castBtn = new SimpleButton(
      this,
      cam.width / 2,
      cam.height - 60,
      'CAST!',
      {
        width: 260,
        height: 74,
        textureKey: 'btn_yellow',
        fontSize: '30px',
      },
    );
    castBtn.on('clicked', () => this.catchFish());

    this.add
      .text(
        cam.width / 2,
        cam.height - 108,
        'Click the water to catch a fish',
        {
          fontSize: '14px',
          fontFamily: 'Arial',
          color: '#cfe8ff',
          stroke: '#000000',
          strokeThickness: 3,
        },
      )
      .setOrigin(0.5)
      .setDepth(200);
  }

  /** Redraw the rod label and the equipped-species icon row. */
  private refreshRoster(): void {
    const cam = this.cameras.main;
    const rod = this.economy.getActiveRod();
    const equipped = this.economy.getEquippedFish();

    this.rodLabel.setText(
      `${rod.name}  •  ${equipped.length} / ${rod.fishSlots} slots equipped`,
    );

    this.slotIcons.forEach((icon) => icon.destroy());
    this.slotIcons = [];

    const startX = cam.width / 2 - ((rod.fishSlots - 1) * 46) / 2;
    for (let i = 0; i < rod.fishSlots; i++) {
      const fish = equipped[i];
      const key =
        fish && this.textures.exists(fish.spriteKey)
          ? fish.spriteKey
          : 'fish_grey';
      const icon = this.add.image(startX + i * 46, 74, key);
      icon.setDisplaySize(38, 38);
      icon.setDepth(200);
      if (fish) {
        icon.setAlpha(1);
        if (fish.tint !== undefined) icon.setTint(fish.tint);
      } else {
        icon.setAlpha(0.2);
        icon.setTint(0x000000);
      }
      this.slotIcons.push(icon);
    }

    this.emptyRosterHint?.destroy();
    this.emptyRosterHint = undefined;
    if (equipped.length === 0) {
      this.emptyRosterHint = this.add
        .text(
          cam.width / 2,
          cam.height * 0.42 - 130,
          'No fish equipped!\nOpen the FISH LOCKER to buy and equip a species.',
          {
            fontSize: '18px',
            fontFamily: 'Arial',
            color: '#ff9f6e',
            fontStyle: 'bold',
            align: 'center',
            stroke: '#000000',
            strokeThickness: 4,
          },
        )
        .setOrigin(0.5)
        .setDepth(220);
    }
  }

  // -- The click --

  private catchFish(): void {
    const equipped = this.economy.getEquippedFish();
    if (equipped.length === 0) {
      FloatingText.show(
        this,
        this.rodTip.x,
        this.rodTip.y - 40,
        'NO FISH EQUIPPED',
        {
          color: '#ff6666',
          fontSize: '18px',
          duration: 700,
        },
      );
      return;
    }

    const fish = pickWeightedFish(equipped);
    if (!fish) return;

    this.playSplash();
    this.launchFish(fish);
  }

  /** Expanding rings + droplets where the line meets the water. */
  private playSplash(): void {
    const ring = this.add.circle(this.rodTip.x, this.rodTip.y, 8, 0xffffff, 0);
    ring.setStrokeStyle(3, 0xd8f2ff, 0.9);
    ring.setDepth(70);
    this.tweens.add({
      targets: ring,
      scale: 3.2,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    for (let i = 0; i < 5; i++) {
      const drop = this.add.circle(
        this.rodTip.x,
        this.rodTip.y,
        Phaser.Math.Between(3, 6),
        0xd8f2ff,
        0.9,
      );
      drop.setDepth(71);
      this.tweens.add({
        targets: drop,
        x: this.rodTip.x + Phaser.Math.Between(-70, 70),
        y: this.rodTip.y - Phaser.Math.Between(40, 100),
        alpha: 0,
        duration: Phaser.Math.Between(320, 520),
        ease: 'Quad.easeOut',
        onComplete: () => drop.destroy(),
      });
    }
  }

  /** Pop the fish out of the water, arc it into the crate, then pay out. */
  private launchFish(fish: FishDef): void {
    const spriteKey = this.textures.exists(fish.spriteKey)
      ? fish.spriteKey
      : 'fish_grey';
    const sprite = this.add.image(this.rodTip.x, this.rodTip.y, spriteKey);
    sprite.setDisplaySize(54, 54);
    sprite.setDepth(80);
    if (fish.tint !== undefined) sprite.setTint(fish.tint);
    sprite.setScale(sprite.scaleX * 0.2, sprite.scaleY * 0.2);

    const fullScaleX = sprite.scaleX * 5;
    const fullScaleY = sprite.scaleY * 5;

    this.tweens.add({
      targets: sprite,
      scaleX: fullScaleX,
      scaleY: fullScaleY,
      duration: 140,
      ease: 'Back.easeOut',
    });

    // Arc: horizontal travel is steady, vertical rises then falls into the crate.
    const peakY = Math.min(this.rodTip.y, this.crate.y) - 150;
    const riseMs = Math.round(FLIGHT_MS * 0.45);
    this.tweens.add({
      targets: sprite,
      x: this.crate.x,
      duration: FLIGHT_MS,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: sprite,
      y: peakY,
      duration: riseMs,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: sprite,
          y: this.crate.y,
          duration: FLIGHT_MS - riseMs,
          ease: 'Quad.easeIn',
          onComplete: () => {
            this.collectFish(fish);
            this.tweens.add({
              targets: sprite,
              scaleX: 0,
              scaleY: 0,
              alpha: 0,
              duration: 130,
              onComplete: () => sprite.destroy(),
            });
          },
        });
      },
    });
    this.tweens.add({
      targets: sprite,
      angle: Phaser.Math.Between(-320, 320),
      duration: FLIGHT_MS,
      ease: 'Sine.easeInOut',
    });
  }

  /** Grant the rewards for one catch and show the payout feedback. */
  private collectFish(fish: FishDef): void {
    const goldGained = this.economy.addGold(fish.baseValue);
    this.economy.recordCatch(fish.id);

    let diamondsGained = 0;
    if (Math.random() < fish.diamondChance) {
      diamondsGained = this.economy.addDiamonds(fish.diamondAmount);
    }

    this.goldDisplay.setValue(this.economy.getGold());
    FloatingText.show(
      this,
      this.crate.x,
      this.crate.y - 30,
      `+${goldGained}g`,
      {
        color: '#ffe066',
        fontSize: '22px',
        duration: 800,
        driftX: Phaser.Math.Between(-24, 24),
      },
    );

    if (diamondsGained > 0) {
      this.diamondDisplay.setValue(this.economy.getDiamonds());
      FloatingText.show(
        this,
        this.crate.x,
        this.crate.y - 62,
        `+${diamondsGained}d`,
        {
          color: '#66d9ff',
          fontSize: '20px',
          duration: 900,
          driftX: Phaser.Math.Between(-20, 20),
        },
      );
    }

    this.playCatchSfx();
  }

  /** Throttled so holding down rapid clicks does not stack sounds. */
  private playCatchSfx(): void {
    const now = this.time.now;
    if (now - this.lastSfxAt < SFX_THROTTLE_MS) return;
    this.lastSfxAt = now;
    if (this.cache.audio.exists('catch_sfx')) {
      this.sound.play('catch_sfx', { volume: 0.35 });
    }
  }
}
