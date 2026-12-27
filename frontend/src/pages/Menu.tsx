import { type Cart, formatRupees, getRestaurant, setQuantity } from '../api';
import { Button, ErrorText, Loading, PageTitle } from '../components';
import { useAction, useLoad } from '../hooks';

interface MenuPageProps {
  id: string;
  cart: Cart;
  setCart: (cart: Cart) => void;
}

export function MenuPage({ id, cart, setCart }: MenuPageProps) {
  const { data: restaurant, error: loadError } = useLoad(() => getRestaurant(id));
  const { isBusy, error: addError, run } = useAction();

  if (loadError) {
    return <ErrorText message={loadError} />;
  }
  if (!restaurant) {
    return <Loading />;
  }

  // The cheapest dish comes first.
  const menu = restaurant.menu.toSorted((a, b) =>
    String(a.price).localeCompare(String(b.price)),
  );
  const quantityInCart = (dishId: number) =>
    cart.items.find((item) => item.menuItemId === dishId)?.quantity ?? 0;

  return (
    <>
      <PageTitle>{restaurant.name}</PageTitle>
      {addError && <ErrorText message={addError} />}
      <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
        {menu.map((dish) => (
          <li key={dish.id} className="flex items-center gap-4 p-5">
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold">{dish.name}</h2>
              <p className="mt-1 text-sm text-stone-600">{dish.description}</p>
              <p className="mt-2 text-sm font-medium">
                {formatRupees(dish.price)}
                {quantityInCart(dish.id) > 0 && (
                  <span className="ml-3 text-orange-700">{quantityInCart(dish.id)} in cart</span>
                )}
              </p>
            </div>
            <Button
              aria-label={`Add ${dish.name}`}
              disabled={isBusy}
              onClick={() => {
                run(async () => {
                  setCart(await setQuantity(dish.id, quantityInCart(dish.id) + 1));
                });
              }}
            >
              Add
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}
