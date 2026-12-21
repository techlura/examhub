import { createBrowserClient } from "@supabase/ssr";
import { getPublicSupabaseEnv, getSupabaseConfigIssue } from "@/lib/env";

export function createClient() {
  const issue = getSupabaseConfigIssue();
  if (issue) {
    throw new Error(issue);
  }
  const { url, publishableKey } = getPublicSupabaseEnv();
  return createBrowserClient(url, publishableKey);
}
