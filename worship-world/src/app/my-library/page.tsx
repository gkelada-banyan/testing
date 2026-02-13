'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import LibraryCard from '@/components/LibraryCard';
import type { LibraryItem } from '@/lib/types';
import { Plus } from 'lucide-react';

export default function MyLibraryPage() {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadItems();
  }, []);

  async function loadItems() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from('library_items')
      .select('*, profiles(display_name)')
      .eq('created_by', user.id)
      .order('created_at', { ascending: false });

    setItems((data as LibraryItem[]) || []);
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Library</h1>
          <p className="mt-1 text-sm text-gray-500">Presentations you&apos;ve created</p>
        </div>
        <div className="flex gap-2">
          <Link href="/generate/hymn" className="btn-primary text-sm">
            <Plus className="mr-1 h-4 w-4" /> Hymn
          </Link>
          <Link href="/generate/bible" className="btn-secondary text-sm">
            <Plus className="mr-1 h-4 w-4" /> Bible
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="mt-10 text-center text-gray-400">Loading...</div>
      ) : items.length === 0 ? (
        <div className="mt-10 text-center">
          <p className="text-gray-400">You haven&apos;t created any presentations yet.</p>
          <div className="mt-4 flex justify-center gap-4">
            <Link href="/generate/hymn" className="btn-primary">Create Hymn PPT</Link>
            <Link href="/generate/bible" className="btn-secondary">Create Bible PPT</Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <LibraryCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
