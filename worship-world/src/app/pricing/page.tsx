'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Coins, Check, Loader2 } from 'lucide-react';

const PACKS = [
  { credits: 10, price: '$2.99', priceId: 'STRIPE_PRICE_10_CREDITS', perCredit: '$0.30' },
  { credits: 50, price: '$9.99', priceId: 'STRIPE_PRICE_50_CREDITS', perCredit: '$0.20', popular: true },
  { credits: 200, price: '$29.99', priceId: 'STRIPE_PRICE_200_CREDITS', perCredit: '$0.15' },
];

function PricingContent() {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();
  const cancelled = searchParams.get('payment') === 'cancelled';

  const handleBuy = async (priceId: string) => {
    setLoading(priceId);
    setError('');

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceId }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          router.push('/login?next=/pricing');
          return;
        }
        setError(data.error || 'Failed to create checkout session');
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900">Buy Credits</h1>
        <p className="mt-3 text-gray-600">
          No subscriptions. Buy credits and use them whenever you need.
        </p>
      </div>

      {cancelled && (
        <div className="mx-auto mt-6 max-w-md rounded-lg bg-yellow-50 p-4 text-center text-sm text-yellow-700">
          Payment was cancelled. You can try again.
        </div>
      )}

      {error && (
        <div className="mx-auto mt-6 max-w-md rounded-lg bg-red-50 p-4 text-center text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mt-12 grid gap-8 md:grid-cols-3">
        {PACKS.map((pack) => (
          <div
            key={pack.credits}
            className={`card relative flex flex-col items-center text-center ${
              pack.popular ? 'border-brand-500 ring-2 ring-brand-500' : ''
            }`}
          >
            {pack.popular && (
              <span className="absolute -top-3 rounded-full bg-brand-600 px-4 py-1 text-xs font-semibold text-white">
                Best Value
              </span>
            )}
            <Coins className="h-10 w-10 text-brand-500" />
            <p className="mt-4 text-4xl font-bold text-gray-900">{pack.credits}</p>
            <p className="text-sm text-gray-500">credits</p>
            <p className="mt-4 text-2xl font-bold text-brand-600">{pack.price}</p>
            <p className="text-xs text-gray-400">{pack.perCredit} per credit</p>

            <ul className="mt-6 space-y-2 text-sm text-gray-600 text-left">
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-green-500" /> {pack.credits} downloads</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-green-500" /> {Math.floor(pack.credits / 2)} generations</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-green-500" /> Never expires</li>
            </ul>

            <button
              onClick={() => handleBuy(pack.priceId)}
              disabled={loading !== null}
              className="btn-primary mt-6 w-full"
            >
              {loading === pack.priceId ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Redirecting...
                </span>
              ) : (
                `Buy ${pack.credits} Credits`
              )}
            </button>
          </div>
        ))}
      </div>

      {/* Credit usage table */}
      <div className="mt-16 mx-auto max-w-lg">
        <h2 className="text-center text-lg font-semibold text-gray-900">Credit Usage</h2>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="py-3 text-left text-gray-500 font-medium">Action</th>
              <th className="py-3 text-right text-gray-500 font-medium">Cost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            <tr>
              <td className="py-3 text-gray-700">Download any PowerPoint</td>
              <td className="py-3 text-right font-semibold text-gray-900">1 credit</td>
            </tr>
            <tr>
              <td className="py-3 text-gray-700">Generate Hymn PowerPoint</td>
              <td className="py-3 text-right font-semibold text-gray-900">2 credits</td>
            </tr>
            <tr>
              <td className="py-3 text-gray-700">Generate Bible PowerPoint</td>
              <td className="py-3 text-right font-semibold text-gray-900">2 credits</td>
            </tr>
            <tr>
              <td className="py-3 text-gray-700">Sign up bonus</td>
              <td className="py-3 text-right font-semibold text-green-600">+3 free credits</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense>
      <PricingContent />
    </Suspense>
  );
}
