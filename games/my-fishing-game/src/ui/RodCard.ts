/**
 * ============================================================================
 * ROD CARD - Interactive rod shop entry (Container)
 * ============================================================================
 *
 * Displays a rod's icon (tinted per-rod for visual variety since there is
 * only one base rod texture), stats, and a context-sensitive action button:
 * "BUY" (affordable), "NEED MORE" (locked/unaffordable), "EQUIP", or
 * "EQUIPPED".
 *
 * EVENTS:
 *   - 'buy': () => void
 *   - 'equip': () => void
 */

import Phaser from 'phaser';
import { type RodDef } from '../data/FishRoster';

export type RodCardState = 'owned-equipped' | 'owned' | 'affordable' | 'locked';

export interface RodCardConfig {
  width?: number;
  height?: number;
}

export class RodCard extends Phaser.GameObjects.Container {
  private rod: RodDef;
  private cardState: RodCardState;
  private actionBtn: Phaser.GameObjects.Rectangle;
  private actionLabel: Phaser.GameObjects.Text;
  private cardW: number;
  private cardH: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    rod: RodDef,
    state: RodCardState,
    config?: RodCardConfig,
  ) {
    super(scene, x, y);
    this.rod = rod;
    this.cardState = state;
    this.cardW = config?.width ?? 220;
    this.cardH = config?.height ?? 260;
    scene.add.existing(this);
    this.setDepth(160);

    const frame = scene.add.rectangle(
      0,
      0,
      this.cardW,
      this.cardH,
      0x14213d,
      0.92,
    );
    frame.setStrokeStyle(
      2,
      this.cardState === 'owned-equipped' ? 0xffd35c : 0x4466aa,
    );
    this.add(frame);

    if (scene.textures.exists('rod_icon')) {
      const icon = scene.add.image(0, -this.cardH / 2 + 64, 'rod_icon');
      icon.setDisplaySize(48, 96);
      icon.setTint(rod.tint);
      if (state === 'locked') icon.setAlpha(0.35);
      this.add(icon);
    }

    const name = scene.add
      .text(0, -this.cardH / 2 + 122, rod.name, {
        fontSize: '16px',
        fontFamily: 'Arial',
        color: '#ffffff',
        fontStyle: 'bold',
        wordWrap: { width: this.cardW - 16 },
        align: 'center',
      })
      .setOrigin(0.5, 0);
    this.add(name);

    const desc = scene.add
      .text(0, -this.cardH / 2 + 148, rod.description, {
        fontSize: '11px',
        fontFamily: 'Arial',
        color: '#aab4d4',
        wordWrap: { width: this.cardW - 20 },
        align: 'center',
      })
      .setOrigin(0.5, 0);
    this.add(desc);

    const stats = scene.add
      .text(
        0,
        this.cardH / 2 - 78,
        `${rod.fishSlots} fish ${rod.fishSlots === 1 ? 'slot' : 'slots'}`,
        {
          fontSize: '11px',
          fontFamily: 'Arial',
          color: '#88ccff',
          align: 'center',
          wordWrap: { width: this.cardW - 16 },
        },
      )
      .setOrigin(0.5, 0);
    this.add(stats);

    // Action button
    const btnColors: Record<RodCardState, number> = {
      'owned-equipped': 0x555555,
      owned: 0x2f8f4e,
      affordable: 0x2f8f4e,
      locked: 0x7a2f2f,
    };
    const btnLabels: Record<RodCardState, string> = {
      'owned-equipped': 'EQUIPPED',
      owned: 'EQUIP',
      affordable: `BUY ${rod.cost} ${rod.currency === 'gold' ? 'G' : 'D'}`,
      locked: `NEED ${rod.cost} ${rod.currency === 'gold' ? 'GOLD' : 'DIAMONDS'}`,
    };

    this.actionBtn = scene.add.rectangle(
      0,
      this.cardH / 2 - 30,
      this.cardW - 24,
      40,
      btnColors[state],
    );
    this.actionBtn.setStrokeStyle(2, 0xffffff, 0.3);
    this.add(this.actionBtn);

    this.actionLabel = scene.add
      .text(0, this.cardH / 2 - 30, btnLabels[state], {
        fontSize: '13px',
        fontFamily: 'Arial',
        color: '#ffffff',
        fontStyle: 'bold',
        wordWrap: { width: this.cardW - 40 },
        align: 'center',
      })
      .setOrigin(0.5);
    this.add(this.actionLabel);

    if (state === 'affordable' || state === 'owned') {
      this.actionBtn.setInteractive({ useHandCursor: true });
      this.actionBtn.on('pointerover', () =>
        this.actionBtn.setFillStyle(state === 'owned' ? 0x3fb862 : 0x3fb862),
      );
      this.actionBtn.on('pointerout', () =>
        this.actionBtn.setFillStyle(btnColors[state]),
      );
      this.actionBtn.on('pointerdown', () => {
        this.emit(state === 'owned' ? 'equip' : 'buy');
      });
    }
  }

  getRod(): RodDef {
    return this.rod;
  }
}
