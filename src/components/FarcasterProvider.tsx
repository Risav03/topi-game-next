'use client';

/**
 * Farcaster Provider
 * Initializes SDK and provides auth context
 */

import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { sdk } from '@farcaster/miniapp-sdk';

// Context type - awaited result of sdk.context Promise
type SDKContext = Awaited<typeof sdk.context>;

// User profile from our backend
interface UserProfile {
  fid: number;
  username?: string;
  displayName?: string;
  pfpUrl?: string;
  highScore: number;
  totalCoins: number;
  totalDistance: number;
  gamesPlayed: number;
  achievements: Array<{
    id: string;
    name: string;
    description: string;
    unlockedAt: string;
  }>;
  rank: number | null;
}

interface FarcasterContextType {
  isInMiniApp: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  user: UserProfile | null;
  context: SDKContext | null;
  submitScore: (score: number, coins: number, distance: number) => Promise<{
    success: boolean;
    highScore?: number;
    newAchievements?: Array<{ id: string; name: string; description: string }>;
    rank?: number | null;
  } | null>;
  refreshUser: () => Promise<void>;
}

const FarcasterContext = createContext<FarcasterContextType>({
  isInMiniApp: false,
  isLoading: true,
  isAuthenticated: false,
  user: null,
  context: null,
  submitScore: async () => null,
  refreshUser: async () => {},
});

export function useFarcaster() {
  return useContext(FarcasterContext);
}

interface FarcasterProviderProps {
  children: ReactNode;
}

export function FarcasterProvider({ children }: FarcasterProviderProps) {
  const [isInMiniApp, setIsInMiniApp] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [context, setContext] = useState<SDKContext | null>(null);

  // Fetch user profile from backend
  const fetchUser = useCallback(async (contextData: SDKContext | null) => {
    try {
      const params = new URLSearchParams();
      
      if (contextData?.user) {
        if (contextData.user.username) params.set('username', contextData.user.username);
        if (contextData.user.displayName) params.set('displayName', contextData.user.displayName);
        if (contextData.user.pfpUrl) params.set('pfpUrl', contextData.user.pfpUrl);
      }

      const res = await sdk.quickAuth.fetch(`/api/auth/me?${params.toString()}`);
      
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
        setIsAuthenticated(true);
      } else {
        console.error('Failed to fetch user:', res.status);
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('Error fetching user:', error);
      setIsAuthenticated(false);
    }
  }, []);

  // Submit score to backend
  const submitScore = useCallback(async (score: number, coins: number, distance: number) => {
    if (!isAuthenticated) return null;

    try {
      const res = await sdk.quickAuth.fetch('/api/scores', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ score, coins, distance }),
      });

      if (res.ok) {
        const result = await res.json();
        
        // Update local user state
        setUser(prev => prev ? {
          ...prev,
          highScore: result.highScore,
          totalCoins: result.totalCoins,
          gamesPlayed: result.gamesPlayed,
          rank: result.rank,
        } : null);

        return {
          success: true,
          highScore: result.highScore,
          newAchievements: result.newAchievements,
          rank: result.rank,
        };
      }
      return { success: false };
    } catch (error) {
      console.error('Error submitting score:', error);
      return { success: false };
    }
  }, [isAuthenticated]);

  // Refresh user data
  const refreshUser = useCallback(async () => {
    if (context) {
      await fetchUser(context);
    }
  }, [context, fetchUser]);

  // Initialize SDK
  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        // Check if we're in a Farcaster Mini App environment
        const inMiniApp = await sdk.isInMiniApp();
        
        if (!mounted) return;
        
        setIsInMiniApp(inMiniApp);

        if (inMiniApp) {
          // Get context - it's a promise that resolves to MiniAppContext
          const contextData = await sdk.context;
          setContext(contextData);
          
          // Signal that our app is ready
          await sdk.actions.ready();
          
          // Fetch user data
          await fetchUser(contextData);
        }
      } catch (error) {
        console.error('Error initializing Farcaster SDK:', error);
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }

    init();

    return () => {
      mounted = false;
    };
  }, [fetchUser]);

  return (
    <FarcasterContext.Provider
      value={{
        isInMiniApp,
        isLoading,
        isAuthenticated,
        user,
        context,
        submitScore,
        refreshUser,
      }}
    >
      {children}
    </FarcasterContext.Provider>
  );
}
