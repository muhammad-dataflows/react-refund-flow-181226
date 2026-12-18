import { describe, expect, it } from 'vitest';
import { itemIconUrl } from '@/features/orders/api/item-icon';

describe('itemIconUrl', () => {
  it('builds the icon URL from the API base and the encoded name', () => {
    expect(itemIconUrl('Butter Croissant')).toBe('/api/icons/Butter%20Croissant');
  });

  it('encodes characters that would break the path', () => {
    expect(itemIconUrl('Milk & Honey / Large')).toBe('/api/icons/Milk%20%26%20Honey%20%2F%20Large');
  });
});
