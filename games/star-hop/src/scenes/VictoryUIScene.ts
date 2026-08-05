import Phaser from 'phaser';
import * as utils from '../utils.js';
import { LevelManager } from '../LevelManager.js';

export class VictoryUIScene extends Phaser.Scene {
  private currentLevelKey: string | null;
  private uiContainer: Phaser.GameObjects.DOMElement | null;
  private enterKey?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;

  constructor() {
    super({ key: 'VictoryUIScene' });
    this.currentLevelKey = null;
    this.uiContainer = null;
  }

  init(data: { currentLevelKey?: string; gameSceneKey?: string }) {
    this.currentLevelKey = data.currentLevelKey || data.gameSceneKey || null;
  }

  create(): void {
    this.createDOMUI();
    this.setupInputs();
  }

  createDOMUI(): void {
    const levelNum = this.currentLevelKey
      ? LevelManager.getLevelNumber(this.currentLevelKey)
      : 1;
    const totalLevels = LevelManager.getTotalLevels();
    const isLastLevel = this.currentLevelKey
      ? LevelManager.isLastLevel(this.currentLevelKey)
      : false;

    const subtitle = isLastLevel
      ? 'All levels complete!'
      : `Level ${levelNum} of ${totalLevels} cleared!`;

    const btnText = isLastLevel ? '🏆 FINISH' : '▶ NEXT LEVEL';

    const uiHTML = `
      <div id="victory-container" style="
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        pointer-events: none; z-index: 1000;
        display: flex; flex-direction: column; justify-content: center; align-items: center;
        font-family: 'Segoe UI', system-ui, sans-serif;
        background-color: rgba(0, 0, 0, 0.75);
      ">
        <div style="
          display: flex; flex-direction: column; align-items: center;
          justify-content: center; gap: 1.5rem; text-align: center;
          pointer-events: auto; padding: 2rem;
          background: linear-gradient(135deg, rgba(46, 204, 113, 0.15), rgba(39, 174, 96, 0.15));
          border: 2px solid rgba(46, 204, 113, 0.3);
          border-radius: 24px; backdrop-filter: blur(10px);
          max-width: 380px; width: 85%;
          box-shadow: 0 20px 60px rgba(0,0,0,0.5);
          animation: popIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        ">
          <!-- Stars -->
          <div style="font-size: 48px; letter-spacing: 8px;">⭐⭐⭐</div>

          <!-- Title -->
          <div style="
            color: #2ecc71; font-size: clamp(28px, 6vw, 40px); font-weight: 900;
            text-shadow: 2px 2px 0px rgba(0,0,0,0.5);
          ">LEVEL COMPLETE!</div>

          <!-- Subtitle -->
          <div style="
            color: #ccc; font-size: clamp(14px, 3vw, 18px);
            text-shadow: 1px 1px 0px #000;
          ">${subtitle}</div>

          <!-- Next Level Button -->
          <div id="next-level-btn" style="
            margin-top: 0.5rem; padding: 14px 40px;
            background: linear-gradient(135deg, #2ecc71, #27ae60);
            color: white; font-size: 20px; font-weight: bold;
            border-radius: 50px; cursor: pointer;
            box-shadow: 0 4px 15px rgba(46, 204, 113, 0.4);
            transition: transform 0.2s, box-shadow 0.2s;
            pointer-events: auto;
          " onmouseover="this.style.transform='scale(1.05)';this.style.boxShadow='0 6px 20px rgba(46,204,113,0.6)'"
             onmouseout="this.style.transform='scale(1)';this.style.boxShadow='0 4px 15px rgba(46,204,113,0.4)'"
          >
            ${btnText}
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

    this.input.on('pointerdown', () => this.goToNextLevel());
    this.enterKey.on('down', () => this.goToNextLevel());
    this.spaceKey.on('down', () => this.goToNextLevel());
  }

  goToNextLevel(): void {
    const nextLevelKey = LevelManager.getNextLevelScene(this.currentLevelKey!);
    if (!nextLevelKey) {
      this.scene.stop('UIScene');
      this.scene.stop(this.currentLevelKey!);
      this.scene.start('GameCompleteUIScene', {
        currentLevelKey: this.currentLevelKey,
      });
      return;
    }

    this.input.off('pointerdown');
    if (this.enterKey) this.enterKey.off('down');
    if (this.spaceKey) this.spaceKey.off('down');

    this.scene.stop('UIScene');
    this.scene.stop(this.currentLevelKey!);
    this.scene.start(nextLevelKey);
  }

  update(): void {}
}
