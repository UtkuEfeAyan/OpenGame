import Phaser from 'phaser';
import { CarEntity, type CarConfig } from '../entities/CarEntity';
import type { LevelConfig } from '../levels/levelData';

const GRID_SIZE = 6;
const CELL_SIZE = 80;
const GRID_PADDING = 4;

export abstract class ParkingScene extends Phaser.Scene {
  protected cars: CarEntity[] = [];
  protected playerCar: CarEntity | null = null;
  protected selectedCar: CarEntity | null = null;
  protected moveCount: number = 0;
  protected isAnimating: boolean = false;
  protected gridGraphics!: Phaser.GameObjects.Graphics;
  protected exitGraphics!: Phaser.GameObjects.Graphics;
  protected moveText!: Phaser.GameObjects.Text;
  protected levelText!: Phaser.GameObjects.Text;
  protected levelConfig!: LevelConfig;

  private _dragStartX: number = 0;
  private _dragStartY: number = 0;
  private _isDragging: boolean = false;
  private _gridOffsetX: number = 0;
  private _gridOffsetY: number = 0;

  abstract getLevelConfig(): LevelConfig;

  create(): void {
    this.levelConfig = this.getLevelConfig();
    this.cars = [];
    this.playerCar = null;
    this.selectedCar = null;
    this.moveCount = 0;
    this.isAnimating = false;

    const cam = this.cameras.main;
    this._gridOffsetX = (cam.width - GRID_SIZE * CELL_SIZE) / 2;
    this._gridOffsetY = 140;

    this.createBackground();
    this.createGrid();
    this.createExitGate();
    this.createCars();
    this.createHUD();
    this.setupInput();

    this.events.emit('moveCountChanged', this.moveCount, -1);
  }

  private createBackground(): void {
    const cam = this.cameras.main;

    // Sky gradient background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x87ceeb, 0x87ceeb, 0x4a90d9, 0x4a90d9, 1);
    bg.fillRect(0, 0, cam.width, cam.height);

    // Parking lot asphalt
    const lotX = this._gridOffsetX - 10;
    const lotY = this._gridOffsetY - 10;
    const lotW = GRID_SIZE * CELL_SIZE + 20;
    const lotH = GRID_SIZE * CELL_SIZE + 20;

    this.add
      .graphics()
      .fillStyle(0x555555, 1)
      .fillRoundedRect(lotX, lotY, lotW, lotH, 8);

    // Inner asphalt (slightly lighter)
    this.add
      .graphics()
      .fillStyle(0x666666, 1)
      .fillRoundedRect(lotX + 4, lotY + 4, lotW - 8, lotH - 8, 6);
  }

