import Phaser from 'phaser';
import { LevelManager } from '../LevelManager.js';
import * as utils from '../utils.js';

export class TitleScreen extends Phaser.Scene {
  public uiContainer!: Phaser.GameObjects.DOMElement;
  public keydownHandler?: (event: KeyboardEvent) => void;
  public clickHandler?: (event: Event) => void;
  public isStarting: boolean = false;

  constructor() {
    super({ key: 'TitleScreen' });
    this.isStarting = false;
  }

  init(): void {
    this.isStarting = false;
  }

  create(): void {
    this.createBackground();
    this.createDOMUI();
    this.setupInputs();

    this.events.once('shutdown', () => {
      this.cleanupEventListeners();
    });
  }

  createBackground(): void {
    const cam = this.cameras.main;

    // Gradient background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x16213e, 0x16213e, 1);
    bg.fillRect(0, 0, cam.width, cam.height);

    // Decorative road lines
    const gfx = this.add.graphics();
    gfx.lineStyle(3, 0xf1c40f, 0.3);
    for (let i = 0; i < 5; i++) {
      const y = 100 + i * 180;
      gfx.lineBetween(0, y, cam.width, y);
    }

    // Decorative cars (simple rectangles)
    const colors = [0xe74c3c, 0x3498db, 0x2ecc71, 0x9b59b6, 0xe67e22];
    for (let i = 0; i < 8; i++) {
      const x = 40 + Math.random() * (cam.width - 80);
      const y = 60 + Math.random() * (cam.height - 120);
      const w = 30 + Math.random() * 20;
      const h = 50 + Math.random() * 30;
      const color = colors[i % colors.length];
      this.add.graphics()
        .fillStyle(color, 0.15)
        .fillRoundedRect(x, y, w, h, 6);
    }
  }

  createDOMUI(): void {
    const uiHTML = `
      <div id="title-screen-container" style="
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        pointer-events: none; z-index: 1000;
        display: flex; flex-direction: column; justify-content: center; align-items: center;
        font-family: 'Segoe UI', system-ui, sans-serif;
        background-color: transparent;
      ">
        <div style="
          display: flex; flex-direction: column; align-items: center;
          justify-content: center; gap: 2rem; text-align: center;
          pointer-events: auto; padding: 2rem;
        ">
          <!-- Car icon -->
          <div style="font-size: 64px; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.5));">🚗</div>

          <!-- Game Title -->
          <div style="
            color: #ffffff; font-size: clamp(36px, 8vw, 56px); font-weight: 900;
            text-shadow: 3px 3px 0px #e74c3c, 6px 6px 0px rgba(0,0,0,0.3);
            letter-spacing: 2px; line-height: 1.1;
          ">
            CAR<br>PUZZLE
          </div>

          <!-- Subtitle -->
          <div style="
            color: #aaa; font-size: clamp(14px, 3vw, 18px);
            text-shadow: 1px 1px 0px #000;
            max-width: 300px; line-height: 1.4;
          ">
            Free your car from the parking lot!
          </div>

          <!-- Start Button -->
          <div id="start-btn" style="
            margin-top: 1rem; padding: 16px 48px;
            background: linear-gradient(135deg, #e74c3c, #c0392b);
            color: white; font-size: 22px; font-weight: bold;
            border-radius: 50px; cursor: pointer;
            box-shadow: 0 4px 15px rgba(231, 76, 60, 0.4);
            transition: transform 0.2s, box-shadow 0.2s;
            text-shadow: 1px 1px 0px rgba(0,0,0,0.3);
            pointer-events: auto;
          " onmouseover="this.style.transform='scale(1.05)';this.style.boxShadow='0 6px 20px rgba(231,76,60,0.6)'"
             onmouseout="this.style.transform='scale(1)';this.style.boxShadow='0 4px 15px rgba(231,76,60,0.4)'"
          >
            ▶ PLAY
          </div>

          <!-- Hint -->
          <div style="
            color: rgba(255,255,255,0.4); font-size: 12px;
            margin-top: 0.5rem;
          ">
            Tap or press ENTER to start
          </div>
        </div>
      </div>
    `;

    this.uiContainer = utils.initUIDom(this, uiHTML);
  }

  setupInputs(): void {
    const handleStart = (event: Event) => {
      event.preventDefault();
      this.startGame();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Enter' || event.code === 'Space') {
        event.preventDefault();
        this.startGame();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    if (this.uiContainer && this.uiContainer.node) {
      this.uiContainer.node.addEventListener('click', handleStart);
    }

    this.keydownHandler = handleKeyDown;
    this.clickHandler = handleStart;
  }

  startGame(): void {
    if (this.isStarting) return;
    this.isStarting = true;

    this.cleanupEventListeners();

    this.cameras.main.fadeOut(400, 0, 0, 0);

    this.time.delayedCall(400, () => {
      const firstLevelScene = LevelManager.getFirstLevelScene();
      if (firstLevelScene) {
        this.scene.start(firstLevelScene);
      } else {
        console.error('No first level scene found in LEVEL_ORDER');
      }
    });
  }

  cleanupEventListeners(): void {
    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler);
    }
    if (this.clickHandler && this.uiContainer && this.uiContainer.node) {
      this.uiContainer.node.removeEventListener('click', this.clickHandler);
    }
  }

  update(): void {}
}
