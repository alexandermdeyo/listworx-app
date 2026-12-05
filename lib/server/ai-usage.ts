import type { SupabaseClient } from '@supabase/supabase-js';

export type AiFeature = 'assistant_chat' | 'admin_assistant' | 'studio_caption' | 'studio_post';

/** Records one AI action for a contractor. Never throws: logging must not break the feature. */
export async function logAiUsage(
  db: SupabaseClient<any>,
  entry: { contractorId?: string | null; adminUserId?: string | null; feature: AiFeature; model?: string | null; inputTokens?: number | null; outputTokens?: number | null },
) {
  const { error } = await db.from('ai_usage_log').insert({
    contractor_id: entry.contractorId ?? null,
    admin_user_id: entry.adminUserId ?? null,
    feature: entry.feature,
    model: entry.model ?? null,
    input_tokens: entry.inputTokens ?? null,
    output_tokens: entry.outputTokens ?? null,
  });
  if (error) console.error('[ai-usage] could not log usage:', error.message);
}

/** Count of a contractor's AI actions since the start of this calendar month (Central time). */
export async function monthlyUsage(db: SupabaseClient<any>, contractorId: string, feature: AiFeature) {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 6)); // midnight Central (CST)
  const { count } = await db
    .from('ai_usage_log')
    .select('id', { count: 'exact', head: true })
    .eq('contractor_id', contractorId)
    .eq('feature', feature)
    .gte('created_at', start.toISOString());
  return count || 0;
}
