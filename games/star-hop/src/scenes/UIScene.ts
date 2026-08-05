import Phaser from 'phaser';
import GameScene from './GameScene';
import gameConfig from '../gameConfig.json';

export default class UIScene extends Phaser.Scene {
  private gameScene!: GameScene;
  private healthBar!: Phaser.GameObjects.Graphics;
  private healthText!: Phaser.GameObjects.Text;
  private abilityText!: Phaser.GameObjects.Text;
  private roomText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'UIScene' });
  }

  create(): void {
    this.gameScene = this.scene.get('GameScene') as GameScene;
    this.scene.bringToTop();

    this.healthBar = this.add.graphics();
    this.healthBar.setScrollFactor(0);
    this.healthBar.setDepth(100);

    this.healthText = this.add.text(10, 10, 'HP', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffffff',
    });
    this.healthText.setScrollFactor(0);
    this.healthText.setDepth(101);

    this.abilityText = this.add.text(10, 40, 'ABILITIES', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#00d4ff',
    });
    this.abilityText.setScrollFactor(0);
    this.abilityText.setDepth(101);

    this.roomText = this.add.text(10, 70, 'ROOM', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#a0a0c0',
    });
    this.roomText.setScrollFactor(0);
    this.roomText.setDepth(101);

    this.hintText = this.add.text(
      this.cameras.main.width - 10,
      this.cameras.main.height - 10,
      'M: Map',
      {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#8888aa',
      },
    );
    this.hintText.setOrigin(1, 1);
    this.hintText.setScrollFactor(0);
    this.hintText.setDepth(101);
  }

  update(): void {
    const player = this.gameScene.getPlayer();
    const healthPercent = player.getHealthPercentage();
    // Match the heart-based HUD sizing from gameConfig (UIScene is unused by main, but kept type-safe)
    const width = gameConfig.ui.heartSize.value * 4;
    const height = Math.max(8, Math.floor(gameConfig.ui.heartSize.value / 3));

    this.healthBar.clear();
    this.healthBar.fillStyle(0x000000, 0.8);
    this.healthBar.fillRect(10, 28, width, height);
    this.healthBar.fillStyle(healthPercent > 0.3 ? 0x00ff88 : 0xff4444, 1);
    this.healthBar.fillRect(10, 28, width * healthPercent, height);

    const abilities: string[] = [];
    if (player.getHasDoubleJump()) abilities.push('Double Jump');
    this.abilityText.setText(
      `ABILITIES: ${abilities.length > 0 ? abilities.join(', ') : 'None'}`,
    );

    const roomNames = [
      'Sunny Cavern',
      'Fungal Tunnels',
      'Crystal Shaft',
      'Boss Arena',
    ];
    this.roomText.setText(
      `ROOM: ${roomNames[this.gameScene.getCurrentRoomId()] ?? 'Unknown'}`,
    );
  }
}
