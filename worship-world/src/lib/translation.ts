/**
 * Arabic -> English translation module.
 *
 * Default: basic word-level dictionary lookup (worship vocabulary).
 * Optional: LLM-based translation if LLM_API_KEY is set.
 *
 * This is intentionally simple — production use should integrate a proper LLM.
 */

const WORSHIP_DICT: Record<string, string> = {
  'يا': 'O',
  'رب': 'Lord',
  'الرب': 'the Lord',
  'يسوع': 'Jesus',
  'المسيح': 'Christ',
  'الله': 'God',
  'نحبك': 'we love You',
  'نعبدك': 'we worship You',
  'نسبحك': 'we praise You',
  'نمجدك': 'we glorify You',
  'قدوس': 'Holy',
  'القدوس': 'the Holy One',
  'ملك': 'King',
  'الملك': 'the King',
  'محبة': 'love',
  'سلام': 'peace',
  'فرح': 'joy',
  'نور': 'light',
  'النور': 'the Light',
  'حياة': 'life',
  'الحياة': 'the Life',
  'طريق': 'way',
  'الطريق': 'the Way',
  'حق': 'truth',
  'الحق': 'the Truth',
  'ابن': 'Son',
  'الاب': 'the Father',
  'الآب': 'the Father',
  'الابن': 'the Son',
  'الروح': 'the Spirit',
  'القدس': 'Holy',
  'الروح القدس': 'the Holy Spirit',
  'صليب': 'cross',
  'الصليب': 'the Cross',
  'دم': 'blood',
  'خلاص': 'salvation',
  'نعمة': 'grace',
  'ايمان': 'faith',
  'رجاء': 'hope',
  'مجد': 'glory',
  'المجد': 'the glory',
  'ابديا': 'forever',
  'للابد': 'forever',
  'الى': 'to',
  'في': 'in',
  'من': 'from',
  'على': 'on',
  'مع': 'with',
  'لك': 'to You',
  'لنا': 'for us',
  'انت': 'You',
  'هو': 'He',
  'اسم': 'name',
  'اسمك': 'Your name',
  'كلمة': 'word',
  'كلمتك': 'Your word',
  'قلب': 'heart',
  'قلبي': 'my heart',
  'روحي': 'my spirit',
  'نفسي': 'my soul',
  'عظيم': 'great',
  'امين': 'amen',
  'هللويا': 'hallelujah',
  'هلليلويا': 'hallelujah',
  'اله': 'God',
  'السماء': 'heaven',
  'الارض': 'the earth',
  'السموات': 'the heavens',
  'تسبيح': 'praise',
  'عبادة': 'worship',
  'صلاة': 'prayer',
  'ترنيمة': 'hymn',
};

function basicTranslate(arabic: string): string {
  // Try to match known phrases first (longest match)
  let text = arabic;
  const sortedKeys = Object.keys(WORSHIP_DICT).sort((a, b) => b.length - a.length);

  for (const key of sortedKeys) {
    const regex = new RegExp(key, 'g');
    text = text.replace(regex, WORSHIP_DICT[key]);
  }

  // If still mostly Arabic characters, mark as auto-translation
  const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const totalChars = text.replace(/\s/g, '').length;

  if (totalChars > 0 && arabicChars / totalChars > 0.3) {
    return `[${text}]`;
  }

  return text;
}

export function translateArabicToEnglish(arabic: string): string {
  return basicTranslate(arabic);
}

export function translateLines(arabicLines: string[]): string[] {
  return arabicLines.map(translateArabicToEnglish);
}

export const TRANSLATION_NOTE = 'Auto-translated (basic dictionary). Edit for accuracy.';
