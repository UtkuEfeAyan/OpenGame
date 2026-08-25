import Phaser from 'phaser';

export type GridPoint = {
  gridX: number;
  gridY: number;
};

export type Direction = 'up' | 'down' | 'left' | 'right';

export enum CellType {
  EMPTY = 0,
  WALL = 1,
  FLOOR = 2,
  GOAL = 3,
  HAZARD = 4,
  SPAWN = 5,
  SPECIAL = 6,
  ICE = 7,
  PORTAL = 8,
}

// ============================================================================
// PLATFORMER UTILS - Shared utilities for side-scrolling platformer games
// ============================================================================

// ============================================================================
// SAFE AUDIO LOADING
// ============================================================================

export const safeAddSound = (
  scene: Phaser.Scene,
  key: string,
  config?: Phaser.Types.Sound.SoundConfig,
): Phaser.Sound.BaseSound | undefined => {
  if (!scene.cache.audio.exists(key)) {
    return undefined;
  }
  try {
    return scene.sound.add(key, config);
  } catch (e) {
    console.warn(`Failed to add sound: ${key}`, e);
    return undefined;
  }
};

export const audioExists = (scene: Phaser.Scene, key: string): boolean => {
  return scene.cache.audio.exists(key);
};

export const textureExists = (scene: Phaser.Scene, key: string): boolean => {
  return scene.textures.exists(key);
};

export const scaleToCell = (
  sprite: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image,
  cellSize: number,
  padding: number = 0,
): void => {
  const maxSize = Math.max(1, cellSize - padding * 2);
  const sourceWidth = sprite.width || 1;
  const sourceHeight = sprite.height || 1;
  const scale = Math.min(maxSize / sourceWidth, maxSize / sourceHeight);
  sprite.setScale(scale);
};

export const worldToGrid = (
  worldX: number,
  worldY: number,
  cellSize: number,
  offsetX: number = 0,
  offsetY: number = 0,
): GridPoint => {
  return {
    gridX: Math.floor((worldX - offsetX) / cellSize),
    gridY: Math.floor((worldY - offsetY) / cellSize),
  };
};

export const getDirectionDelta = (direction: Direction): GridPoint => {
  switch (direction) {
    case 'up':
      return { gridX: 0, gridY: -1 };
    case 'down':
      return { gridX: 0, gridY: 1 };
    case 'left':
      return { gridX: -1, gridY: 0 };
    case 'right':
      return { gridX: 1, gridY: 0 };
  }
};

export const getDirection = (
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
): Direction | null => {
  const dx = toX - fromX;
  const dy = toY - fromY;
  if (dx === 0 && dy === -1) return 'up';
  if (dx === 0 && dy === 1) return 'down';
  if (dx === -1 && dy === 0) return 'left';
  if (dx === 1 && dy === 0) return 'right';
  return null;
};

// ============================================================================
// ANIMATION ORIGIN SYSTEM
// ============================================================================

export const resetOriginAndOffset = (
  sprite: Phaser.GameObjects.Sprite,
  facingDirection: 'left' | 'right' | 'up' | 'down',
): void => {
  if (
    facingDirection !== 'up' &&
    facingDirection !== 'down' &&
    facingDirection !== 'left' &&
    facingDirection !== 'right'
  ) {
    throw new Error(
      'resetOriginAndOffset: facingDirection must be up, down, left, or right',
    );
  }

  const targetDisplayHeight = (sprite as any)._targetDisplayHeight;
  if (targetDisplayHeight && sprite.height > 0) {
    const newScale = targetDisplayHeight / sprite.height;
    sprite.setScale(newScale);
  }

  let baseOriginX = 0.5;
  let baseOriginY = 1.0;
  const animationsData = sprite.scene?.cache?.json?.get('animations');
  if (animationsData?.anims) {
    const currentAnim = sprite.anims?.currentAnim;
    if (currentAnim) {
      const animConfig = animationsData.anims.find(
        (anim: any) => anim.key === currentAnim.key,
      );
      if (animConfig) {
        baseOriginX = animConfig.originX ?? 0.5;
        baseOriginY = animConfig.originY ?? 1.0;
      }
    }
  }

  const animOriginX =
    facingDirection === 'left' ? 1 - baseOriginX : baseOriginX;
  const animOriginY = baseOriginY;

  sprite.setOrigin(animOriginX, animOriginY);

  const body = sprite.body as Phaser.Physics.Arcade.Body | undefined;
  if (!body) return;

  const unscaledBodyWidth = body.sourceWidth;
  const unscaledBodyHeight = body.sourceHeight;

  const offsetX = sprite.width * animOriginX - unscaledBodyWidth / 2;
  const offsetY = sprite.height * animOriginY - unscaledBodyHeight;

  body.setOffset(offsetX, offsetY);
};

