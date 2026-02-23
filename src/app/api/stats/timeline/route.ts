import { NextRequest, NextResponse } from 'next/server';
import { getTimeline } from '@/lib/queries/stats';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  try {
    const data = getTimeline({
      granularity: params.get('granularity') || undefined,
      institution_id: params.get('institution_id') ? parseInt(params.get('institution_id')!) : undefined,
    });

    return NextResponse.json({ timeline: data }, {
      headers: { 'Cache-Control': 'public, max-age=300' },
    });
  } catch (error) {
    console.error('Timeline error:', error);
    return NextResponse.json({ error: 'Failed to fetch timeline' }, { status: 500 });
  }
}
