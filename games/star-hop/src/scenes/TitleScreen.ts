import Phaser from 'phaser';
import * as utils from '../utils';

const SAVE_KEY = 'kidvania_save';

export default class TitleScreen extends Phaser.Scene {
  private bgm?: Phaser.Sound.BaseSound;

  constructor() {
    super({ key: 'TitleScreen' });
  }

  create(): void {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const hasSave = this.hasSave();

    const bg = this.add.tileSprite(0, 0, width, height, 'bg_cavern');
    bg.setOrigin(0, 0);
    bg.setScrollFactor(0);

    const title = this.add.text(width / 2, height / 2 - 110, 'STAR HOP', {
      fontFamily: 'monospace',
      fontSize: '58px',
      color: '#ffd166',
      stroke: '#000000',
      strokeThickness: 8,
    });
    title.setOrigin(0.5);

    const subtitle = this.add.text(
      width / 2,
      height / 2 - 40,
      'Jump, collect, win!',
      {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#e0fbfc',
      },
    );
    subtitle.setOrigin(0.5);

    const playY = hasSave ? height / 2 + 40 : height / 2 + 70;
    const playBtn = this.add.text(width / 2, playY, '▶ PLAY', {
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

    playBtn.on('pointerdown', () => this.startGame(false));
    playBtn.on('pointerover', () => playBtn.setTint(0xccffff));
    playBtn.on('pointerout', () => playBtn.clearTint());

    if (hasSave) {
      const continueBtn = this.add.text(
        width / 2,
        height / 2 + 110,
        '▶ CONTINUE',
        {
          fontFamily: 'monospace',
          fontSize: '28px',
          color: '#ffd166',
          stroke: '#000000',
          strokeThickness: 5,
          backgroundColor: '#1a1a2e',
          padding: { x: 20, y: 10 },
        },
      );
      continueBtn.setOrigin(0.5);
      continueBtn.setInteractive({ useHandCursor: true });
      continueBtn.on('pointerdown', () => this.startGame(true));
      continueBtn.on('pointerover', () => continueBtn.setTint(0xffffaa));
      continueBtn.on('pointerout', () => continueBtn.clearTint());
    }

    this.input.keyboard!.once('keydown-ENTER', () => this.startGame(hasSave));
    this.input.keyboard!.once('keydown-SPACE', () => this.startGame(hasSave));

    const hint = this.add.text(
      width / 2,
      height / 2 + 180,
      hasSave ? 'Continue or start fresh' : 'Tap PLAY to start',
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

  private hasSave(): boolean {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      return typeof data?.roomId === 'number';
    } catch {
      return false;
    }
  }

  private startGame(continueGame: boolean): void {
    this.bgm?.stop();
    this.scene.start('GameScene', { continueGame });
  }
}
