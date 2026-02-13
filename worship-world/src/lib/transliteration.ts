/**
 * Arabic to Franco-Arabic (Latin) transliteration.
 * This is a deterministic character-level mapping — approximate but consistent.
 */

const ARABIC_TO_FRANCO: Record<string, string> = {
  'ا': 'a', 'أ': 'a', 'إ': 'e', 'آ': 'aa',
  'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'g',
  'ح': '7', 'خ': 'kh', 'د': 'd', 'ذ': 'z',
  'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh',
  'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z',
  'ع': '3', 'غ': 'gh', 'ف': 'f', 'ق': '2',
  'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n',
  'ه': 'h', 'و': 'w', 'ي': 'y', 'ى': 'a',
  'ة': 'a', 'ئ': '2', 'ؤ': '2',
  'َ': 'a', 'ُ': 'o', 'ِ': 'e',
  'ّ': '', 'ْ': '', 'ً': 'an', 'ٌ': 'on', 'ٍ': 'en',
  'ء': '2',
  '،': ',', '؟': '?', '؛': ';',
};

export function transliterateArabic(arabic: string): string {
  let result = '';
  for (const char of arabic) {
    if (ARABIC_TO_FRANCO[char] !== undefined) {
      result += ARABIC_TO_FRANCO[char];
    } else if (/\s/.test(char)) {
      result += char;
    } else if (/[a-zA-Z0-9.,!?;:'"()\-]/.test(char)) {
      result += char;
    } else {
      result += char; // Keep unknown characters as-is
    }
  }
  // Clean up multiple spaces
  return result.replace(/\s+/g, ' ').trim();
}

/**
 * Transliterate multiple lines, preserving line structure.
 */
export function transliterateLines(arabicLines: string[]): string[] {
  return arabicLines.map(transliterateArabic);
}
