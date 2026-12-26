import { listRestaurants } from '../api';
import { ErrorText, Loading, PageTitle } from '../components';
import { useLoad } from '../hooks';

export function RestaurantsPage() {
  const { data: restaurants, error } = useLoad(listRestaurants);

  return (
    <>
      <PageTitle>Restaurants</PageTitle>
      {error && <ErrorText message={error} />}
      {!error && !restaurants && <Loading />}
      <ul className="grid gap-4 sm:grid-cols-2">
        {restaurants?.map((restaurant) => (
          <li key={restaurant.id}>
            <a
              href={`#/restaurants/${String(restaurant.id)}`}
              className="block rounded-xl border border-stone-200 bg-white p-5 hover:border-orange-700"
            >
              <h2 className="font-semibold">{restaurant.name}</h2>
              <p className="mt-1 text-sm text-stone-600">{restaurant.cuisine}</p>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
