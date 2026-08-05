import Phaser from 'phaser';
import * as utils from '../utils';

export default class WinScene extends Phaser.Scene {
  private starsCollected: number = 0;
  private totalStars: number = 0;
  private uiContainer: Phaser.GameObjects.DOMElement | null = null;
  private isTransitioning: boolean = false;

  constructor() {
    super({ key: 'WinScene' });
  }

  init(data: { starsCollected?: number; totalStars?: number }): void {
    this.starsCollected = data?.starsCollected ?? 0;
    this.totalStars = data?.totalStars ?? 8;
    this.isTransitioning = false;
  }

  create(): void {
    this.createDOMUI();
    this.setupInputs();
  }

  private createDOMUI(): void {
    const uiHTML = `
      <div id="win-container" style="
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        pointer-events: none; z-index: 1000;
        display: flex; flex-direction: column; justify-content: center; align-items: center;
        font-family: 'Segoe UI', system-ui, sans-serif;
        background-color: rgba(0, 0, 0, 0.75);
      ">
        <div style="
          display: flex; flex-direction: column; align-items: center;
          justify-content: center; gap: 1rem; text-align: center;
          pointer-events: auto; padding: 2rem;
          background: linear-gradient(135deg, rgba(255, 209, 102, 0.2), rgba(46, 196, 182, 0.2));
          border: 3px solid rgba(255, 209, 102, 0.5);
          border-radius: 28px; backdrop-filter: blur(10px);
          max-width: 380px; width: 85%;
          box-shadow: 0 20px 60px rgba(0,0,0,0.5);
          animation: popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        ">
          <div style="font-size: 64px;">⭐</div>

          <div style="
            color: #ffd166; font-size: clamp(36px, 8vw, 52px); font-weight: 900;
            text-shadow: 2px 2px 0px rgba(0,0,0,0.5);
          ">YOU WIN!</div>

          <div style="
            color: #fff; font-size: clamp(18px, 4vw, 24px); font-weight: bold;
            text-shadow: 1px 1px 0px #000;
          ">
            Stars: ${this.starsCollected} / ${this.totalStars}
          </div>

          <div style="
            color: #ccc; font-size: clamp(14px, 3vw, 18px);
            text-shadow: 1px 1px 0px #000;
          ">
            You rescued the star!
          </div>

          <div id="replay-btn" style="
            margin-top: 0.5rem; padding: 16px 48px;
            background: linear-gradient(135deg, #2ec4b6, #1a9c8f);
            color: white; font-size: 22px; font-weight: bold;
            border-radius: 50px; cursor: pointer;
            box-shadow: 0 4px 15px rgba(46, 196, 182, 0.4);
            transition: transform 0.2s, box-shadow 0.2s;
            pointer-events: auto;
          " onmouseover="this.style.transform='scale(1.05)';this.style.boxShadow='0 6px 20px rgba(46,196,182,0.6)'"
             onmouseout="this.style.transform='scale(1)';this.style.boxShadow='0 4px 15px rgba(46,196,182,0.4)'"
          >
            ▶ REPLAY
          </div>

          <div style="color: rgba(255,255,255,0.4); font-size: 12px;">
            Tap or press ENTER
          </div>
        </div>

        <style>
          @keyframes popIn {
            from { transform: scale(0.5); opacity: 0; }
            to { transform: scale(1); opacity: 1; }
          }
        </style>
      </div>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);
  }

  private setupInputs(): void {
    this.input.off('pointerdown');
    this.input.on('pointerdown', () => this.restartGame());

    this.input.keyboard?.off('keydown-ENTER');
    this.input.keyboard?.on('keydown-ENTER', () => this.restartGame());
    this.input.keyboard?.off('keydown-SPACE');
    this.input.keyboard?.on('keydown-SPACE', () => this.restartGame());

    this.time.delayedCall(100, () => {
      const btn = document.getElementById('replay-btn');
      if (btn) {
        btn.addEventListener('click', () => this.restartGame());
      }
    });
  }

  private restartGame(): void {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    this.input.off('pointerdown');
    this.input.keyboard?.off('keydown-ENTER');
    this.input.keyboard?.off('keydown-SPACE');

    this.scene.stop('GameScene');
    this.scene.stop();
    this.scene.start('TitleScreen');
  }

  update(): void {}
}
