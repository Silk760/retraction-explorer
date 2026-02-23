import { NextRequest, NextResponse } from 'next/server';
import { getInstitutionById } from '@/lib/queries/institutions';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  }

  try {
    const institution = getInstitutionById(id);
    if (!institution) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    return NextResponse.json(institution, {
      headers: { 'Cache-Control': 'public, max-age=300' },
    });
  } catch (error) {
    console.error('Institution detail error:', error);
    return NextResponse.json({ error: 'Failed to fetch institution' }, { status: 500 });
  }
}
