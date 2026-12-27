import { useState } from 'react';
import { applyCoupon, type Cart, formatRupees, placeOrder, setQuantity } from '../api';
import { Button, ErrorText, PageTitle, Totals } from '../components';
import { useAction } from '../hooks';

interface CartPageProps {
  cart: Cart;
  setCart: (cart: Cart) => void;
  reloadCart: () => Promise<void>;
}

export function CartPage({ cart, setCart, reloadCart }: CartPageProps) {
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const { isBusy, error, run } = useAction();

  if (cart.items.length === 0) {
    return (
      <>
        <PageTitle>Your cart</PageTitle>
        <p className="text-stone-600">
          Your cart is empty.{' '}
          <a href="#/" className="font-medium text-orange-700 underline">
            Choose a restaurant
          </a>
        </p>
      </>
    );
  }

  const changeQuantity = (menuItemId: number, quantity: number) => {
    run(async () => {
      setCart(await setQuantity(menuItemId, quantity));
    });
  };

  return (
    <>
      <PageTitle>Your cart</PageTitle>
      <div className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
        <ul className="divide-y divide-stone-200">
          {cart.items.map((item) => (
            <li key={item.menuItemId} className="flex flex-wrap items-center gap-4 p-5">
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold">{item.name}</h2>
                <p className="text-sm text-stone-600">{formatRupees(item.unitPrice)} each</p>
              </div>
              <div className="flex items-center gap-3">
                <QuantityButton
                  sign="−"
                  label={`Remove one ${item.name}`}
                  disabled={isBusy}
                  onClick={() => {
                    changeQuantity(item.menuItemId, item.quantity - 1);
                  }}
                />
                <span className="w-5 text-center text-sm">{item.quantity}</span>
                <QuantityButton
                  sign="+"
                  label={`Add one ${item.name}`}
                  disabled={isBusy}
                  onClick={() => {
                    changeQuantity(item.menuItemId, item.quantity + 1);
                  }}
                />
              </div>
            </li>
          ))}
        </ul>

        <form
          className="p-5"
          onSubmit={(event) => {
            event.preventDefault();
            run(async () => {
              setCart(await applyCoupon(code));
              setCode('');
            });
          }}
        >
          <label htmlFor="coupon" className="mb-1 block text-sm font-medium">
            Coupon code
          </label>
          <div className="flex gap-3">
            <input
              id="coupon"
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
              }}
              className="w-full min-w-0 rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
            <Button type="submit" disabled={isBusy || code.trim() === ''}>
              Apply
            </Button>
          </div>
          {cart.couponCode && (
            <p role="status" className="mt-3 text-sm font-medium text-green-700">
              Coupon {cart.couponCode} accepted.
            </p>
          )}
        </form>

        <div className="space-y-4 p-5">
          <Totals subtotal={cart.subtotal} discount={cart.discount} total={cart.total} />
          <label htmlFor="note" className="mb-1 block text-sm font-medium">
            Note for the kitchen
          </label>
          <input
            id="note"
            value={note}
            maxLength={200}
            onChange={(event) => {
              setNote(event.target.value);
            }}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          {error && <ErrorText message={error} />}
          <Button
            disabled={isBusy}
            onClick={() => {
              run(async () => {
                await placeOrder(note);
                await reloadCart();
                window.location.hash = '/orders';
              });
            }}
          >
            Place order
          </Button>
        </div>
      </div>
    </>
  );
}

interface QuantityButtonProps {
  sign: string;
  label: string;
  disabled: boolean;
  onClick: () => void;
}

function QuantityButton({ sign, label, disabled, onClick }: QuantityButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="size-8 cursor-pointer rounded-lg border border-stone-300 hover:border-orange-700 disabled:cursor-default disabled:opacity-50"
    >
      {sign}
    </button>
  );
}
