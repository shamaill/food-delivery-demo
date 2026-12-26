import { useEffect, useState } from 'react';
import { type Cart, errorMessage, getCart } from './api';
import { ErrorText, Loading } from './components';
import { useHashPath } from './hooks';
import { CartPage } from './pages/Cart';
import { MenuPage } from './pages/Menu';
import { OrdersPage } from './pages/Orders';
import { RestaurantsPage } from './pages/Restaurants';

export function App() {
  const path = useHashPath();
  // The cart is kept here because the header, the menu and the cart page all use it.
  const [cart, setCart] = useState<Cart | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reloadCart = async () => {
    try {
      setCart(await getCart());
    } catch (reason) {
      setError(errorMessage(reason));
    }
  };

  useEffect(() => {
    void reloadCart();
  }, []);

  const dishCount = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <>
      <header className="border-b border-stone-200 bg-white">
        <nav className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4">
          <a href="#/" className="mr-auto text-lg font-bold text-orange-700">
            Food Delivery
          </a>
          <NavLink href="#/orders" label="Orders" isCurrent={path === '/orders'} />
          <NavLink
            href="#/cart"
            label={`Cart (${String(dishCount)})`}
            isCurrent={path === '/cart'}
          />
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        {error && <ErrorText message={error} />}
        {!error && !cart && <Loading />}
        {cart && <Page path={path} cart={cart} setCart={setCart} reloadCart={reloadCart} />}
      </main>
    </>
  );
}

interface PageProps {
  path: string;
  cart: Cart;
  setCart: (cart: Cart) => void;
  reloadCart: () => Promise<void>;
}

function Page({ path, cart, setCart, reloadCart }: PageProps) {
  const restaurantId = /^\/restaurants\/(\d+)$/.exec(path)?.[1];
  if (restaurantId) {
    // The key makes React load the page again when the restaurant changes.
    return <MenuPage key={restaurantId} id={restaurantId} cart={cart} setCart={setCart} />;
  }
  switch (path) {
    case '/':
      return <RestaurantsPage />;
    case '/cart':
      return <CartPage cart={cart} setCart={setCart} reloadCart={reloadCart} />;
    case '/orders':
      return <OrdersPage />;
    default:
      return <ErrorText message="This page does not exist." />;
  }
}

function NavLink({ href, label, isCurrent }: { href: string; label: string; isCurrent: boolean }) {
  return (
    <a
      href={href}
      aria-current={isCurrent ? 'page' : undefined}
      className={`text-sm font-medium hover:text-orange-700 ${isCurrent ? 'text-orange-700 underline underline-offset-4' : 'text-stone-600'}`}
    >
      {label}
    </a>
  );
}
