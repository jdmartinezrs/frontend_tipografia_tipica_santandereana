import { formatPrice, priceOrFree } from './price';

describe('precios', () => {
  it('RN-8 · un producto sin costo es "Gratis" y un total en cero es "$0"', () => {
    expect(priceOrFree(0)).toBe('Gratis');
    expect(priceOrFree(25)).toBe('$25');
    expect(formatPrice(0)).toBe('$0');
  });
});
