// Inventory + hotbar for ASHFALL VALE. Ten slots of stackable items, five of them on
// the hotbar the player reaches with keys 1–5. No item ever leaves the vale: counts
// only, no network, no storage.
import { ITEMS } from './config.js';

export const BAG_SLOTS = 10;
export const HOTBAR_SLOTS = 5;

export function createInventory() {
  return { slots: Array.from({ length: BAG_SLOTS }, () => null), selected: 0 };
}

export function addItem(inv, id, count = 1) {
  let left = count;
  for (const s of inv.slots) {
    if (s && s.id === id) { s.count += left; return left; }
  }
  for (let i = 0; i < inv.slots.length; i++) {
    if (!inv.slots[i]) { inv.slots[i] = { id, count: left }; return left; }
  }
  return 0; // bag full: nothing added
}

export function removeItem(inv, id, count = 1) {
  let left = count;
  for (let i = 0; i < inv.slots.length && left > 0; i++) {
    const s = inv.slots[i];
    if (s && s.id === id) {
      const take = Math.min(s.count, left);
      s.count -= take;
      left -= take;
      if (s.count <= 0) inv.slots[i] = null;
    }
  }
  return count - left;
}

export function countItem(inv, id) {
  let n = 0;
  for (const s of inv.slots) if (s && s.id === id) n += s.count;
  return n;
}

export function hasItems(inv, needs) {
  return Object.entries(needs).every(([id, n]) => countItem(inv, id) >= n);
}

export function consumeItems(inv, needs) {
  for (const [id, n] of Object.entries(needs)) removeItem(inv, id, n);
}

// The five hotbar slots are the first five bag slots. The selected one is the item
// in the player's hand (axe, torch, spear — or nothing).
export function selectedItem(inv) {
  const s = inv.slots[inv.selected];
  return s ? s.id : null;
}

export function totalCarried(inv) {
  return inv.slots.reduce((n, s) => n + (s ? s.count : 0), 0);
}

export function itemName(id) {
  return ITEMS[id] ? ITEMS[id].name : id;
}
