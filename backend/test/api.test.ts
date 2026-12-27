import pg from 'pg';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { createTestDatabase, type TestDatabase } from './database.js';

// Rows from db/seed.sql.
const FAMILY_BIRYANI = 1; // Rs 1,000
const KHEER = 4; // Rs 180

let database: TestDatabase;
// Keeps cookies between requests, like a browser.
let browser: ReturnType<typeof request.agent>;

beforeAll(async () => {
  database = await createTestDatabase();
  await database.migrate();
  await database.seed();
});

beforeEach(() => {
  browser = request.agent(createApp(database.pool));
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await database.drop();
});

describe('health', () => {
  it('returns 200 when the database is reachable', async () => {
    await browser.get('/api/health').expect(200, { status: 'ok' });
  });

  it('returns 503 and logs the reason when the database is not reachable', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const brokenPool = new pg.Pool({ connectionString: 'postgres://localhost:1/none' });

    const response = await request(createApp(brokenPool)).get('/api/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ message: 'The database is not reachable.' });
    expect(log).toHaveBeenCalledOnce();
    await brokenPool.end();
  });

  it('sends no header that stops the Spawnr dashboard from showing the app', async () => {
    const response = await browser.get('/api/health');
    expect(response.headers).not.toHaveProperty('x-frame-options');
    expect(response.headers).not.toHaveProperty('content-security-policy');
  });
});

describe('restaurants', () => {
  it('lists the restaurants', async () => {
    const response = await browser.get('/api/restaurants').expect(200);
    expect(response.body).toHaveLength(3);
  });

  it('shows one restaurant with its menu', async () => {
    const response = await browser.get('/api/restaurants/1').expect(200);
    expect(response.body).toMatchObject({
      name: 'Karachi Biryani House',
      menu: [{ id: FAMILY_BIRYANI, price: 1000 }, { id: 2 }, { id: 3 }, { id: KHEER }],
    });
  });

  it.each(['99', 'abc', '0', '99999999999'])('returns 404 for restaurant "%s"', async (id) => {
    await browser.get(`/api/restaurants/${id}`).expect(404);
  });
});

describe('cart', () => {
  it('starts empty', async () => {
    await browser
      .get('/api/cart')
      .expect(200, { items: [], couponCode: null, subtotal: 0, discount: 0, total: 0 });
  });

  it('adds, changes and removes a dish', async () => {
    await browser.put(`/api/cart/items/${String(FAMILY_BIRYANI)}`).send({ quantity: 1 });
    await browser.put(`/api/cart/items/${String(KHEER)}`).send({ quantity: 2 });

    const added = await browser.get('/api/cart');
    expect(added.body).toMatchObject({
      items: [
        { menuItemId: FAMILY_BIRYANI, name: 'Family Biryani', unitPrice: 1000, quantity: 1 },
        { menuItemId: KHEER, name: 'Kheer', unitPrice: 180, quantity: 2 },
      ],
      subtotal: 1360,
      total: 1360,
    });

    await browser.put(`/api/cart/items/${String(KHEER)}`).send({ quantity: 1 });
    await browser.put(`/api/cart/items/${String(FAMILY_BIRYANI)}`).send({ quantity: 0 });

    const changed = await browser.get('/api/cart');
    expect(changed.body).toMatchObject({
      items: [{ menuItemId: KHEER, quantity: 1 }],
      total: 180,
    });
  });

  it.each([-1, 1.5, 21, '2', null])('refuses the quantity %j', async (quantity) => {
    const response = await browser.put('/api/cart/items/1').send({ quantity });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: 'Quantity must be a whole number from 0 to 20.' });
  });

  it('refuses a dish that does not exist', async () => {
    await browser.put('/api/cart/items/999').send({ quantity: 1 }).expect(404);
  });

  it('refuses a request with broken JSON', async () => {
    await browser
      .put('/api/cart/items/1')
      .set('Content-Type', 'application/json')
      .send('{"quantity":')
      .expect(400, { message: 'The request could not be read.' });
  });

  it.each([
    'not-json',
    'j:{"items":"none","couponCode":null}',
    'j:{"items":[{"menuItemId":1,"quantity":-5}],"couponCode":null}',
    'j:{"items":[{"menuItemId":1,"quantity":1},{"menuItemId":1,"quantity":1}],"couponCode":null}',
  ])('treats the damaged cookie %s as an empty cart', async (cookie) => {
    const response = await request(createApp(database.pool))
      .get('/api/cart')
      .set('Cookie', `cart=${encodeURIComponent(cookie)}`);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ items: [], total: 0 });
  });

  it('protects the cart cookie from page scripts', async () => {
    const response = await browser.put('/api/cart/items/1').send({ quantity: 1 });
    expect(response.headers['set-cookie']?.[0]).toMatch(/^cart=.*HttpOnly; SameSite=Lax$/);
  });
});

describe('coupon', () => {
  it('accepts SAVE10 in any letter case', async () => {
    const response = await browser.post('/api/cart/coupon').send({ code: ' save10 ' }).expect(200);
    expect(response.body).toMatchObject({ couponCode: 'SAVE10' });
  });

  it.each(['WRONG', '', null])('refuses the code %j', async (code) => {
    await browser
      .post('/api/cart/coupon')
      .send({ code })
      .expect(400, { message: 'This coupon code is not valid.' });
  });
});

describe('orders', () => {
  it('refuses an empty cart', async () => {
    await browser.post('/api/orders').expect(400, { message: 'Your cart is empty.' });
  });

  it('saves an order without a coupon, lists it and empties the cart', async () => {
    await browser.put(`/api/cart/items/${String(KHEER)}`).send({ quantity: 2 });

    const placed = await browser.post('/api/orders').expect(201);

    const { id } = placed.body as { id: number };
    const orders = await browser.get('/api/orders').expect(200);
    expect((orders.body as unknown[])[0]).toMatchObject({
      id,
      couponCode: null,
      subtotal: 360,
      discount: 0,
      total: 360,
      items: [{ name: 'Kheer', unitPrice: 180, quantity: 2 }],
    });
    const cart = await browser.get('/api/cart');
    expect(cart.body).toMatchObject({ items: [], couponCode: null });
  });

  it('saves the note for the kitchen', async () => {
    await browser.put(`/api/cart/items/${String(KHEER)}`).send({ quantity: 1 });
    await browser.post('/api/orders').send({ note: 'x'.repeat(201) }).expect(400);
    await browser.post('/api/orders').send({ note: ' No nuts ' }).expect(201);

    const orders = await browser.get('/api/orders');
    expect((orders.body as unknown[])[0]).toMatchObject({ note: 'No nuts' });
  });

  // On main, the missing discount is an intentional bug. See the README.
  it('saves the Rs 1,000 order with SAVE10', async () => {
    await browser.put(`/api/cart/items/${String(FAMILY_BIRYANI)}`).send({ quantity: 1 });
    await browser.post('/api/cart/coupon').send({ code: 'SAVE10' }).expect(200);

    const placed = await browser.post('/api/orders').expect(201);

    const { id } = placed.body as { id: number };
    const saved = await database.pool.query(
      `SELECT coupons.code, subtotal, discount, total
       FROM orders JOIN coupons ON coupons.id = orders.coupon_id
       WHERE orders.id = $1`,
      [id],
    );
    expect(saved.rows).toEqual([{ code: 'SAVE10', subtotal: 1000, discount: 0, total: 1000 }]);
  });
});
