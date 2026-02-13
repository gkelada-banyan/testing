'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Loader2, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';

export default function HymnGeneratorPage() {
  const [title, setTitle] = useState('');
  const [arabicLyrics, setArabicLyrics] = useState('');
  const [francoLyrics, setFrancoLyrics] = useState('');
  const [englishLyrics, setEnglishLyrics] = useState('');
  const [showOverrides, setShowOverrides] = useState(false);
  const [tags, setTags] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch('/api/generate/hymn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          arabicLyrics,
          francoLyrics: francoLyrics || undefined,
          englishLyrics: englishLyrics || undefined,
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
            <FileText className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Presentation Generated!</h2>
          <p className="mt-2 text-sm text-gray-600">
            Your hymn presentation has been created and saved to the library.
          </p>
          <div className="mt-6 flex justify-center gap-4">
            <button onClick={() => router.push(`/library/${success}`)} className="btn-primary">
              View in Library
            </button>
            <button onClick={() => { setSuccess(null); setTitle(''); setArabicLyrics(''); }} className="btn-secondary">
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
        <div className="rounded-lg bg-purple-50 p-2 text-purple-600">
          <FileText className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Hymn Generator</h1>
          <p className="text-sm text-gray-500">Paste Arabic lyrics to generate a multilingual PowerPoint (2 credits)</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 flex-shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleGenerate} className="space-y-6">
        <div className="card space-y-4">
          <div>
            <label htmlFor="title" className="label">Hymn Title</label>
            <input
              id="title"
              type="text"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Ya Rabby Yasou3"
              required
            />
          </div>

          <div>
            <label htmlFor="arabic" className="label">Arabic Lyrics</label>
            <p className="mb-2 text-xs text-gray-400">
              Separate stanzas with a blank line. Each stanza will start on a new slide. Max 2 lines per slide.
            </p>
            <textarea
              id="arabic"
              className="input min-h-[200px] font-mono"
              value={arabicLyrics}
              onChange={(e) => setArabicLyrics(e.target.value)}
              placeholder={'يا ربي يسوع\nنحبك ونعبدك\n\nقدوس قدوس\nملك الملوك'}
              dir="rtl"
              required
            />
          </div>

          <div>
            <label htmlFor="tags" className="label">Tags (optional, comma-separated)</label>
            <input
              id="tags"
              type="text"
              className="input"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="worship, arabic, praise"
            />
          </div>
        </div>

        {/* Optional overrides */}
        <div className="card">
          <button
            type="button"
            className="flex w-full items-center justify-between text-sm font-medium text-gray-600"
            onClick={() => setShowOverrides(!showOverrides)}
          >
            Edit Franco-Arabic & English (optional)
            {showOverrides ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showOverrides && (
            <div className="mt-4 space-y-4">
              <p className="text-xs text-gray-400">
                Leave blank to auto-generate. Match line-for-line with Arabic lyrics (including blank lines for stanza breaks).
              </p>
              <div>
                <label htmlFor="franco" className="label">Franco-Arabic (transliteration)</label>
                <textarea
                  id="franco"
                  className="input min-h-[120px] font-mono"
                  value={francoLyrics}
                  onChange={(e) => setFrancoLyrics(e.target.value)}
                  placeholder="Auto-generated if left blank"
                />
              </div>
              <div>
                <label htmlFor="english" className="label">English (translation)</label>
                <textarea
                  id="english"
                  className="input min-h-[120px] font-mono"
                  value={englishLyrics}
                  onChange={(e) => setEnglishLyrics(e.target.value)}
                  placeholder="Auto-generated if left blank"
                />
              </div>
            </div>
          )}
        </div>

        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Generating...
            </span>
          ) : (
            'Generate PowerPoint (2 credits)'
          )}
        </button>
      </form>

      {/* Format rules */}
      <div className="mt-8 card bg-gray-50">
        <h3 className="text-sm font-semibold text-gray-700">Slide Format Rules</h3>
        <ul className="mt-2 space-y-1 text-xs text-gray-500">
          <li>&bull; 16:9 widescreen slides</li>
          <li>&bull; Max 2 lines per language per slide</li>
          <li>&bull; Arabic (black), Franco-Arabic (red), English (blue)</li>
          <li>&bull; Blank line between language blocks</li>
          <li>&bull; Font auto-sized to fit</li>
          <li>&bull; Stanza breaks (blank lines in input) start new slides</li>
        </ul>
      </div>
    </div>
  );
}
