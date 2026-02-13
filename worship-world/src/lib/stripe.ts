import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  typescript: true,
});

export const PRICE_TO_CREDITS: Record<string, number> = {
  [process.env.STRIPE_PRICE_10_CREDITS || 'price_10']: 10,
  [process.env.STRIPE_PRICE_50_CREDITS || 'price_50']: 50,
  [process.env.STRIPE_PRICE_200_CREDITS || 'price_200']: 200,
};
