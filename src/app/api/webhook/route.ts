/**
 * POST /api/webhook
 * Handles Farcaster Mini App webhook events
 * - miniapp_added: User added the app
 * - miniapp_removed: User removed the app
 * - notifications_enabled: User enabled notifications
 * - notifications_disabled: User disabled notifications
 */

import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // In production, you should verify the webhook signature using @farcaster/miniapp-node
    // For now, we'll just log the events
    
    console.log('Webhook received:', body);
    
    // Decode payload if present
    if (body.payload) {
      try {
        const decodedPayload = JSON.parse(
          Buffer.from(body.payload, 'base64').toString('utf-8')
        );
        console.log('Webhook payload:', decodedPayload);
        
        // Handle different event types
        switch (decodedPayload.event) {
          case 'miniapp_added':
            console.log('User added the mini app');
            // Store notification token if provided
            if (decodedPayload.notificationDetails) {
              console.log('Notification token received:', decodedPayload.notificationDetails.token);
              // TODO: Store token in database for sending notifications later
            }
            break;
            
          case 'miniapp_removed':
            console.log('User removed the mini app');
            // TODO: Invalidate stored notification tokens
            break;
            
          case 'notifications_enabled':
            console.log('User enabled notifications');
            // TODO: Store new notification token
            break;
            
          case 'notifications_disabled':
            console.log('User disabled notifications');
            // TODO: Invalidate notification token
            break;
        }
      } catch (e) {
        console.error('Error decoding webhook payload:', e);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error processing webhook:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
