import BaseEnemy from './BaseEnemy';
import type GameScene from '../scenes/GameScene';
import gameConfig from '../gameConfig.json';

type BossState = 'idle' | 'chase' | 'charge' | 'stunned';

export default class Boss extends BaseEnemy {
  // Named aiState to avoid clashing with Phaser.GameObjects.GameObject.state
  private aiState: BossState = 'idle';
  private stateTimer: number = 0;
  private chargeSpeed: number = gameConfig.enemies.bossSpeed.value * 1.8;
  private normalSpeed: number = gameConfig.enemies.bossSpeed.value;
  private hasDroppedPickup: boolean = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'boss_blob');
    this.health = gameConfig.enemies.bossHealth.value;
    this.damage = gameConfig.enemies.bossDamage.value;
    this.moveSpeed = this.normalSpeed;
    this.setDisplaySize(96, 96);
    this.body!.setSize(18, 18);
    this.body!.setOffset(3, 4);
  }

  public executeAI(delta: number): void {
    const player = this.gameScene.getPlayer();
    if (!player || player.isPlayerDead()) return;

    this.stateTimer -= delta;
    const distanceToPlayer = Math.abs(player.x - this.x);

    switch (this.aiState) {
      case 'idle':
        this.setVelocityX(0);
        if (distanceToPlayer < 360) {
          this.changeState('chase');
        }
        break;
      case 'chase':
        this.moveTowardsPlayer(player.x, this.normalSpeed);
        if (distanceToPlayer < 140 && this.stateTimer <= 0) {
          this.changeState('charge');
        }
        break;
      case 'charge':
        this.moveTowardsPlayer(player.x, this.chargeSpeed);
        if (
          this.stateTimer <= 0 ||
          this.body!.blocked.right ||
          this.body!.blocked.left
        ) {
          this.changeState('stunned');
        }
        break;
      case 'stunned':
        this.setVelocityX(0);
        this.setTint(0x88aaff);
        if (this.stateTimer <= 0) {
          this.clearTint();
          this.changeState('chase');
        }
        break;
    }

    this.updateFacing();
  }

  private changeState(newState: BossState): void {
    this.aiState = newState;
    this.clearTint();
    switch (newState) {
      case 'idle':
        this.stateTimer = 0;
        break;
      case 'chase':
        this.stateTimer = 2000;
        break;
      case 'charge':
        this.stateTimer = 900;
        this.setTint(0xff6666);
        break;
      case 'stunned':
        this.stateTimer = 1200;
        break;
    }
  }

  private moveTowardsPlayer(playerX: number, speed: number): void {
    const dir = playerX >= this.x ? 1 : -1;
    this.facingDirection = dir > 0 ? 'right' : 'left';
    this.setVelocityX(dir * speed);
  }

  public takeDamage(amount: number): void {
    // Extra vulnerability while stunned
    const mul = this.aiState === 'stunned' ? 1 : 1;
    super.takeDamage(amount * mul);
    if (!this.isEnemyDead() && this.aiState !== 'stunned') {
      this.changeState('stunned');
    }
  }

  protected die(): void {
    if (this.isDead) return;
    this.isDead = true;
    this.setVisible(false);
    this.body!.enable = false;
    this.gameScene.spawnEnemyDeath(this.x, this.y);
    if (!this.hasDroppedPickup) {
      this.hasDroppedPickup = true;
      this.gameScene.spawnVictoryStar(this.x, this.y - 60);
    }
  }
}
