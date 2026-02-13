import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { deductCredits } from '@/lib/credits';
import { getSignedDownloadUrl } from '@/lib/storage';
import { CREDIT_COSTS } from '@/lib/types';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const admin = createAdminClient();

    // Get library item
    const { data: item, error: itemError } = await admin
      .from('library_items')
      .select('*')
      .eq('id', id)
      .single();

    if (itemError || !item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    // Deduct credits
    const deducted = await deductCredits(
      user.id,
      CREDIT_COSTS.download,
      'download',
      { library_item_id: id, title: item.title }
    );

    if (!deducted) {
      return NextResponse.json(
        { error: 'Insufficient credits', required: CREDIT_COSTS.download },
        { status: 402 }
      );
    }

    // Record download
    await admin.from('downloads').insert({
      user_id: user.id,
      library_item_id: id,
    });

    // Increment download count
    await admin.rpc('increment_download_count', { p_item_id: id });

    // Generate signed URL
    const url = await getSignedDownloadUrl(item.storage_key);

    return NextResponse.json({ url });
  } catch (err) {
    console.error('Download error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
