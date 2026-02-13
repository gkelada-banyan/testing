import PptxGenJS from 'pptxgenjs';
import { calculateHymnFontSize, SLIDE_WIDTH, SLIDE_HEIGHT, MARGIN } from './auto-fit';
import { transliterateLines } from '../transliteration';
import { translateLines } from '../translation';
import type { HymnSlide } from '../types';

/**
 * Parse Arabic lyrics input into slide groups.
 *
 * Rules:
 * - Blank lines separate stanzas (must start new slide)
 * - Within a stanza, max 2 Arabic lines per slide
 * - Generate Franco (transliteration) and English (translation) per line
 */
export function parseArabicLyrics(input: string): HymnSlide[] {
  const rawLines = input.split('\n');
  const slides: HymnSlide[] = [];

  // Split into stanzas by blank lines
  const stanzas: string[][] = [];
  let currentStanza: string[] = [];

  for (const line of rawLines) {
    const trimmed = line.trim();
    if (trimmed === '') {
      if (currentStanza.length > 0) {
        stanzas.push(currentStanza);
        currentStanza = [];
      }
    } else {
      currentStanza.push(trimmed);
    }
  }
  if (currentStanza.length > 0) {
    stanzas.push(currentStanza);
  }

  // Process each stanza into slides of max 2 lines
  for (const stanza of stanzas) {
    for (let i = 0; i < stanza.length; i += 2) {
      const arabicLines = stanza.slice(i, Math.min(i + 2, stanza.length));
      const francoLines = transliterateLines(arabicLines);
      const englishLines = translateLines(arabicLines);

      slides.push({ arabicLines, francoLines, englishLines });
    }
  }

  return slides;
}

/**
 * Parse lyrics with user-provided Franco and English overrides.
 */
export function parseLyricsWithOverrides(
  arabicInput: string,
  francoInput?: string,
  englishInput?: string
): HymnSlide[] {
  const arabicRawLines = arabicInput.split('\n');
  const francoRawLines = francoInput?.split('\n');
  const englishRawLines = englishInput?.split('\n');

  const slides: HymnSlide[] = [];
  const stanzas: { arabic: string[]; franco: string[]; english: string[] }[] = [];
  let curArabic: string[] = [];
  let curFranco: string[] = [];
  let curEnglish: string[] = [];
  let lineIdx = 0;

  for (const line of arabicRawLines) {
    const trimmed = line.trim();
    if (trimmed === '') {
      if (curArabic.length > 0) {
        stanzas.push({ arabic: curArabic, franco: curFranco, english: curEnglish });
        curArabic = [];
        curFranco = [];
        curEnglish = [];
      }
      lineIdx++;
      continue;
    }
    curArabic.push(trimmed);

    const francoLine = francoRawLines?.[lineIdx]?.trim();
    curFranco.push(francoLine || transliterateLines([trimmed])[0]);

    const englishLine = englishRawLines?.[lineIdx]?.trim();
    curEnglish.push(englishLine || translateLines([trimmed])[0]);

    lineIdx++;
  }
  if (curArabic.length > 0) {
    stanzas.push({ arabic: curArabic, franco: curFranco, english: curEnglish });
  }

  for (const stanza of stanzas) {
    for (let i = 0; i < stanza.arabic.length; i += 2) {
      const end = Math.min(i + 2, stanza.arabic.length);
      slides.push({
        arabicLines: stanza.arabic.slice(i, end),
        francoLines: stanza.franco.slice(i, end),
        englishLines: stanza.english.slice(i, end),
      });
    }
  }

  return slides;
}

/**
 * Generate a PPTX buffer from hymn slides.
 */
export async function generateHymnPptx(
  slides: HymnSlide[],
  title: string
): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5, but we use custom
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

  // Content slides
  for (const slide of slides) {
    const pptSlide = pptx.addSlide();
    const fontSize = calculateHymnFontSize(
      slide.arabicLines,
      slide.francoLines,
      slide.englishLines
    );

    // Calculate vertical positioning
    const lineHeight = fontSize * 1.4 / 72; // inches
    const blankLineHeight = lineHeight * 0.8;
    const totalBlocks = 3;
    const totalContentLines = slide.arabicLines.length + slide.francoLines.length + slide.englishLines.length;
    const totalHeight = totalContentLines * lineHeight + (totalBlocks - 1) * blankLineHeight;
    let yPos = (SLIDE_HEIGHT - totalHeight) / 2;

    const textWidth = SLIDE_WIDTH - 2 * MARGIN;

    // Arabic block (black, RTL)
    for (const line of slide.arabicLines) {
      pptSlide.addText(line, {
        x: MARGIN,
        y: yPos,
        w: textWidth,
        h: lineHeight,
        fontSize,
        fontFace: 'Arial',
        color: '000000',
        align: 'center',
        valign: 'middle',
        rtlMode: true,
      });
      yPos += lineHeight;
    }

    yPos += blankLineHeight; // blank line between Arabic and Franco

    // Franco block (red)
    for (const line of slide.francoLines) {
      pptSlide.addText(line, {
        x: MARGIN,
        y: yPos,
        w: textWidth,
        h: lineHeight,
        fontSize,
        fontFace: 'Arial',
        color: 'FF0000',
        align: 'center',
        valign: 'middle',
      });
      yPos += lineHeight;
    }

    yPos += blankLineHeight; // blank line between Franco and English

    // English block (blue)
    for (const line of slide.englishLines) {
      pptSlide.addText(line, {
        x: MARGIN,
        y: yPos,
        w: textWidth,
        h: lineHeight,
        fontSize,
        fontFace: 'Arial',
        color: '0000FF',
        align: 'center',
        valign: 'middle',
      });
      yPos += lineHeight;
    }
  }

  // Generate as base64 then convert to Buffer
  const output = await pptx.write({ outputType: 'nodebuffer' });
  return output as Buffer;
}
