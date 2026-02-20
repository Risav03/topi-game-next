/**
 * Auth Middleware
 * Validates Quick Auth JWT tokens
 */

import { createClient, Errors } from '@farcaster/quick-auth';
import { NextRequest } from 'next/server';

const client = createClient();

export interface AuthenticatedUser {
  fid: number;
}

export async function validateQuickAuth(request: NextRequest): Promise<AuthenticatedUser | null> {
  const authorization = request.headers.get('Authorization');
  
  if (!authorization || !authorization.startsWith('Bearer ')) {
    return null;
  }

  const token = authorization.split(' ')[1];
  
  if (!token) {
    return null;
  }

  try {
    const payload = await client.verifyJwt({
      token,
      domain: process.env.HOSTNAME || 'localhost:3000',
    });

    return { fid: payload.sub };
  } catch (e) {
    if (e instanceof Errors.InvalidTokenError) {
      console.info('Invalid Quick Auth token:', e.message);
    } else {
      console.error('Error validating Quick Auth token:', e);
    }
    return null;
  }
}
