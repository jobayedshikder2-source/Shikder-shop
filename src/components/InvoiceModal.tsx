import React from 'react';
import {Printer} from 'lucide-react';
import type {Order} from '../types/shop';
import {formatBDT} from '../data/bangladesh';
import {AnimatedButton, AnimatedModal} from './motion';
import {BrandLogo} from './BrandLogo';

export const InvoiceModal: React.FC<{order: Order | null; onClose: () => void; brandName?: string; contactPhone?: string; contactEmail?: string}> = ({
  order,
  onClose,
  brandName = 'SHIKDER SHOP',
  contactPhone = '+880 1700-000000',
  contactEmail = 'jobayedshikder2@gmail.com',
}) => {
  return (
    <AnimatedModal open={Boolean(order)} onClose={onClose} title={order ? `Invoice · ${order.id}` : 'Invoice'}>
      {order && (
        <div className="space-y-4 text-sm">
          <div className="rounded-xl border border-slate-900/12 dark:border-white/12 p-4 sm:p-5 space-y-4 bg-white/80 dark:bg-slate-900/60 print:border-0 print:bg-white print:text-slate-900">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-900/10 dark:border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <BrandLogo sizeClass="h-12 w-12" alt={`${brandName} logo`} />
                <div>
                  <p className="text-lg font-bold tracking-tight">{brandName}</p>
                  <p className="text-xs text-slate-500">Dhaka, Bangladesh · {contactPhone}</p>
                  <p className="text-xs text-slate-500">{contactEmail}</p>
                </div>
              </div>
              <div className="text-right text-xs">
                <p className="font-mono-tabular font-bold text-sm">{order.id}</p>
                <p className="text-slate-500">{new Date(order.createdAt).toLocaleString()}</p>
                <p className="font-medium mt-0.5">
                  {order.status} · {order.paymentStatus}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500 font-medium mb-1">Bill / Ship To</p>
                <p className="font-semibold">{order.customerName}</p>
                <p className="font-mono-tabular">{order.phone}</p>
                <p>{order.email}</p>
              </div>
              <div>
                <p className="text-slate-500 font-medium mb-1">Delivery Address</p>
                <p>{order.fullAddress}</p>
                <p>
                  {order.area}, {order.upazila}, {order.district}
                </p>
                <p>{order.division} Division</p>
              </div>
            </div>

            <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full min-w-[380px] text-xs border-collapse">
              <thead>
                <tr className="border-y border-slate-900/10 dark:border-white/10 text-slate-500">
                  <th className="py-2 text-left">Item</th>
                  <th className="py-2 text-center w-12">Qty</th>
                  <th className="py-2 text-right w-20">Price</th>
                  <th className="py-2 text-right w-24">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/8 dark:divide-white/8">
                {order.items.map((item) => (
                  <tr key={`${order.id}-${item.sku}-${item.color || ''}`}>
                    <td className="py-2 pr-2">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {[item.sku, item.color, item.size].filter(Boolean).join(' · ')}
                      </p>
                    </td>
                    <td className="py-2 text-center font-mono-tabular">{item.quantity}</td>
                    <td className="py-2 text-right font-mono-tabular">{formatBDT(item.unitPrice)}</td>
                    <td className="py-2 text-right font-mono-tabular font-medium">
                      {formatBDT(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>

            <dl className="space-y-1.5 text-xs border-t border-slate-900/10 dark:border-white/10 pt-3 ml-auto max-w-[220px]">
              <div className="flex justify-between">
                <dt className="text-slate-500">Subtotal</dt>
                <dd className="font-mono-tabular">{formatBDT(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <dt>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt>
                  <dd className="font-mono-tabular">−{formatBDT(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-slate-500">Delivery</dt>
                <dd className="font-mono-tabular">
                  {order.deliveryCharge === 0 ? 'Free' : formatBDT(order.deliveryCharge)}
                </dd>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-900/10 dark:border-white/10 text-sm font-bold">
                <dt>Total ({order.paymentMethod.toUpperCase()})</dt>
                <dd className="font-mono-tabular">{formatBDT(order.total)}</dd>
              </div>
            </dl>
          </div>

          <div className="flex justify-end gap-2 print:hidden">
            <AnimatedButton variant="glass" size="sm" onClick={onClose}>
              Close
            </AnimatedButton>
            <AnimatedButton variant="primary" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              <span>Print Invoice</span>
            </AnimatedButton>
          </div>
        </div>
      )}
    </AnimatedModal>
  );
};
