import { createClient } from '@supabase/supabase-js';
import { handleSchedule } from '@vercel/schedules';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Private Vercel Schedule handler that sends a lightweight read-only query to
 * Supabase PostgreSQL every 4 days so the Free Tier project never pauses after
 * 7 days of inactivity.
 */
export const POST = handleSchedule(async (metadata) => {
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    '';

  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes('your-project-id.supabase.co')) {
    console.log(
      `[supabase-keepalive] Skipped run ${metadata.executionId}: Supabase is not configured.`
    );
    return;
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });

  const { count, error } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true });

  if (error) {
    console.error(
      `[supabase-keepalive] Ping failed on run ${metadata.executionId}: ${error.message}`
    );
    throw new Error(`Supabase keep-alive ping failed: ${error.message}`);
  }

  console.log(
    `[supabase-keepalive] OK (${metadata.name} · run ${metadata.executionId} · scheduled ${metadata.scheduledAt.toISOString()} · profiles=${count ?? 0})`
  );
});
