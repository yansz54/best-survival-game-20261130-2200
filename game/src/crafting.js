// Crafting for ASHFALL VALE: eight recipes, each a real trade — wood and stone spent
// for a tool that gathers faster, a fire that cooks and warms, a shelter that lets
// you sleep the night away. A recipe that needs a fire only works beside one.
import { RECIPES, ITEMS } from './config.js';
import { hasItems, consumeItems, addItem } from './inventory.js';

export function listRecipes() {
  return RECIPES;
}

export function canCraft(inv, recipe, nearFire) {
  if (recipe.needsFire && !nearFire) return { ok: false, why: 'Needs a lit campfire' };
  if (!hasItems(inv, recipe.needs)) {
    const missing = Object.entries(recipe.needs)
      .filter(([id, n]) => inv.slots.reduce((c, s) => c + (s && s.id === id ? s.count : 0), 0) < n)
      .map(([id, n]) => `${ITEMS[id].name} ${n}`);
    return { ok: false, why: `Needs ${missing.join(', ')}` };
  }
  return { ok: true, why: '' };
}

// Craft one item. Returns {ok, message}. The crafted item lands in the bag.
export function craft(inv, recipe, nearFire) {
  const check = canCraft(inv, recipe, nearFire);
  if (!check.ok) return check;
  consumeItems(inv, recipe.needs);
  const got = addItem(inv, recipe.makes, recipe.count);
  if (got === 0) {
    // Bag full: hand the materials back rather than eating them.
    for (const [id, n] of Object.entries(recipe.needs)) addItem(inv, id, n);
    return { ok: false, why: 'Bag is full' };
  }
  return { ok: true, why: `Crafted ${ITEMS[recipe.makes].name}` };
}

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id) || null;
}
