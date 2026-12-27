export interface Restaurant {
  id: number;
  name: string;
  cuisine: string;
}

export interface RestaurantWithMenu extends Restaurant {
  menu: { id: number; name: string; description: string; price: number }[];
}

export interface Cart {
  items: { menuItemId: number; name: string; unitPrice: number; quantity: number }[];
  couponCode: string | null;
  subtotal: number;
  discount: number;
  total: number;
}

export interface Order {
  id: number;
  couponCode: string | null;
  subtotal: number;
  discount: number;
  total: number;
  createdAt: string;
  note: string | null;
  items: { name: string; unitPrice: number; quantity: number }[];
}

export const listRestaurants = () => send<Restaurant[]>('GET', '/restaurants');

export const getRestaurant = (id: string) =>
  send<RestaurantWithMenu>('GET', `/restaurants/${encodeURIComponent(id)}`);

export const getCart = () => send<Cart>('GET', '/cart');

export const setQuantity = (menuItemId: number, quantity: number) =>
  send<Cart>('PUT', `/cart/items/${String(menuItemId)}`, { quantity });

export const applyCoupon = (code: string) => send<Cart>('POST', '/cart/coupon', { code });

export const listOrders = () => send<Order[]>('GET', '/orders');

export const placeOrder = (note: string) => send<{ id: number }>('POST', '/orders', { note });

// The path is relative, because every copy of the app has a different address.
async function send<T>(method: string, path: string, body?: object): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    ...(body && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
  return (await response.json()) as T;
}

async function readErrorMessage(response: Response): Promise<string> {
  const fallback = `The server returned an error (${String(response.status)}).`;
  try {
    const body = (await response.json()) as { message?: string };
    return body.message ?? fallback;
  } catch {
    // The answer is not JSON when the backend is down and nginx replies instead.
    return fallback;
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

export function formatRupees(amount: number): string {
  return `Rs ${amount.toLocaleString('en-US')}`;
}
