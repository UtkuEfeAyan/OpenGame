export type EnemyType = 'crawler' | 'flyer' | 'turret' | 'boss';

export interface EnemySpawn {
  type: EnemyType;
  x: number;
  y: number;
  patrolDistance?: number;
}

export interface StarSpawn {
  x: number;
  y: number;
}

export interface PowerUpSpawn {
  type: 'doubleJump';
  x: number;
  y: number;
}

export interface SavePointSpawn {
  x: number;
  y: number;
}

export interface RoomTransition {
  toRoom: number;
  direction: 'left' | 'right' | 'up' | 'down';
  triggerX: number;
  triggerY: number;
  spawnX: number;
  spawnY: number;
}

export interface RoomData {
  id: number;
  name: string;
  widthTiles: number;
  heightTiles: number;
  grid: number[][];
  enemies: EnemySpawn[];
  stars: StarSpawn[];
  powerUps: PowerUpSpawn[];
  savePoints: SavePointSpawn[];
  transitions: RoomTransition[];
  playerStart: { x: number; y: number };
}

// Tile key:
// 0 = empty
// 1 = solid ground/wall
// 2 = one-way platform

const W = 1;
const _ = 0;
const P = 2;

function buildRoom(
  id: number,
  name: string,
  ascii: string[],
  enemies: EnemySpawn[] = [],
  stars: StarSpawn[] = [],
  powerUps: PowerUpSpawn[] = [],
  savePoints: SavePointSpawn[] = [],
  transitions: RoomTransition[] = [],
  playerStart: { x: number; y: number } = { x: 2, y: 2 },
): RoomData {
  const height = ascii.length;
  const width = ascii[0].length;
  const grid: number[][] = [];
  for (let y = 0; y < height; y++) {
    const row: number[] = [];
    for (let x = 0; x < width; x++) {
      const char = ascii[y][x];
      if (char === 'W' || char === '#') row.push(W);
      else if (char === 'P' || char === '=') row.push(P);
      else row.push(_);
    }
    grid.push(row);
  }
  return {
    id,
    name,
    widthTiles: width,
    heightTiles: height,
    grid,
    enemies,
    stars,
    powerUps,
    savePoints,
    transitions,
    playerStart,
  };
}

// Helper to build a 40-character wide string
const wall = 'W';
const space = '_';
const platform = 'P';
const emptyRow = (): string => `${wall}${space.repeat(38)}${wall}`;
const fullWall = (): string => 'W'.repeat(40);

/** Punch openings into a full wall/empty row so room transitions are reachable. */
const rowWithHoles = (base: string, holes: number[]): string => {
  const chars = base.split('');
  for (const x of holes) {
    if (x >= 0 && x < chars.length) {
      chars[x] = space;
    }
  }
  return chars.join('');
};

