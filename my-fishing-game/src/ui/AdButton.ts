/**
 * ============================================================================
 * AD BUTTON - "Watch Ad" reward button with cooldown overlay
 * ============================================================================
 *
 * EVENTS:
 *   - 'clicked': () => void  (only fires when not on cooldown)
 */

import Phaser from 'phaser';

export interface AdButtonConfig {
  width?: number;
  height?: number;
  label: string;
  subLabel?: string;
  iconKey?: string;
  accentColor?: number;
}

export class AdButton extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Rectangle;
  private cooldownText: Phaser.GameObjects.Text;
  private label: Phaser.GameObjects.Text;
  private cfg: AdButtonConfig;
  private onCooldown = false;

  constructor(scene: Phaser.Scene, x: number, y: number, cfg: AdButtonConfig) {
    super(scene, x, y);
    this.cfg = cfg;
    scene.add.existing(this);
    this.setDepth(180);

    const w = cfg.width ?? 170;
    const h = cfg.height ?? 90;
    const accent = cfg.accentColor ?? 0xffd35c;

    this.bg = scene.add.rectangle(0, 0, w, h, 0x0d2a4a, 0.92);
    this.bg.setStrokeStyle(2, accent, 0.8);
    this.bg.setInteractive({ useHandCursor: true });
    this.add(this.bg);

    let iconOffsetY = -h / 2 + 22;
    if (cfg.iconKey && scene.textures.exists(cfg.iconKey)) {
      const icon = scene.add.image(0, iconOffsetY, cfg.iconKey);
      icon.setDisplaySize(28, 28);
      this.add(icon);
      iconOffsetY += 24;
    }

    this.label = scene.add
      .text(0, iconOffsetY + 8, cfg.label, {
        fontSize: '13px',
        fontFamily: 'Arial',
        color: '#ffffff',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: w - 16 },
      })
      .setOrigin(0.5, 0);
    this.add(this.label);

    if (cfg.subLabel) {
      const sub = scene.add
        .text(0, h / 2 - 20, cfg.subLabel, {
          fontSize: '11px',
          fontFamily: 'Arial',
          color: '#8fd3ff',
          align: 'center',
        })
        .setOrigin(0.5, 0);
      this.add(sub);
    }

    this.cooldownText = scene.add
      .text(0, 0, '', {
        fontSize: '16px',
        fontFamily: 'Arial',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setVisible(false);
    this.add(this.cooldownText);

    this.bg.on('pointerover', () => {
      if (!this.onCooldown) this.bg.setStrokeStyle(3, accent, 1);
    });
    this.bg.on('pointerout', () => {
      if (!this.onCooldown) this.bg.setStrokeStyle(2, accent, 0.8);
    });
    this.bg.on('pointerdown', () => {
      if (!this.onCooldown) this.emit('clicked');
    });
  }

  /** Show a live cooldown countdown and disable interaction until it expires. */
  setCooldown(remainingMs: number): void {
    this.onCooldown = remainingMs > 0;
    this.cooldownText.setVisible(this.onCooldown);
    this.label.setVisible(!this.onCooldown);
    this.bg.setFillStyle(this.onCooldown ? 0x25344a : 0x0d2a4a, 0.92);
    if (this.onCooldown) {
      const totalSeconds = Math.ceil(remainingMs / 1000);
      const m = Math.floor(totalSeconds / 60);
      const s = totalSeconds % 60;
      this.cooldownText.setText(
        m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}s`,
      );
    }
  }
}
