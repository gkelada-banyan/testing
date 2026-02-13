import { createAdminClient } from './supabase/admin';

/**
 * Deduct credits from a user. Returns true if successful, false if insufficient balance.
 * Uses a Postgres function for transactional safety.
 */
export async function deductCredits(
  userId: string,
  amount: number,
  reason: string,
  metadata: Record<string, unknown> = {}
): Promise<boolean> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc('deduct_credits', {
    p_user_id: userId,
    p_amount: amount,
    p_reason: reason,
    p_metadata: metadata,
  });

  if (error) {
    console.error('deductCredits error:', error);
    return false;
  }

  return data === true;
}

/**
 * Add credits to a user (purchase, refund, admin grant).
 */
export async function addCredits(
  userId: string,
  amount: number,
  reason: string,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase.rpc('add_credits', {
    p_user_id: userId,
    p_amount: amount,
    p_reason: reason,
    p_metadata: metadata,
  });

  if (error) {
    console.error('addCredits error:', error);
    throw new Error('Failed to add credits');
  }
}

/**
 * Get a user's current credit balance.
 */
export async function getBalance(userId: string): Promise<number> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('credit_balances')
    .select('balance')
    .eq('user_id', userId)
    .single();

  if (error || !data) return 0;
  return data.balance;
}
