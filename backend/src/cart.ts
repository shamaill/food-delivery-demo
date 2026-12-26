import type { Pool } from 'pg';
import { calculateTotals, type Totals } from './pricing.js';
import { findCoupon, findMenuItems } from './queries.js';

export const MAX_QUANTITY = 20;

export interface CartItem {
  menuItemId: number;
  quantity: number;
}

/** What the cookie holds. It has no prices, because users can edit cookies. */
export interface Cart {
  items: CartItem[];
  couponCode: string | null;
}

export interface PricedCartItem extends CartItem {
  name: string;
  unitPrice: number;
}

export interface PricedCart extends Totals {
  items: PricedCartItem[];
  couponCode: string | null;
}

/** Returns an empty cart when the cookie is missing or damaged. */
export function readCart(cookie: unknown): Cart {
  return isCart(cookie) ? cookie : { items: [], couponCode: null };
}

export function setQuantity(cart: Cart, menuItemId: number, quantity: number): Cart {
  const isInCart = cart.items.some((item) => item.menuItemId === menuItemId);
  const items = isInCart
    ? cart.items.map((item) => (item.menuItemId === menuItemId ? { menuItemId, quantity } : item))
    : [...cart.items, { menuItemId, quantity }];
  return { ...cart, items: items.filter((item) => item.quantity > 0) };
}

/** Adds names and prices from the database. Dishes that no longer exist are left out. */
export async function priceCart(pool: Pool, cart: Cart): Promise<PricedCart> {
  const menuItems = await findMenuItems(
    pool,
    cart.items.map((item) => item.menuItemId),
  );
  const coupon = cart.couponCode === null ? undefined : await findCoupon(pool, cart.couponCode);

  const items = cart.items.flatMap((item) => {
    const menuItem = menuItems.find((candidate) => candidate.id === item.menuItemId);
    return menuItem ? [{ ...item, name: menuItem.name, unitPrice: menuItem.price }] : [];
  });

  return {
    items,
    couponCode: coupon?.code ?? null,
    ...calculateTotals(items, coupon?.percentOff ?? 0),
  };
}

export function isId(value: unknown): value is number {
  // PostgreSQL's integer type ends at 2147483647.
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 2147483647;
}

export function isQuantity(value: unknown): value is number {
  return (
    typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_QUANTITY
  );
}

function isCart(value: unknown): value is Cart {
  if (!isObject(value) || !Array.isArray(value.items) || !value.items.every(isCartItem)) {
    return false;
  }
  const hasRepeatedDish =
    new Set(value.items.map((item) => item.menuItemId)).size !== value.items.length;
  return !hasRepeatedDish && (value.couponCode === null || typeof value.couponCode === 'string');
}

function isCartItem(value: unknown): value is CartItem {
  return (
    isObject(value) && isId(value.menuItemId) && isQuantity(value.quantity) && value.quantity > 0
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
