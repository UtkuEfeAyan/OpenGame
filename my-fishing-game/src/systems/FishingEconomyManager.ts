/**
 * ============================================================================
 * FISHING ECONOMY MANAGER - Currencies, rods, catches, boosts & prestige
 * ============================================================================
 *
 * A thin, game-specific wrapper around the generic GameDataManager singleton.
 * Owns all persistence keys for the idle-fishing economy so the rest of the
 * codebase never touches raw GameDataManager string keys directly.
 *
 * USAGE:
 *   const eco = FishingEconomyManager.getInstance();
 *   eco.addGold(50);
 *   eco.buyRod('bamboo');
 *   eco.getActiveRod(); // RodDef
 *
 * Autosaves to localStorage after every mutating call.
 */

import { GameDataManager } from './GameDataManager';
import {
  DEFAULT_ROD_ID,
  DEFAULT_FISH_ID,
  ROD_ROSTER,
  getRodDef,
  getFishDef,
  type RodDef,
  FISH_ROSTER,
  type FishDef,
} from '../data/FishRoster';

const SAVE_SLOT = 'opengame_fishing_save_v1';

/** Choice-history key holding the comma-separated equipped fish ids. */
const EQUIPPED_FISH_KEY = 'equippedFishIds';

/** Lifetime gold earned required before the first prestige becomes available. */
const PRESTIGE_UNLOCK_LIFETIME_GOLD = 5000;
/** Divides lifetime gold to compute Captain Points on prestige. */
const PRESTIGE_GOLD_DIVISOR = 2000;
/** Permanent % bonus to gold/diamond gains per Captain Point. */
const PRESTIGE_BONUS_PER_POINT = 0.05;

export class FishingEconomyManager {
  private static instance: FishingEconomyManager;
  private gd: GameDataManager;
  private initialized = false;

  private constructor() {
    this.gd = GameDataManager.getInstance();
  }

  static getInstance(): FishingEconomyManager {
    if (!FishingEconomyManager.instance) {
      FishingEconomyManager.instance = new FishingEconomyManager();
    }
    return FishingEconomyManager.instance;
  }

  /** Call once at boot. Loads any existing save and seeds defaults on first run. */
  init(): void {
    if (this.initialized) return;
    this.initialized = true;
    this.gd.loadFromStorage(SAVE_SLOT);

    if (!this.gd.getFlag('economy_seeded')) {
      this.gd.setFlag('economy_seeded', true);
      this.gd.set('gold', 50);
      this.gd.set('diamonds', 10);
      this.gd.setFlag(this.rodOwnedFlag(DEFAULT_ROD_ID), true);
      this.gd.recordChoice('activeRodId', DEFAULT_ROD_ID);
      this.gd.setFlag(this.fishUnlockedFlag(DEFAULT_FISH_ID), true);
      this.gd.recordChoice(EQUIPPED_FISH_KEY, DEFAULT_FISH_ID);
      this.save();
    }

    // Saves made before fish unlocks existed (and any state where the roster
    // ended up empty) still need a starter species, or clicking does nothing.
    if (this.getUnlockedFish().length === 0) {
      this.gd.setFlag(this.fishUnlockedFlag(DEFAULT_FISH_ID), true);
      this.gd.recordChoice(EQUIPPED_FISH_KEY, DEFAULT_FISH_ID);
      this.save();
    }
  }

  private save(): void {
    this.gd.saveToStorage(SAVE_SLOT);
  }

  // -- Currencies --

  getGold(): number {
    return this.gd.get('gold', 0);
  }

  getDiamonds(): number {
    return this.gd.get('diamonds', 0);
  }

  /** Multiplier from prestige Captain Points + any active timed boost. */
  getRewardMultiplier(): number {
    let mult = 1 + this.getCaptainPoints() * PRESTIGE_BONUS_PER_POINT;
    if (this.isBoostActive()) mult *= 2;
    return mult;
  }

  addGold(amount: number, applyMultiplier: boolean = true): number {
    const final = Math.round(
      amount * (applyMultiplier ? this.getRewardMultiplier() : 1),
    );
    this.gd.addTo('gold', final);
    this.gd.addTo('lifetimeGold', final);
    this.save();
    return final;
  }

  addDiamonds(amount: number, applyMultiplier: boolean = true): number {
    const final = Math.round(
      amount * (applyMultiplier ? this.getRewardMultiplier() : 1),
    );
    this.gd.addTo('diamonds', final);
    this.save();
    return final;
  }

  spendGold(amount: number): boolean {
    if (this.getGold() < amount) return false;
    this.gd.addTo('gold', -amount);
    this.save();
    return true;
  }

