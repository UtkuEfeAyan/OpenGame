import Phaser from 'phaser';

export type CarOrientation = 'horizontal' | 'vertical';

export interface CarConfig {
  id: string;
  gridX: number;
  gridY: number;
  length: number;
  orientation: CarOrientation;
  color: number;
  isPlayer: boolean;
}

export class CarEntity extends Phaser.GameObjects.Container {
  private _carId: string;
  private _gridX: number;
  private _gridY: number;
  private _length: number;
  private _orientation: CarOrientation;
  private _color: number;
  private _isPlayer: boolean;
  private _cellSize: number = 80;
  private _gridOffsetX: number = 0;
  private _gridOffsetY: number = 0;
  private _bg: Phaser.GameObjects.Graphics;
  private _label: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, config: CarConfig) {
    super(scene, 0, 0);

    this._carId = config.id;
    this._gridX = config.gridX;
    this._gridY = config.gridY;
    this._length = config.length;
    this._orientation = config.orientation;
    this._color = config.color;
    this._isPlayer = config.isPlayer;

    this._bg = scene.add.graphics();
    this._label = scene.add
      .text(0, 0, '', {
        fontSize: '16px',
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0.5);

    this.add(this._bg);
    this.add(this._label);

    this.setDepth(10);
    scene.add.existing(this);

    this.draw();
    this.updateWorldPosition();
  }

  get carId(): string {
    return this._carId;
  }
  get gridX(): number {
    return this._gridX;
  }
  get gridY(): number {
    return this._gridY;
  }
  get carLength(): number {
    return this._length;
  }
  get orientation(): CarOrientation {
    return this._orientation;
  }
  get isPlayer(): boolean {
    return this._isPlayer;
  }

  get occupiedCells(): { x: number; y: number }[] {
    const cells: { x: number; y: number }[] = [];
    for (let i = 0; i < this._length; i++) {
      if (this._orientation === 'horizontal') {
        cells.push({ x: this._gridX + i, y: this._gridY });
      } else {
        cells.push({ x: this._gridX, y: this._gridY + i });
      }
    }
    return cells;
  }

  initGridParams(cellSize: number, offsetX: number, offsetY: number): void {
    this._cellSize = cellSize;
    this._gridOffsetX = offsetX;
    this._gridOffsetY = offsetY;
    this.draw();
    this.updateWorldPosition();
  }

  setGridPosition(gx: number, gy: number): void {
    this._gridX = gx;
    this._gridY = gy;
    this.updateWorldPosition();
  }

  animateToGridPosition(
    gx: number,
    gy: number,
    duration: number = 200,
  ): Promise<void> {
    this._gridX = gx;
    this._gridY = gy;
    const world = this.getWorldCenter(gx, gy);
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this,
        x: world.x,
        y: world.y,
        duration,
        ease: 'Back.easeOut',
        onComplete: () => resolve(),
      });
    });
  }

  private getWorldCenter(gx: number, gy: number): { x: number; y: number } {
    let centerX: number;
    let centerY: number;
    if (this._orientation === 'horizontal') {
      centerX = this._gridOffsetX + (gx + this._length / 2) * this._cellSize;
      centerY = this._gridOffsetY + gy * this._cellSize + this._cellSize / 2;
    } else {
      centerX = this._gridOffsetX + gx * this._cellSize + this._cellSize / 2;
      centerY = this._gridOffsetY + (gy + this._length / 2) * this._cellSize;
    }
    return { x: centerX, y: centerY };
  }

  private updateWorldPosition(): void {
    const world = this.getWorldCenter(this._gridX, this._gridY);
    this.setPosition(world.x, world.y);
  }

  private draw(): void {
    const padding = 4;
    const w =
      this._orientation === 'horizontal'
        ? this._length * this._cellSize - padding * 2
        : this._cellSize - padding * 2;
    const h =
      this._orientation === 'horizontal'
        ? this._cellSize - padding * 2
        : this._length * this._cellSize - padding * 2;

    this._bg.clear();

    // Shadow
    this._bg.fillStyle(0x000000, 0.2);
    this._bg.fillRoundedRect(-w / 2 + 3, -h / 2 + 3, w, h, 10);

    // Car body
    this._bg.fillStyle(this._color, 1);
    this._bg.fillRoundedRect(-w / 2, -h / 2, w, h, 10);

    // Windshield stripe
    const stripeColor = this._isPlayer ? 0xffffff : 0x000000;
    const stripeAlpha = this._isPlayer ? 0.4 : 0.15;
    if (this._orientation === 'horizontal') {
      this._bg.fillStyle(stripeColor, stripeAlpha);
      this._bg.fillRoundedRect(w / 2 - 20, -h / 2 + 8, 14, h - 16, 4);
    } else {
      this._bg.fillStyle(stripeColor, stripeAlpha);
      this._bg.fillRoundedRect(-w / 2 + 8, -h / 2 + 14, w - 16, 14, 4);
    }

    // Border
    this._bg.lineStyle(2, this._isPlayer ? 0xffdd00 : 0x333333, 1);
    this._bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);

    // Label
    if (this._isPlayer) {
      this._label.setText('★');
      this._label.setColor('#FFD700');
      this._label.setFontSize('22px');
    }
  }

  destroy(): void {
    this._bg.destroy();
    this._label.destroy();
    super.destroy();
  }
}
