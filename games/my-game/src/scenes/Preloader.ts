export class Preloader extends Phaser.Scene {
  constructor() {
    super('Preloader');
  }

  preload(): void {
    this.setupLoadingProgressUI(this);
    this.load.pack('assetPack', 'assets/asset-pack.json');
  }

  create(): void {
    this.scene.start('TitleScreen');
  }

  private setupLoadingProgressUI(scene: Phaser.Scene): void {
    const cam = scene.cameras.main;
    const width = cam.width;
    const height = cam.height;

    const barWidth = Math.floor(width * 0.6);
    const barHeight = 20;
    const x = Math.floor((width - barWidth) / 2);
    const y = Math.floor(height * 0.5);

    const progressBox = scene.add.graphics();
    progressBox.fillStyle(0x0a3d62, 0.8);
    progressBox.fillRoundedRect(x - 6, y - 6, barWidth + 12, barHeight + 12, 8);

    const progressBar = scene.add.graphics();

    const loadingText = scene.add
      .text(width / 2, y - 40, 'Diving in...', {
        fontSize: '24px',
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0.5);

    const onProgress = (value: number): void => {
      progressBar.clear();
      progressBar.fillStyle(0x3dc1d3, 1);
      progressBar.fillRoundedRect(x, y, barWidth * value, barHeight, 5);
    };

    const onComplete = (): void => {
      cleanup();
    };

    scene.load.on('progress', onProgress);
    scene.load.once('complete', onComplete);

    const cleanup = (): void => {
      scene.load.off('progress', onProgress);
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    };
  }
}
