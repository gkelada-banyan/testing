export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  role: 'user' | 'admin';
  created_at: string;
  updated_at: string;
}

export interface CreditBalance {
  user_id: string;
  balance: number;
  updated_at: string;
}

export interface CreditLedgerEntry {
  id: string;
  user_id: string;
  amount: number;
  reason: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface LibraryItem {
  id: string;
  title: string;
  type: 'hymn' | 'bible';
  created_by: string;
  preview_text: string | null;
  metadata: Record<string, unknown>;
  storage_key: string;
  file_size: number;
  download_count: number;
  tags: string[];
  created_at: string;
  profiles?: Pick<Profile, 'display_name'>;
}

export interface Download {
  id: string;
  user_id: string;
  library_item_id: string;
  created_at: string;
}

export interface Generation {
  id: string;
  user_id: string;
  type: 'hymn' | 'bible';
  input_data: Record<string, unknown>;
  library_item_id: string | null;
  status: 'pending' | 'completed' | 'failed';
  created_at: string;
}

export interface HymnSlide {
  arabicLines: string[];
  francoLines: string[];
  englishLines: string[];
}

export interface BibleSlide {
  reference: string;
  translations: { name: string; text: string; color: string }[];
}

export interface BibleVerse {
  book: string;
  chapter: number;
  verse: number;
  text: string;
}

export interface BibleTranslation {
  id: string;
  name: string;
  language: string;
  available: boolean;
  requiresKey: boolean;
  color: string;
}

export const CREDIT_COSTS = {
  download: 1,
  generate_hymn: 2,
  generate_bible: 2,
} as const;

export const CREDIT_PACKS = [
  { credits: 10, priceId: process.env.STRIPE_PRICE_10_CREDITS || '', label: '10 Credits', price: '$2.99' },
  { credits: 50, priceId: process.env.STRIPE_PRICE_50_CREDITS || '', label: '50 Credits', price: '$9.99' },
  { credits: 200, priceId: process.env.STRIPE_PRICE_200_CREDITS || '', label: '200 Credits', price: '$29.99' },
] as const;

export const AVAILABLE_TRANSLATIONS: BibleTranslation[] = [
  { id: 'web', name: 'World English Bible (WEB)', language: 'en', available: true, requiresKey: false, color: '#0000FF' },
  { id: 'kjv', name: 'King James Version (KJV)', language: 'en', available: true, requiresKey: false, color: '#0000FF' },
  { id: 'svd', name: 'Arabic Van Dyke (SVD)', language: 'ar', available: true, requiresKey: false, color: '#000000' },
  { id: 'esv', name: 'English Standard Version (ESV)', language: 'en', available: false, requiresKey: true, color: '#0000FF' },
  { id: 'hsv', name: 'Dutch Herziene Statenvertaling (HSV)', language: 'nl', available: false, requiresKey: true, color: '#006400' },
];

export const BIBLE_BOOKS = [
  'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy',
  'Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel',
  '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles',
  'Ezra', 'Nehemiah', 'Esther', 'Job', 'Psalms', 'Proverbs',
  'Ecclesiastes', 'Song of Solomon', 'Isaiah', 'Jeremiah',
  'Lamentations', 'Ezekiel', 'Daniel', 'Hosea', 'Joel',
  'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk',
  'Zephaniah', 'Haggai', 'Zechariah', 'Malachi',
  'Matthew', 'Mark', 'Luke', 'John', 'Acts',
  'Romans', '1 Corinthians', '2 Corinthians', 'Galatians',
  'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians',
  '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus',
  'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter',
  '1 John', '2 John', '3 John', 'Jude', 'Revelation',
];
