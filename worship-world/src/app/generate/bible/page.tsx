'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Loader2, AlertCircle, Lock } from 'lucide-react';
import { BIBLE_BOOKS, AVAILABLE_TRANSLATIONS } from '@/lib/types';

export default function BibleGeneratorPage() {
  const [book, setBook] = useState('Genesis');
  const [chapter, setChapter] = useState(1);
  const [selectedTranslations, setSelectedTranslations] = useState<string[]>(['web']);
  const [tags, setTags] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();

  const toggleTranslation = (id: string) => {
    setSelectedTranslations((prev) => {
      if (prev.includes(id)) return prev.filter((t) => t !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(null);

    if (selectedTranslations.length === 0) {
      setError('Select at least one translation');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/generate/bible', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          book,
          chapter,
          translations: selectedTranslations,
          tags: tags ? tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 402) {
          setError('Insufficient credits. Please buy more credits to generate.');
        } else {
          setError(data.error || 'Generation failed');
        }
        return;
      }

      setSuccess(data.libraryItemId);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="card">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-green-600">
            <BookOpen className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Bible Presentation Generated!</h2>
          <p className="mt-2 text-sm text-gray-600">
            Your Bible presentation has been created and saved to the library.
          </p>
          <div className="mt-6 flex justify-center gap-4">
            <button onClick={() => router.push(`/library/${success}`)} className="btn-primary">
              View in Library
            </button>
            <button onClick={() => setSuccess(null)} className="btn-secondary">
              Create Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex items-center gap-3 mb-8">
        <div className="rounded-lg bg-green-50 p-2 text-green-600">
          <BookOpen className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Bible Generator</h1>
          <p className="text-sm text-gray-500">Generate a PowerPoint with 1 verse per slide (2 credits)</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 flex-shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleGenerate} className="space-y-6">
        <div className="card space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="book" className="label">Book</label>
              <select
                id="book"
                className="input"
                value={book}
                onChange={(e) => setBook(e.target.value)}
              >
                {BIBLE_BOOKS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="chapter" className="label">Chapter</label>
              <input
                id="chapter"
                type="number"
                className="input"
                value={chapter}
                onChange={(e) => setChapter(parseInt(e.target.value, 10) || 1)}
                min={1}
                max={150}
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Translations (select 1-4)</label>
            <div className="grid gap-2 sm:grid-cols-2">
              {AVAILABLE_TRANSLATIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  disabled={t.requiresKey && !t.available}
                  onClick={() => !t.requiresKey || t.available ? toggleTranslation(t.id) : undefined}
                  className={`flex items-center gap-2 rounded-lg border p-3 text-left text-sm transition-colors ${
                    selectedTranslations.includes(t.id)
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : t.requiresKey && !t.available
                      ? 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <span className="flex-1">
                    <span className="font-medium">{t.name}</span>
                    <span className="block text-xs text-gray-400">{t.language.toUpperCase()}</span>
                  </span>
                  {t.requiresKey && !t.available && (
                    <span className="flex items-center gap-1 text-xs text-gray-400">
                      <Lock className="h-3 w-3" /> Requires key
                    </span>
                  )}
                  {selectedTranslations.includes(t.id) && (
                    <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs text-white">
                      {selectedTranslations.indexOf(t.id) + 1}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="tags" className="label">Tags (optional, comma-separated)</label>
            <input
              id="tags"
              type="text"
              className="input"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="bible, genesis, bilingual"
            />
          </div>
        </div>

        <button type="submit" className="btn-primary w-full" disabled={loading || selectedTranslations.length === 0}>
          {loading ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Generating...
            </span>
          ) : (
            `Generate ${book} ${chapter} (2 credits)`
          )}
        </button>
      </form>

      <div className="mt-8 card bg-gray-50">
        <h3 className="text-sm font-semibold text-gray-700">Bible Slide Format</h3>
        <ul className="mt-2 space-y-1 text-xs text-gray-500">
          <li>&bull; 1 verse per slide</li>
          <li>&bull; Verse reference shown at top of each slide</li>
          <li>&bull; Selected translations stacked vertically</li>
          <li>&bull; Font auto-sized to fit the slide</li>
          <li>&bull; Arabic text: black | English: blue | Dutch: dark green</li>
        </ul>
      </div>
    </div>
  );
}
