import { ParkingScene } from './ParkingScene';
import { levels } from '../levels/levelData';

export class Level4Scene extends ParkingScene {
  constructor() {
    super({ key: 'Level4Scene' });
  }
  getLevelConfig() {
    return levels[3];
  }
}
