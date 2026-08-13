import Phaser from 'phaser';

/**
 * Loads Kenney pixel-platformer sprites for gameplay art and generates
 * lightweight canvas icons (star, hearts, particles) that have no pack match.
 */
export default class Preloader extends Phaser.Scene {
  constructor() {
    super({ key: 'Preloader' });
  }

  preload(): void {
    // Kenney Pixel Platformer — characters
    this.load.image('player', 'assets/Tiles/Characters/tile_0001.png');
    this.load.image('player_run', 'assets/Tiles/Characters/tile_0000.png');
    this.load.image('player_jump', 'assets/Tiles/Characters/tile_0000.png');
    this.load.image('enemy_blob', 'assets/Tiles/Characters/tile_0005.png');
    this.load.image('enemy_flyer', 'assets/Tiles/Characters/tile_0018.png');
    this.load.image('enemy_turret', 'assets/Tiles/Characters/tile_0011.png');
    this.load.image('boss_blob', 'assets/Tiles/Characters/tile_0006.png');

    // Kenney Pixel Platformer — tiles / backdrop
    this.load.image('tile_ground', 'assets/Tiles/tile_0019.png');
    this.load.image('tile_wall', 'assets/Tiles/tile_0002.png');
    this.load.image('bg_cavern', 'assets/Backgrounds/backgroundEmpty.png');
    this.load.image(
      'bg_fungal',
      'assets/Backgrounds/backgroundColorForest.png',
    );
    this.load.image('bg_crystal', 'assets/Backgrounds/backgroundColorFall.png');
    this.load.image('bg_boss', 'assets/Backgrounds/backgroundColorDesert.png');

    this.load.audio('bgm', 'assets/game/bgm.wav');
    this.load.audio('sfx_jump', 'assets/game/sfx_jump.wav');
    this.load.audio('sfx_collect', 'assets/game/sfx_collect.wav');
  }

  create(): void {
    this.generateIconTextures();
    this.generateAnimations();
    this.scene.start('TitleScreen');
  }

  private generateIconTextures(): void {
    // Thin one-way ledge (clearer than a full Kenney block)
    this.generateTexture('tile_platform', 32, 32, (ctx) => {
      ctx.clearRect(0, 0, 32, 32);
      ctx.fillStyle = '#e0fbfc';
      ctx.fillRect(0, 0, 32, 3);
      ctx.fillStyle = '#98c1d9';
      ctx.fillRect(0, 3, 32, 5);
      ctx.fillStyle = '#3d5a80';
      ctx.fillRect(0, 8, 32, 2);
    });

    this.generateTexture('star', 48, 48, (ctx) => this.drawStar(ctx));
    this.generateTexture('double_jump_heart', 48, 48, (ctx) =>
      this.drawHeart(ctx),
    );
    this.generateTexture('save_flower', 48, 64, (ctx) =>
      this.drawFlower(ctx, false),
    );
    this.generateTexture('save_flower_active', 48, 64, (ctx) =>
      this.drawFlower(ctx, true),
    );
    this.generateTexture('particle', 8, 8, (ctx) => this.drawParticle(ctx));
    this.generateTexture('heart_icon', 28, 28, (ctx) =>
      this.drawHeartIcon(ctx),
    );
    this.generateTexture('arrow_up', 32, 32, (ctx) => this.drawArrow(ctx));
  }

  private generateTexture(
    key: string,
    width: number,
    height: number,
    drawFn: (ctx: CanvasRenderingContext2D) => void,
  ): void {
    if (this.textures.exists(key)) return;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    drawFn(ctx);
    this.textures.addCanvas(key, canvas);
  }

  private generateAnimations(): void {
    if (!this.anims.exists('player_walk')) {
      this.anims.create({
        key: 'player_walk',
        frames: [{ key: 'player' }, { key: 'player_run' }],
        frameRate: 8,
        repeat: -1,
      });
    }
    if (!this.anims.exists('star_spin')) {
      this.anims.create({
        key: 'star_spin',
        frames: [{ key: 'star' }],
        frameRate: 1,
        repeat: -1,
      });
    }
  }

  private drawStar(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, 48, 48);
    ctx.fillStyle = '#ffd166';
    const cx = 24;
    const cy = 24;
    const outer = 18;
    const inner = 8;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (Math.PI * 2 * i) / 10 - Math.PI / 2;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(20, 18, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawHeart(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, 48, 48);
    ctx.fillStyle = '#f15bb5';
    ctx.beginPath();
    ctx.moveTo(24, 42);
    ctx.bezierCurveTo(4, 28, 4, 10, 24, 10);
    ctx.bezierCurveTo(44, 10, 44, 28, 24, 42);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(18, 18, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(30, 18, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#00f5d4';
    ctx.beginPath();
    ctx.moveTo(24, 6);
    ctx.lineTo(28, 14);
    ctx.lineTo(20, 14);
    ctx.closePath();
    ctx.fill();
  }

  private drawHeartIcon(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, 28, 28);
    ctx.fillStyle = '#ef476f';
    ctx.beginPath();
    ctx.moveTo(14, 24);
    ctx.bezierCurveTo(2, 16, 2, 4, 14, 4);
    ctx.bezierCurveTo(26, 4, 26, 16, 14, 24);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(10, 10, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(18, 10, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawFlower(ctx: CanvasRenderingContext2D, active: boolean): void {
    ctx.clearRect(0, 0, 48, 64);
    ctx.fillStyle = '#2ec4b6';
    ctx.fillRect(20, 32, 8, 32);
    ctx.fillStyle = active ? '#ffd166' : '#ff9f1c';
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(24 + Math.cos(a) * 10, 20 + Math.sin(a) * 10, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(24, 20, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(24, 20, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawParticle(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, 8, 8);
    ctx.fillStyle = '#00f5d4';
    ctx.fillRect(2, 2, 4, 4);
  }

  private drawArrow(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, 32, 32);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(16, 4);
    ctx.lineTo(26, 18);
    ctx.lineTo(18, 18);
    ctx.lineTo(18, 28);
    ctx.lineTo(14, 28);
    ctx.lineTo(14, 18);
    ctx.lineTo(6, 18);
    ctx.closePath();
    ctx.fill();
  }
}
