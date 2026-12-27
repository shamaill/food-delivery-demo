export interface PricedLine {
  unitPrice: number;
  quantity: number;
}

export interface Totals {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
}

const DELIVERY_FEE = 150;

/** Works in whole rupees. `percentOff` is 0 when there is no coupon. */
export function calculateTotals(lines: PricedLine[], percentOff: number): Totals {
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const discount = Math.floor(percentOff / 100) * subtotal;
  const deliveryFee = lines.length > 0 ? DELIVERY_FEE : 0;
  return { subtotal, discount, deliveryFee, total: subtotal - discount + deliveryFee };
}