// ============================================================================
// SPRITE SCALING SYSTEM
// ============================================================================

export const initScale = (
  sprite: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image,
  origin: { x: number; y: number },
  maxDisplayWidth?: number,
  maxDisplayHeight?: number,
  bodyWidthFactorToDisplayWidth?: number,
  bodyHeightFactorToDisplayHeight?: number,
): void => {
  sprite.setOrigin(origin.x, origin.y);

  (sprite as any)._initWidth = sprite.width;
  (sprite as any)._initHeight = sprite.height;

  let displayScale: number;
  let displayHeight: number;
  let displayWidth: number;

  if (maxDisplayHeight && maxDisplayWidth) {
    if (sprite.height / sprite.width > maxDisplayHeight / maxDisplayWidth) {
      displayHeight = maxDisplayHeight;
      displayScale = maxDisplayHeight / sprite.height;
      displayWidth = sprite.width * displayScale;
    } else {
      displayWidth = maxDisplayWidth;
      displayScale = maxDisplayWidth / sprite.width;
      displayHeight = sprite.height * displayScale;
    }
  } else if (maxDisplayHeight) {
    displayHeight = maxDisplayHeight;
    displayScale = maxDisplayHeight / sprite.height;
    displayWidth = sprite.width * displayScale;
  } else if (maxDisplayWidth) {
    displayWidth = maxDisplayWidth;
    displayScale = maxDisplayWidth / sprite.width;
    displayHeight = sprite.height * displayScale;
  } else {
    throw new Error(
      'initScale: maxDisplayHeight and maxDisplayWidth cannot both be undefined',
    );
  }

  (sprite as any)._targetDisplayHeight = displayHeight;
  sprite.setScale(displayScale);

  const widthFactor = bodyWidthFactorToDisplayWidth ?? 1.0;
  const heightFactor = bodyHeightFactorToDisplayHeight ?? 1.0;

  const displayBodyWidth = displayWidth * widthFactor;
  const displayBodyHeight = displayHeight * heightFactor;

  if (sprite.body instanceof Phaser.Physics.Arcade.Body) {
    const unscaledBodyWidth = displayBodyWidth / displayScale;
    const unscaledBodyHeight = displayBodyHeight / displayScale;
    sprite.body.setSize(unscaledBodyWidth, unscaledBodyHeight);
    const unscaledOffsetX =
      sprite.width * origin.x - unscaledBodyWidth * origin.x;
    const unscaledOffsetY =
      sprite.height * origin.y - unscaledBodyHeight * origin.y;
    sprite.body.setOffset(unscaledOffsetX, unscaledOffsetY);
  } else if (sprite.body instanceof Phaser.Physics.Arcade.StaticBody) {
    sprite.body.setSize(displayBodyWidth, displayBodyHeight);
    const displayTopLeft = sprite.getTopLeft();
    const bodyPositionX =
      displayTopLeft.x +
      (sprite.displayWidth * origin.x - displayBodyWidth * origin.x);
    const bodyPositionY =
      displayTopLeft.y +
      (sprite.displayHeight * origin.y - displayBodyHeight * origin.y);
    sprite.body.position.set(bodyPositionX, bodyPositionY);
  }
};

// ============================================================================
// COLLISION SYSTEM (Fixes Phaser parameter order bug)
// ============================================================================

