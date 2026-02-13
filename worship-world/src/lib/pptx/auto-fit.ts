/**
 * Auto-fit font size calculation for PowerPoint slides.
 *
 * PptxGenJS doesn't provide text measurement, so we estimate character widths
 * and reduce font size until the content fits within safe margins.
 *
 * Slide dimensions: 10" x 5.625" (16:9 widescreen)
 * Safe area: 0.5" margin on each side -> 9" x 4.625" usable
 */

const SLIDE_WIDTH = 10;   // inches
const SLIDE_HEIGHT = 5.625;
const MARGIN = 0.5;
const SAFE_WIDTH = SLIDE_WIDTH - 2 * MARGIN;   // 9"
const SAFE_HEIGHT = SLIDE_HEIGHT - 2 * MARGIN;  // 4.625"

// Approximate character width as fraction of font size (in inches)
// Arial avg char width ≈ 0.55 * fontSize/72 inches
const CHAR_WIDTH_FACTOR = 0.55 / 72;
// Line height ≈ 1.3 * fontSize/72 inches
const LINE_HEIGHT_FACTOR = 1.4 / 72;

interface FitParams {
  lines: string[];
  maxFontSize?: number;
  minFontSize?: number;
}

/**
 * Calculate the maximum font size that fits all lines within the safe area.
 */
export function calculateFitFontSize({
  lines,
  maxFontSize = 44,
  minFontSize = 12,
}: FitParams): number {
  if (lines.length === 0) return maxFontSize;

  for (let fontSize = maxFontSize; fontSize >= minFontSize; fontSize -= 1) {
    const lineHeight = LINE_HEIGHT_FACTOR * fontSize;
    const totalTextHeight = lines.length * lineHeight;

    if (totalTextHeight > SAFE_HEIGHT) continue;

    // Check if the widest line fits
    const maxLineWidth = Math.max(
      ...lines.map((line) => {
        // Arabic characters are wider; estimate ~0.7 factor
        const hasArabic = /[\u0600-\u06FF]/.test(line);
        const factor = hasArabic ? 0.7 / 72 : CHAR_WIDTH_FACTOR;
        return line.length * factor * fontSize;
      })
    );

    if (maxLineWidth <= SAFE_WIDTH) {
      return fontSize;
    }
  }

  return minFontSize;
}

/**
 * Calculate font size for a hymn slide with 3 blocks
 * (Arabic, Franco, English) separated by blank lines.
 */
export function calculateHymnFontSize(
  arabicLines: string[],
  francoLines: string[],
  englishLines: string[]
): number {
  // Total visual lines: arabic + 1 blank + franco + 1 blank + english
  const totalVisualLines = arabicLines.length + 1 + francoLines.length + 1 + englishLines.length;
  const allLines = [...arabicLines, ...francoLines, ...englishLines];

  // Start from a generous size and shrink
  for (let fontSize = 36; fontSize >= 10; fontSize -= 1) {
    const lineHeight = LINE_HEIGHT_FACTOR * fontSize;
    const totalHeight = totalVisualLines * lineHeight;

    if (totalHeight > SAFE_HEIGHT) continue;

    const maxWidth = Math.max(
      ...allLines.map((line) => {
        const hasArabic = /[\u0600-\u06FF]/.test(line);
        const factor = hasArabic ? 0.7 / 72 : CHAR_WIDTH_FACTOR;
        return line.length * factor * fontSize;
      })
    );

    if (maxWidth <= SAFE_WIDTH) {
      return fontSize;
    }
  }

  return 10;
}

/**
 * Calculate font size for a Bible slide with multiple translation blocks.
 */
export function calculateBibleFontSize(
  reference: string,
  translationTexts: string[]
): number {
  // Reference line + blank line + translation texts (each separated by blank line)
  const lines = [reference, ...translationTexts];
  const totalVisualLines = 1 + translationTexts.length * 2; // approx

  for (let fontSize = 32; fontSize >= 10; fontSize -= 1) {
    const lineHeight = LINE_HEIGHT_FACTOR * fontSize;
    const totalHeight = totalVisualLines * lineHeight;

    if (totalHeight > SAFE_HEIGHT) continue;

    const maxWidth = Math.max(
      ...lines.map((line) => {
        const hasArabic = /[\u0600-\u06FF]/.test(line);
        const factor = hasArabic ? 0.7 / 72 : CHAR_WIDTH_FACTOR;
        return line.length * factor * fontSize;
      })
    );

    if (maxWidth <= SAFE_WIDTH) {
      return fontSize;
    }
  }

  return 10;
}

export { SLIDE_WIDTH, SLIDE_HEIGHT, MARGIN, SAFE_WIDTH, SAFE_HEIGHT };
