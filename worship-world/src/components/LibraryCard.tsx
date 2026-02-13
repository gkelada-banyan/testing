'use client';

import Link from 'next/link';
import { Download, FileText, BookOpen } from 'lucide-react';
import type { LibraryItem } from '@/lib/types';

export default function LibraryCard({ item }: { item: LibraryItem }) {
  const Icon = item.type === 'hymn' ? FileText : BookOpen;

  return (
    <Link href={`/library/${item.id}`} className="card hover:shadow-md transition-shadow group">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0 rounded-lg bg-brand-50 p-3 text-brand-600 group-hover:bg-brand-100">
          <Icon className="h-6 w-6" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 truncate">{item.title}</h3>
          <p className="mt-1 text-xs font-medium uppercase tracking-wide text-gray-400">
            {item.type === 'hymn' ? 'Hymn' : 'Bible'}
          </p>
          {item.preview_text && (
            <p className="mt-2 text-sm text-gray-500 line-clamp-2" dir="auto">
              {item.preview_text}
            </p>
          )}
          <div className="mt-3 flex items-center gap-4 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <Download className="h-3 w-3" />
              {item.download_count}
            </span>
            <span>{new Date(item.created_at).toLocaleDateString()}</span>
            {item.profiles?.display_name && (
              <span>by {item.profiles.display_name}</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
