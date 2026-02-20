'use client';

import { useState, useEffect } from 'react';
import { useFarcaster } from '@/components/FarcasterProvider';
import Link from 'next/link';

interface LeaderboardEntry {
  fid: number;
  username?: string;
  displayName?: string;
  pfpUrl?: string;
  highScore: number;
  rank: number;
}

export default function LeaderboardPage() {
  const { isInMiniApp, user } = useFarcaster();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchLeaderboard() {
      try {
        const res = await fetch('/api/scores?limit=50');
        if (res.ok) {
          const data = await res.json();
          setLeaderboard(data.leaderboard);
        } else {
          setError('Failed to load leaderboard');
        }
      } catch (err) {
        setError('Failed to load leaderboard');
      } finally {
        setIsLoading(false);
      }
    }

    fetchLeaderboard();
  }, []);

  const getRankEmoji = (rank: number) => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return '';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black p-4">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-white">🏆 Leaderboard</h1>
          <Link
            href="/"
            className="text-purple-400 hover:text-purple-300 transition-colors"
          >
            ← Back
          </Link>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full"></div>
          </div>
        ) : error ? (
          <div className="text-center py-12 text-red-400">{error}</div>
        ) : leaderboard.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            No scores yet. Be the first to play!
          </div>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((entry) => (
              <div
                key={entry.fid}
                className={`flex items-center gap-3 p-3 rounded-lg ${
                  user?.fid === entry.fid
                    ? 'bg-purple-600/30 border border-purple-500'
                    : 'bg-gray-800/50'
                }`}
              >
                <div className="w-8 text-center font-bold text-gray-400">
                  {getRankEmoji(entry.rank) || `#${entry.rank}`}
                </div>
                
                {entry.pfpUrl ? (
                  <img
                    src={entry.pfpUrl}
                    alt={entry.displayName || entry.username || 'User'}
                    className="w-10 h-10 rounded-full"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center text-gray-400">
                    ?
                  </div>
                )}
                
                <div className="flex-1 min-w-0">
                  <div className="text-white font-medium truncate">
                    {entry.displayName || entry.username || `FID: ${entry.fid}`}
                  </div>
                  {entry.username && entry.displayName && (
                    <div className="text-gray-400 text-sm truncate">
                      @{entry.username}
                    </div>
                  )}
                </div>
                
                <div className="text-right">
                  <div className="text-white font-bold">
                    {entry.highScore.toLocaleString()}
                  </div>
                  <div className="text-gray-400 text-xs">points</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
