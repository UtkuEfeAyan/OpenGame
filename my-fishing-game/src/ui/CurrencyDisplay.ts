/**
 * ============================================================================
 * CURRENCY DISPLAY - Icon + animated count-up (Gold / Diamonds pill)
 * ============================================================================
 *
 * USAGE:
 *   const goldDisplay = new CurrencyDisplay(scene, 100, 40, {
 *     iconKey: 'gold_icon', initialValue: 50,
 *   });
 *   goldDisplay.setValue(150); // animates count-up + pop
 */

import Phaser from 'phaser';

export interface CurrencyDisplayConfig {
  iconKey: string;
  initialValue?: number;
  fontSize?: string;
  iconSize?: number;
}

export class CurrencyDisplay extends Phaser.GameObjects.Container {
  private valueText: Phaser.GameObjects.Text;
  private icon: Phaser.GameObjects.Image;
  private pill: Phaser.GameObjects.Rectangle;
  private currentValue: number;
  private displayedValue: number;
  private countTween?: Phaser.Tweens.Tween;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    config: CurrencyDisplayConfig,
  ) {
    super(scene, x, y);
    this.currentValue = config.initialValue ?? 0;
    this.displayedValue = this.currentValue;
    scene.add.existing(this);
    this.setDepth(200);

    const iconSize = config.iconSize ?? 28;

    this.valueText = scene.add
      .text(iconSize * 0.9, 0, this.formatValue(this.currentValue), {
        fontSize: config.fontSize ?? '20px',
        fontFamily: 'Arial',
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0, 0.5);

    const pillWidth = iconSize + 12 + this.valueText.width + 16;
    this.pill = scene.add.rectangle(
      pillWidth / 2 - iconSize * 0.6,
      0,
      pillWidth,
      iconSize + 14,
      0x000000,
      0.45,
    );
    this.pill.setStrokeStyle(2, 0xffffff, 0.25);

    this.icon = scene.add.image(0, 0, config.iconKey);
    if (this.icon.width > 0) {
      this.icon.setDisplaySize(iconSize, iconSize);
    }

    this.add([this.pill, this.icon, this.valueText]);
  }

  /** Set the displayed value, animating the count-up and a small pop. */
  setValue(value: number, animate: boolean = true): void {
    const oldValue = this.currentValue;
    this.currentValue = value;

    if (!animate) {
      this.displayedValue = value;
      this.valueText.setText(this.formatValue(value));
      return;
    }

    this.scene.tweens.add({
      targets: this.icon,
      scaleX: this.icon.scaleX * 1.3,
      scaleY: this.icon.scaleY * 1.3,
      duration: 120,
      yoyo: true,
    });

    this.countTween?.stop();
    const counter = { v: this.displayedValue };
    this.countTween = this.scene.tweens.add({
      targets: counter,
      v: value,
      duration: Phaser.Math.Clamp(Math.abs(value - oldValue) * 6, 150, 700),
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        this.displayedValue = Math.round(counter.v);
        this.valueText.setText(this.formatValue(this.displayedValue));
      },
    });
  }

  getValue(): number {
    return this.currentValue;
  }

  private formatValue(value: number): string {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 10_000) return `${(value / 1000).toFixed(1)}K`;
    return Math.floor(value).toLocaleString();
  }
}
