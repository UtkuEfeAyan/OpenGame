import Phaser from 'phaser';
import type GameScene from '../scenes/GameScene';

export default abstract class BaseEnemy extends Phaser.Physics.Arcade.Sprite {
  protected gameScene: GameScene;
  protected health: number = 20;
  protected damage: number = 10;
  protected moveSpeed: number = 80;
  protected patrolDistance: number = 0;
  protected startX: number = 0;
  protected startY: number = 0;
  protected patrolDirection: number = 1;
  protected isDead: boolean = false;
  protected facingDirection: 'left' | 'right' = 'left';
  protected flashTimer: number = 0;

  constructor(scene: GameScene, x: number, y: number, texture: string) {
    super(scene, x, y, texture);
    this.gameScene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.startX = x;
    this.startY = y;
    this.setDepth(5);
  }

  public abstract executeAI(delta: number): void;

  public takeDamage(amount: number): void {
    if (this.isDead) return;
    this.health -= amount;
    this.flashTimer = 120;
    this.setTint(0xffffff);
    this.gameScene.spawnEnemyHit(this.x, this.y);
    if (this.health <= 0) {
      this.die();
    }
  }

  public getDamage(): number {
    return this.damage;
  }

  public isEnemyDead(): boolean {
    return this.isDead;
  }

  protected die(): void {
    this.isDead = true;
    this.setVisible(false);
    this.body!.enable = false;
    this.gameScene.spawnEnemyDeath(this.x, this.y);
  }

  public update(time: number, delta: number): void {
    if (this.isDead) return;
    this.executeAI(delta);
    if (this.flashTimer > 0) {
      this.flashTimer -= delta;
      if (this.flashTimer <= 0) {
        this.clearTint();
      }
    }
  }

  protected updateFacing(): void {
    this.setFlipX(this.facingDirection === 'left');
  }

  protected patrol(delta: number): void {
    if (this.patrolDistance <= 0) return;
    const dx = this.x - this.startX;
    if (Math.abs(dx) >= this.patrolDistance) {
      this.patrolDirection *= -1;
    }
    this.setVelocityX(this.moveSpeed * this.patrolDirection);
    this.facingDirection = this.patrolDirection > 0 ? 'right' : 'left';
    this.updateFacing();
  }
}