  spendDiamonds(amount: number): boolean {
    if (this.getDiamonds() < amount) return false;
    this.gd.addTo('diamonds', -amount);
    this.save();
    return true;
  }

  getLifetimeGold(): number {
    return this.gd.get('lifetimeGold', 0);
  }

  // -- Rods --

  private rodOwnedFlag(rodId: string): string {
    return `rod_owned_${rodId}`;
  }

  isRodOwned(rodId: string): boolean {
    return this.gd.getFlag(this.rodOwnedFlag(rodId));
  }

  getOwnedRods(): RodDef[] {
    return ROD_ROSTER.filter((r) => this.isRodOwned(r.id));
  }

  getActiveRodId(): string {
    return this.gd.getChoice('activeRodId') ?? DEFAULT_ROD_ID;
  }

  getActiveRod(): RodDef {
    return getRodDef(this.getActiveRodId());
  }

  /** Attempt to buy a rod. Returns true on success. */
  buyRod(rodId: string): boolean {
    if (this.isRodOwned(rodId)) return false;
    const rod = getRodDef(rodId);
    const canAfford =
      rod.currency === 'gold'
        ? this.getGold() >= rod.cost
        : this.getDiamonds() >= rod.cost;
    if (!canAfford) return false;

    if (rod.currency === 'gold') {
      this.gd.addTo('gold', -rod.cost);
    } else {
      this.gd.addTo('diamonds', -rod.cost);
    }
    this.gd.setFlag(this.rodOwnedFlag(rodId), true);
    this.equipRod(rodId);
    this.save();
    return true;
  }

  /** Instantly unlock a rod for free (used by the rod-unlock ad reward). */
  unlockRodFree(rodId: string): void {
    this.gd.setFlag(this.rodOwnedFlag(rodId), true);
    this.equipRod(rodId);
    this.save();
  }

  equipRod(rodId: string): void {
    if (!this.isRodOwned(rodId)) return;
    this.gd.recordChoice('activeRodId', rodId);
    this.save();
  }

  // -- Fish unlocks & equipped roster --

  private fishUnlockedFlag(fishId: string): string {
    return `fish_unlocked_${fishId}`;
  }

  isFishUnlocked(fishId: string): boolean {
    return this.gd.getFlag(this.fishUnlockedFlag(fishId));
  }

  getUnlockedFish(): FishDef[] {
    return FISH_ROSTER.filter((f) => this.isFishUnlocked(f.id));
  }

  /** Attempt to buy a fish species with gold. Returns true on success. */
  buyFish(fishId: string): boolean {
    const fish = getFishDef(fishId);
    if (!fish || this.isFishUnlocked(fishId)) return false;
    if (!this.spendGold(fish.unlockCost)) return false;

    this.gd.setFlag(this.fishUnlockedFlag(fishId), true);
    // Auto-equip when there is a free slot, so a purchase is instantly useful.
    if (this.getEquippedFishIds().length < this.getActiveRod().fishSlots) {
      this.equipFish(fishId);
    }
    this.save();
    return true;
  }

  /** Equipped species ids, clamped to the active rod's slot count. */
  getEquippedFishIds(): string[] {
    const raw = this.gd.getChoice(EQUIPPED_FISH_KEY) ?? '';
    const ids = raw
      .split(',')
      .filter((id) => id.length > 0 && this.isFishUnlocked(id));
    return ids.slice(0, this.getActiveRod().fishSlots);
  }

  getEquippedFish(): FishDef[] {
    return this.getEquippedFishIds()
      .map((id) => getFishDef(id))
      .filter((f): f is FishDef => !!f);
  }

  isFishEquipped(fishId: string): boolean {
    return this.getEquippedFishIds().includes(fishId);
  }

  private setEquippedFishIds(ids: string[]): void {
    this.gd.recordChoice(EQUIPPED_FISH_KEY, ids.join(','));
    this.save();
  }

  private equipFish(fishId: string): void {
    const ids = this.getEquippedFishIds();
    if (ids.includes(fishId)) return;
    this.setEquippedFishIds([...ids, fishId]);
  }

  /**
   * Toggle a species in/out of the rod's slots.
   * Returns false when equipping was rejected because every slot is full.
   */
  toggleEquip(fishId: string): boolean {
    if (!this.isFishUnlocked(fishId)) return false;
    const ids = this.getEquippedFishIds();

    if (ids.includes(fishId)) {
      this.setEquippedFishIds(ids.filter((id) => id !== fishId));
      return true;
    }
    if (ids.length >= this.getActiveRod().fishSlots) return false;

    this.setEquippedFishIds([...ids, fishId]);
    return true;
  }

