import type { ComponentProps } from 'react';
import { formatRupees } from './api';

export function PageTitle({ children }: { children: string }) {
  return <h1 className="mb-6 text-2xl font-bold">{children}</h1>;
}

export function Loading() {
  return <p className="text-stone-500">Loading...</p>;
}

export function ErrorText({ message }: { message: string }) {
  return (
    <p role="alert" className="my-3 text-sm font-medium text-red-700">
      {message}
    </p>
  );
}

export function Button(props: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className="shrink-0 cursor-pointer rounded-lg bg-orange-700 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-800 disabled:cursor-default disabled:opacity-50"
    />
  );
}

export function Totals(props: {
  subtotal: number;
  discount: number;
  deliveryFee?: number;
  total: number;
}) {
  return (
    <dl className="grid grid-cols-2 gap-y-1 text-sm">
      <dt className="text-stone-600">Subtotal</dt>
      <dd className="text-right">{formatRupees(props.subtotal)}</dd>
      <dt className="text-stone-600">Discount</dt>
      <dd className="text-right">{formatRupees(props.discount)}</dd>
      {props.deliveryFee !== undefined && (
        <>
          <dt className="text-stone-600">Delivery fee</dt>
          <dd className="text-right">{formatRupees(props.deliveryFee)}</dd>
        </>
      )}
      <dt className="text-base font-bold">Total</dt>
      <dd className="text-right text-base font-bold">{formatRupees(props.total)}</dd>
    </dl>
  );
}
