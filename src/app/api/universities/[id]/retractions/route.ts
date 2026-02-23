import { NextRequest, NextResponse } from 'next/server';
import { getUniversityRetractions } from '@/lib/queries/saudi';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  }

  const searchParams = request.nextUrl.searchParams;

  try {
    const data = getUniversityRetractions({
      university_id: id,
      reason: searchParams.get('reason') || undefined,
      from: searchParams.get('from') || undefined,
      to: searchParams.get('to') || undefined,
      sort: searchParams.get('sort') || 'date_desc',
      page: parseInt(searchParams.get('page') || '1'),
      limit: parseInt(searchParams.get('limit') || '20'),
    });

    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, max-age=60' },
    });
  } catch (error) {
    console.error('University retractions error:', error);
    return NextResponse.json({ error: 'Failed to fetch retractions' }, { status: 500 });
  }
}
