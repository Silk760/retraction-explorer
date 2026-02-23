import { NextRequest, NextResponse } from 'next/server';
import { getCountryStats } from '@/lib/queries/stats';

export async function GET(request: NextRequest) {
  const limit = parseInt(request.nextUrl.searchParams.get('limit') || '20');

  try {
    const data = getCountryStats(Math.min(limit, 50));
    return NextResponse.json({ countries: data }, {
      headers: { 'Cache-Control': 'public, max-age=600' },
    });
  } catch (error) {
    console.error('Country stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch country stats' }, { status: 500 });
  }
}
