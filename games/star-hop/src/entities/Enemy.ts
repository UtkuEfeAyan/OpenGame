import Phaser from 'phaser';
import type GameScene from '../scenes/GameScene';
import gameConfig from '../gameConfig.json';

export type EnemyKind = 'crawler' | 'boss';

export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  private gameScene: GameScene;
  private kind: EnemyKind;
  private health: number;
  private maxHealth: number;
  private damage: number;
  private moveSpeed: number;
  private patrolDistance: number;
  private startX: number;
  private facingDirection: 'left' | 'right' = 'left';
  private patrolDirection: number = 1;
  private isDead: boolean = false;
  private flashTimer: number = 0;
  private hitFromTop: boolean = false;
  private hasDroppedPowerUp: boolean = false;

  constructor(
    scene: GameScene,
    x: number,
    y: number,
    kind: EnemyKind = 'crawler',
    patrolDistance: number = 4,
  ) {
    const texture = kind === 'boss' ? 'boss_blob' : 'enemy_blob';
    super(scene, x, y, texture);
    this.gameScene = scene;
    this.kind = kind;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.startX = x;
    this.patrolDistance = patrolDistance * gameConfig.world.tileSize.value;

    if (kind === 'boss') {
      this.maxHealth = gameConfig.enemies.bossHealth.value;
      this.health = this.maxHealth;
      this.damage = gameConfig.enemies.bossDamage.value;
      this.moveSpeed = gameConfig.enemies.bossSpeed.value;
      this.body!.setSize(80, 80);
      this.body!.setOffset(24, 40);
    } else {
      this.maxHealth = gameConfig.enemies.crawlerHealth.value;
      this.health = this.maxHealth;
      this.damage = gameConfig.enemies.crawlerDamage.value;
      this.moveSpeed = gameConfig.enemies.crawlerSpeed.value;
      this.body!.setSize(36, 28);
      this.body!.setOffset(14, 18);
    }

    this.setDepth(5);
  }

  public getKind(): EnemyKind {
    return this.kind;
  }

  public getDamage(): number {
    return this.damage;
  }

  public isEnemyDead(): boolean {
    return this.isDead;
  }

  public getHitFromTop(): boolean {
    return this.hitFromTop;
  }

  public clearHitFromTop(): void {
    this.hitFromTop = false;
  }

  public takeDamage(amount: number): void {
    if (this.isDead) return;
    this.health -= amount;
    this.flashTimer = 150;
    this.setTint(0xffffff);
    this.gameScene.spawnEnemyHit(this.x, this.y);

    if (this.health <= 0) {
      this.die();
    } else {
      // Slight knockback for boss
      if (this.kind === 'boss') {
        this.setVelocityX(
          this.facingDirection === 'left'
            ? this.moveSpeed * 0.5
            : -this.moveSpeed * 0.5,
        );
      }
    }
  }

  private die(): void {
    this.isDead = true;
    this.setVisible(false);
    this.body!.enable = false;
    this.gameScene.spawnEnemyDeath(this.x, this.y);
    if (this.kind === 'boss' && !this.hasDroppedPowerUp) {
      this.hasDroppedPowerUp = true;
      this.gameScene.spawnVictoryStar(this.x, this.y - 60);
    }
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

  private executeAI(delta: number): void {
    if (this.kind === 'boss') {
      this.executeBossAI();
      return;
    }

    const dx = this.x - this.startX;
    if (Math.abs(dx) >= this.patrolDistance) {
      this.patrolDirection *= -1;
    }
    if (this.body!.blocked.right) {
      this.patrolDirection = -1;
    } else if (this.body!.blocked.left) {
      this.patrolDirection = 1;
    }
    this.setVelocityX(this.moveSpeed * this.patrolDirection);
    this.facingDirection = this.patrolDirection > 0 ? 'right' : 'left';
    this.setFlipX(this.facingDirection === 'left');
  }

  private executeBossAI(): void {
    const player = this.gameScene.getPlayer();
    if (!player || player.isPlayerDead()) {
      this.setVelocityX(0);
      return;
    }

    const distance = player.x - this.x;
    const chaseRange = 400;
    if (Math.abs(distance) < chaseRange) {
      this.patrolDirection = distance > 0 ? 1 : -1;
      this.setVelocityX(this.moveSpeed * this.patrolDirection);
    } else {
      this.patrolAI();
    }
    this.facingDirection = this.patrolDirection > 0 ? 'right' : 'left';
    this.setFlipX(this.facingDirection === 'left');
  }

  private patrolAI(): void {
    const dx = this.x - this.startX;
    if (Math.abs(dx) >= this.patrolDistance) {
      this.patrolDirection *= -1;
    }
    if (this.body!.blocked.right) {
      this.patrolDirection = -1;
    } else if (this.body!.blocked.left) {
      this.patrolDirection = 1;
    }
    this.setVelocityX(this.moveSpeed * this.patrolDirection * 0.6);
  }
}
