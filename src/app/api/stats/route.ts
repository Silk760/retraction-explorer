import { NextResponse } from 'next/server';
import { getGlobalStats, getTopInstitutions, getRecentRetractions } from '@/lib/queries/stats';

export async function GET() {
  try {
    const stats = getGlobalStats();
    const topInstitutions = getTopInstitutions(10);
    const recentRetractions = getRecentRetractions(10);

    return NextResponse.json({ ...stats, topInstitutions, recentRetractions }, {
      headers: { 'Cache-Control': 'public, max-age=600' },
    });
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
