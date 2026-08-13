import Phaser from 'phaser';
import { screenSize, debugConfig, renderConfig } from './gameConfig.json';
import './styles/tailwind.css';

import { Preloader } from './scenes/Preloader';
import { TitleScreen } from './scenes/TitleScreen';
import { FishingScene } from './scenes/FishingScene';
import { ShopScene } from './scenes/ShopScene';
import { CollectionScene } from './scenes/CollectionScene';
import { AchievementsScene } from './scenes/AchievementsScene';
import { VideoRewardScene } from './scenes/VideoRewardScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: screenSize.width.value,
  height: screenSize.height.value,
  backgroundColor: '#0a3d62',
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
      fps: 60,
      debug: debugConfig.debug.value,
    },
  },
  pixelArt: renderConfig.pixelArt.value,
};

const game = new Phaser.Game(config);

game.scene.add('Preloader', Preloader, true);
game.scene.add('TitleScreen', TitleScreen);
game.scene.add('FishingScene', FishingScene);
game.scene.add('ShopScene', ShopScene);
game.scene.add('CollectionScene', CollectionScene);
game.scene.add('AchievementsScene', AchievementsScene);
game.scene.add('VideoRewardScene', VideoRewardScene);
