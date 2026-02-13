import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 50);
  const type = searchParams.get('type'); // 'hymn' | 'bible' | null
  const search = searchParams.get('search');
  const sort = searchParams.get('sort') || 'newest'; // 'newest' | 'popular'
  const offset = (page - 1) * limit;

  const admin = createAdminClient();

  let query = admin
    .from('library_items')
    .select('id, title, type, preview_text, metadata, download_count, tags, created_at, created_by, profiles(display_name)', { count: 'exact' });

  if (type && (type === 'hymn' || type === 'bible')) {
    query = query.eq('type', type);
  }

  if (search) {
    query = query.or(`title.ilike.%${search}%,preview_text.ilike.%${search}%`);
  }

  if (sort === 'popular') {
    query = query.order('download_count', { ascending: false });
  } else {
    query = query.order('created_at', { ascending: false });
  }

  query = query.range(offset, offset + limit - 1);

  const { data, count, error } = await query;

  if (error) {
    console.error('Library query error:', error);
    return NextResponse.json({ error: 'Failed to fetch library' }, { status: 500 });
  }

  return NextResponse.json({
    items: data || [],
    total: count || 0,
    page,
    limit,
  });
}
