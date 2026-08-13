import Phaser from 'phaser';
import Player from '../entities/Player';
import BaseEnemy from '../entities/BaseEnemy';
import Crawler from '../entities/Crawler';
import Flyer from '../entities/Flyer';
import Turret from '../entities/Turret';
import Boss from '../entities/Boss';
import { ROOMS, type RoomData, type RoomTransition } from '../levels/roomData';
import gameConfig from '../gameConfig.json';
import * as utils from '../utils';

const SAVE_KEY = 'kidvania_save';

const ROOM_BACKGROUNDS = [
  'bg_cavern',
  'bg_fungal',
  'bg_crystal',
  'bg_boss',
] as const;

interface SaveData {
  roomId: number;
  x: number;
  y: number;
  hasDoubleJump: boolean;
  stars: number;
  collectedStarKeys: string[];
}

export default class GameScene extends Phaser.Scene {
  private currentRoomId: number = 0;
  private player!: Player;
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private enemies!: Phaser.GameObjects.Group;
  private pickups!: Phaser.Physics.Arcade.Group;
  private stars!: Phaser.Physics.Arcade.Group;
  private savePoints!: Phaser.Physics.Arcade.StaticGroup;
  private decorations!: Phaser.GameObjects.Group;
  private projectiles!: Phaser.Physics.Arcade.Group;
  private background!: Phaser.GameObjects.TileSprite;
  private mapRevealed: boolean[] = [false, false, false, false];
  private saveData: SaveData;
  private transitionLock: boolean = false;
  private starsCollected: number = 0;
  private totalStars: number = 0;
  private collectedStarKeys: Set<string> = new Set();
  private bossDefeated: boolean = false;
  private victoryStarSpawned: boolean = false;
  private bgm?: Phaser.Sound.BaseSound;
  private jumpSound?: Phaser.Sound.BaseSound;
  private collectSound?: Phaser.Sound.BaseSound;

  private mobileControls!: Phaser.GameObjects.Container;
  private leftBtn!: Phaser.GameObjects.Arc;
  private rightBtn!: Phaser.GameObjects.Arc;
  private jumpBtn!: Phaser.GameObjects.Arc;
  private isTouch: boolean = false;

  private uiHearts: Phaser.GameObjects.Image[] = [];
  private uiStarText!: Phaser.GameObjects.Text;
  private uiAbilityIcon!: Phaser.GameObjects.Image;
  private uiMapGraphics!: Phaser.GameObjects.Graphics;

  constructor() {
    super({ key: 'GameScene' });
    this.saveData = this.createDefaultSave();
    this.totalStars =
      ROOMS.reduce((sum, room) => sum + room.stars.length, 0) + 1;
  }

  private createDefaultSave(): SaveData {
    return {
      roomId: 0,
      x: this.tileToWorld(ROOMS[0].playerStart.x),
      y: this.tileToWorld(ROOMS[0].playerStart.y),
      hasDoubleJump: false,
      stars: 0,
      collectedStarKeys: [],
    };
  }

  init(data: { continueGame?: boolean }): void {
    this.bossDefeated = false;
    this.victoryStarSpawned = false;
    this.totalStars =
      ROOMS.reduce((sum, room) => sum + room.stars.length, 0) + 1;

    if (data?.continueGame) {
      const loaded = this.loadSaveData();
      if (loaded) {
        this.saveData = loaded;
        this.starsCollected = loaded.stars;
        this.collectedStarKeys = new Set(loaded.collectedStarKeys);
        this.mapRevealed = ROOMS.map((_, i) => i <= loaded.roomId);
        return;
      }
    }

    this.clearSaveData();
    this.starsCollected = 0;
    this.collectedStarKeys = new Set();
    this.saveData = this.createDefaultSave();
    this.mapRevealed = [false, false, false, false];
  }

  private tileToWorld(tile: number): number {
    return (
      tile * gameConfig.world.tileSize.value +
      gameConfig.world.tileSize.value / 2
    );
  }

  private worldToTile(world: number): number {
    return Math.floor(world / gameConfig.world.tileSize.value);
  }

  private clearSaveData(): void {
    localStorage.removeItem(SAVE_KEY);
  }

  private persistSaveData(): void {
    localStorage.setItem(SAVE_KEY, JSON.stringify(this.saveData));
  }

