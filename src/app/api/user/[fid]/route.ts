/**
 * GET /api/user/[fid]
 * Get public user stats by FID
 */

import { NextRequest, NextResponse } from 'next/server';
import { getUserByFid, getUserRank } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ fid: string }> }
) {
  try {
    const { fid: fidParam } = await params;
    const fid = parseInt(fidParam);
    
    if (isNaN(fid)) {
      return NextResponse.json(
        { error: 'Invalid FID' },
        { status: 400 }
      );
    }

    const user = await getUserByFid(fid);
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const rank = await getUserRank(fid);

    // Return public stats only
    return NextResponse.json({
      fid: user.fid,
      username: user.username,
      displayName: user.displayName,
      pfpUrl: user.pfpUrl,
      highScore: user.highScore,
      totalCoins: user.totalCoins,
      totalDistance: Math.round(user.totalDistance),
      gamesPlayed: user.gamesPlayed,
      achievementCount: user.achievements.length,
      rank,
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