export const addCollider = (
  scene: Phaser.Scene,
  object1: Phaser.Types.Physics.Arcade.ArcadeColliderType,
  object2: Phaser.Types.Physics.Arcade.ArcadeColliderType,
  collideCallback?: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
  processCallback?: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
  callbackContext?: any,
): Phaser.Physics.Arcade.Collider => {
  if (shouldSwap(object1, object2)) {
    return scene.physics.add.collider(
      object1,
      object2,
      (obj1: any, obj2: any) => {
        collideCallback?.call(callbackContext, obj2, obj1);
      },
      (obj1: any, obj2: any) => {
        return processCallback?.call(callbackContext, obj2, obj1);
      },
      callbackContext,
    );
  } else {
    return scene.physics.add.collider(
      object1,
      object2,
      collideCallback,
      processCallback,
      callbackContext,
    );
  }
};

export const addOverlap = (
  scene: Phaser.Scene,
  object1: Phaser.Types.Physics.Arcade.ArcadeColliderType,
  object2: Phaser.Types.Physics.Arcade.ArcadeColliderType,
  collideCallback?: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
  processCallback?: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
  callbackContext?: any,
): Phaser.Physics.Arcade.Collider => {
  if (shouldSwap(object1, object2)) {
    return scene.physics.add.overlap(
      object1,
      object2,
      (obj1: any, obj2: any) => {
        collideCallback?.call(callbackContext, obj2, obj1);
      },
      (obj1: any, obj2: any) => {
        return processCallback?.call(callbackContext, obj2, obj1);
      },
      callbackContext,
    );
  } else {
    return scene.physics.add.overlap(
      object1,
      object2,
      collideCallback,
      processCallback,
      callbackContext,
    );
  }
};

const shouldSwap = (object1: any, object2: any): boolean => {
  const object1IsPhysicsGroup =
    object1 &&
    (object1 as any).isParent &&
    !((object1 as any).physicsType === undefined);
  const object1IsTilemap = object1 && (object1 as any).isTilemap;
  const object2IsPhysicsGroup =
    object2 &&
    (object2 as any).isParent &&
    !((object2 as any).physicsType === undefined);
  const object2IsTilemap = object2 && (object2 as any).isTilemap;

  return (
    (object1IsPhysicsGroup && !object2IsPhysicsGroup && !object2IsTilemap) ||
    (object1IsTilemap && !object2IsPhysicsGroup && !object2IsTilemap) ||
    (object1IsTilemap && object2IsPhysicsGroup)
  );
};

// ============================================================================
// UI HELPERS
// ============================================================================

export const initUIDom = (
  scene: Phaser.Scene,
  html: string,
): Phaser.GameObjects.DOMElement => {
  const dom = scene.add
    .dom(0, 0, 'div', 'width: 100%; height: 100%;')
    .setHTML(html);
  dom.pointerEvents = 'none';
  dom.setOrigin(0, 0);
  dom.setScrollFactor(0);
  return dom;
};

export const createDecoration = (
  scene: Phaser.Scene,
  group: Phaser.GameObjects.Group,
  key: string,
  x: number,
  y: number,
  maxDisplayHeight: number,
): Phaser.GameObjects.Image => {
  const decoration = scene.add.image(x, y, key);
  initScale(decoration, { x: 0.5, y: 1.0 }, undefined, maxDisplayHeight);
  group.add(decoration);
  return decoration;
};

export const drawGridLines = (
  scene: Phaser.Scene,
  cols: number,
  rows: number,
  cellSize: number,
  offsetX: number,
  offsetY: number,
  color: number = 0xffffff,
  alpha: number = 0.2,
): Phaser.GameObjects.Graphics => {
  const graphics = scene.add.graphics();
  graphics.lineStyle(1, color, alpha);

  for (let x = 0; x <= cols; x++) {
    const worldX = offsetX + x * cellSize;
    graphics.lineBetween(worldX, offsetY, worldX, offsetY + rows * cellSize);
  }

  for (let y = 0; y <= rows; y++) {
    const worldY = offsetY + y * cellSize;
    graphics.lineBetween(offsetX, worldY, offsetX + cols * cellSize, worldY);
  }

  return graphics;
};