  private createGrid(): void {
    this.gridGraphics = this.add.graphics();
    this.gridGraphics.setDepth(1);

    // Grid lines
    this.gridGraphics.lineStyle(1, 0x888888, 0.4);
    for (let i = 0; i <= GRID_SIZE; i++) {
      const x = this._gridOffsetX + i * CELL_SIZE;
      const y = this._gridOffsetY + i * CELL_SIZE;
      this.gridGraphics.lineBetween(
        x,
        this._gridOffsetY,
        x,
        this._gridOffsetY + GRID_SIZE * CELL_SIZE,
      );
      this.gridGraphics.lineBetween(
        this._gridOffsetX,
        y,
        this._gridOffsetX + GRID_SIZE * CELL_SIZE,
        y,
      );
    }

    // Parking space dashes
    this.gridGraphics.lineStyle(1, 0xaaaaaa, 0.3);
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const cx = this._gridOffsetX + col * CELL_SIZE + CELL_SIZE / 2;
        const cy = this._gridOffsetY + row * CELL_SIZE + CELL_SIZE / 2;
        this.gridGraphics.lineBetween(cx - 8, cy, cx + 8, cy);
      }
    }
  }

  private createExitGate(): void {
    this.exitGraphics = this.add.graphics();
    this.exitGraphics.setDepth(2);

    const exitRow = this.levelConfig.exitRow;
    const exitX = this._gridOffsetX + GRID_SIZE * CELL_SIZE;
    const exitY = this._gridOffsetY + exitRow * CELL_SIZE;

    // Exit opening (green glow)
    this.exitGraphics.fillStyle(0x2ecc71, 0.3);
    this.exitGraphics.fillRect(exitX - 6, exitY, 16, CELL_SIZE);

    // Exit arrows
    this.exitGraphics.fillStyle(0x2ecc71, 0.8);
    for (let i = 0; i < 3; i++) {
      const ax = exitX + 2;
      const ay = exitY + 15 + i * 20;
      this.exitGraphics.fillTriangle(ax, ay, ax, ay + 12, ax + 10, ay + 6);
    }

    // Exit border
    this.exitGraphics.lineStyle(3, 0x2ecc71, 1);
    this.exitGraphics.lineBetween(
      exitX - 2,
      exitY,
      exitX - 2,
      exitY + CELL_SIZE,
    );
  }

  private createCars(): void {
    for (const carConfig of this.levelConfig.cars) {
      const car = new CarEntity(this, carConfig);
      car.initGridParams(CELL_SIZE, this._gridOffsetX, this._gridOffsetY);
      this.cars.push(car);

      if (carConfig.isPlayer) {
        this.playerCar = car;
      }
    }
  }

  private createHUD(): void {
    const cam = this.cameras.main;

    // Level title
    this.levelText = this.add
      .text(
        cam.width / 2,
        40,
        `Level ${this.levelConfig.levelNumber}: ${this.levelConfig.name}`,
        {
          fontSize: '24px',
          color: '#ffffff',
          fontStyle: 'bold',
          stroke: '#000000',
          strokeThickness: 3,
        },
      )
      .setOrigin(0.5, 0.5)
      .setDepth(20);

    // Move counter
    this.moveText = this.add
      .text(cam.width / 2, 80, `Moves: ${this.moveCount}`, {
        fontSize: '18px',
        color: '#FFD700',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(20);

    // Instructions
    const isMobile = typeof window !== 'undefined' && 'ontouchstart' in window;
    const hint = isMobile
      ? 'Swipe a car to move it'
      : 'Click & drag a car to move it';

    this.add
      .text(
        cam.width / 2,
        this._gridOffsetY + GRID_SIZE * CELL_SIZE + 40,
        hint,
        {
          fontSize: '14px',
          color: '#aaaaaa',
          stroke: '#000000',
          strokeThickness: 2,
        },
      )
      .setOrigin(0.5, 0.5)
      .setDepth(20);

    // Reset button
    const resetBtn = this.add
      .text(40, 40, '↺', {
        fontSize: '32px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(20)
      .setInteractive({ useHandCursor: true });

    resetBtn.on('pointerdown', () => this.restartLevel());
    resetBtn.on('pointerover', () => resetBtn.setScale(1.2));
    resetBtn.on('pointerout', () => resetBtn.setScale(1));
  }

  private setupInput(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isAnimating) return;
      this._dragStartX = pointer.x;
      this._dragStartY = pointer.y;
      this._isDragging = true;

      const car = this.getCarAtPointer(pointer.x, pointer.y);
      if (car) {
        this.selectedCar = car;
        this.highlightCar(car, true);
      } else {
        if (this.selectedCar) {
          this.highlightCar(this.selectedCar, false);
        }
        this.selectedCar = null;
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.isAnimating || !this._isDragging) return;
      this._isDragging = false;

      if (!this.selectedCar) return;

      const dx = pointer.x - this._dragStartX;
      const dy = pointer.y - this._dragStartY;
      const swipeThreshold = 20;

      if (Math.abs(dx) < swipeThreshold && Math.abs(dy) < swipeThreshold) {
        return;
      }

      this.tryMoveCar(this.selectedCar, dx, dy);
    });
  }

  private getCarAtPointer(worldX: number, worldY: number): CarEntity | null {
    const gridX = Math.floor((worldX - this._gridOffsetX) / CELL_SIZE);
    const gridY = Math.floor((worldY - this._gridOffsetY) / CELL_SIZE);

    if (gridX < 0 || gridX >= GRID_SIZE || gridY < 0 || gridY >= GRID_SIZE) {
      return null;
    }

    for (const car of this.cars) {
      const cells = car.occupiedCells;
      for (const cell of cells) {
        if (cell.x === gridX && cell.y === gridY) {
          return car;
        }
      }
    }
    return null;
  }

  private highlightCar(car: CarEntity, selected: boolean): void {
    // Visual feedback: scale bounce
    if (selected) {
      this.tweens.add({
        targets: car,
        scaleX: 1.05,
        scaleY: 1.05,
        duration: 100,
        ease: 'Back.easeOut',
      });
    } else {
      this.tweens.add({
        targets: car,
        scaleX: 1,
        scaleY: 1,
        duration: 100,
      });
    }
  }

  private tryMoveCar(car: CarEntity, dx: number, dy: number): Promise<void> {
    const isHorizontal = car.orientation === 'horizontal';

    let direction: number;
    if (isHorizontal) {
      direction = dx > 0 ? 1 : -1;
    } else {
      direction = dy > 0 ? 1 : -1;
    }

    const maxSteps = this.getMaxMoveSteps(car, direction);
    if (maxSteps <= 0) {
      this.highlightCar(car, false);
      this.selectedCar = null;
      return Promise.resolve();
    }

    // For horizontal cars, check if player car can exit
    if (car.isPlayer && isHorizontal && direction > 0) {
      const exitCheck = this.canPlayerExit(car, maxSteps);
      if (exitCheck.canExit) {
        return this.animatePlayerExit(car, exitCheck.stepsToExit);
      }
    }

    // Move by the number of steps the swipe distance suggests
    const swipeDistance = isHorizontal ? Math.abs(dx) : Math.abs(dy);
    const steps = Math.min(
      maxSteps,
      Math.max(1, Math.ceil(swipeDistance / CELL_SIZE)),
    );

    return this.moveCar(car, direction, steps);
  }

  private getMaxMoveSteps(car: CarEntity, direction: number): number {
    const isHorizontal = car.orientation === 'horizontal';
    let steps = 0;

    for (let i = 1; i <= GRID_SIZE; i++) {
      let blocked = false;

      for (let s = 0; s < car.carLength; s++) {
        let checkX: number;
        let checkY: number;
        if (isHorizontal) {
          checkX =
            car.gridX + (direction > 0 ? car.carLength - 1 - s + i : s - i);
          checkY = car.gridY;
        } else {
          checkX = car.gridX;
          checkY =
            car.gridY + (direction > 0 ? car.carLength - 1 - s + i : s - i);
        }

        // Out of bounds (allow player to exit right)
        if (
          checkX < 0 ||
          checkX >= GRID_SIZE ||
          checkY < 0 ||
          checkY >= GRID_SIZE
        ) {
          if (
            car.isPlayer &&
            checkX >= GRID_SIZE &&
            car.gridY === this.levelConfig.exitRow
          ) {
            continue;
          }
          blocked = true;
          break;
        }

        // Check other cars
        for (const other of this.cars) {
          if (other === car) continue;
          for (const cell of other.occupiedCells) {
            if (cell.x === checkX && cell.y === checkY) {
              blocked = true;
              break;
            }
          }
          if (blocked) break;
        }
        if (blocked) break;
      }

      if (blocked) break;
      steps = i;
    }

    return steps;
  }

  private canPlayerExit(
    car: CarEntity,
    maxSteps: number,
  ): { canExit: boolean; stepsToExit: number } {
    const cellsToExit = GRID_SIZE - (car.gridX + car.carLength);
    if (cellsToExit <= maxSteps) {
      return { canExit: true, stepsToExit: cellsToExit };
    }
    return { canExit: false, stepsToExit: 0 };
  }

  private async moveCar(
    car: CarEntity,
    direction: number,
    steps: number,
  ): Promise<void> {
    this.isAnimating = true;
    this.highlightCar(car, false);

    const isHorizontal = car.orientation === 'horizontal';

    for (let i = 0; i < steps; i++) {
      const newX = isHorizontal ? car.gridX + direction : car.gridX;
      const newY = isHorizontal ? car.gridY : car.gridY + direction;
      await car.animateToGridPosition(newX, newY, 120);
    }

    this.moveCount++;
    this.moveText.setText(`Moves: ${this.moveCount}`);
    this.events.emit('moveCountChanged', this.moveCount, -1);

    this.selectedCar = null;
    this.isAnimating = false;
  }

  private async animatePlayerExit(
    car: CarEntity,
    stepsToExit: number,
  ): Promise<void> {
    this.isAnimating = true;
    this.highlightCar(car, false);

    // Animate player car sliding out through exit
    for (let i = 0; i < stepsToExit + 1; i++) {
      const newX = car.gridX + 1;
      await car.animateToGridPosition(newX, car.gridY, 150);
    }

    // Slide completely off screen
    const cam = this.cameras.main;
    await new Promise<void>((resolve) => {
      this.tweens.add({
        targets: car,
        x: cam.width + 100,
        duration: 300,
        ease: 'Quad.easeIn',
        onComplete: () => resolve(),
      });
    });

    this.moveCount++;
    this.moveText.setText(`Moves: ${this.moveCount}`);

    // Level complete!
    this.onLevelComplete();
  }

  protected onLevelComplete(): void {
    this.scene.launch('VictoryUIScene', { gameSceneKey: this.scene.key });
    this.scene.pause();
  }

  private restartLevel(): void {
    this.scene.restart();
  }

  shutdown(): void {
    this.scene.stop('UIScene');
    for (const car of this.cars) {
      car.destroy();
    }
    this.cars = [];
  }
}
