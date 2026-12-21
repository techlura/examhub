import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import {
  getPublicSupabaseEnv,
  getSupabaseSecretKey,
  isSupabaseConfigured,
  isSupabaseSecretConfigured,
} from "@/lib/env";

export async function createServerSupabaseClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }
  const { url, publishableKey } = getPublicSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: CookieOptions }>) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component where setting cookies is ignored.
        }
      },
    },
  });
}

/**
 * Server-only privileged client using SUPABASE_SECRET_KEY (supports `sb_secret_...`).
 * NEVER import or expose this in client components.
 */
export function createAdminSupabaseClient() {
  if (!isSupabaseConfigured() || !isSupabaseSecretConfigured()) {
    return null;
  }
  const { url } = getPublicSupabaseEnv();
  const secretKey = getSupabaseSecretKey();
  return createSupabaseJsClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
