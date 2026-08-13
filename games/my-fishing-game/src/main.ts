import Phaser from 'phaser';
import { screenSize, debugConfig, renderConfig } from './gameConfig.json';
import './styles/tailwind.css';

// Boot / meta scenes
import { Preloader } from './scenes/Preloader';
import { TitleScreen } from './scenes/TitleScreen';
import UIScene from './scenes/UIScene';
import { PauseUIScene } from './scenes/PauseUIScene';

// Idle-fishing gameplay loop
import { DockScene } from './scenes/DockScene';
import { ClickerScene } from './scenes/ClickerScene';
import { RodShopScene } from './scenes/RodShopScene';
import { FishDexScene } from './scenes/FishDexScene';
import { PrestigeConfirmScene } from './scenes/PrestigeConfirmScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: screenSize.width.value,
  height: screenSize.height.value,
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
      debug: debugConfig.debug.value,
      debugShowBody: debugConfig.debug.value,
      debugShowStaticBody: debugConfig.debug.value,
      debugShowVelocity: debugConfig.debug.value,
    },
  },
  pixelArt: renderConfig.pixelArt.value,
};

const game = new Phaser.Game(config);

// Strictly add scenes in the following order: Preloader, TitleScreen, level scenes, UI-related scenes

// Preloader: Load all game resources
game.scene.add('Preloader', Preloader, true);

// TitleScreen
game.scene.add('TitleScreen', TitleScreen);

// Idle-fishing gameplay loop (Dock <-> Clicker <-> Locker / Rod Shop)
game.scene.add('DockScene', DockScene);
game.scene.add('ClickerScene', ClickerScene);
game.scene.add('RodShopScene', RodShopScene);
game.scene.add('FishDexScene', FishDexScene);
game.scene.add('PrestigeConfirmScene', PrestigeConfirmScene);

// UI-related scenes
game.scene.add('UIScene', UIScene);
game.scene.add('PauseUIScene', PauseUIScene);
