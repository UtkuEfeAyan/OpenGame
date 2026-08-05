import { ParkingScene } from './ParkingScene';
import { levels } from '../levels/levelData';

export class Level3Scene extends ParkingScene {
  constructor() {
    super({ key: 'Level3Scene' });
  }
  getLevelConfig() {
    return levels[2];
  }
}
