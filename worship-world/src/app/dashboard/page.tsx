'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Coins, FileText, BookOpen, Download, History } from 'lucide-react';
import type { CreditLedgerEntry, Generation } from '@/lib/types';

function DashboardContent() {
  const [balance, setBalance] = useState<number | null>(null);
  const [ledger, setLedger] = useState<CreditLedgerEntry[]>([]);
  const [generations, setGenerations] = useState<Generation[]>([]);
  const searchParams = useSearchParams();
  const paymentSuccess = searchParams.get('payment') === 'success';

  const supabase = createClient();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const [balRes, ledgerRes, genRes] = await Promise.all([
      supabase.from('credit_balances').select('balance').eq('user_id', user.id).single(),
      supabase.from('credit_ledger').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
      supabase.from('generations').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
    ]);

    setBalance(balRes.data?.balance ?? 0);
    setLedger(ledgerRes.data || []);
    setGenerations(genRes.data || []);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {paymentSuccess && (
        <div className="mb-6 rounded-lg bg-green-50 p-4 text-sm text-green-700">
          Payment successful! Your credits have been added.
        </div>
      )}

      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

      {/* Credit balance + quick actions */}
      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <div className="card flex items-center gap-4">
          <div className="rounded-full bg-brand-50 p-3 text-brand-600">
            <Coins className="h-8 w-8" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Credit Balance</p>
            <p className="text-3xl font-bold text-gray-900">{balance ?? '...'}</p>
          </div>
          <Link href="/pricing" className="ml-auto btn-primary text-xs">
            Buy Credits
          </Link>
        </div>

        <Link href="/generate/hymn" className="card flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="rounded-full bg-purple-50 p-3 text-purple-600">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <p className="font-semibold text-gray-900">Hymn Generator</p>
            <p className="text-sm text-gray-500">2 credits per generation</p>
          </div>
        </Link>

        <Link href="/generate/bible" className="card flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="rounded-full bg-green-50 p-3 text-green-600">
            <BookOpen className="h-6 w-6" />
          </div>
          <div>
            <p className="font-semibold text-gray-900">Bible Generator</p>
            <p className="text-sm text-gray-500">2 credits per generation</p>
          </div>
        </Link>
      </div>

      {/* Recent activity */}
      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        {/* Credit history */}
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
            <History className="h-5 w-5" /> Credit History
          </h2>
          <div className="mt-4 space-y-2">
            {ledger.length === 0 && (
              <p className="text-sm text-gray-400">No credit activity yet.</p>
            )}
            {ledger.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between rounded-lg bg-white p-3 text-sm border border-gray-100">
                <div>
                  <span className="font-medium text-gray-700 capitalize">{entry.reason.replace(/_/g, ' ')}</span>
                  <span className="ml-2 text-gray-400">{new Date(entry.created_at).toLocaleString()}</span>
                </div>
                <span className={`font-semibold ${entry.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {entry.amount > 0 ? '+' : ''}{entry.amount}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent generations */}
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
            <Download className="h-5 w-5" /> Recent Generations
          </h2>
          <div className="mt-4 space-y-2">
            {generations.length === 0 && (
              <p className="text-sm text-gray-400">No generations yet. Create your first presentation!</p>
            )}
            {generations.map((gen) => (
              <div key={gen.id} className="flex items-center justify-between rounded-lg bg-white p-3 text-sm border border-gray-100">
                <div>
                  <span className="font-medium text-gray-700 capitalize">{gen.type}</span>
                  <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                    gen.status === 'completed' ? 'bg-green-100 text-green-700' :
                    gen.status === 'failed' ? 'bg-red-100 text-red-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>
                    {gen.status}
                  </span>
                </div>
                <span className="text-gray-400">{new Date(gen.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense>
      <DashboardContent />
    </Suspense>
  );
}
