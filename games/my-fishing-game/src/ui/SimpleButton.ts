/**
 * ============================================================================
 * SIMPLE BUTTON - Reusable text button (optionally backed by a Kenney UI PNG)
 * ============================================================================
 *
 * EVENTS:
 *   - 'clicked': () => void
 */

import Phaser from 'phaser';

export interface SimpleButtonConfig {
  width?: number;
  height?: number;
  /** Texture key (e.g. 'btn_green'). Falls back to a colored rectangle. */
  textureKey?: string;
  /** Fallback fill color if textureKey is missing (default: 0x2f8f4e) */
  color?: number;
  fontSize?: string;
  disabled?: boolean;
}

export class SimpleButton extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle;
  private label: Phaser.GameObjects.Text;
  private disabled: boolean;
  private cfg: SimpleButtonConfig;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    cfg?: SimpleButtonConfig,
  ) {
    super(scene, x, y);
    this.cfg = cfg ?? {};
    this.disabled = this.cfg.disabled ?? false;
    const w = this.cfg.width ?? 220;
    const h = this.cfg.height ?? 60;
    scene.add.existing(this);
    this.setDepth(170);

    if (this.cfg.textureKey && scene.textures.exists(this.cfg.textureKey)) {
      const img = scene.add.image(0, 0, this.cfg.textureKey);
      img.setDisplaySize(w, h);
      this.bg = img;
    } else {
      const rect = scene.add.rectangle(0, 0, w, h, this.cfg.color ?? 0x2f8f4e);
      rect.setStrokeStyle(2, 0xffffff, 0.4);
      this.bg = rect;
    }
    this.add(this.bg);

    this.label = scene.add
      .text(0, 0, text, {
        fontSize: this.cfg.fontSize ?? '18px',
        fontFamily: 'Arial',
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 3,
        align: 'center',
        wordWrap: { width: w - 16 },
      })
      .setOrigin(0.5);
    this.add(this.label);

    this.setDisabled(this.disabled);

    this.bg.setInteractive({ useHandCursor: true });
    this.bg.on('pointerover', () => {
      if (this.disabled) return;
      this.scene.tweens.add({
        targets: this,
        scaleX: 1.05,
        scaleY: 1.05,
        duration: 100,
      });
    });
    this.bg.on('pointerout', () => {
      this.scene.tweens.add({
        targets: this,
        scaleX: 1,
        scaleY: 1,
        duration: 100,
      });
    });
    this.bg.on('pointerdown', () => {
      if (this.disabled) return;
      this.emit('clicked');
    });
  }

  setDisabled(disabled: boolean): void {
    this.disabled = disabled;
    this.setAlpha(disabled ? 0.45 : 1);
  }

  setText(text: string): void {
    this.label.setText(text);
  }
}
