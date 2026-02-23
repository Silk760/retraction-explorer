import { NextRequest, NextResponse } from 'next/server';
import { getUniversityById } from '@/lib/queries/saudi';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  }

  try {
    const data = getUniversityById(id);
    if (!data) {
      return NextResponse.json({ error: 'University not found' }, { status: 404 });
    }
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, max-age=300' },
    });
  } catch (error) {
    console.error('University detail error:', error);
    return NextResponse.json({ error: 'Failed to fetch university' }, { status: 500 });
  }
}
