import { NextRequest, NextResponse } from 'next/server';
import { getReasonStats } from '@/lib/queries/stats';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  try {
    const data = getReasonStats({
      group_by: params.get('group_by') || undefined,
      institution_id: params.get('institution_id') ? parseInt(params.get('institution_id')!) : undefined,
    });

    return NextResponse.json({ reasons: data }, {
      headers: { 'Cache-Control': 'public, max-age=300' },
    });
  } catch (error) {
    console.error('Reason stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch reason stats' }, { status: 500 });
  }
}
