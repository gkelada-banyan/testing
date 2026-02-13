import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { deductCredits, addCredits } from '@/lib/credits';
import { uploadFile } from '@/lib/storage';
import { buildBibleSlides, generateBiblePptx } from '@/lib/pptx/bible-generator';
import { CREDIT_COSTS, BIBLE_BOOKS } from '@/lib/types';

const schema = z.object({
  book: z.string().refine((b) => BIBLE_BOOKS.includes(b), 'Invalid book'),
  chapter: z.number().int().min(1).max(150),
  translations: z.array(z.string()).min(1).max(4),
  tags: z.array(z.string()).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { book, chapter, translations, tags } = parsed.data;
    const title = `${book} ${chapter}`;

    // Deduct credits
    const deducted = await deductCredits(
      user.id,
      CREDIT_COSTS.generate_bible,
      'generation',
      { type: 'bible', book, chapter, translations }
    );

    if (!deducted) {
      return NextResponse.json(
        { error: 'Insufficient credits', required: CREDIT_COSTS.generate_bible },
        { status: 402 }
      );
    }

    const admin = createAdminClient();
    const { data: generation, error: genError } = await admin
      .from('generations')
      .insert({
        user_id: user.id,
        type: 'bible',
        input_data: { book, chapter, translations },
        status: 'pending',
      })
      .select('id')
      .single();

    if (genError) {
      await addCredits(user.id, CREDIT_COSTS.generate_bible, 'refund', { reason: 'generation_record_failed' });
      return NextResponse.json({ error: 'Failed to create generation record' }, { status: 500 });
    }

    try {
      const slides = await buildBibleSlides(book, chapter, translations);
      const pptxBuffer = await generateBiblePptx(slides, title);

      const storageKey = `bible/${generation.id}.pptx`;
      const { size } = await uploadFile(storageKey, pptxBuffer);

      const previewText = slides.length > 0
        ? `${slides[0].reference}: ${slides[0].translations[0]?.text.substring(0, 150) || ''}`
        : title;

      const { data: libraryItem, error: libError } = await admin
        .from('library_items')
        .insert({
          title,
          type: 'bible',
          created_by: user.id,
          preview_text: previewText,
          metadata: { book, chapter, translations, verse_count: slides.length },
          storage_key: storageKey,
          file_size: size,
          tags: tags || [],
        })
        .select('id')
        .single();

      if (libError) throw libError;

      await admin
        .from('generations')
        .update({ status: 'completed', library_item_id: libraryItem.id })
        .eq('id', generation.id);

      return NextResponse.json({
        success: true,
        libraryItemId: libraryItem.id,
        verseCount: slides.length,
      });
    } catch (err) {
      await addCredits(user.id, CREDIT_COSTS.generate_bible, 'refund', {
        reason: 'generation_failed',
        generation_id: generation.id,
      });

      await admin
        .from('generations')
        .update({ status: 'failed' })
        .eq('id', generation.id);

      console.error('Bible generation failed:', err);
      return NextResponse.json({ error: 'Generation failed. Credits refunded.' }, { status: 500 });
    }
  } catch (err) {
    console.error('Bible route error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
