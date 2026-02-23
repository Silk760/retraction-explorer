import { NextRequest, NextResponse } from 'next/server';
import { searchSaudiUniversities } from '@/lib/queries/saudi';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q') || '';
  const limit = parseInt(request.nextUrl.searchParams.get('limit') || '10');

  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = searchSaudiUniversities(q, Math.min(limit, 50));
    return NextResponse.json({ results }, {
      headers: { 'Cache-Control': 'public, max-age=60' },
    });
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json({ results: [], error: 'Search failed' }, { status: 500 });
  }
}
