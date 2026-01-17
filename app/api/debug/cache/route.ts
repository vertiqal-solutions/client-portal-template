import { NextResponse } from 'next/server';
import { cache } from '@/lib/airtable/cache';
import { rateLimiter } from '@/lib/airtable/rate-limiter';

export async function GET() {
  try {
    const cacheStats = cache.getStats();
    const rateLimiterStats = rateLimiter.getStats();

    return NextResponse.json({
      cache: cacheStats,
      rateLimiter: rateLimiterStats,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error fetching cache stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch cache stats' },
      { status: 500 }
    );
  }
}

// Clear cache (for development/testing)
export async function DELETE() {
  try {
    cache.clear();
    return NextResponse.json({
      success: true,
      message: 'Cache cleared',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error clearing cache:', error);
    return NextResponse.json(
      { error: 'Failed to clear cache' },
      { status: 500 }
    );
  }
}

