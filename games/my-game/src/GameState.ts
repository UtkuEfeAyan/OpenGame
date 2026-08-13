const STORAGE_KEY = 'cast_and_cash_save';

export class GameState {
  private static instance: GameState;

  gold: number = 50;
  totalGoldEarned: number = 0;
  currentRodId: string = 'basic';
  currentHookId: string = 'basic';
  ownedRods: string[] = ['basic'];
  ownedHooks: string[] = ['basic'];
  ownedSkins: string[] = [];
  activeSkinId: string = '';
  fishCaught: Record<string, number> = {};
  achievementsClaimed: string[] = [];
  videosWatched: number = 0;
  videoSkinProgress: number = 0;
  goldMultiplierActive: boolean = false;

  private constructor() {}

  static getInstance(): GameState {
    if (!GameState.instance) {
      GameState.instance = new GameState();
      GameState.instance.load();
    }
    return GameState.instance;
  }

  getTotalFishCaught(): number {
    return Object.values(this.fishCaught).reduce((sum, c) => sum + c, 0);
  }

  getFishCount(fishId: string): number {
    return this.fishCaught[fishId] || 0;
  }

  addFishCaught(fishId: string, count: number = 1): void {
    this.fishCaught[fishId] = (this.fishCaught[fishId] || 0) + count;
    this.save();
  }

  addGold(amount: number): void {
    this.gold += amount;
    this.totalGoldEarned += amount;
    this.save();
  }

  spendGold(amount: number): boolean {
    if (this.gold >= amount) {
      this.gold -= amount;
      this.save();
      return true;
    }
    return false;
  }

  watchVideo(): void {
    this.videosWatched++;
    this.save();
  }

  save(): void {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          gold: this.gold,
          totalGoldEarned: this.totalGoldEarned,
          currentRodId: this.currentRodId,
          currentHookId: this.currentHookId,
          ownedRods: this.ownedRods,
          ownedHooks: this.ownedHooks,
          ownedSkins: this.ownedSkins,
          activeSkinId: this.activeSkinId,
          fishCaught: this.fishCaught,
          achievementsClaimed: this.achievementsClaimed,
          videosWatched: this.videosWatched,
          videoSkinProgress: this.videoSkinProgress,
        }),
      );
    } catch (e) {
      console.warn('Failed to save game state', e);
    }
  }

  private load(): void {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        Object.assign(this, parsed);
      }
    } catch (e) {
      console.warn('Failed to load game state', e);
    }
  }

  reset(): void {
    this.gold = 50;
    this.totalGoldEarned = 0;
    this.currentRodId = 'basic';
    this.currentHookId = 'basic';
    this.ownedRods = ['basic'];
    this.ownedHooks = ['basic'];
    this.ownedSkins = [];
    this.activeSkinId = '';
    this.fishCaught = {};
    this.achievementsClaimed = [];
    this.videosWatched = 0;
    this.videoSkinProgress = 0;
    this.goldMultiplierActive = false;
    this.save();
  }
}
