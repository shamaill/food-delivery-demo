import { afterAll, beforeAll, expect, it } from 'vitest';
import { createTestDatabase, type TestDatabase } from './database.js';

let database: TestDatabase;

beforeAll(async () => {
  database = await createTestDatabase();
});

afterAll(async () => {
  await database.drop();
});

async function countRows(): Promise<unknown> {
  const result = await database.pool.query(
    `SELECT (SELECT count(*)::integer FROM restaurants) AS restaurants,
            (SELECT count(*)::integer FROM menu_items) AS menu_items,
            (SELECT count(*)::integer FROM coupons) AS coupons,
            (SELECT count(*)::integer FROM orders) AS orders`,
  );
  return result.rows[0];
}

it('can run the migrations and the seed twice without changing the result', async () => {
  const expected = { restaurants: 3, menu_items: 12, coupons: 1, orders: 0 };

  await database.migrate();
  await database.seed();
  expect(await countRows()).toEqual(expected);

  await database.migrate();
  await database.seed();
  expect(await countRows()).toEqual(expected);
});

it('gives new rows an ID after the seed rows', async () => {
  const result = await database.pool.query<{ id: number }>(
    `INSERT INTO restaurants (name, cuisine) VALUES ('Test', 'Test') RETURNING id`,
  );
  expect(result.rows[0]?.id).toBe(4);
});
