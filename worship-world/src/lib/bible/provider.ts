import type { BibleVerse } from '../types';

export interface BibleProvider {
  id: string;
  name: string;
  getChapter(book: string, chapter: number): Promise<BibleVerse[]>;
  isAvailable(): boolean;
}

// Registry of providers keyed by translation id
const providers = new Map<string, BibleProvider>();

export function registerProvider(translationId: string, provider: BibleProvider) {
  providers.set(translationId, provider);
}

export function getProvider(translationId: string): BibleProvider | undefined {
  return providers.get(translationId);
}

export function getAvailableProviders(): string[] {
  return Array.from(providers.entries())
    .filter(([, p]) => p.isAvailable())
    .map(([id]) => id);
}
