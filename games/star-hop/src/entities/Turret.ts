import BaseEnemy from './BaseEnemy';
import type GameScene from '../scenes/GameScene';
import gameConfig from '../gameConfig.json';

export default class Turret extends BaseEnemy {
  private fireRateMs: number = gameConfig.enemies.turretFireRateMs.value;
  private fireTimer: number = 0;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'enemy_blob');
    this.health = gameConfig.enemies.turretHealth.value;
    this.damage = gameConfig.enemies.turretDamage.value;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(36, 36);
    body.setOffset(14, 14);
    this.patrolDistance = 0;
    this.setTint(0xff9f1c);
  }

  public executeAI(delta: number): void {
    const player = this.gameScene.getPlayer();
    if (!player || player.isPlayerDead()) return;

    this.fireTimer -= delta;
    if (this.fireTimer <= 0) {
      this.fireTimer = this.fireRateMs;
      const dir = player.x >= this.x ? 1 : -1;
      this.facingDirection = dir > 0 ? 'right' : 'left';
      this.setFlipX(this.facingDirection === 'left');
      this.gameScene.spawnTurretProjectile(this.x, this.y + 20, dir);
    }
  }
}
