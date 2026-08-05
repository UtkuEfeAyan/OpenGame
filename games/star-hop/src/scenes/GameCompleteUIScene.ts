import Phaser from 'phaser';
import * as utils from '../utils';

export class GameCompleteUIScene extends Phaser.Scene {
  private currentLevelKey: string | null;
  private isTransitioning: boolean;
  private uiContainer: Phaser.GameObjects.DOMElement | null;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super({ key: 'GameCompleteUIScene' });
    this.currentLevelKey = null;
    this.isTransitioning = false;
    this.uiContainer = null;
  }

  init(data: { currentLevelKey?: string }) {
    this.currentLevelKey = data.currentLevelKey || 'Level1Scene';
    this.isTransitioning = false;
  }

  create(): void {
    this.createDOMUI();
    this.setupInputs();
  }

  createDOMUI(): void {
    const uiHTML = `
      <div id="game-complete-container" style="
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        pointer-events: none; z-index: 1000;
        display: flex; flex-direction: column; justify-content: center; align-items: center;
        font-family: 'Segoe UI', system-ui, sans-serif;
        background-color: rgba(0, 0, 0, 0.8);
      ">
        <div style="
          display: flex; flex-direction: column; align-items: center;
          justify-content: center; gap: 1.5rem; text-align: center;
          pointer-events: auto; padding: 2rem;
          background: linear-gradient(135deg, rgba(241, 196, 15, 0.15), rgba(243, 156, 18, 0.15));
          border: 2px solid rgba(241, 196, 15, 0.3);
          border-radius: 24px; backdrop-filter: blur(10px);
          max-width: 400px; width: 85%;
          box-shadow: 0 20px 60px rgba(0,0,0,0.5);
          animation: popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        ">
          <div style="font-size: 64px;">🏆</div>

          <div style="
            color: #f1c40f; font-size: clamp(32px, 7vw, 48px); font-weight: 900;
            text-shadow: 2px 2px 0px rgba(0,0,0,0.5);
          ">CONGRATULATIONS!</div>

          <div style="
            color: #ccc; font-size: clamp(14px, 3vw, 18px);
            text-shadow: 1px 1px 0px #000; line-height: 1.5;
          ">
            You've solved all parking puzzles!<br>
            You're a true traffic master.
          </div>

          <div id="return-btn" style="
            margin-top: 0.5rem; padding: 14px 40px;
            background: linear-gradient(135deg, #f1c40f, #f39c12);
            color: white; font-size: 20px; font-weight: bold;
            border-radius: 50px; cursor: pointer;
            box-shadow: 0 4px 15px rgba(241, 196, 15, 0.4);
            transition: transform 0.2s, box-shadow 0.2s;
            pointer-events: auto;
          " onmouseover="this.style.transform='scale(1.05)';this.style.boxShadow='0 6px 20px rgba(241,196,15,0.6)'"
             onmouseout="this.style.transform='scale(1)';this.style.boxShadow='0 4px 15px rgba(241,196,15,0.4)'"
          >
            🏠 MAIN MENU
          </div>

          <div style="color: rgba(255,255,255,0.3); font-size: 12px;">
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

  setupInputs(): void {
    this.input.off('pointerdown');

    this.enterKey = this.input.keyboard!.addKey(
      Phaser.Input.Keyboard.KeyCodes.ENTER,
    );
    this.spaceKey = this.input.keyboard!.addKey(
      Phaser.Input.Keyboard.KeyCodes.SPACE,
    );

    this.input.on('pointerdown', () => this.returnToMenu());
    this.enterKey.on('down', () => this.returnToMenu());
    this.spaceKey.on('down', () => this.returnToMenu());
  }

  returnToMenu(): void {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    this.input.off('pointerdown');
    if (this.enterKey) this.enterKey.off('down');
    if (this.spaceKey) this.spaceKey.off('down');

    this.scene.stop('UIScene');
    this.scene.stop(this.currentLevelKey!);
    this.scene.start('TitleScreen');
  }

  update(): void {}
}
