/**
 * Database Operations
 * CRUD operations for users and leaderboard
 */

import { getDatabase } from './mongodb';
import { User, GameResult, Achievement, ACHIEVEMENTS, LeaderboardEntry } from './types';

const GAME_HISTORY_LIMIT = 50;

/**
 * Get or create a user by their Farcaster ID
 */
export async function getOrCreateUser(
  fid: number,
  profile?: { username?: string; displayName?: string; pfpUrl?: string }
): Promise<User> {
  const db = await getDatabase();
  const users = db.collection<User>('users');

  const existingUser = await users.findOne({ fid });
  
  if (existingUser) {
    // Update profile info if provided
    if (profile) {
      await users.updateOne(
        { fid },
        {
          $set: {
            ...(profile.username && { username: profile.username }),
            ...(profile.displayName && { displayName: profile.displayName }),
            ...(profile.pfpUrl && { pfpUrl: profile.pfpUrl }),
            updatedAt: new Date(),
          },
        }
      );
    }
    return existingUser;
  }

  // Create new user
  const newUser: User = {
    fid,
    username: profile?.username,
    displayName: profile?.displayName,
    pfpUrl: profile?.pfpUrl,
    highScore: 0,
    totalCoins: 0,
    totalDistance: 0,
    gamesPlayed: 0,
    gameHistory: [],
    achievements: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await users.insertOne(newUser);
  return newUser;
}

/**
 * Get user by Farcaster ID
 */
export async function getUserByFid(fid: number): Promise<User | null> {
  const db = await getDatabase();
  const users = db.collection<User>('users');
  return users.findOne({ fid });
}

/**
 * Submit a game result and update user stats
 */
export async function submitGameResult(
  fid: number,
  result: GameResult
): Promise<{ user: User; newAchievements: Achievement[] }> {
  const db = await getDatabase();
  const users = db.collection<User>('users');

  const user = await users.findOne({ fid });
  if (!user) {
    throw new Error('User not found');
  }

  const newAchievements: Achievement[] = [];
  const now = new Date();

  // Check for new achievements
  const existingAchievementIds = new Set(user.achievements.map(a => a.id));

  // First game achievement
  if (user.gamesPlayed === 0 && !existingAchievementIds.has(ACHIEVEMENTS.FIRST_GAME.id)) {
    newAchievements.push({ ...ACHIEVEMENTS.FIRST_GAME, unlockedAt: now });
  }

  // Score achievements
  if (result.score >= 1000 && !existingAchievementIds.has(ACHIEVEMENTS.SCORE_1000.id)) {
    newAchievements.push({ ...ACHIEVEMENTS.SCORE_1000, unlockedAt: now });
  }
  if (result.score >= 5000 && !existingAchievementIds.has(ACHIEVEMENTS.SCORE_5000.id)) {
    newAchievements.push({ ...ACHIEVEMENTS.SCORE_5000, unlockedAt: now });
  }
  if (result.score >= 10000 && !existingAchievementIds.has(ACHIEVEMENTS.SCORE_10000.id)) {
    newAchievements.push({ ...ACHIEVEMENTS.SCORE_10000, unlockedAt: now });
  }

  // Coins achievements
  if (result.coins >= 100 && !existingAchievementIds.has(ACHIEVEMENTS.COINS_100.id)) {
    newAchievements.push({ ...ACHIEVEMENTS.COINS_100, unlockedAt: now });
  }
  const newTotalCoins = user.totalCoins + result.coins;
  if (newTotalCoins >= 1000 && !existingAchievementIds.has(ACHIEVEMENTS.COINS_1000_TOTAL.id)) {
    newAchievements.push({ ...ACHIEVEMENTS.COINS_1000_TOTAL, unlockedAt: now });
  }

  // Games played achievements
  const newGamesPlayed = user.gamesPlayed + 1;
  if (newGamesPlayed >= 10 && !existingAchievementIds.has(ACHIEVEMENTS.GAMES_10.id)) {
    newAchievements.push({ ...ACHIEVEMENTS.GAMES_10, unlockedAt: now });
  }
  if (newGamesPlayed >= 50 && !existingAchievementIds.has(ACHIEVEMENTS.GAMES_50.id)) {
    newAchievements.push({ ...ACHIEVEMENTS.GAMES_50, unlockedAt: now });
  }

  // Distance achievement
  if (result.distance >= 1000 && !existingAchievementIds.has(ACHIEVEMENTS.DISTANCE_1000.id)) {
    newAchievements.push({ ...ACHIEVEMENTS.DISTANCE_1000, unlockedAt: now });
  }

  // Prepare game history entry
  const gameSession = {
    score: result.score,
    coins: result.coins,
    distance: result.distance,
    playedAt: now,
  };

  // Update user
  const updateResult = await users.findOneAndUpdate(
    { fid },
    {
      $set: {
        highScore: Math.max(user.highScore, result.score),
        updatedAt: now,
        lastPlayedAt: now,
      },
      $inc: {
        totalCoins: result.coins,
        totalDistance: result.distance,
        gamesPlayed: 1,
      },
      $push: {
        gameHistory: {
          $each: [gameSession],
          $slice: -GAME_HISTORY_LIMIT, // Keep only last N games
        },
        achievements: {
          $each: newAchievements,
        },
      },
    },
    { returnDocument: 'after' }
  );

  return {
    user: updateResult!,
    newAchievements,
  };
}

/**
 * Get the global leaderboard
 */
export async function getLeaderboard(limit: number = 100): Promise<LeaderboardEntry[]> {
  const db = await getDatabase();
  const users = db.collection<User>('users');

  const topUsers = await users
    .find({ gamesPlayed: { $gt: 0 } })
    .sort({ highScore: -1 })
    .limit(limit)
    .toArray();

  return topUsers.map((user, index) => ({
    fid: user.fid,
    username: user.username,
    displayName: user.displayName,
    pfpUrl: user.pfpUrl,
    highScore: user.highScore,
    rank: index + 1,
  }));
}

/**
 * Get user's rank on the leaderboard
 */
export async function getUserRank(fid: number): Promise<number | null> {
  const db = await getDatabase();
  const users = db.collection<User>('users');

  const user = await users.findOne({ fid });
  if (!user || user.gamesPlayed === 0) return null;

  const rank = await users.countDocuments({
    gamesPlayed: { $gt: 0 },
    highScore: { $gt: user.highScore },
  });

  return rank + 1;
}

/**
 * Create indexes for efficient queries
 */
export async function createIndexes(): Promise<void> {
  const db = await getDatabase();
  const users = db.collection<User>('users');

  await users.createIndex({ fid: 1 }, { unique: true });
  await users.createIndex({ highScore: -1 });
  await users.createIndex({ gamesPlayed: 1 });
}
