import Phaser from 'phaser';
import BaseEnemy from './BaseEnemy';
import type GameScene from '../scenes/GameScene';
import gameConfig from '../gameConfig.json';
import * as utils from '../utils';

export default class Flyer extends BaseEnemy {
  private bobOffset: number = 0;
  private bobSpeed: number = 0.004;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    patrolDistance: number = 4,
  ) {
    super(scene, x, y, 'enemy_flyer');
    this.health = gameConfig.enemies.flyerHealth.value;
    this.damage = gameConfig.enemies.flyerDamage.value;
    this.moveSpeed = gameConfig.enemies.flyerSpeed.value;
    this.patrolDistance = patrolDistance * gameConfig.world.tileSize.value;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    utils.configureSideSprite(this, 44, 85, 18, 22);
  }

  public executeAI(delta: number): void {
    const dx = this.x - this.startX;
    if (Math.abs(dx) >= this.patrolDistance) {
      this.patrolDirection *= -1;
    }
    this.setVelocityX(this.moveSpeed * this.patrolDirection);
    this.facingDirection = this.patrolDirection > 0 ? 'right' : 'left';
    this.updateFacing();

    this.bobOffset += this.bobSpeed * delta;
    this.y = this.startY + Math.sin(this.bobOffset) * 12;
  }
}
