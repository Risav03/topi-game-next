/**
 * Dynamic OG Image Generation
 * Creates social share images for scores
 */

import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const score = searchParams.get('score') || '0';
  const username = searchParams.get('username') || 'Player';

  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#1a1a2e',
          backgroundImage: 'linear-gradient(to bottom, #1a1a2e, #0f0f1a)',
        }}
      >
        {/* Game Title */}
        <div
          style={{
            fontSize: 60,
            fontWeight: 'bold',
            color: 'white',
            marginBottom: 20,
          }}
        >
          🏃 Temple Runner
        </div>
        
        {/* Score */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            backgroundColor: 'rgba(147, 51, 234, 0.3)',
            borderRadius: 24,
            padding: '30px 60px',
            border: '2px solid rgba(147, 51, 234, 0.5)',
          }}
        >
          <div
            style={{
              fontSize: 30,
              color: '#a78bfa',
              marginBottom: 10,
            }}
          >
            {username} scored
          </div>
          <div
            style={{
              fontSize: 80,
              fontWeight: 'bold',
              color: 'white',
            }}
          >
            {parseInt(score).toLocaleString()}
          </div>
          <div
            style={{
              fontSize: 24,
              color: '#9ca3af',
              marginTop: 10,
            }}
          >
            points
          </div>
        </div>
        
        {/* Call to Action */}
        <div
          style={{
            fontSize: 24,
            color: '#9ca3af',
            marginTop: 40,
          }}
        >
          Can you beat this score?
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
