/**
 * Database Types and Schemas
 * User profile, game history, and leaderboard types
 */

import { ObjectId } from 'mongodb';

export interface GameSession {
  score: number;
  coins: number;
  distance: number;
  playedAt: Date;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlockedAt: Date;
}

export interface User {
  _id?: ObjectId;
  fid: number;                    // Farcaster ID (unique)
  username?: string;              // Farcaster username
  displayName?: string;           // Display name from Farcaster
  pfpUrl?: string;                // Profile picture URL
  
  // Stats
  highScore: number;
  totalCoins: number;
  totalDistance: number;
  gamesPlayed: number;
  
  // History (last 50 games)
  gameHistory: GameSession[];
  
  // Achievements
  achievements: Achievement[];
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
  lastPlayedAt?: Date;
}

export interface LeaderboardEntry {
  fid: number;
  username?: string;
  displayName?: string;
  pfpUrl?: string;
  highScore: number;
  rank: number;
}

export interface GameResult {
  score: number;
  coins: number;
  distance: number;
}

// Achievement definitions
export const ACHIEVEMENTS = {
  FIRST_GAME: {
    id: 'first_game',
    name: 'First Steps',
    description: 'Play your first game',
  },
  SCORE_1000: {
    id: 'score_1000',
    name: 'Getting Started',
    description: 'Score 1,000 points in a single game',
  },
  SCORE_5000: {
    id: 'score_5000',
    name: 'Rising Star',
    description: 'Score 5,000 points in a single game',
  },
  SCORE_10000: {
    id: 'score_10000',
    name: 'Champion',
    description: 'Score 10,000 points in a single game',
  },
  COINS_100: {
    id: 'coins_100',
    name: 'Coin Collector',
    description: 'Collect 100 coins in a single game',
  },
  COINS_1000_TOTAL: {
    id: 'coins_1000_total',
    name: 'Treasure Hunter',
    description: 'Collect 1,000 total coins',
  },
  GAMES_10: {
    id: 'games_10',
    name: 'Dedicated',
    description: 'Play 10 games',
  },
  GAMES_50: {
    id: 'games_50',
    name: 'Veteran',
    description: 'Play 50 games',
  },
  DISTANCE_1000: {
    id: 'distance_1000',
    name: 'Marathon Runner',
    description: 'Run 1,000m in a single game',
  },
} as const;
