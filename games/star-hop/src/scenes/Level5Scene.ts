import { ParkingScene } from './ParkingScene';
import { levels } from '../levels/levelData';

export class Level5Scene extends ParkingScene {
  constructor() {
    super({ key: 'Level5Scene' });
  }
  getLevelConfig() {
    return levels[4];
  }
}
