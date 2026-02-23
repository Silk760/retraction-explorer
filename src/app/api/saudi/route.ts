import { NextResponse } from 'next/server';
import {
  getSaudiStats,
  getSaudiTopUniversities,
  getSaudiTimeline,
  getSaudiReasons,
  getSaudiRecentRetractions,
} from '@/lib/queries/saudi';

export async function GET() {
  try {
    const stats = getSaudiStats();
    const topUniversities = getSaudiTopUniversities(20);
    const timeline = getSaudiTimeline();
    const reasons = getSaudiReasons();
    const recentRetractions = getSaudiRecentRetractions(10);

    return NextResponse.json({
      ...stats,
      topUniversities,
      timeline,
      reasons,
      recentRetractions,
    }, {
      headers: { 'Cache-Control': 'public, max-age=600' },
    });
  } catch (error) {
    console.error('Saudi stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch Saudi stats' }, { status: 500 });
  }
}
