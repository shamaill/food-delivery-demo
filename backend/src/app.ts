import cookieParser from 'cookie-parser';
import express, { type ErrorRequestHandler, type Express, type Request } from 'express';
import type { Pool } from 'pg';
import {
  type Cart,
  isId,
  isQuantity,
  MAX_QUANTITY,
  priceCart,
  readCart,
  setQuantity,
} from './cart.js';
import {
  findCoupon,
  findMenuItems,
  findRestaurant,
  listMenu,
  listOrders,
  listRestaurants,
  saveOrder,
} from './queries.js';

const MAX_NOTE_LENGTH = 200;
const CART_COOKIE = 'cart';
const COOKIE_OPTIONS = { httpOnly: true, sameSite: 'lax' } as const;

// The pool is passed in, so each test can use its own database.
export function createApp(pool: Pool): Express {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());

  app.get('/api/health', async (_request, response) => {
    try {
      await pool.query('SELECT 1');
      response.json({ status: 'ok' });
    } catch (error) {
      console.error('Health check failed:', error);
      response.status(503).json({ message: 'The database is not reachable.' });
    }
  });

  app.get('/api/restaurants', async (_request, response) => {
    response.json(await listRestaurants(pool));
  });

  app.get('/api/restaurants/:id', async (request, response) => {
    const id = Number(request.params.id);
    const restaurant = isId(id) ? await findRestaurant(pool, id) : undefined;
    if (!restaurant) {
      response.status(404).json({ message: 'This restaurant does not exist.' });
      return;
    }
    response.json({ ...restaurant, menu: await listMenu(pool, restaurant.id) });
  });

  app.get('/api/cart', async (request, response) => {
    response.json(await priceCart(pool, cartFrom(request)));
  });

  app.put('/api/cart/items/:menuItemId', async (request, response) => {
    const menuItemId = Number(request.params.menuItemId);
    const quantity = bodyField(request, 'quantity');
    if (!isQuantity(quantity)) {
      response
        .status(400)
        .json({ message: `Quantity must be a whole number from 0 to ${String(MAX_QUANTITY)}.` });
      return;
    }
    if (!isId(menuItemId) || (await findMenuItems(pool, [menuItemId])).length === 0) {
      response.status(404).json({ message: 'This dish does not exist.' });
      return;
    }
    const cart = setQuantity(cartFrom(request), menuItemId, quantity);
    response.cookie(CART_COOKIE, cart, COOKIE_OPTIONS).json(await priceCart(pool, cart));
  });

  app.post('/api/cart/coupon', async (request, response) => {
    const code = bodyField(request, 'code');
    const coupon =
      typeof code === 'string' ? await findCoupon(pool, code.trim().toUpperCase()) : undefined;
    if (!coupon) {
      response.status(400).json({ message: 'This coupon code is not valid.' });
      return;
    }
    const cart: Cart = { ...cartFrom(request), couponCode: coupon.code };
    response.cookie(CART_COOKIE, cart, COOKIE_OPTIONS).json(await priceCart(pool, cart));
  });

  app.get('/api/orders', async (_request, response) => {
    response.json(await listOrders(pool));
  });

  app.post('/api/orders', async (request, response) => {
    const cart = await priceCart(pool, cartFrom(request));
    if (cart.items.length === 0) {
      response.status(400).json({ message: 'Your cart is empty.' });
      return;
    }
    const value = bodyField(request, 'note');
    const note = typeof value === 'string' ? value.trim() : '';
    if (note.length > MAX_NOTE_LENGTH) {
      response
        .status(400)
        .json({ message: `The note can have at most ${String(MAX_NOTE_LENGTH)} characters.` });
      return;
    }
    const id = await saveOrder(pool, cart, note || null);
    response.clearCookie(CART_COOKIE, COOKIE_OPTIONS).status(201).json({ id });
  });

  app.use((_request, response) => {
    response.status(404).json({ message: 'This address does not exist.' });
  });
  app.use(handleError);

  return app;
}

function cartFrom(request: Request): Cart {
  const cookies = request.cookies as Record<string, unknown>;
  return readCart(cookies[CART_COOKIE]);
}

function bodyField(request: Request, name: string): unknown {
  const body: unknown = request.body;
  return typeof body === 'object' && body !== null
    ? (body as Record<string, unknown>)[name]
    : undefined;
}

const handleError: ErrorRequestHandler = (error: unknown, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  // Express sets a 4xx status on errors caused by the request, such as broken JSON.
  if (error instanceof Error && 'status' in error && Number(error.status) < 500) {
    response.status(Number(error.status)).json({ message: 'The request could not be read.' });
    return;
  }
  console.error('Request failed:', error);
  response.status(500).json({ message: 'Something went wrong. Please try again.' });
};
