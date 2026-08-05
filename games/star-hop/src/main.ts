import Phaser from 'phaser';
import gameConfig from './gameConfig.json';
import './styles/tailwind.css';

// Import scenes
import Preloader from './scenes/Preloader';
import TitleScreen from './scenes/TitleScreen';
import GameScene from './scenes/GameScene';
import WinScene from './scenes/WinScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: gameConfig.screenSize?.width?.value ?? 800,
  height: gameConfig.screenSize?.height?.value ?? 600,
  backgroundColor: '#1a1a2e',
  parent: 'game-container',
  dom: {
    createContainer: true,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      fps: 120,
      debug: false,
      debugShowBody: false,
      debugShowStaticBody: false,
      debugShowVelocity: false,
    },
  },
  pixelArt: gameConfig.renderConfig?.pixelArt?.value ?? false,
};

const game = new Phaser.Game(config);

game.scene.add('Preloader', Preloader, true);
game.scene.add('TitleScreen', TitleScreen);
game.scene.add('GameScene', GameScene);
game.scene.add('WinScene', WinScene);
