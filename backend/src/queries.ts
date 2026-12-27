import type { Pool } from 'pg';
import type { PricedCart } from './cart.js';

export interface Restaurant {
  id: number;
  name: string;
  cuisine: string;
}

export interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: number;
}

export interface Coupon {
  code: string;
  percentOff: number;
}

export interface Order {
  id: number;
  couponCode: string | null;
  subtotal: number;
  discount: number;
  total: number;
  createdAt: string;
  items: { name: string; unitPrice: number; quantity: number }[];
}

export async function listRestaurants(pool: Pool): Promise<Restaurant[]> {
  const result = await pool.query<Restaurant>(
    'SELECT id, name, cuisine FROM restaurants ORDER BY id',
  );
  return result.rows;
}

export async function findRestaurant(pool: Pool, id: number): Promise<Restaurant | undefined> {
  const result = await pool.query<Restaurant>(
    'SELECT id, name, cuisine FROM restaurants WHERE id = $1',
    [id],
  );
  return result.rows[0];
}

export async function listMenu(pool: Pool, restaurantId: number): Promise<MenuItem[]> {
  const result = await pool.query<MenuItem>(
    'SELECT id, name, description, price FROM menu_items WHERE restaurant_id = $1 ORDER BY id',
    [restaurantId],
  );
  return result.rows;
}

export async function findMenuItems(pool: Pool, ids: number[]): Promise<MenuItem[]> {
  const result = await pool.query<MenuItem>(
    'SELECT id, name, description, price FROM menu_items WHERE id = ANY($1::integer[])',
    [ids],
  );
  return result.rows;
}

export async function findCoupon(pool: Pool, code: string): Promise<Coupon | undefined> {
  const result = await pool.query<Coupon>(
    'SELECT code, percent_off AS "percentOff" FROM coupons WHERE code = $1',
    [code],
  );
  return result.rows[0];
}

/** Saves the order and its dishes together, or saves nothing. Returns the order ID. */
export async function saveOrder(pool: Pool, cart: PricedCart): Promise<number> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await client.query<{ id: number }>(
      `INSERT INTO orders (coupon_id, subtotal, discount, total)
       VALUES ((SELECT id FROM coupons WHERE code = $1), $2, $3, $4)
       RETURNING id`,
      [cart.couponCode, cart.subtotal, cart.discount, cart.total],
    );
    const order = result.rows[0];
    if (!order) {
      throw new Error('PostgreSQL did not return the new order.');
    }
    // One query for all dishes. The fixed order keeps two orders from blocking each other.
    const ids = cart.items.map((item) => item.menuItemId).sort((a, b) => a - b);
    const quantities = cart.items.map((item) => item.quantity);
    await client.query(
      `INSERT INTO order_items (order_id, menu_item_id, unit_price, quantity)
       SELECT $1, menu_items.id, menu_items.price, dishes.quantity
       FROM unnest($2::integer[], $3::integer[]) WITH ORDINALITY AS dishes (id, quantity, position)
       JOIN menu_items ON menu_items.id = dishes.id
       ORDER BY dishes.position`,
      [order.id, ids, quantities],
    );
    await client.query('COMMIT');
    return order.id;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function listOrders(pool: Pool): Promise<Order[]> {
  const result = await pool.query<Order>(
    `SELECT orders.id, coupons.code AS "couponCode", subtotal, discount, total,
       orders.created_at AS "createdAt",
       (SELECT json_agg(
          json_build_object(
            'name', menu_items.name,
            'unitPrice', order_items.unit_price,
            'quantity', order_items.quantity
          ) ORDER BY order_items.id)
        FROM order_items
        JOIN menu_items ON menu_items.id = order_items.menu_item_id
        WHERE order_items.order_id = orders.id) AS items
     FROM orders
     LEFT JOIN coupons ON coupons.id = orders.coupon_id
     ORDER BY orders.id DESC`,
  );
  return result.rows;
}
