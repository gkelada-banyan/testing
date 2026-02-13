import PptxGenJS from 'pptxgenjs';
import { calculateBibleFontSize, SLIDE_WIDTH, SLIDE_HEIGHT, MARGIN } from './auto-fit';
import { getProvider } from '../bible/provider';
import '../bible/api-provider'; // Trigger registration
import type { BibleVerse, BibleSlide, BibleTranslation } from '../types';
import { AVAILABLE_TRANSLATIONS } from '../types';

/**
 * Fetch chapter verses for multiple translations and merge into slides (1 verse per slide).
 */
export async function buildBibleSlides(
  book: string,
  chapter: number,
  translationIds: string[]
): Promise<BibleSlide[]> {
  // Fetch all translations in parallel
  const results = await Promise.allSettled(
    translationIds.map(async (tid) => {
      const provider = getProvider(tid);
      if (!provider || !provider.isAvailable()) {
        throw new Error(`Translation ${tid} is not available`);
      }
      const verses = await provider.getChapter(book, chapter);
      return { tid, verses };
    })
  );

  // Collect successful results
  const translationData: { tid: string; verses: BibleVerse[] }[] = [];
  for (const result of results) {
    if (result.status === 'fulfilled') {
      translationData.push(result.value);
    }
  }

  if (translationData.length === 0) {
    throw new Error('No translations could be fetched');
  }

  // Determine verse count from the first translation
  const primaryVerses = translationData[0].verses;
  const slides: BibleSlide[] = [];

  for (let i = 0; i < primaryVerses.length; i++) {
    const verseNum = primaryVerses[i].verse;
    const reference = `${book} ${chapter}:${verseNum}`;

    const translations: BibleSlide['translations'] = [];
    for (const td of translationData) {
      const translationMeta = AVAILABLE_TRANSLATIONS.find((t) => t.id === td.tid);
      const verse = td.verses.find((v) => v.verse === verseNum);
      if (verse && translationMeta) {
        translations.push({
          name: translationMeta.name,
          text: verse.text,
          color: translationMeta.color,
        });
      }
    }

    slides.push({ reference, translations });
  }

  return slides;
}

/**
 * Generate a Bible PPTX from slides.
 */
export async function generateBiblePptx(
  slides: BibleSlide[],
  title: string
): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'WIDESCREEN', width: 10, height: 5.625 });
  pptx.layout = 'WIDESCREEN';
  pptx.title = title;

  // Title slide
  const titleSlide = pptx.addSlide();
  titleSlide.addText(title, {
    x: MARGIN,
    y: 1.5,
    w: SLIDE_WIDTH - 2 * MARGIN,
    h: 2,
    fontSize: 36,
    fontFace: 'Arial',
    color: '333333',
    align: 'center',
    valign: 'middle',
    bold: true,
  });

  for (const slide of slides) {
    const pptSlide = pptx.addSlide();

    const allTexts = slide.translations.map((t) => t.text);
    const fontSize = calculateBibleFontSize(slide.reference, allTexts);
    const refFontSize = Math.min(fontSize, 20);

    const lineHeight = fontSize * 1.5 / 72;
    const refHeight = refFontSize * 1.5 / 72;
    const gapHeight = lineHeight * 0.5;
    const textWidth = SLIDE_WIDTH - 2 * MARGIN;

    // Calculate total height for centering
    const totalHeight = refHeight + gapHeight + slide.translations.length * lineHeight + (slide.translations.length - 1) * gapHeight * 0.5;
    let yPos = Math.max(MARGIN, (SLIDE_HEIGHT - totalHeight) / 2);

    // Verse reference
    pptSlide.addText(slide.reference, {
      x: MARGIN,
      y: yPos,
      w: textWidth,
      h: refHeight,
      fontSize: refFontSize,
      fontFace: 'Arial',
      color: '666666',
      align: 'center',
      valign: 'middle',
      bold: true,
    });
    yPos += refHeight + gapHeight;

    // Each translation
    for (const translation of slide.translations) {
      const isArabic = /[\u0600-\u06FF]/.test(translation.text);
      // Wrap long text into approximate lines for height calc
      const approxCharsPerLine = Math.floor(textWidth / (fontSize * (isArabic ? 0.7 : 0.55) / 72));
      const wrappedLineCount = Math.max(1, Math.ceil(translation.text.length / Math.max(approxCharsPerLine, 1)));
      const blockHeight = wrappedLineCount * lineHeight;

      pptSlide.addText(translation.text, {
        x: MARGIN,
        y: yPos,
        w: textWidth,
        h: blockHeight,
        fontSize,
        fontFace: 'Arial',
        color: translation.color.replace('#', ''),
        align: 'center',
        valign: 'top',
        rtlMode: isArabic,
        wrap: true,
      });
      yPos += blockHeight + gapHeight * 0.5;
    }
  }

  const output = await pptx.write({ outputType: 'nodebuffer' });
  return output as Buffer;
}
