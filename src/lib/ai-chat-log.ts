/**
 * AI 问答质量日志 —— 异步、非阻塞、绝不影响用户响应。
 * 写入 owner 自己的 Supabase(service role),供产品方回顾问答质量、
 * 仅保存工具和长度等指标，不写入问答正文。任何失败都静默吞掉。
 */
export async function logChatInteraction(input: {
  userId: string | null;
  locale: string | null;
  question: string;
  answer: string;
  usedRag: boolean;
  usedPrecalc: boolean;
  usedDeterministic: boolean;
  agentIntent?: string | null;
  agentToolName?: string | null;
  agentNeedsFollowUp?: boolean;
  agentMissingFields?: string[];
  providerMetadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const { createSupabaseAdminClient } = await import("@/lib/supabase/admin");
    const client = createSupabaseAdminClient() as unknown as {
      from(table: string): {
        insert(row: Record<string, unknown>): Promise<{ error: unknown }>;
      };
    };

    await client.from("ai_chat_logs").insert({
      user_id: input.userId,
      locale: input.locale,
      question: "[redacted]",
      answer: "[redacted]",
      answer_length: input.answer.length,
      used_rag: input.usedRag,
      used_precalc: input.usedPrecalc,
      used_deterministic: input.usedDeterministic,
      agent_intent: input.agentIntent ?? null,
      agent_tool_name: input.agentToolName ?? null,
      agent_needs_follow_up: input.agentNeedsFollowUp ?? false,
      agent_missing_fields: input.agentMissingFields ?? [],
      provider_metadata: input.providerMetadata ?? {},
    });
  } catch {
    // Logging is best-effort. Never surface to the user.
  }
}
