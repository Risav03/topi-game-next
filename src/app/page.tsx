'use client';

import { useFarcaster } from "@/components/FarcasterProvider";
import { Game } from "@/components/Game";

export default function Home() {
  const { isLoading, isInMiniApp, isAuthenticated, user } = useFarcaster();

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  // For non-Mini App browsers, show a landing page
  if (!isInMiniApp) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 to-black flex items-center justify-center p-8">
        <div className="max-w-md text-center">
          <h1 className="text-4xl font-bold text-white mb-4">🏃 Temple Runner</h1>
          <p className="text-gray-300 mb-6">
            An endless runner game built for Farcaster. Open this app in Warpcast or another Farcaster client to play!
          </p>
          <div className="bg-gray-800/50 rounded-xl p-6 mb-6">
            <h2 className="text-white font-semibold mb-2">How to Play</h2>
            <ul className="text-gray-400 text-sm text-left space-y-2">
              <li>📱 Open in Warpcast or a Farcaster client</li>
              <li>⬅️➡️ Swipe or use arrow keys to switch lanes</li>
              <li>⬆️ Swipe up or press Space to jump</li>
              <li>⬇️ Swipe down to slide</li>
              <li>💰 Collect coins to boost your score</li>
            </ul>
          </div>
          <a
            href="https://warpcast.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-xl transition-colors"
          >
            Get Warpcast
          </a>
        </div>
      </div>
    );
  }

  // Mini App game view
  return (
    <div className="h-screen w-screen overflow-hidden bg-black">
      <Game />
    </div>
  );
}