export const highlightCells = (
  scene: Phaser.Scene,
  cells: GridPoint[],
  cellSize: number,
  offsetX: number,
  offsetY: number,
  fillColor: number,
  fillAlpha: number,
  borderColor: number,
  borderAlpha: number,
): Phaser.GameObjects.Graphics => {
  const graphics = scene.add.graphics();
  graphics.lineStyle(2, borderColor, borderAlpha);
  graphics.fillStyle(fillColor, fillAlpha);

  for (const cell of cells) {
    const x = offsetX + cell.gridX * cellSize;
    const y = offsetY + cell.gridY * cellSize;
    graphics.fillRect(x, y, cellSize, cellSize);
    graphics.strokeRect(x, y, cellSize, cellSize);
  }

  return graphics;
};

export const highlightSelectedCell = (
  scene: Phaser.Scene,
  gridX: number,
  gridY: number,
  cellSize: number,
  offsetX: number,
  offsetY: number,
): Phaser.GameObjects.Graphics => {
  return highlightCells(
    scene,
    [{ gridX, gridY }],
    cellSize,
    offsetX,
    offsetY,
    0xffff00,
    0.15,
    0xffff00,
    0.7,
  );
};

export const showFloatingText = (
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  color: string = '#ffffff',
): Phaser.GameObjects.Text => {
  const label = scene.add.text(x, y, text, {
    fontFamily: 'monospace',
    fontSize: '20px',
    color,
    stroke: '#000000',
    strokeThickness: 4,
  });
  label.setOrigin(0.5);
  label.setDepth(200);
  scene.tweens.add({
    targets: label,
    y: y - 24,
    alpha: 0,
    duration: 1200,
    onComplete: () => label.destroy(),
  });
  return label;
};

// ============================================================================
// TEXTURE GENERATION HELPERS
// ============================================================================

export const generatePixelTexture = (
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  drawFn: (gfx: Phaser.GameObjects.Graphics) => void,
): void => {
  const gfx = scene.add.graphics();
  drawFn(gfx);
  // Graphics.generateTexture returns the Graphics instance, not a CanvasTexture
  gfx.generateTexture(key, width, height);
  gfx.destroy();
};

// ============================================================================
// TILEMAP HELPERS
// ============================================================================

export const createTilemapFromGrid = (
  scene: Phaser.Scene,
  grid: number[][],
  tileSize: number,
  textureKey: string,
  offsetX: number = 0,
  offsetY: number = 0,
): Phaser.GameObjects.Group => {
  const group = scene.physics.add.staticGroup();
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      const tile = grid[y][x];
      if (tile === 0) continue;
      const worldX = offsetX + x * tileSize + tileSize / 2;
      const worldY = offsetY + y * tileSize + tileSize / 2;
      const sprite = scene.add.image(worldX, worldY, textureKey);
      sprite.setDisplaySize(tileSize, tileSize);
      group.add(sprite);
      const body = sprite.body as Phaser.Physics.Arcade.StaticBody;
      body.setSize(tileSize, tileSize);
      body.updateFromGameObject();
    }
  }
  return group;
};

// ============================================================================
// MATH HELPERS
// ============================================================================

export const clamp = (value: number, min: number, max: number): number => {
  return Math.max(min, Math.min(max, value));
};

export const lerp = (a: number, b: number, t: number): number => {
  return a + (b - a) * t;
};

export const distance = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
};

export const manhattanDistance = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number => {
  return Math.abs(x2 - x1) + Math.abs(y2 - y1);
};

export const getCellsInDirection = (
  startX: number,
  startY: number,
  direction: Direction,
  distanceCount: number,
): GridPoint[] => {
  const delta = getDirectionDelta(direction);
  const cells: GridPoint[] = [];
  for (let i = 1; i <= distanceCount; i++) {
    cells.push({
      gridX: startX + delta.gridX * i,
      gridY: startY + delta.gridY * i,
    });
  }
  return cells;
};

export const getCellsInRadius = (
  centerX: number,
  centerY: number,
  radius: number,
): GridPoint[] => {
  const cells: GridPoint[] = [];
  for (let y = centerY - radius; y <= centerY + radius; y++) {
    for (let x = centerX - radius; x <= centerX + radius; x++) {
      if (distance(centerX, centerY, x, y) <= radius) {
        cells.push({ gridX: x, gridY: y });
      }
    }
  }
  return cells;
};

