import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabasePublishableKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY
)?.trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabasePublishableKey
);

/**
 * 이메일 링크로 열렸을 때 URL에 담긴 정보.
 * 클라이언트가 URL을 정리하기 전에 읽어야 하므로 createClient보다 먼저 확인합니다.
 */
const linkParams = new URLSearchParams(window.location.hash.slice(1));
export const isRecoveryLink = linkParams.get('type') === 'recovery';
export const isFailedAuthLink = linkParams.has('error_code');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabasePublishableKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
