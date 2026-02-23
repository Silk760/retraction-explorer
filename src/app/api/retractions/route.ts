import { NextRequest, NextResponse } from 'next/server';
import { listRetractions } from '@/lib/queries/retractions';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  try {
    const data = listRetractions({
      institution_id: params.get('institution_id') ? parseInt(params.get('institution_id')!) : undefined,
      reason: params.get('reason') || undefined,
      from: params.get('from') || undefined,
      to: params.get('to') || undefined,
      subject: params.get('subject') || undefined,
      page: parseInt(params.get('page') || '1'),
      limit: Math.min(parseInt(params.get('limit') || '25'), 100),
      sort: params.get('sort') || undefined,
    });

    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, max-age=60' },
    });
  } catch (error) {
    console.error('Retractions error:', error);
    return NextResponse.json({ error: 'Failed to fetch retractions' }, { status: 500 });
  }
}
