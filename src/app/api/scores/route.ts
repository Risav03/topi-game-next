/**
 * /api/scores
 * POST - Submit game result
 * GET - Get leaderboard
 */

import { NextRequest, NextResponse } from 'next/server';
import { validateQuickAuth } from '@/lib/auth';
import { submitGameResult, getLeaderboard, getUserRank } from '@/lib/db';

/**
 * POST /api/scores
 * Submit a game result
 */
export async function POST(request: NextRequest) {
  const auth = await validateQuickAuth(request);
  
  if (!auth) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    
    // Validate input
    const { score, coins, distance } = body;
    
    if (typeof score !== 'number' || score < 0) {
      return NextResponse.json(
        { error: 'Invalid score' },
        { status: 400 }
      );
    }
    
    if (typeof coins !== 'number' || coins < 0) {
      return NextResponse.json(
        { error: 'Invalid coins' },
        { status: 400 }
      );
    }
    
    if (typeof distance !== 'number' || distance < 0) {
      return NextResponse.json(
        { error: 'Invalid distance' },
        { status: 400 }
      );
    }

    const result = await submitGameResult(auth.fid, { score, coins, distance });
    const rank = await getUserRank(auth.fid);

    return NextResponse.json({
      success: true,
      highScore: result.user.highScore,
      totalCoins: result.user.totalCoins,
      gamesPlayed: result.user.gamesPlayed,
      newAchievements: result.newAchievements,
      rank,
    });
  } catch (error) {
    console.error('Error submitting score:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/scores
 * Get leaderboard
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const limit = Math.min(parseInt(searchParams.get('limit') || '100'), 100);
    
    const leaderboard = await getLeaderboard(limit);

    return NextResponse.json({
      leaderboard,
    });
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
