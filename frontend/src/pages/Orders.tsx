import { listOrders } from '../api';
import { ErrorText, Loading, PageTitle, Totals } from '../components';
import { useLoad } from '../hooks';

export function OrdersPage() {
  const { data: orders, error } = useLoad(listOrders);

  return (
    <>
      <PageTitle>Orders</PageTitle>
      {error && <ErrorText message={error} />}
      {!error && !orders && <Loading />}
      {orders?.length === 0 && <p className="text-stone-600">There are no orders yet.</p>}
      <ul className="space-y-4">
        {orders?.map((order) => (
          <li key={order.id} className="rounded-xl border border-stone-200 bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="font-semibold">Order {order.id}</h2>
              <time dateTime={order.createdAt} className="text-sm text-stone-600">
                {new Date(order.createdAt).toLocaleString()}
              </time>
            </div>
            <ul className="my-3 text-sm text-stone-600">
              {order.items.map((item) => (
                <li key={item.name}>
                  {item.quantity} × {item.name}
                </li>
              ))}
            </ul>
            <p className="mb-3 text-sm">
              Dishes: {order.items.reduce((sum, item) => sum + item.quantity, 0)}
            </p>
            {order.couponCode && <p className="mb-3 text-sm">Coupon: {order.couponCode}</p>}
            <Totals subtotal={order.subtotal} discount={order.discount} total={order.total} />
          </li>
        ))}
      </ul>
    </>
  );
}
