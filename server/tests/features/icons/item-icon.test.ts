import { describe, expect, it } from 'vitest';
import { DEFAULT_ITEM_ICON, getItemIcon } from '@/features/icons/item-icon.js';

describe('getItemIcon', () => {
  it.each([
    ['Hazelnut Americano with Oat Milk and Brown Sugar Syrup', '☕'],
    ['Caramel Macchiato', '☕'],
    ['Flat White', '☕'],
    ['Iced Spanish Latte', '🥤'],
    ['Matcha Latte', '🍵'],
    ['Iced Chocolate', '🍫'],
    ['Butter Croissant', '🥐'],
    ['Almond Croissant', '🥐'],
    ['Chocolate Muffin', '🧁'],
    ['Tuna Sandwich', '🥪'],
  ])('%s → %s', (name, icon) => {
    expect(getItemIcon(name)).toBe(icon);
  });

  it('falls back to a default icon', () => {
    expect(getItemIcon('Mystery Box')).toBe(DEFAULT_ITEM_ICON);
  });
});
