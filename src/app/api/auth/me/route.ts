/**
 * GET /api/auth/me
 * Returns the authenticated user's profile
 * Creates a new user if they don't exist
 */

import { NextRequest, NextResponse } from 'next/server';
import { validateQuickAuth } from '@/lib/auth';
import { getOrCreateUser, getUserRank } from '@/lib/db';

export async function GET(request: NextRequest) {
  const auth = await validateQuickAuth(request);
  
  if (!auth) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    // Get profile info from query params (passed from frontend SDK context)
    const searchParams = request.nextUrl.searchParams;
    const profile = {
      username: searchParams.get('username') || undefined,
      displayName: searchParams.get('displayName') || undefined,
      pfpUrl: searchParams.get('pfpUrl') || undefined,
    };

    const user = await getOrCreateUser(auth.fid, profile);
    const rank = await getUserRank(auth.fid);

    return NextResponse.json({
      fid: user.fid,
      username: user.username,
      displayName: user.displayName,
      pfpUrl: user.pfpUrl,
      highScore: user.highScore,
      totalCoins: user.totalCoins,
      totalDistance: user.totalDistance,
      gamesPlayed: user.gamesPlayed,
      achievements: user.achievements,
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
