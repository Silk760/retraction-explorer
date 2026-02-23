import { NextRequest, NextResponse } from 'next/server';
import { listInstitutions } from '@/lib/queries/institutions';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const country = params.get('country') || undefined;
  const sort = params.get('sort') || undefined;
  const page = parseInt(params.get('page') || '1');
  const limit = parseInt(params.get('limit') || '25');

  try {
    const data = listInstitutions({ country, sort, page, limit: Math.min(limit, 100) });
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, max-age=300' },
    });
  } catch (error) {
    console.error('Institutions error:', error);
    return NextResponse.json({ error: 'Failed to fetch institutions' }, { status: 500 });
  }
}
