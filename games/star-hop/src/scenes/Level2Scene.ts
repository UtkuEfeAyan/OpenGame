import { ParkingScene } from './ParkingScene';
import { levels } from '../levels/levelData';

export class Level2Scene extends ParkingScene {
  constructor() {
    super({ key: 'Level2Scene' });
  }
  getLevelConfig() {
    return levels[1];
  }
}
