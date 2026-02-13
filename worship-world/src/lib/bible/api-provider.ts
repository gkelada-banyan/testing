import type { BibleVerse } from '../types';
import type { BibleProvider } from './provider';
import { registerProvider } from './provider';

/**
 * Uses bible-api.com — free, no key needed. Supports KJV, WEB, and others.
 * Endpoint: https://bible-api.com/{reference}?translation={id}
 *
 * For Arabic Van Dyke: uses a local mapping to bible-api.com's available translations.
 * bible-api.com supports: kjv, web, clementine (latin), almeida (portuguese).
 * Arabic SVD is NOT available on bible-api.com — we use a public API fallback or mark unavailable.
 */

const BIBLE_API_BASE = 'https://bible-api.com';

// Mapping of our book names to bible-api.com format
function formatReference(book: string, chapter: number): string {
  return `${book} ${chapter}`;
}

interface BibleApiResponse {
  reference: string;
  verses: {
    book_id: string;
    book_name: string;
    chapter: number;
    verse: number;
    text: string;
  }[];
  text: string;
  translation_id: string;
  translation_name: string;
}

class BibleApiProvider implements BibleProvider {
  constructor(
    public id: string,
    public name: string,
    private translationId: string
  ) {}

  isAvailable(): boolean {
    return true;
  }

  async getChapter(book: string, chapter: number): Promise<BibleVerse[]> {
    const ref = formatReference(book, chapter);
    const url = `${BIBLE_API_BASE}/${encodeURIComponent(ref)}?translation=${this.translationId}`;

    const response = await fetch(url, { next: { revalidate: 86400 } }); // Cache 24h
    if (!response.ok) {
      throw new Error(`Bible API error: ${response.status} for ${ref}`);
    }

    const data: BibleApiResponse = await response.json();

    return data.verses.map((v) => ({
      book: v.book_name,
      chapter: v.chapter,
      verse: v.verse,
      text: v.text.trim(),
    }));
  }
}

/**
 * Placeholder provider for translations that require a licensed API key.
 */
class LicensedProvider implements BibleProvider {
  constructor(
    public id: string,
    public name: string,
    private envKey: string
  ) {}

  isAvailable(): boolean {
    return !!process.env[this.envKey];
  }

  async getChapter(book: string, chapter: number): Promise<BibleVerse[]> {
    if (!this.isAvailable()) {
      throw new Error(`${this.name} requires a licensed API key (${this.envKey})`);
    }
    // Placeholder: integrate with the actual licensed API here
    throw new Error(`${this.name} provider not yet integrated. Set ${this.envKey} and implement.`);
  }
}

// Register default providers
registerProvider('web', new BibleApiProvider('web', 'World English Bible', 'web'));
registerProvider('kjv', new BibleApiProvider('kjv', 'King James Version', 'kjv'));

// Arabic Van Dyke — bible-api.com doesn't support it, so we check for a custom endpoint
class ArabicSvdProvider implements BibleProvider {
  id = 'svd';
  name = 'Arabic Van Dyke (SVD)';

  isAvailable(): boolean {
    // Available via bible-api.com with 'cherokee' workaround? No.
    // We'll use the getbible.net API which has SVD
    return true;
  }

  async getChapter(book: string, chapter: number): Promise<BibleVerse[]> {
    // Use getbible.net which supports Arabic SVD
    // Their API format: https://getbible.net/v2/{translation}/{book}/{chapter}.json
    const bookMap: Record<string, number> = {
      'Genesis': 1, 'Exodus': 2, 'Leviticus': 3, 'Numbers': 4, 'Deuteronomy': 5,
      'Joshua': 6, 'Judges': 7, 'Ruth': 8, '1 Samuel': 9, '2 Samuel': 10,
      '1 Kings': 11, '2 Kings': 12, '1 Chronicles': 13, '2 Chronicles': 14,
      'Ezra': 15, 'Nehemiah': 16, 'Esther': 17, 'Job': 18, 'Psalms': 19,
      'Proverbs': 20, 'Ecclesiastes': 21, 'Song of Solomon': 22, 'Isaiah': 23,
      'Jeremiah': 24, 'Lamentations': 25, 'Ezekiel': 26, 'Daniel': 27,
      'Hosea': 28, 'Joel': 29, 'Amos': 30, 'Obadiah': 31, 'Jonah': 32,
      'Micah': 33, 'Nahum': 34, 'Habakkuk': 35, 'Zephaniah': 36,
      'Haggai': 37, 'Zechariah': 38, 'Malachi': 39,
      'Matthew': 40, 'Mark': 41, 'Luke': 42, 'John': 43, 'Acts': 44,
      'Romans': 45, '1 Corinthians': 46, '2 Corinthians': 47, 'Galatians': 48,
      'Ephesians': 49, 'Philippians': 50, 'Colossians': 51,
      '1 Thessalonians': 52, '2 Thessalonians': 53, '1 Timothy': 54,
      '2 Timothy': 55, 'Titus': 56, 'Philemon': 57, 'Hebrews': 58,
      'James': 59, '1 Peter': 60, '2 Peter': 61, '1 John': 62,
      '2 John': 63, '3 John': 64, 'Jude': 65, 'Revelation': 66,
    };

    const bookNum = bookMap[book];
    if (!bookNum) throw new Error(`Unknown book: ${book}`);

    const url = `https://getbible.net/v2/arabicsv/${bookNum}/${chapter}.json`;
    const response = await fetch(url, { next: { revalidate: 86400 } });

    if (!response.ok) {
      throw new Error(`Arabic SVD API error: ${response.status}`);
    }

    const data = await response.json();
    const verses: BibleVerse[] = [];

    if (data.verses) {
      for (const v of data.verses) {
        verses.push({
          book,
          chapter: v.chapter,
          verse: v.verse,
          text: v.text.trim(),
        });
      }
    }

    return verses;
  }
}

registerProvider('svd', new ArabicSvdProvider());
registerProvider('esv', new LicensedProvider('esv', 'English Standard Version', 'ESV_API_KEY'));
registerProvider('hsv', new LicensedProvider('hsv', 'Dutch HSV', 'BIBLE_API_KEY'));
