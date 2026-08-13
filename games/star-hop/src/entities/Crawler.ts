import BaseEnemy from './BaseEnemy';
import type GameScene from '../scenes/GameScene';
import gameConfig from '../gameConfig.json';

export default class Crawler extends BaseEnemy {
  constructor(
    scene: GameScene,
    x: number,
    y: number,
    patrolDistance: number = 4,
  ) {
    super(scene, x, y, 'enemy_blob');
    this.health = gameConfig.enemies.crawlerHealth.value;
    this.damage = gameConfig.enemies.crawlerDamage.value;
    this.moveSpeed = gameConfig.enemies.crawlerSpeed.value;
    this.patrolDistance = patrolDistance * gameConfig.world.tileSize.value;
    this.setDisplaySize(40, 40);
    this.body!.setSize(16, 14);
    this.body!.setOffset(4, 8);
  }

  public executeAI(_delta: number): void {
    if (this.body!.blocked.right) {
      this.patrolDirection = -1;
    } else if (this.body!.blocked.left) {
      this.patrolDirection = 1;
    }
    const dx = this.x - this.startX;
    if (Math.abs(dx) >= this.patrolDistance) {
      this.patrolDirection *= -1;
    }
    this.setVelocityX(this.moveSpeed * this.patrolDirection);
    this.facingDirection = this.patrolDirection > 0 ? 'right' : 'left';
    this.updateFacing();
  }
}
