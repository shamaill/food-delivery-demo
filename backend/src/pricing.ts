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
  const subtotal = sum(lines.map((line) => line.unitPrice * line.quantity));
  const discount = Math.floor(percentOff / 100) * subtotal;
  return { subtotal, discount, total: subtotal - discount };
}

function sum(amounts: number[]): number {
  return amounts.reduce((total, amount) => total + amount, 0);
}
