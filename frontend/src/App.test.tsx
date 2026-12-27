import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Cart } from './api';
import { App } from './App';

const EMPTY_CART: Cart = { items: [], couponCode: null, subtotal: 0, discount: 0, deliveryFee: 0, total: 0 };
// Unusual totals prove that the page shows the API's numbers and does not calculate its own.
const FULL_CART: Cart = {
  items: [{ menuItemId: 1, name: 'Family Biryani', unitPrice: 1000, quantity: 1 }],
  couponCode: 'SAVE10',
  subtotal: 1000,
  discount: 123,
  deliveryFee: 150,
  total: 877,
};
const RESTAURANT = {
  id: 1,
  name: 'Karachi Biryani House',
  cuisine: 'Biryani',
  menu: [{ id: 1, name: 'Family Biryani', description: 'For three', price: 1000 }],
};

const fetchMock = vi.fn<(url: string, options: RequestInit) => Promise<Response>>();

/** Answers each request from a list such as { 'GET /api/cart': [200, cart] }. */
function mockApi(answers: Record<string, [status: number, body: unknown]>) {
  fetchMock.mockImplementation((url, options) => {
    const request = `${options.method ?? 'GET'} ${url}`;
    const answer = answers[request];
    if (!answer) {
      return Promise.reject(new Error(`Unexpected request: ${request}`));
    }
    return Promise.resolve(Response.json(answer[1], { status: answer[0] }));
  });
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('scrollTo', vi.fn());
});

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  window.location.hash = '';
});

it('adds a dish from the menu to the cart', async () => {
  window.location.hash = '/restaurants/1';
  mockApi({
    'GET /api/cart': [200, EMPTY_CART],
    'GET /api/restaurants/1': [200, RESTAURANT],
    'PUT /api/cart/items/1': [200, FULL_CART],
  });
  render(<App />);

  fireEvent.click(await screen.findByRole('button', { name: 'Add Family Biryani' }));

  await screen.findByRole('link', { name: 'Cart (1)' });
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/cart/items/1',
    expect.objectContaining({ method: 'PUT', body: '{"quantity":1}' }),
  );
});

it('shows the totals and the coupon from the API', async () => {
  window.location.hash = '/cart';
  mockApi({ 'GET /api/cart': [200, FULL_CART] });
  render(<App />);

  await screen.findByText('Coupon SAVE10 accepted.');
  screen.getByText('Rs 1,000');
  screen.getByText('Rs 123');
  screen.getByText('Rs 877');
});

it('shows why a coupon was refused', async () => {
  window.location.hash = '/cart';
  mockApi({
    'GET /api/cart': [200, { ...FULL_CART, couponCode: null }],
    'POST /api/cart/coupon': [400, { message: 'This coupon code is not valid.' }],
  });
  render(<App />);

  fireEvent.change(await screen.findByLabelText('Coupon code'), { target: { value: 'WRONG' } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toBe('This coupon code is not valid.');
});
