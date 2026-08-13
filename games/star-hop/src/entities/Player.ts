import Phaser from 'phaser';
import type GameScene from '../scenes/GameScene';
import gameConfig from '../gameConfig.json';
import * as utils from '../utils';

export type FacingDirection = 'left' | 'right';

export interface PlayerState {
  health: number;
  maxHealth: number;
  hasDoubleJump: boolean;
  currentRoom: number;
  saveRoom: number;
  saveX: number;
  saveY: number;
}

export default class Player extends Phaser.Physics.Arcade.Sprite {
  private gameScene: GameScene;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    up: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };
  private jumpKey!: Phaser.Input.Keyboard.Key;

  private maxHealth: number = gameConfig.player.maxHealth.value;
  private health: number = this.maxHealth;
  private moveSpeed: number = gameConfig.player.moveSpeed.value;
  private jumpVelocity: number = gameConfig.player.jumpVelocity.value;
  private doubleJumpVelocity: number =
    gameConfig.player.doubleJumpVelocity.value;
  private gravity: number = gameConfig.player.gravity.value;
  private drag: number = gameConfig.player.drag.value;
  private coyoteTimeMs: number = gameConfig.player.coyoteTimeMs.value;
  private jumpBufferMs: number = gameConfig.player.jumpBufferMs.value;
  private invulnerabilityMs: number = gameConfig.player.invulnerabilityMs.value;
  private knockbackX: number = gameConfig.player.knockbackX.value;
  private knockbackY: number = gameConfig.player.knockbackY.value;
  private bounceVelocity: number = gameConfig.player.bounceVelocity.value;

  private facingDirection: FacingDirection = 'right';
  private hasDoubleJump: boolean = gameConfig.abilities.doubleJump.value;
  private jumpsUsed: number = 0;
  private coyoteTimer: number = 0;
  private jumpBufferTimer: number = 0;
  private invulnerabilityTimer: number = 0;
  private isDead: boolean = false;

  // Mobile input state set by GameScene
  public mobileLeft: boolean = false;
  public mobileRight: boolean = false;
  public mobileJump: boolean = false;
  private mobileJumpPrev: boolean = false;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, 'player');
    this.gameScene = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    // Use world gravity only — setting body gravity on top of world gravity doubles fall speed
    body.setGravityY(0);
    this.setDragX(0);
    this.setCollideWorldBounds(false);
    // Kenney character tiles are 24×24; display larger for kid readability
    this.setDisplaySize(48, 48);
    body.setSize(14, 18);
    body.setOffset(5, 5);

    this.setupInput(scene);
    this.setDepth(10);
  }

  private setupInput(scene: Phaser.Scene): void {
    this.cursors = scene.input.keyboard!.createCursorKeys();
    this.wasd = scene.input.keyboard!.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    }) as any;
    this.jumpKey = scene.input.keyboard!.addKey(
      Phaser.Input.Keyboard.KeyCodes.SPACE,
    );
  }

  public getState(): PlayerState {
    return {
      health: this.health,
      maxHealth: this.maxHealth,
      hasDoubleJump: this.hasDoubleJump,
      currentRoom: this.gameScene.getCurrentRoomId(),
      saveRoom: this.gameScene.getSaveRoomId(),
      saveX: this.gameScene.getSaveX(),
      saveY: this.gameScene.getSaveY(),
    };
  }

  public applyState(state: Partial<PlayerState>): void {
    if (state.health !== undefined)
      this.health = Math.max(0, Math.min(this.maxHealth, state.health));
    if (state.hasDoubleJump !== undefined)
      this.hasDoubleJump = state.hasDoubleJump;
  }

  public getHealth(): number {
    return this.health;
  }

  public getMaxHealth(): number {
    return this.maxHealth;
  }

  public getHealthPercentage(): number {
    return this.health / this.maxHealth;
  }

  public getHasDoubleJump(): boolean {
    return this.hasDoubleJump;
  }

  public grantDoubleJump(): void {
    this.hasDoubleJump = true;
  }

  public takeDamage(amount: number, sourceX: number): void {
    if (this.isDead || this.invulnerabilityTimer > 0) return;

    this.health -= amount;
    this.invulnerabilityTimer = this.invulnerabilityMs;
    this.setTint(0xff6b6b);

    const knockbackDir = this.x < sourceX ? -1 : 1;
    this.setVelocityX(knockbackDir * this.knockbackX);
    this.setVelocityY(-this.knockbackY);

    this.scene.time.delayedCall(150, () => {
      this.clearTint();
    });

    if (this.health <= 0) {
      this.die();
    }
  }

  public heal(amount: number): void {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  public fullyHeal(): void {
    this.health = this.maxHealth;
  }

  private die(): void {
    if (this.isDead) return;
    this.isDead = true;
    this.setVelocity(0);
    this.gameScene.handlePlayerDeath();
  }

  public isPlayerDead(): boolean {
    return this.isDead;
  }

  public resetState(x: number, y: number): void {
    this.isDead = false;
    this.setPosition(x, y);
    this.setVelocity(0);
    this.fullyHeal();
    this.invulnerabilityTimer = gameConfig.world.spawnImmunityMs.value;
    this.jumpsUsed = 0;
    this.clearTint();
    this.alpha = 1;
  }

  public bounce(): void {
    this.setVelocityY(-this.bounceVelocity);
  }

  update(_time: number, delta: number): void {
    if (this.isDead) return;

    const dt = Math.min(delta, 33);
    const onGround = utils.isOnGround(this);

    if (onGround) {
      this.jumpsUsed = 0;
      this.coyoteTimer = this.coyoteTimeMs;
    } else {
      this.coyoteTimer -= dt;
    }

    if (this.invulnerabilityTimer > 0) {
      this.invulnerabilityTimer -= dt;
      this.alpha = Math.floor(this.scene.time.now / 80) % 2 === 0 ? 0.5 : 1;
    } else {
      this.alpha = 1;
    }

    this.handleMovement(dt);
    this.handleJump(onGround, dt);
    this.updateAnimation();

    // Reset mobile jump edge trigger
    this.mobileJumpPrev = this.mobileJump;
  }

  private handleMovement(dt: number): void {
    const left =
      this.cursors.left.isDown || this.wasd.left.isDown || this.mobileLeft;
    const right =
      this.cursors.right.isDown || this.wasd.right.isDown || this.mobileRight;

    if (left && !right) {
      this.facingDirection = 'left';
      this.setVelocityX(-this.moveSpeed);
    } else if (right && !left) {
      this.facingDirection = 'right';
      this.setVelocityX(this.moveSpeed);
    } else {
      const currentVx = this.body!.velocity.x;
      const newVx = currentVx * Math.pow(1 - this.drag, dt / 16);
      this.setVelocityX(newVx);
    }

    this.setFlipX(this.facingDirection === 'left');
  }

  private handleJump(onGround: boolean, dt: number): void {
    const jumpPressed =
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.wasd.up) ||
      Phaser.Input.Keyboard.JustDown(this.jumpKey) ||
      (this.mobileJump && !this.mobileJumpPrev);

    if (jumpPressed) {
      this.jumpBufferTimer = this.jumpBufferMs;
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
      const canJump = onGround || this.coyoteTimer > 0;
      const canDoubleJump = this.hasDoubleJump && this.jumpsUsed === 1;

      if (canJump) {
        this.setVelocityY(-this.jumpVelocity);
        this.jumpsUsed = 1;
        this.jumpBufferTimer = 0;
        this.coyoteTimer = 0;
        this.gameScene.playJumpSound();
        this.gameScene.spawnDust(this.x, this.y + 20);
      } else if (canDoubleJump) {
        this.setVelocityY(-this.doubleJumpVelocity);
        this.jumpsUsed = 2;
        this.jumpBufferTimer = 0;
        this.gameScene.playJumpSound();
        this.gameScene.spawnDust(this.x, this.y + 20);
      }
    }
  }

  private updateAnimation(): void {
    const vx = this.body!.velocity.x;
    const onGround = utils.isOnGround(this);

    if (!onGround) {
      if (this.anims.isPlaying) this.anims.stop();
      this.setTexture('player_jump');
    } else if (Math.abs(vx) > 10) {
      if (
        !this.anims.isPlaying ||
        this.anims.currentAnim?.key !== 'player_walk'
      ) {
        this.play('player_walk', true);
      }
    } else {
      if (this.anims.isPlaying) this.anims.stop();
      this.setTexture('player');
    }
  }

  public getFacingDirection(): FacingDirection {
    return this.facingDirection;
  }
}
