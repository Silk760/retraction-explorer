import { NextRequest, NextResponse } from 'next/server';
import { getSaudiMapData } from '@/lib/queries/saudi';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  try {
    const data = getSaudiMapData({
      reason: params.get('reason') || undefined,
      min_count: parseInt(params.get('min_count') || '1'),
    });

    return NextResponse.json({ markers: data }, {
      headers: { 'Cache-Control': 'public, max-age=300' },
    });
  } catch (error) {
    console.error('Map data error:', error);
    return NextResponse.json({ error: 'Failed to fetch map data' }, { status: 500 });
  }
}