  // -- Fish Dex --

  private catchCountKey(fishId: string): string {
    return `catch_count_${fishId}`;
  }

  getCatchCount(fishId: string): number {
    return this.gd.get(this.catchCountKey(fishId), 0);
  }

  isFishDiscovered(fishId: string): boolean {
    return this.getCatchCount(fishId) > 0;
  }

  recordCatch(fishId: string, count: number = 1): void {
    this.gd.addTo(this.catchCountKey(fishId), count);
    this.gd.addTo('totalFishCaught', count);
    this.save();
  }

  getTotalFishCaught(): number {
    return this.gd.get('totalFishCaught', 0);
  }

  getDiscoveredCount(): number {
    return FISH_ROSTER.filter((f) => this.isFishDiscovered(f.id)).length;
  }

  // -- Timed gold/diamond boost (from rewarded ads) --

  isBoostActive(): boolean {
    return this.gd.get('boostExpiresAt', 0) > Date.now();
  }

  getBoostRemainingMs(): number {
    return Math.max(0, this.gd.get('boostExpiresAt', 0) - Date.now());
  }

  applyBoost(durationSec: number): void {
    const newExpiry = Date.now() + durationSec * 1000;
    const current = this.gd.get('boostExpiresAt', 0);
    this.gd.set('boostExpiresAt', Math.max(current, newExpiry));
    this.save();
  }

  // -- Ad cooldowns --

  private adCooldownKey(placementId: string): string {
    return `ad_cooldown_${placementId}`;
  }

  isAdOnCooldown(placementId: string): boolean {
    return this.gd.get(this.adCooldownKey(placementId), 0) > Date.now();
  }

  getAdCooldownRemainingMs(placementId: string): number {
    return Math.max(
      0,
      this.gd.get(this.adCooldownKey(placementId), 0) - Date.now(),
    );
  }

  startAdCooldown(placementId: string, durationSec: number): void {
    this.gd.set(
      this.adCooldownKey(placementId),
      Date.now() + durationSec * 1000,
    );
    this.save();
  }

  hasClaimedFreeRodAd(): boolean {
    return this.gd.getFlag('claimed_free_rod_ad');
  }

  claimFreeRodAd(): void {
    this.gd.setFlag('claimed_free_rod_ad', true);
    this.unlockRodFree('bamboo');
    this.save();
  }

  // -- Prestige --

  getCaptainPoints(): number {
    return this.gd.get('captainPoints', 0);
  }

  canPrestige(): boolean {
    return this.getLifetimeGold() >= PRESTIGE_UNLOCK_LIFETIME_GOLD;
  }

  /** Captain Points the player would gain from prestiging right now. */
  previewPrestigeGain(): number {
    return Math.floor(
      Math.sqrt(this.getLifetimeGold() / PRESTIGE_GOLD_DIVISOR),
    );
  }

  getPrestigeBonusPercent(): number {
    return Math.round(this.getCaptainPoints() * PRESTIGE_BONUS_PER_POINT * 100);
  }

  /**
   * Perform prestige: reset gold + rods + lifetime gold, keep diamonds,
   * Fish Dex, and Captain Points (gains new ones from this run).
   */
  doPrestige(): number {
    const gained = this.previewPrestigeGain();
    if (gained <= 0) return 0;

    this.gd.addTo('captainPoints', gained);
    this.gd.set('gold', 50);
    this.gd.set('lifetimeGold', 0);
    this.gd.set('boostExpiresAt', 0);

    // Reset rod ownership back to the starter rod.
    for (const rod of ROD_ROSTER) {
      this.gd.setFlag(this.rodOwnedFlag(rod.id), rod.id === DEFAULT_ROD_ID);
    }
    this.gd.recordChoice('activeRodId', DEFAULT_ROD_ID);

    // Fish unlocks are the gold sink that drives a run, so they reset too.
    // Catch counts (the Fish Dex log) survive, as do diamonds.
    for (const fish of FISH_ROSTER) {
      this.gd.setFlag(
        this.fishUnlockedFlag(fish.id),
        fish.id === DEFAULT_FISH_ID,
      );
    }
    this.gd.recordChoice(EQUIPPED_FISH_KEY, DEFAULT_FISH_ID);

    this.save();
    return gained;
  }

  // -- Testing / debug --

  resetAll(): void {
    this.gd.reset();
    this.initialized = false;
    this.init();
  }
}

export type { RodDef, FishDef };
