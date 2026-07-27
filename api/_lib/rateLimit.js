import { createClient } from '@supabase/supabase-js';

// Shared daily cap across analyze + recalculate calls, per signed-in account.
const DAILY_LIMIT = 20;

/**
 * Verifies the caller's Supabase session (from the Authorization header) and atomically
 * checks/increments their daily usage count via the try_increment_api_usage() RPC.
 * Never touches the Anthropic key — that stays entirely in the calling function.
 */
export async function checkRateLimit(req) {
  const authHeader = req.headers.authorization || req.headers.Authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '');
  if (!token) {
    return { allowed: false, status: 401, message: 'Not signed in.' };
  }

  const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data: allowed, error } = await supabase.rpc('try_increment_api_usage', { p_limit: DAILY_LIMIT });
  if (error) {
    return { allowed: false, status: 500, message: error.message };
  }
  if (!allowed) {
    return {
      allowed: false,
      status: 429,
      message: `Daily limit of ${DAILY_LIMIT} AI analyses reached for your account. Try again tomorrow.`,
    };
  }
  return { allowed: true };
}
