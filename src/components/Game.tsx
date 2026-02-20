'use client';

/**
 * Game Component
 * Wraps the Three.js game and handles score submission
 */

import React, { useEffect, useRef, useCallback, useState } from 'react';
import { useFarcaster } from './FarcasterProvider';

// Declare global interface for game communication
declare global {
  interface Window {
    onGameOver?: (score: number, coins: number, distance: number) => void;
    onGameStart?: () => void;
  }
}

interface GameOverModalProps {
  score: number;
  coins: number;
  distance: number;
  highScore: number;
  isNewHighScore: boolean;
  rank: number | null;
  newAchievements: Array<{ id: string; name: string; description: string }>;
  onPlayAgain: () => void;
  onShare: () => void;
}

function GameOverModal({
  score,
  coins,
  distance,
  highScore,
  isNewHighScore,
  rank,
  newAchievements,
  onPlayAgain,
  onShare,
}: GameOverModalProps) {
  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-gradient-to-b from-gray-900 to-gray-800 rounded-2xl p-6 max-w-md w-full border border-gray-700 shadow-2xl">
        <h2 className="text-3xl font-bold text-center mb-2 text-white">Game Over</h2>
        
        {isNewHighScore && (
          <div className="text-center mb-4">
            <span className="inline-block bg-yellow-500 text-black px-4 py-1 rounded-full text-sm font-bold animate-pulse">
              🎉 NEW HIGH SCORE!
            </span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-white">{score.toLocaleString()}</div>
            <div className="text-gray-400 text-sm">Score</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-yellow-400">{coins}</div>
            <div className="text-gray-400 text-sm">Coins</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-400">{Math.round(distance)}m</div>
            <div className="text-gray-400 text-sm">Distance</div>
          </div>
        </div>

        {rank && (
          <div className="text-center mb-4">
            <span className="text-gray-400">Leaderboard Rank: </span>
            <span className="text-white font-bold">#{rank}</span>
          </div>
        )}

        <div className="text-center mb-4 text-gray-400">
          High Score: <span className="text-white font-bold">{highScore.toLocaleString()}</span>
        </div>

        {newAchievements.length > 0 && (
          <div className="mb-6">
            <h3 className="text-center text-gray-400 mb-2">New Achievements!</h3>
            <div className="space-y-2">
              {newAchievements.map((achievement) => (
                <div
                  key={achievement.id}
                  className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-3 flex items-center gap-3"
                >
                  <span className="text-2xl">🏆</span>
                  <div>
                    <div className="font-bold text-yellow-400">{achievement.name}</div>
                    <div className="text-sm text-gray-300">{achievement.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={onPlayAgain}
            className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-3 px-6 rounded-xl transition-all"
          >
            Play Again
          </button>
          <button
            onClick={onShare}
            className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-xl transition-all"
          >
            Share
          </button>
        </div>
      </div>
    </div>
  );
}

export function Game() {
  const { isInMiniApp, isAuthenticated, user, submitScore, context } = useFarcaster();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [showGameOver, setShowGameOver] = useState(false);
  const [gameOverData, setGameOverData] = useState<{
    score: number;
    coins: number;
    distance: number;
    highScore: number;
    isNewHighScore: boolean;
    rank: number | null;
    newAchievements: Array<{ id: string; name: string; description: string }>;
  } | null>(null);

  // Handle game over
  const handleGameOver = useCallback(async (score: number, coins: number, distance: number) => {
    if (!isAuthenticated) {
      // If not authenticated, just show basic game over
      setGameOverData({
        score,
        coins,
        distance,
        highScore: score,
        isNewHighScore: false,
        rank: null,
        newAchievements: [],
      });
      setShowGameOver(true);
      return;
    }

    // Submit score to backend
    const result = await submitScore(score, coins, distance);
    
    const currentHighScore = user?.highScore || 0;
    const isNewHighScore = score > currentHighScore;

    setGameOverData({
      score,
      coins,
      distance,
      highScore: result?.highScore || Math.max(score, currentHighScore),
      isNewHighScore,
      rank: result?.rank || null,
      newAchievements: result?.newAchievements || [],
    });
    setShowGameOver(true);
  }, [isAuthenticated, submitScore, user?.highScore]);

  // Handle play again
  const handlePlayAgain = useCallback(() => {
    setShowGameOver(false);
    setGameOverData(null);
    
    // Send message to iframe to restart game
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage({ type: 'RESTART_GAME' }, '*');
    }
  }, []);

  // Handle share
  const handleShare = useCallback(async () => {
    if (!gameOverData || !isInMiniApp) return;

    try {
      const { sdk } = await import('@farcaster/miniapp-sdk');
      
      await sdk.actions.composeCast({
        text: `I just scored ${gameOverData.score.toLocaleString()} points in Temple Runner! 🏃‍♂️🎮\n\nCan you beat my score?`,
        embeds: [window.location.origin],
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  }, [gameOverData, isInMiniApp]);

  // Listen for game events from iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'GAME_OVER') {
        const { score, coins, distance } = event.data;
        handleGameOver(score, coins, distance);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [handleGameOver]);

  return (
    <div className="w-full h-full relative">
      {/* User info overlay */}
      {isAuthenticated && user && (
        <div className="absolute top-4 left-4 z-10 bg-black/50 backdrop-blur rounded-lg p-3 flex items-center gap-3">
          {user.pfpUrl && (
            <img
              src={user.pfpUrl}
              alt={user.displayName || user.username || 'User'}
              className="w-10 h-10 rounded-full"
            />
          )}
          <div>
            <div className="text-white font-bold text-sm">
              {user.displayName || user.username || `FID: ${user.fid}`}
            </div>
            <div className="text-gray-300 text-xs">
              High Score: {user.highScore.toLocaleString()}
            </div>
          </div>
        </div>
      )}

      {/* Game iframe */}
      <iframe
        ref={iframeRef}
        src="/game/index.html"
        className="w-full h-full border-0"
        title="Temple Runner Game"
        allow="autoplay"
      />

      {/* Game Over Modal */}
      {showGameOver && gameOverData && (
        <GameOverModal
          score={gameOverData.score}
          coins={gameOverData.coins}
          distance={gameOverData.distance}
          highScore={gameOverData.highScore}
          isNewHighScore={gameOverData.isNewHighScore}
          rank={gameOverData.rank}
          newAchievements={gameOverData.newAchievements}
          onPlayAgain={handlePlayAgain}
          onShare={handleShare}
        />
      )}
    </div>
  );
}
