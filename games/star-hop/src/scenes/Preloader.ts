import Phaser from 'phaser';

export default class Preloader extends Phaser.Scene {
  constructor() {
    super({ key: 'Preloader' });
  }

  preload(): void {
    this.load.pack('assetPack', 'assets/asset-pack.json');
    this.load.audio('bgm', 'assets/game/bgm.wav');
    this.load.audio('sfx_jump', 'assets/game/sfx_jump.wav');
    this.load.audio('sfx_collect', 'assets/game/sfx_collect.wav');
  }

  create(): void {
    this.generatePixelArtTextures();
    this.generateAnimations();
    this.scene.start('TitleScreen');
  }

  private generatePixelArtTextures(): void {
    const tileSize = 32;

    this.generateTexture('tile_ground', tileSize, tileSize, (ctx) => {
      ctx.fillStyle = '#3d5a80';
      ctx.fillRect(0, 0, tileSize, tileSize);
      ctx.fillStyle = '#98c1d9';
      ctx.fillRect(0, 0, tileSize, 4);
      ctx.fillStyle = '#293241';
      ctx.fillRect(0, tileSize - 6, tileSize, 6);
      ctx.fillStyle = '#e0fbfc';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(
          4 + Math.floor(Math.random() * 24),
          6 + Math.floor(Math.random() * 18),
          2,
          2,
        );
      }
      ctx.fillStyle = '#ee6c4d';
      ctx.fillRect(10, 18, 4, 4);
      ctx.fillRect(22, 10, 3, 3);
    });

    this.generateTexture('tile_wall', tileSize, tileSize, (ctx) => {
      ctx.fillStyle = '#293241';
      ctx.fillRect(0, 0, tileSize, tileSize);
      ctx.fillStyle = '#3d5a80';
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(
          2 + Math.floor(Math.random() * 26),
          2 + Math.floor(Math.random() * 26),
          4,
          3,
        );
      }
      ctx.fillStyle = '#98c1d9';
      ctx.fillRect(4, 8, 2, 3);
      ctx.fillRect(26, 20, 2, 4);
    });

    this.generateTexture('tile_platform', tileSize, tileSize, (ctx) => {
      ctx.clearRect(0, 0, tileSize, tileSize);
      ctx.fillStyle = '#98c1d9';
      ctx.fillRect(0, 0, tileSize, 8);
      ctx.fillStyle = '#3d5a80';
      ctx.fillRect(0, 4, tileSize, 4);
      ctx.fillStyle = '#e0fbfc';
      ctx.fillRect(0, 0, tileSize, 2);
    });

    this.generateTexture('player', 64, 64, (ctx) => this.drawPlayer(ctx));
    this.generateTexture('player_jump', 64, 64, (ctx) =>
      this.drawPlayerJump(ctx),
    );
    this.generateTexture('enemy_blob', 64, 64, (ctx) =>
      this.drawEnemyBlob(ctx),
    );
    this.generateTexture('boss_blob', 128, 128, (ctx) =>
      this.drawBossBlob(ctx),
    );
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
    this.generateTexture('bg_cavern', 512, 512, (ctx) =>
      this.drawBackground(ctx),
    );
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
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    drawFn(ctx);
    this.textures.addCanvas(key, canvas);
  }

  private generateAnimations(): void {
    this.anims.create({
      key: 'star_spin',
      frames: [{ key: 'star' }],
      frameRate: 1,
      repeat: -1,
    });
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = '#ff9f1c';
    ctx.fillRect(20, 28, 24, 24);
    ctx.fillStyle = '#2ec4b6';
    ctx.fillRect(18, 44, 10, 14);
    ctx.fillRect(36, 44, 10, 14);
    ctx.fillStyle = '#cbf3f0';
    ctx.beginPath();
    ctx.arc(32, 18, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(28, 16, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(36, 16, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22333b';
    ctx.beginPath();
    ctx.arc(29, 17, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(37, 17, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9f1c';
    ctx.fillRect(14, 30, 8, 8);
    ctx.fillRect(42, 30, 8, 8);
  }

  private drawPlayerJump(ctx: CanvasRenderingContext2D): void {
    this.drawPlayer(ctx);
    ctx.fillStyle = '#e0fbfc';
    ctx.fillRect(16, 50, 8, 4);
    ctx.fillRect(40, 50, 8, 4);
  }

  private drawEnemyBlob(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = '#9b5de5';
    ctx.beginPath();
    ctx.ellipse(32, 42, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f15bb5';
    ctx.beginPath();
    ctx.arc(32, 36, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(28, 34, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(36, 34, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22333b';
    ctx.beginPath();
    ctx.arc(29, 35, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(37, 35, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#00f5d4';
    ctx.beginPath();
    ctx.arc(32, 40, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawBossBlob(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#9b5de5';
    ctx.beginPath();
    ctx.ellipse(64, 80, 48, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f15bb5';
    ctx.beginPath();
    ctx.arc(64, 64, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(52, 56, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(76, 56, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22333b';
    ctx.beginPath();
    ctx.arc(54, 58, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(78, 58, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.arc(64, 72, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#00f5d4';
    ctx.fillRect(30, 20, 8, 16);
    ctx.fillRect(90, 20, 8, 16);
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

  private drawBackground(ctx: CanvasRenderingContext2D): void {
    const w = 512;
    const h = 512;
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(1, '#3d5a80');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#e0fbfc';
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const size = 1 + Math.random() * 2;
      ctx.fillRect(x, y, size, size);
    }

    ctx.fillStyle = '#98c1d9';
    for (let i = 0; i < 8; i++) {
      const x = Math.random() * w;
      const y = 300 + Math.random() * 200;
      const width = 30 + Math.random() * 80;
      const height = 40 + Math.random() * 60;
      ctx.fillRect(x, y, width, height);
    }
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
