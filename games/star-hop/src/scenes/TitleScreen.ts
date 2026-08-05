import Phaser from 'phaser';
import * as utils from '../utils';

export default class TitleScreen extends Phaser.Scene {
  private bgm?: Phaser.Sound.BaseSound;

  constructor() {
    super({ key: 'TitleScreen' });
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const bg = this.add.tileSprite(0, 0, width, height, 'bg_cavern');
    bg.setOrigin(0, 0);
    bg.setScrollFactor(0);

    const title = this.add.text(width / 2, height / 2 - 90, 'STAR HOP', {
      fontFamily: 'monospace',
      fontSize: '58px',
      color: '#ffd166',
      stroke: '#000000',
      strokeThickness: 8,
    });
    title.setOrigin(0.5);

    const subtitle = this.add.text(
      width / 2,
      height / 2 - 20,
      'Jump, collect, win!',
      {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#e0fbfc',
      },
    );
    subtitle.setOrigin(0.5);

    const playBtn = this.add.text(width / 2, height / 2 + 70, '▶ PLAY', {
      fontFamily: 'monospace',
      fontSize: '36px',
      color: '#2ec4b6',
      stroke: '#000000',
      strokeThickness: 6,
      backgroundColor: '#1a1a2e',
      padding: { x: 24, y: 12 },
    });
    playBtn.setOrigin(0.5);
    playBtn.setInteractive({ useHandCursor: true });

    this.tweens.add({
      targets: playBtn,
      scale: 1.05,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    playBtn.on('pointerdown', () => this.startGame());
    playBtn.on('pointerover', () => playBtn.setTint(0xccffff));
    playBtn.on('pointerout', () => playBtn.clearTint());

    this.input.keyboard!.once('keydown-ENTER', () => this.startGame());
    this.input.keyboard!.once('keydown-SPACE', () => this.startGame());

    const hint = this.add.text(
      width / 2,
      height / 2 + 160,
      'Tap PLAY to start',
      {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#98c1d9',
      },
    );
    hint.setOrigin(0.5);

    this.bgm = utils.safeAddSound(this, 'bgm', { loop: true, volume: 0.5 });
    this.bgm?.play();
  }

  private startGame(): void {
    this.bgm?.stop();
    this.scene.start('GameScene');
  }
}
