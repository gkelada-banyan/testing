'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Download, FileText, BookOpen, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { LibraryItem } from '@/lib/types';

export default function LibraryItemPage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<LibraryItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const router = useRouter();

  useEffect(() => {
    loadItem();
    checkAuth();
  }, [id]);

  async function checkAuth() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    setIsLoggedIn(!!user);
  }

  async function loadItem() {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('library_items')
      .select('*, profiles(display_name)')
      .eq('id', id)
      .single();

    if (error || !data) {
      setError('Item not found');
    } else {
      setItem(data as LibraryItem);
    }
    setLoading(false);
  }

  async function handleDownload() {
    if (!isLoggedIn) {
      router.push(`/login?next=/library/${id}`);
      return;
    }

    setDownloading(true);
    setError('');

    try {
      const res = await fetch(`/api/download/${id}`);
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 402) {
          setError('Insufficient credits. You need 1 credit to download.');
        } else {
          setError(data.error || 'Download failed');
        }
        return;
      }

      // Open the signed URL to trigger download
      window.open(data.url, '_blank');
      // Update download count locally
      if (item) {
        setItem({ ...item, download_count: item.download_count + 1 });
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setDownloading(false);
    }
  }

  if (loading) {
    return <div className="py-20 text-center text-gray-400">Loading...</div>;
  }

  if (!item) {
    return (
      <div className="py-20 text-center">
        <p className="text-gray-500">Item not found.</p>
        <button onClick={() => router.push('/library')} className="btn-secondary mt-4">
          Back to Library
        </button>
      </div>
    );
  }

  const Icon = item.type === 'hymn' ? FileText : BookOpen;
  const metadata = item.metadata as Record<string, number | string | undefined>;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <button onClick={() => router.push('/library')} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="h-4 w-4" /> Back to Library
      </button>

      <div className="card">
        <div className="flex items-start gap-4">
          <div className="rounded-lg bg-brand-50 p-3 text-brand-600">
            <Icon className="h-8 w-8" />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">{item.title}</h1>
            <p className="mt-1 text-sm text-gray-500">
              {item.type === 'hymn' ? 'Hymn Presentation' : 'Bible Presentation'}
              {item.profiles?.display_name && ` by ${item.profiles.display_name}`}
            </p>
          </div>
        </div>

        {item.preview_text && (
          <div className="mt-6 rounded-lg bg-gray-50 p-4" dir="auto">
            <p className="text-sm text-gray-600">{item.preview_text}</p>
          </div>
        )}

        {/* Metadata */}
        <div className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-gray-400">Downloads</p>
            <p className="font-semibold text-gray-700">{item.download_count}</p>
          </div>
          <div>
            <p className="text-gray-400">Created</p>
            <p className="font-semibold text-gray-700">{new Date(item.created_at).toLocaleDateString()}</p>
          </div>
          <div>
            <p className="text-gray-400">File Size</p>
            <p className="font-semibold text-gray-700">{(item.file_size / 1024).toFixed(0)} KB</p>
          </div>
          {metadata?.slide_count && (
            <div>
              <p className="text-gray-400">Slides</p>
              <p className="font-semibold text-gray-700">{String(metadata.slide_count)}</p>
            </div>
          )}
          {metadata?.verse_count && (
            <div>
              <p className="text-gray-400">Verses</p>
              <p className="font-semibold text-gray-700">{String(metadata.verse_count)}</p>
            </div>
          )}
        </div>

        {item.tags && item.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {item.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                {tag}
              </span>
            ))}
          </div>
        )}

        {error && (
          <div className="mt-6 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 flex-shrink-0" /> {error}
          </div>
        )}

        <div className="mt-6">
          <button onClick={handleDownload} disabled={downloading} className="btn-primary w-full sm:w-auto">
            {downloading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Preparing download...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Download className="h-4 w-4" />
                Download PowerPoint (1 credit)
              </span>
            )}
          </button>
          {!isLoggedIn && (
            <p className="mt-2 text-xs text-gray-400">You need to log in to download.</p>
          )}
        </div>
      </div>
    </div>
  );
}