// Room 0: Sunny Cavern
const room0 = buildRoom(
  0,
  'Sunny Cavern',
  [
    fullWall(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    `${wall}${space.repeat(18)}${platform.repeat(3)}${space.repeat(17)}${wall}`,
    `${wall}${space.repeat(18)}${wall.repeat(3)}${space.repeat(17)}${wall}`,
    emptyRow(),
    `${wall}${space.repeat(10)}${platform.repeat(3)}${space.repeat(25)}${wall}`,
    `${wall}${space.repeat(10)}${wall.repeat(3)}${space.repeat(25)}${wall}`,
    emptyRow(),
    `${wall}${space.repeat(28)}${platform.repeat(3)}${space.repeat(7)}${wall}`,
    `${wall}${space.repeat(28)}${wall.repeat(3)}${space.repeat(7)}${wall}`,
    emptyRow(),
    `${wall}${space.repeat(5)}${platform.repeat(3)}${space.repeat(30)}${wall}`,
    `${wall}${space.repeat(5)}${wall.repeat(3)}${space.repeat(30)}${wall}`,
    emptyRow(),
    emptyRow(),
    emptyRow(),
    // Door opening on the right wall into room 1
    rowWithHoles(emptyRow(), [39]),
    emptyRow(),
    emptyRow(),
    fullWall(),
  ],
  [{ type: 'crawler', x: 28, y: 21, patrolDistance: 5 }],
  [
    { x: 10, y: 14 },
    { x: 20, y: 9 },
  ],
  [],
  [{ x: 3, y: 21 }],
  [
    {
      toRoom: 1,
      direction: 'right',
      triggerX: 39,
      triggerY: 20,
      spawnX: 1,
      spawnY: 20,
    },
  ],
  { x: 3, y: 20 },
);

// Room 1: Fungal Tunnels
const room1 = buildRoom(
  1,
  'Fungal Tunnels',
  [
    // Ceiling shaft opening up to room 2
    rowWithHoles(fullWall(), [36]),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    `${wall}${space.repeat(23)}${platform.repeat(3)}${space.repeat(12)}${wall}`,
    `${wall}${space.repeat(23)}${wall.repeat(3)}${space.repeat(12)}${wall}`,
    emptyRow(),
    `${wall}${space.repeat(17)}${platform.repeat(3)}${space.repeat(18)}${wall}`,
    `${wall}${space.repeat(17)}${wall.repeat(3)}${space.repeat(18)}${wall}`,
    emptyRow(),
    `${wall}${space.repeat(13)}${platform.repeat(3)}${space.repeat(22)}${wall}`,
    `${wall}${space.repeat(13)}${wall.repeat(3)}${space.repeat(22)}${wall}`,
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    // Door openings: left to room 0, keep climb path under the shaft
    rowWithHoles(emptyRow(), [0]),
    emptyRow(),
    emptyRow(),
    fullWall(),
  ],
  [
    { type: 'crawler', x: 15, y: 21, patrolDistance: 4 },
    { type: 'flyer', x: 26, y: 10, patrolDistance: 5 },
    { type: 'crawler', x: 32, y: 12, patrolDistance: 4 },
  ],
  [
    { x: 8, y: 13 },
    { x: 18, y: 8 },
    { x: 34, y: 20 },
  ],
  [{ type: 'doubleJump', x: 20, y: 5 }],
  [{ x: 3, y: 21 }],
  [
    {
      toRoom: 0,
      direction: 'left',
      triggerX: 0,
      triggerY: 20,
      spawnX: 37,
      spawnY: 20,
    },
    {
      toRoom: 2,
      direction: 'up',
      triggerX: 36,
      triggerY: 0,
      spawnX: 36,
      spawnY: 22,
    },
  ],
  { x: 1, y: 20 },
);

// Room 2: Crystal Shaft
const room2 = buildRoom(
  2,
  'Crystal Shaft',
  [
    fullWall(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    // Door opening on the right wall into the boss arena
    rowWithHoles(emptyRow(), [39]),
    // Exactly 40 chars: open edge at x=39 for the boss door
    `${wall}${space.repeat(22)}${platform.repeat(16)}${space}`,
    `${wall}${space.repeat(22)}${platform.repeat(16)}${space}`,
    emptyRow(),
    emptyRow(),
    `${wall}${space.repeat(16)}${platform.repeat(5)}${space.repeat(17)}${wall}`,
    emptyRow(),
    // Floor shaft opening down to room 1
    rowWithHoles(fullWall(), [36]),
  ],
  [
    { type: 'crawler', x: 10, y: 21, patrolDistance: 4 },
    { type: 'turret', x: 28, y: 16 },
    { type: 'flyer', x: 20, y: 12, patrolDistance: 4 },
  ],
  [
    { x: 6, y: 20 },
    { x: 23, y: 16 },
  ],
  [],
  [{ x: 2, y: 21 }],
  [
    {
      toRoom: 1,
      direction: 'down',
      triggerX: 36,
      triggerY: 23,
      spawnX: 36,
      spawnY: 1,
    },
    {
      toRoom: 3,
      direction: 'right',
      triggerX: 39,
      triggerY: 16,
      spawnX: 1,
      spawnY: 14,
    },
  ],
  { x: 36, y: 22 },
);

// Room 3: Boss Arena
const room3 = buildRoom(
  3,
  'Boss Arena',
  [
    fullWall(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    // Door opening on the left wall back to room 2
    rowWithHoles(emptyRow(), [0]),
    fullWall(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    emptyRow(),
    fullWall(),
  ],
  [{ type: 'boss', x: 20, y: 14, patrolDistance: 8 }],
  [{ x: 36, y: 14 }],
  [],
  [{ x: 4, y: 14 }],
  [
    {
      toRoom: 2,
      direction: 'left',
      triggerX: 0,
      triggerY: 14,
      spawnX: 37,
      spawnY: 16,
    },
  ],
  { x: 1, y: 14 },
);

export const ROOMS: RoomData[] = [room0, room1, room2, room3];
