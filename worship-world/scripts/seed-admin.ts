/**
 * Seed script: Promote a user to admin role and grant initial credits.
 *
 * Usage:
 *   npx tsx scripts/seed-admin.ts <user-email>
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 */

import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const email = process.argv[2];
if (!email) {
  console.error('Usage: npx tsx scripts/seed-admin.ts <user-email>');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  // Find the user profile by email
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, role')
    .eq('email', email)
    .single();

  if (profileError || !profile) {
    console.error(`User not found with email: ${email}`);
    console.error('Make sure the user has signed up first.');
    process.exit(1);
  }

  // Update role to admin
  const { error: updateError } = await supabase
    .from('profiles')
    .update({ role: 'admin' })
    .eq('id', profile.id);

  if (updateError) {
    console.error('Failed to update role:', updateError.message);
    process.exit(1);
  }

  // Grant 100 credits
  const { error: creditError } = await supabase.rpc('add_credits', {
    p_user_id: profile.id,
    p_amount: 100,
    p_reason: 'admin_seed',
    p_metadata: { note: 'Initial admin seed' },
  });

  if (creditError) {
    console.error('Failed to add credits:', creditError.message);
    process.exit(1);
  }

  console.log(`Success! ${email} is now an admin with 100 bonus credits.`);
}

main();
