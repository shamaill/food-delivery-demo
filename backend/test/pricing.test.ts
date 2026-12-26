import { describe, expect, it } from 'vitest';
import { calculateTotals } from '../src/pricing.js';

describe('calculateTotals', () => {
  it('rounds the discount down to whole rupees', () => {
    const totals = calculateTotals([{ unitPrice: 255, quantity: 1 }], 10);
    expect(totals).toEqual({ subtotal: 255, discount: 25, total: 230 });
  });
});