  private loadSaveData(): SaveData | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw) as Partial<SaveData>;
      if (typeof data.roomId !== 'number' || typeof data.x !== 'number') {
        return null;
      }
      return {
        roomId: data.roomId,
        x: data.x,
        y: data.y ?? this.tileToWorld(ROOMS[0].playerStart.y),
        hasDoubleJump: !!data.hasDoubleJump,
        stars: data.stars ?? 0,
        collectedStarKeys: Array.isArray(data.collectedStarKeys)
          ? data.collectedStarKeys
          : [],
      };
    } catch {
      return null;
    }
  }

  create(): void {
    this.physics.world.setBounds(0, 0, 10000, 10000);
    this.physics.world.gravity.y = gameConfig.player.gravity.value;
    this.isTouch = typeof window !== 'undefined' && 'ontouchstart' in window;

    this.background = this.add.tileSprite(0, 0, 2048, 2048, 'bg_cavern');
    this.background.setScrollFactor(0.1);
    this.background.setDepth(-10);

    this.solids = this.physics.add.staticGroup();
    this.platforms = this.physics.add.staticGroup();
    this.enemies = this.add.group();
    this.pickups = this.physics.add.group({ allowGravity: false });
    this.stars = this.physics.add.group({ allowGravity: false });
    this.savePoints = this.physics.add.staticGroup();
    this.decorations = this.add.group();
    this.projectiles = this.physics.add.group({ allowGravity: false });

    this.player = new Player(this, this.saveData.x, this.saveData.y);
    this.player.applyState({ hasDoubleJump: this.saveData.hasDoubleJump });

    this.loadRoom(this.saveData.roomId);

    this.cameras.main.startFollow(
      this.player,
      true,
      gameConfig.camera.lerp.value,
      gameConfig.camera.lerp.value,
    );
    this.cameras.main.setZoom(gameConfig.camera.zoom.value);

    this.setupCollisions();
    this.setupAudio();
    this.setupUI();
    this.setupMobileControls();

    this.events.on('shutdown', this.cleanup, this);
  }

  private setupAudio(): void {
    this.bgm = utils.safeAddSound(this, 'bgm', { loop: true, volume: 0.5 });
    this.jumpSound = utils.safeAddSound(this, 'sfx_jump', { volume: 0.6 });
    this.collectSound = utils.safeAddSound(this, 'sfx_collect', {
      volume: 0.7,
    });
    this.bgm?.play();
  }

  public playJumpSound(): void {
    if (this.jumpSound && !this.jumpSound.isPlaying) {
      this.jumpSound.play();
    }
  }

  private playCollectSound(): void {
    this.collectSound?.play();
  }

  private playPowerUpSound(): void {
    this.collectSound?.play();
  }

  update(_time: number, delta: number): void {
    this.player.update(_time, delta);

    this.enemies.children.iterate((child) => {
      const enemy = child as BaseEnemy;
      if (enemy && enemy.active) {
        enemy.update(_time, delta);
      }
      return true;
    });

    this.updateBackground();
    this.checkRoomTransitions();
    this.checkDeathZone();
    this.updateUI();
  }

  private starKey(roomId: number, x: number, y: number): string {
    return `${roomId}:${x}:${y}`;
  }

  private loadRoom(roomId: number): void {
    this.currentRoomId = roomId;
    const room = ROOMS[roomId];

    this.solids.clear(true, true);
    this.platforms.clear(true, true);
    this.enemies.clear(true, true);
    this.pickups.clear(true, true);
    this.stars.clear(true, true);
    this.savePoints.clear(true, true);
    this.decorations.clear(true, true);
    this.projectiles.clear(true, true);

    this.physics.world.setBounds(
      0,
      0,
      room.widthTiles * gameConfig.world.tileSize.value,
      room.heightTiles * gameConfig.world.tileSize.value,
    );

    this.applyRoomBackground(roomId);
    this.buildRoomTiles(room);
    this.spawnEnemies(room);
    this.spawnStars(room);
    this.spawnPowerUps(room);
    this.spawnSavePoints(room);
    this.drawDecorations(room);

    this.cameras.main.setBounds(
      0,
      0,
      room.widthTiles * gameConfig.world.tileSize.value,
      room.heightTiles * gameConfig.world.tileSize.value,
    );

    this.revealCurrentRoom();
    this.transitionLock = true;
    this.time.delayedCall(gameConfig.world.spawnImmunityMs.value, () => {
      this.transitionLock = false;
    });
  }

  private buildRoomTiles(room: RoomData): void {
    const tileSize = gameConfig.world.tileSize.value;
    for (let y = 0; y < room.heightTiles; y++) {
      for (let x = 0; x < room.widthTiles; x++) {
        const tile = room.grid[y][x];
        if (tile === 0) continue;
        const worldX = x * tileSize + tileSize / 2;
        const worldY = y * tileSize + tileSize / 2;

        if (tile === 1) {
          const isWall =
            y === 0 ||
            y === room.heightTiles - 1 ||
            x === 0 ||
            x === room.widthTiles - 1;
          const key = isWall ? 'tile_wall' : 'tile_ground';
          const sprite = this.add.image(worldX, worldY, key);
          sprite.setDisplaySize(tileSize, tileSize);
          this.solids.add(sprite);
          const body = sprite.body as
            Phaser.Physics.Arcade.StaticBody | undefined;
          body?.setSize(tileSize, tileSize);
          body?.updateFromGameObject();
        } else if (tile === 2) {
          const sprite = this.add.image(worldX, worldY, 'tile_platform');
          sprite.setDisplaySize(tileSize, tileSize);
          this.platforms.add(sprite);
          const body = sprite.body as
            Phaser.Physics.Arcade.StaticBody | undefined;
          // Thin top surface for one-way platforms
          body?.setSize(tileSize, Math.max(8, Math.floor(tileSize / 4)));
          body?.updateFromGameObject();
        }
      }
    }
  }

  private applyRoomBackground(roomId: number): void {
    const key = ROOM_BACKGROUNDS[roomId] ?? 'bg_cavern';
    if (this.textures.exists(key)) {
      this.background.setTexture(key);
    }
  }

  private spawnEnemies(room: RoomData): void {
    const tileSize = gameConfig.world.tileSize.value;
    for (const spawn of room.enemies) {
      const x = spawn.x * tileSize + tileSize / 2;
      const y = spawn.y * tileSize + tileSize / 2;
      let enemy: BaseEnemy;
      switch (spawn.type) {
        case 'flyer':
          enemy = new Flyer(this, x, y, spawn.patrolDistance ?? 4);
          break;
        case 'turret':
          enemy = new Turret(this, x, y);
          break;
        case 'boss':
          enemy = new Boss(this, x, y);
          break;
        default:
          enemy = new Crawler(this, x, y, spawn.patrolDistance ?? 4);
          break;
      }
      this.enemies.add(enemy);
    }
  }

  private spawnStars(room: RoomData): void {
    const tileSize = gameConfig.world.tileSize.value;
    for (const star of room.stars) {
      const key = this.starKey(room.id, star.x, star.y);
      if (this.collectedStarKeys.has(key)) continue;
      const x = star.x * tileSize + tileSize / 2;
      const y = star.y * tileSize + tileSize / 2;
      const sprite = this.physics.add.sprite(x, y, 'star');
      sprite.setDisplaySize(32, 32);
      sprite.body!.setAllowGravity(false);
      sprite.body!.setSize(24, 24);
      sprite.setData('starKey', key);
      sprite.play('star_spin');
      this.stars.add(sprite);
    }
  }

  private spawnPowerUps(room: RoomData): void {
    if (this.saveData.hasDoubleJump) return;
    const tileSize = gameConfig.world.tileSize.value;
    for (const powerUp of room.powerUps) {
      const x = powerUp.x * tileSize + tileSize / 2;
      const y = powerUp.y * tileSize + tileSize / 2;
      const sprite = this.physics.add.sprite(x, y, 'double_jump_heart');
      sprite.setDisplaySize(40, 40);
      sprite.body!.setAllowGravity(false);
      sprite.body!.setSize(32, 32);
      this.pickups.add(sprite);
    }
  }

  private spawnSavePoints(room: RoomData): void {
    const tileSize = gameConfig.world.tileSize.value;
    for (const point of room.savePoints) {
      const x = point.x * tileSize + tileSize / 2;
      const y = point.y * tileSize + tileSize / 2;
      const sprite = this.add.image(x, y, 'save_flower');
      sprite.setDisplaySize(40, 52);
      this.savePoints.add(sprite);
    }
  }

  private drawDecorations(room: RoomData): void {
    const tileSize = gameConfig.world.tileSize.value;
    const roomCenterX = (room.widthTiles * tileSize) / 2;
    const roomCenterY = (room.heightTiles * tileSize) / 2;

    // Add a hint arrow in room 2 pointing to the high ledge
    if (room.id === 2) {
      const arrow = this.add.image(
        roomCenterX + 60,
        roomCenterY - 40,
        'arrow_up',
      );
      arrow.setDisplaySize(32, 32);
      arrow.setDepth(0);
      this.decorations.add(arrow);
      this.tweens.add({
        targets: arrow,
        y: arrow.y - 10,
        duration: 800,
        yoyo: true,
        repeat: -1,
      });
    }
  }

  private setupCollisions(): void {
    utils.addCollider(this, this.player, this.solids);
    utils.addCollider(this, this.enemies, this.solids);

    this.physics.add.collider(
      this.player,
      this.platforms,
      undefined,
      (_player, platform) => {
        const pBody = this.player.body as Phaser.Physics.Arcade.Body;
        const platBody = (platform as Phaser.GameObjects.Image)
          .body as Phaser.Physics.Arcade.StaticBody;
        return pBody.velocity.y >= 0 && pBody.bottom <= platBody.top + 6;
      },
      this,
    );

    this.physics.add.collider(
      this.enemies,
      this.platforms,
      undefined,
      (enemyObj, platform) => {
        const enemy = enemyObj as BaseEnemy;
        const eBody = enemy.body as Phaser.Physics.Arcade.Body;
        const platBody = (platform as Phaser.GameObjects.Image)
          .body as Phaser.Physics.Arcade.StaticBody;
        return eBody.velocity.y >= 0 && eBody.bottom <= platBody.top + 6;
      },
      this,
    );

    utils.addOverlap(this, this.player, this.stars, (_player, star) => {
      this.collectStar(star as Phaser.Physics.Arcade.Sprite);
    });

    utils.addOverlap(this, this.player, this.pickups, (_player, pickup) => {
      this.collectPowerUp(pickup as Phaser.Physics.Arcade.Sprite);
    });

    utils.addOverlap(this, this.player, this.savePoints, (_player, point) => {
      this.activateSavePoint(point as Phaser.GameObjects.Image);
    });

    // Enemy stomp / damage
    this.physics.add.overlap(
      this.player,
      this.enemies,
      (_player, enemyObj) => {
        const enemy = enemyObj as BaseEnemy;
        if (enemy.isEnemyDead()) return;
        this.handleEnemyContact(enemy);
      },
      undefined,
      this,
    );

    // Turret projectiles
    this.physics.add.overlap(
      this.player,
      this.projectiles,
      (_player, projectileObj) => {
        const projectile = projectileObj as Phaser.Physics.Arcade.Image;
        if (!projectile.active) return;
        projectile.destroy();
        this.player.takeDamage(
          gameConfig.enemies.turretDamage.value,
          projectile.x,
        );
      },
      undefined,
      this,
    );
  }

  private handleEnemyContact(enemy: BaseEnemy): void {
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    const eBody = enemy.body as Phaser.Physics.Arcade.Body;

    // Stomp if player is falling and bottom is above enemy center
    if (pBody.velocity.y > 0 && pBody.bottom <= eBody.center.y + 8) {
      enemy.takeDamage(1);
      this.player.bounce();
      this.spawnDust(this.player.x, this.player.y + 24);
      if (enemy.isEnemyDead()) {
        this.playPowerUpSound();
      }
      return;
    }

    // Otherwise take damage
    this.player.takeDamage(enemy.getDamage(), enemy.x);
  }

  private collectStar(star: Phaser.Physics.Arcade.Sprite): void {
    const isVictory = !!star.getData('victory');
    const key = star.getData('starKey') as string | undefined;
    if (key) {
      this.collectedStarKeys.add(key);
    }

    this.starsCollected++;
    this.playCollectSound();
    this.spawnSparkles(star.x, star.y);
    star.destroy();
    this.showMessage('⭐');

    if (isVictory) {
      this.winGame();
    }
  }

  private collectPowerUp(pickup: Phaser.Physics.Arcade.Sprite): void {
    this.player.grantDoubleJump();
    this.saveData.hasDoubleJump = true;
    this.playPowerUpSound();
    this.spawnSparkles(pickup.x, pickup.y);
    pickup.destroy();
    this.showMessage('✨ JUMP×2');
    this.uiAbilityIcon?.setVisible(true);
    this.persistSaveData();
  }

  private activateSavePoint(point: Phaser.GameObjects.Image): void {
    point.setTexture('save_flower_active');
    const tileSize = gameConfig.world.tileSize.value;
    this.saveData.roomId = this.currentRoomId;
    this.saveData.x =
      Math.floor(this.player.x / tileSize) * tileSize + tileSize / 2;
    this.saveData.y =
      Math.floor(this.player.y / tileSize) * tileSize + tileSize / 2;
    this.saveData.hasDoubleJump = this.player.getHasDoubleJump();
    this.saveData.stars = this.starsCollected;
    this.saveData.collectedStarKeys = Array.from(this.collectedStarKeys);
    this.persistSaveData();
  }

  private checkRoomTransitions(): void {
    if (this.transitionLock) return;
    const room = ROOMS[this.currentRoomId];
    const px = this.worldToTile(this.player.x);
    const py = this.worldToTile(this.player.y);

    for (const transition of room.transitions) {
      if (px === transition.triggerX && py === transition.triggerY) {
        this.transitionToRoom(transition);
        return;
      }
    }
  }

  private transitionToRoom(transition: RoomTransition): void {
    this.transitionLock = true;
    const tileSize = gameConfig.world.tileSize.value;
    const targetX = transition.spawnX * tileSize + tileSize / 2;
    const targetY = transition.spawnY * tileSize + tileSize / 2;

    this.cameras.main.fadeOut(200, 0, 0, 0);
    this.cameras.main.once(
      Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
      () => {
        this.player.setPosition(targetX, targetY);
        this.player.setVelocity(0);
        this.loadRoom(transition.toRoom);
        this.cameras.main.fadeIn(200, 0, 0, 0);
        // Keep transitionLock true — loadRoom schedules unlock after spawnImmunityMs
      },
    );
  }

  private checkDeathZone(): void {
    const room = ROOMS[this.currentRoomId];
    const tileSize = gameConfig.world.tileSize.value;
    if (
      this.player.y >
      room.heightTiles * tileSize + gameConfig.world.deathZoneOffset.value
    ) {
      this.handlePlayerDeath();
    }
  }

  public handlePlayerDeath(): void {
    this.cameras.main.shake(200, 0.01);
    this.time.delayedCall(500, () => {
      this.player.resetState(this.saveData.x, this.saveData.y);
      this.player.applyState({ hasDoubleJump: this.saveData.hasDoubleJump });
      this.starsCollected = this.saveData.stars;
      this.collectedStarKeys = new Set(this.saveData.collectedStarKeys);
      this.loadRoom(this.saveData.roomId);
    });
  }

  public spawnVictoryStar(x: number, y: number): void {
    if (this.victoryStarSpawned) return;
    this.victoryStarSpawned = true;
    this.bossDefeated = true;
    const sprite = this.physics.add.sprite(x, y, 'star');
    sprite.setDisplaySize(48, 48);
    sprite.body!.setSize(36, 36);
    sprite.setData('victory', true);
    this.stars.add(sprite);
  }

  private winGame(): void {
    this.bgm?.stop();
    this.scene.launch('WinScene', {
      starsCollected: this.starsCollected,
      totalStars: this.totalStars,
    });
    this.scene.pause();
  }

  public spawnDust(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const p = this.add.image(x, y, 'particle');
      p.setDisplaySize(4, 4);
      this.tweens.add({
        targets: p,
        x: x + (Math.random() - 0.5) * 40,
        y: y + Math.random() * 20,
        alpha: 0,
        duration: 400,
        onComplete: () => p.destroy(),
      });
    }
  }

  public spawnSparkles(x: number, y: number): void {
    for (let i = 0; i < 12; i++) {
      const p = this.add.image(x, y, 'star');
      p.setDisplaySize(8, 8);
      p.setTint(0xffd166);
      this.tweens.add({
        targets: p,
        x: x + (Math.random() - 0.5) * 80,
        y: y + (Math.random() - 0.5) * 80,
        alpha: 0,
        scale: 0,
        duration: 600,
        onComplete: () => p.destroy(),
      });
    }
  }

  public spawnEnemyHit(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const p = this.add.image(x, y, 'particle');
      p.setDisplaySize(5, 5);
      p.setTint(0xffd166);
      this.tweens.add({
        targets: p,
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 40,
        alpha: 0,
        duration: 400,
        onComplete: () => p.destroy(),
      });
    }
  }

  public spawnEnemyDeath(x: number, y: number): void {
    for (let i = 0; i < 10; i++) {
      const p = this.add.image(x, y, 'particle');
      p.setDisplaySize(4 + Math.random() * 4, 4 + Math.random() * 4);
      p.setTint(0x9b5de5);
      this.tweens.add({
        targets: p,
        x: x + (Math.random() - 0.5) * 60,
        y: y + (Math.random() - 0.5) * 60,
        alpha: 0,
        duration: 500,
        onComplete: () => p.destroy(),
      });
    }
  }

  public spawnBossPickup(x: number, y: number): void {
    const pickup = this.physics.add.sprite(x, y, 'star');
    pickup.setDisplaySize(40, 40);
    pickup.body!.setAllowGravity(false);
    pickup.body!.setSize(28, 28);
    this.tweens.add({
      targets: pickup,
      y: y - 24,
      alpha: 0.9,
      duration: 500,
      yoyo: true,
      repeat: -1,
    });
    this.time.delayedCall(5000, () => pickup.destroy());
  }

  public spawnTurretProjectile(x: number, y: number, direction: -1 | 1): void {
    const projectile = this.physics.add.image(x, y, 'particle');
    projectile.setDisplaySize(12, 12);
    projectile.body!.setAllowGravity(false);
    projectile.body!.setSize(12, 12);
    projectile.setVelocityX(direction * 320);
    projectile.setDepth(6);
    this.projectiles.add(projectile);
    this.tweens.add({
      targets: projectile,
      alpha: 0,
      duration: 1800,
      onComplete: () => {
        if (projectile.active) {
          projectile.destroy();
        }
      },
    });
  }

  private showMessage(text: string): void {
    const centerX = this.cameras.main.centerX;
    const centerY = this.cameras.main.centerY - 80;
    const label = this.add.text(centerX, centerY, text, {
      fontFamily: 'monospace',
      fontSize: '24px',
      color: '#ffd166',
      stroke: '#000000',
      strokeThickness: 5,
    });
    label.setScrollFactor(0);
    label.setOrigin(0.5);
    label.setDepth(200);
    this.tweens.add({
      targets: label,
      y: centerY - 40,
      alpha: 0,
      duration: 1800,
      onComplete: () => label.destroy(),
    });
  }

  private updateBackground(): void {
    this.background.setTilePosition(
      this.cameras.main.scrollX * 0.1,
      this.cameras.main.scrollY * 0.1,
    );
  }

  private revealCurrentRoom(): void {
    this.mapRevealed[this.currentRoomId] = true;
  }

  // UI ==========================================================

  private setupUI(): void {
    const cam = this.cameras.main;
    const depth = 100;

    // Hearts
    this.uiHearts = [];
    for (let i = 0; i < this.player.getMaxHealth(); i++) {
      const heart = this.add.image(20 + i * 34, 20, 'heart_icon');
      heart.setDisplaySize(
        gameConfig.ui.heartSize.value,
        gameConfig.ui.heartSize.value,
      );
      heart.setScrollFactor(0);
      heart.setDepth(depth);
      this.uiHearts.push(heart);
    }

    // Star counter
    this.uiStarText = this.add.text(20, 52, '⭐ 0', {
      fontFamily: 'monospace',
      fontSize: '24px',
      color: '#ffd166',
      stroke: '#000000',
      strokeThickness: 4,
    });
    this.uiStarText.setScrollFactor(0);
    this.uiStarText.setDepth(depth);

    // Double-jump ability icon (shown after unlock)
    this.uiAbilityIcon = this.add.image(20, 92, 'double_jump_heart');
    this.uiAbilityIcon.setDisplaySize(28, 28);
    this.uiAbilityIcon.setScrollFactor(0);
    this.uiAbilityIcon.setDepth(depth);
    this.uiAbilityIcon.setVisible(this.player.getHasDoubleJump());

    // Mini map
    this.uiMapGraphics = this.add.graphics();
    this.uiMapGraphics.setScrollFactor(0);
    this.uiMapGraphics.setDepth(depth);
  }

  private updateUI(): void {
    // Hearts
    const health = this.player.getHealth();
    for (let i = 0; i < this.uiHearts.length; i++) {
      this.uiHearts[i].setAlpha(i < health ? 1 : 0.3);
    }

    // Stars
    this.uiStarText.setText(`⭐ ${this.starsCollected}`);
    this.uiAbilityIcon.setVisible(this.player.getHasDoubleJump());

    // Mini map
    this.uiMapGraphics.clear();
    const cellSize = gameConfig.ui.mapCellSize.value;
    const startX = this.cameras.main.width - cellSize * 4 - 24;
    const startY = 20;

    for (let i = 0; i < 4; i++) {
      const x = startX + i * (cellSize + 4);
      const color = this.mapRevealed[i]
        ? i === this.currentRoomId
          ? 0x2ec4b6
          : 0xffd166
        : 0x22333b;
      this.uiMapGraphics.fillStyle(color, 1);
      this.uiMapGraphics.fillRoundedRect(x, startY, cellSize, cellSize, 4);
    }
  }

  // Mobile controls ==========================================

  private setupMobileControls(): void {
    if (!this.isTouch) return;

    const cam = this.cameras.main;
    const radius = 44;
    const alpha = 0.35;

    this.mobileControls = this.add.container(0, 0);
    this.mobileControls.setScrollFactor(0);
    this.mobileControls.setDepth(200);

    this.leftBtn = this.add.circle(
      70,
      cam.height - 80,
      radius,
      0xffffff,
      alpha,
    );
    this.rightBtn = this.add.circle(
      170,
      cam.height - 80,
      radius,
      0xffffff,
      alpha,
    );
    this.jumpBtn = this.add.circle(
      cam.width - 80,
      cam.height - 80,
      radius + 8,
      0xffd166,
      alpha,
    );

    this.leftBtn.setStrokeStyle(3, 0xffffff, 0.6);
    this.rightBtn.setStrokeStyle(3, 0xffffff, 0.6);
    this.jumpBtn.setStrokeStyle(3, 0xffffff, 0.6);

    this.mobileControls.add([this.leftBtn, this.rightBtn, this.jumpBtn]);

    this.addMobileText(this.leftBtn, '←');
    this.addMobileText(this.rightBtn, '→');
    this.addMobileText(this.jumpBtn, '↑');

    this.bindMobileButton(this.leftBtn, 'left');
    this.bindMobileButton(this.rightBtn, 'right');
    this.bindMobileButton(this.jumpBtn, 'jump');
  }

  private addMobileText(btn: Phaser.GameObjects.Arc, text: string): void {
    const label = this.add.text(btn.x, btn.y, text, {
      fontFamily: 'monospace',
      fontSize: '32px',
      color: '#ffffff',
    });
    label.setOrigin(0.5);
    label.setScrollFactor(0);
    label.setDepth(201);
    this.mobileControls.add(label);
  }

  private bindMobileButton(
    btn: Phaser.GameObjects.Arc,
    action: 'left' | 'right' | 'jump',
  ): void {
    btn.setInteractive();
    btn.on('pointerdown', () => {
      if (action === 'left') this.player.mobileLeft = true;
      if (action === 'right') this.player.mobileRight = true;
      if (action === 'jump') this.player.mobileJump = true;
      btn.setAlpha(0.6);
    });
    btn.on('pointerup', () => {
      if (action === 'left') this.player.mobileLeft = false;
      if (action === 'right') this.player.mobileRight = false;
      if (action === 'jump') this.player.mobileJump = false;
      btn.setAlpha(0.35);
    });
    btn.on('pointerout', () => {
      if (action === 'left') this.player.mobileLeft = false;
      if (action === 'right') this.player.mobileRight = false;
      if (action === 'jump') this.player.mobileJump = false;
      btn.setAlpha(0.35);
    });
  }

  // Public getters =============================================

  public getPlayer(): Player {
    return this.player;
  }

  public getCurrentRoomId(): number {
    return this.currentRoomId;
  }

  public getSaveRoomId(): number {
    return this.saveData.roomId;
  }

  public getSaveX(): number {
    return this.saveData.x;
  }

  public getSaveY(): number {
    return this.saveData.y;
  }

  public getStarsCollected(): number {
    return this.starsCollected;
  }

  public getBossDefeated(): boolean {
    return this.bossDefeated;
  }

  public setBossDefeated(defeated: boolean): void {
    this.bossDefeated = defeated;
  }

  private cleanup(): void {
    this.events.off('shutdown', this.cleanup, this);
    this.bgm?.stop();
  }
}
