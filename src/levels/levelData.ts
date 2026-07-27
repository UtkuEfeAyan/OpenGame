import type { CarConfig } from '../entities/CarEntity';

export interface LevelConfig {
  levelNumber: number;
  name: string;
  cars: CarConfig[];
  exitRow: number;
  exitCol: number;
}

const COLORS = {
  red: 0xe74c3c,
  blue: 0x3498db,
  green: 0x2ecc71,
  yellow: 0xf1c40f,
  purple: 0x9b59b6,
  orange: 0xe67e22,
  teal: 0x1abc9c,
  pink: 0xe84393,
  navy: 0x2c3e50,
  lime: 0xa3cb38,
};

export const levels: LevelConfig[] = [
  // Level 1: Tutorial - just the player car and 1 blocker
  {
    levelNumber: 1,
    name: 'First Steps',
    exitRow: 2,
    exitCol: 6,
    cars: [
      { id: 'player', gridX: 1, gridY: 2, length: 2, orientation: 'horizontal', color: COLORS.red, isPlayer: true },
      { id: 'car_a', gridX: 3, gridY: 2, length: 2, orientation: 'horizontal', color: COLORS.blue, isPlayer: false },
    ],
  },

  // Level 2: Two blockers requiring sequencing
  {
    levelNumber: 2,
    name: 'Blocking Way',
    exitRow: 2,
    exitCol: 6,
    cars: [
      { id: 'player', gridX: 0, gridY: 2, length: 2, orientation: 'horizontal', color: COLORS.red, isPlayer: true },
      { id: 'car_a', gridX: 2, gridY: 2, length: 2, orientation: 'horizontal', color: COLORS.blue, isPlayer: false },
      { id: 'car_b', gridX: 4, gridY: 0, length: 3, orientation: 'vertical', color: COLORS.green, isPlayer: false },
      { id: 'car_c', gridX: 3, gridY: 4, length: 2, orientation: 'horizontal', color: COLORS.yellow, isPlayer: false },
    ],
  },

  // Level 3: More cars, tighter puzzle
  {
    levelNumber: 3,
    name: 'Rush Hour',
    exitRow: 2,
    exitCol: 6,
    cars: [
      { id: 'player', gridX: 0, gridY: 2, length: 2, orientation: 'horizontal', color: COLORS.red, isPlayer: true },
      { id: 'car_a', gridX: 3, gridY: 0, length: 2, orientation: 'vertical', color: COLORS.blue, isPlayer: false },
      { id: 'car_b', gridX: 2, gridY: 2, length: 2, orientation: 'horizontal', color: COLORS.green, isPlayer: false },
      { id: 'car_c', gridX: 4, gridY: 1, length: 3, orientation: 'vertical', color: COLORS.purple, isPlayer: false },
      { id: 'car_d', gridX: 0, gridY: 4, length: 2, orientation: 'horizontal', color: COLORS.orange, isPlayer: false },
      { id: 'car_e', gridX: 4, gridY: 4, length: 2, orientation: 'vertical', color: COLORS.teal, isPlayer: false },
    ],
  },

  // Level 4: Complex multi-step solution
  {
    levelNumber: 4,
    name: 'Gridlock',
    exitRow: 2,
    exitCol: 6,
    cars: [
      { id: 'player', gridX: 0, gridY: 2, length: 2, orientation: 'horizontal', color: COLORS.red, isPlayer: true },
      { id: 'car_a', gridX: 2, gridY: 0, length: 3, orientation: 'vertical', color: COLORS.blue, isPlayer: false },
      { id: 'car_b', gridX: 3, gridY: 2, length: 2, orientation: 'horizontal', color: COLORS.green, isPlayer: false },
      { id: 'car_c', gridX: 5, gridY: 0, length: 3, orientation: 'vertical', color: COLORS.purple, isPlayer: false },
      { id: 'car_d', gridX: 0, gridY: 3, length: 2, orientation: 'vertical', color: COLORS.orange, isPlayer: false },
      { id: 'car_e', gridX: 3, gridY: 4, length: 3, orientation: 'horizontal', color: COLORS.yellow, isPlayer: false },
      { id: 'car_f', gridX: 1, gridY: 5, length: 2, orientation: 'horizontal', color: COLORS.pink, isPlayer: false },
    ],
  },

  // Level 5: Full parking lot chaos
  {
    levelNumber: 5,
    name: 'Parking Chaos',
    exitRow: 2,
    exitCol: 6,
    cars: [
      { id: 'player', gridX: 0, gridY: 2, length: 2, orientation: 'horizontal', color: COLORS.red, isPlayer: true },
      { id: 'car_a', gridX: 3, gridY: 0, length: 3, orientation: 'vertical', color: COLORS.blue, isPlayer: false },
      { id: 'car_b', gridX: 2, gridY: 2, length: 2, orientation: 'horizontal', color: COLORS.green, isPlayer: false },
      { id: 'car_c', gridX: 4, gridY: 0, length: 2, orientation: 'vertical', color: COLORS.purple, isPlayer: false },
      { id: 'car_d', gridX: 0, gridY: 0, length: 2, orientation: 'vertical', color: COLORS.orange, isPlayer: false },
      { id: 'car_e', gridX: 4, gridY: 3, length: 2, orientation: 'horizontal', color: COLORS.teal, isPlayer: false },
      { id: 'car_f', gridX: 0, gridY: 4, length: 3, orientation: 'horizontal', color: COLORS.yellow, isPlayer: false },
      { id: 'car_g', gridX: 5, gridY: 3, length: 3, orientation: 'vertical', color: COLORS.navy, isPlayer: false },
      { id: 'car_h', gridX: 3, gridY: 4, length: 2, orientation: 'vertical', color: COLORS.pink, isPlayer: false },
    ],
  },
];
