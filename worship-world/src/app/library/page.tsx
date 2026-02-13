'use client';

import { Suspense, useEffect, useState, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Search, Filter } from 'lucide-react';
import LibraryCard from '@/components/LibraryCard';
import type { LibraryItem } from '@/lib/types';

function LibraryContent() {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const searchParams = useSearchParams();
  const router = useRouter();

  const page = parseInt(searchParams.get('page') || '1', 10);
  const type = searchParams.get('type') || '';
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'newest';

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set('page', String(page));
    if (type) params.set('type', type);
    if (search) params.set('search', search);
    params.set('sort', sort);

    const res = await fetch(`/api/library?${params}`);
    const data = await res.json();
    setItems(data.items || []);
    setTotal(data.total || 0);
    setLoading(false);
  }, [page, type, search, sort]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const updateParams = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    if (key !== 'page') params.set('page', '1');
    router.push(`/library?${params}`);
  };

  const [searchInput, setSearchInput] = useState(search);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams('search', searchInput);
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-gray-900">Library</h1>
      <p className="mt-1 text-sm text-gray-500">
        Browse and download worship presentations created by the community.
      </p>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <form onSubmit={handleSearch} className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            className="input pl-10"
            placeholder="Search presentations..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </form>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <select
            className="input w-auto"
            value={type}
            onChange={(e) => updateParams('type', e.target.value)}
          >
            <option value="">All Types</option>
            <option value="hymn">Hymns</option>
            <option value="bible">Bible</option>
          </select>
          <select
            className="input w-auto"
            value={sort}
            onChange={(e) => updateParams('sort', e.target.value)}
          >
            <option value="newest">Newest</option>
            <option value="popular">Most Popular</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="mt-10 text-center text-gray-400">Loading...</div>
      ) : items.length === 0 ? (
        <div className="mt-10 text-center text-gray-400">
          No presentations found. {search && 'Try a different search term.'}
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <LibraryCard key={item.id} item={item} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              {page > 1 && (
                <button onClick={() => updateParams('page', String(page - 1))} className="btn-secondary text-sm">
                  Previous
                </button>
              )}
              <span className="flex items-center px-4 text-sm text-gray-500">
                Page {page} of {totalPages}
              </span>
              {page < totalPages && (
                <button onClick={() => updateParams('page', String(page + 1))} className="btn-secondary text-sm">
                  Next
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function LibraryPage() {
  return (
    <Suspense>
      <LibraryContent />
    </Suspense>
  );
}
