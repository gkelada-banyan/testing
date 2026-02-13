import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { deductCredits, addCredits } from '@/lib/credits';
import { uploadFile } from '@/lib/storage';
import { parseLyricsWithOverrides, generateHymnPptx } from '@/lib/pptx/hymn-generator';
import { CREDIT_COSTS } from '@/lib/types';

const schema = z.object({
  title: z.string().min(1).max(200),
  arabicLyrics: z.string().min(1).max(10000),
  francoLyrics: z.string().optional(),
  englishLyrics: z.string().optional(),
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

    const { title, arabicLyrics, francoLyrics, englishLyrics, tags } = parsed.data;

    // Deduct credits
    const deducted = await deductCredits(
      user.id,
      CREDIT_COSTS.generate_hymn,
      'generation',
      { type: 'hymn', title }
    );

    if (!deducted) {
      return NextResponse.json(
        { error: 'Insufficient credits', required: CREDIT_COSTS.generate_hymn },
        { status: 402 }
      );
    }

    // Create generation record
    const admin = createAdminClient();
    const { data: generation, error: genError } = await admin
      .from('generations')
      .insert({
        user_id: user.id,
        type: 'hymn',
        input_data: { title, arabicLyrics: arabicLyrics.substring(0, 500) },
        status: 'pending',
      })
      .select('id')
      .single();

    if (genError) {
      // Refund credits
      await addCredits(user.id, CREDIT_COSTS.generate_hymn, 'refund', { reason: 'generation_record_failed' });
      return NextResponse.json({ error: 'Failed to create generation record' }, { status: 500 });
    }

    try {
      // Parse and generate
      const slides = parseLyricsWithOverrides(arabicLyrics, francoLyrics, englishLyrics);
      const pptxBuffer = await generateHymnPptx(slides, title);

      // Upload to storage
      const storageKey = `hymns/${generation.id}.pptx`;
      const { size } = await uploadFile(storageKey, pptxBuffer);

      // Create library item
      const previewText = arabicLyrics.split('\n').slice(0, 3).join(' ').substring(0, 200);
      const { data: libraryItem, error: libError } = await admin
        .from('library_items')
        .insert({
          title,
          type: 'hymn',
          created_by: user.id,
          preview_text: previewText,
          metadata: { slide_count: slides.length },
          storage_key: storageKey,
          file_size: size,
          tags: tags || [],
        })
        .select('id')
        .single();

      if (libError) throw libError;

      // Update generation status
      await admin
        .from('generations')
        .update({ status: 'completed', library_item_id: libraryItem.id })
        .eq('id', generation.id);

      return NextResponse.json({
        success: true,
        libraryItemId: libraryItem.id,
        slideCount: slides.length,
      });
    } catch (err) {
      // Refund credits on generation failure
      await addCredits(user.id, CREDIT_COSTS.generate_hymn, 'refund', {
        reason: 'generation_failed',
        generation_id: generation.id,
      });

      await admin
        .from('generations')
        .update({ status: 'failed' })
        .eq('id', generation.id);

      console.error('Hymn generation failed:', err);
      return NextResponse.json({ error: 'Generation failed. Credits refunded.' }, { status: 500 });
    }
  } catch (err) {
    console.error('Hymn route error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
