import { ParkingScene } from './ParkingScene';
import { levels } from '../levels/levelData';

export class Level1Scene extends ParkingScene {
  constructor() {
    super({ key: 'Level1Scene' });
  }
  getLevelConfig() {
    return levels[0];
  }
}
