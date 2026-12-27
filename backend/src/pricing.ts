export interface PricedLine {
  unitPrice: number;
  quantity: number;
}

export interface Totals {
  subtotal: number;
  discount: number;
  total: number;
}

/** Works in whole rupees. `percentOff` is 0 when there is no coupon. */
export function calculateTotals(lines: PricedLine[], percentOff: number): Totals {
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const discount = Math.floor((subtotal * percentOff) / 100);
  return { subtotal, discount, total: subtotal - discount };
}