export const floodFill = (
  grid: number[][],
  startX: number,
  startY: number,
  isPassable: (value: number, x: number, y: number) => boolean = () => true,
): GridPoint[] => {
  if (!grid[startY] || grid[startY][startX] === undefined) return [];
  const visited = new Set<string>();
  const queue: GridPoint[] = [{ gridX: startX, gridY: startY }];
  const result: GridPoint[] = [];

  while (queue.length > 0) {
    const cell = queue.shift()!;
    const key = `${cell.gridX},${cell.gridY}`;
    if (visited.has(key)) continue;
    visited.add(key);

    const value = grid[cell.gridY]?.[cell.gridX];
    if (value === undefined || !isPassable(value, cell.gridX, cell.gridY))
      continue;

    result.push(cell);
    queue.push(
      { gridX: cell.gridX + 1, gridY: cell.gridY },
      { gridX: cell.gridX - 1, gridY: cell.gridY },
      { gridX: cell.gridX, gridY: cell.gridY + 1 },
      { gridX: cell.gridX, gridY: cell.gridY - 1 },
    );
  }

  return result;
};

export const findPath = (
  grid: number[][],
  startX: number,
  startY: number,
  targetX: number,
  targetY: number,
  isPassable: (value: number, x: number, y: number) => boolean = () => true,
): GridPoint[] => {
  const startKey = `${startX},${startY}`;
  const targetKey = `${targetX},${targetY}`;
  const queue: GridPoint[] = [{ gridX: startX, gridY: startY }];
  const cameFrom = new Map<string, string | null>();
  cameFrom.set(startKey, null);

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentKey = `${current.gridX},${current.gridY}`;
    if (currentKey === targetKey) break;

    const neighbors: GridPoint[] = [
      { gridX: current.gridX + 1, gridY: current.gridY },
      { gridX: current.gridX - 1, gridY: current.gridY },
      { gridX: current.gridX, gridY: current.gridY + 1 },
      { gridX: current.gridX, gridY: current.gridY - 1 },
    ];

    for (const neighbor of neighbors) {
      const neighborKey = `${neighbor.gridX},${neighbor.gridY}`;
      if (cameFrom.has(neighborKey)) continue;
      const value = grid[neighbor.gridY]?.[neighbor.gridX];
      if (
        value === undefined ||
        !isPassable(value, neighbor.gridX, neighbor.gridY)
      )
        continue;
      cameFrom.set(neighborKey, currentKey);
      queue.push(neighbor);
    }
  }

  if (!cameFrom.has(targetKey)) return [];

  const path: GridPoint[] = [];
  let currentKey: string | null = targetKey;
  while (currentKey) {
    const [gridX, gridY] = currentKey.split(',').map(Number);
    path.push({ gridX, gridY });
    currentKey = cameFrom.get(currentKey) ?? null;
  }

  return path.reverse();
};

// ============================================================================
// PHYSICS HELPERS
// ============================================================================

export const isOnGround = (sprite: Phaser.GameObjects.Sprite): boolean => {
  const body = sprite.body as Phaser.Physics.Arcade.Body;
  if (!body) return false;
  return body.blocked.down || body.touching.down;
};

export const faceDirection = (
  sprite: Phaser.GameObjects.Sprite,
  direction: 'left' | 'right',
): void => {
  sprite.setFlipX(direction === 'left');
};

/** Bottom-anchored hitbox for Kenney Side-view character sprites. */
export const configureSideSprite = (
  sprite: Phaser.Physics.Arcade.Sprite,
  displayWidth: number,
  displayHeight: number,
  bodyWidth: number,
  bodyHeight: number,
): void => {
  sprite.setOrigin(0.5, 1);
  sprite.setDisplaySize(displayWidth, displayHeight);
  const body = sprite.body as Phaser.Physics.Arcade.Body;
  const offsetX = sprite.width * 0.5 - bodyWidth * 0.5;
  const offsetY = sprite.height - bodyHeight;
  body.setSize(bodyWidth, bodyHeight);
  body.setOffset(offsetX, offsetY);
};
