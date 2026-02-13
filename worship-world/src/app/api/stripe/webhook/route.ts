import { NextRequest, NextResponse } from 'next/server';
import { stripe, PRICE_TO_CREDITS } from '@/lib/stripe';
import { addCredits } from '@/lib/credits';
import { createAdminClient } from '@/lib/supabase/admin';
import Stripe from 'stripe';

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get('stripe-signature');

  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  // Idempotency check
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from('stripe_events')
    .select('event_id')
    .eq('event_id', event.id)
    .single();

  if (existing) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;

    if (session.payment_status === 'paid' && session.metadata?.user_id) {
      const userId = session.metadata.user_id;
      const priceId = session.metadata.price_id;
      const credits = PRICE_TO_CREDITS[priceId || ''];

      if (credits) {
        await addCredits(userId, credits, 'purchase', {
          stripe_session_id: session.id,
          price_id: priceId,
          amount_total: session.amount_total,
        });

        // Record event
        await admin.from('stripe_events').insert({ event_id: event.id });
      }
    }
  }

  return NextResponse.json({ received: true });
}
