import { z } from "zod";

const historyMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1, "Message content is required").max(4000, "Message is too long")
});

export const analystChatSchema = {
  body: z.object({
    provider: z.enum(["auto", "openai", "groq"]).default("auto"),
    analysis_mode: z
      .enum(["business_analysis", "problem_diagnosis", "system_usage", "executive_summary"])
      .default("business_analysis"),
    system_area: z
      .enum(["overall", "dashboard", "rooms", "tenants", "contracts", "utilities", "invoices", "payments", "reports", "settings", "users"])
      .default("overall"),
    response_style: z.enum(["concise", "action_plan", "checklist", "detailed"]).default("action_plan"),
    issue_context: z.string().trim().max(3000, "Issue context is too long").optional().default(""),
    question: z.string().trim().min(2, "Question is required").max(3000, "Question is too long"),
    history: z.array(historyMessageSchema).max(12, "Conversation history is too long").default([]),
    filters: z
      .object({
        start_date: z.string().trim().optional(),
        end_date: z.string().trim().optional(),
        unpaid_billing_month: z.string().trim().optional(),
        utility_billing_month: z.string().trim().optional(),
        contract_days: z.union([z.coerce.number().int().positive(), z.string().trim()]).optional(),
        analysis_focus: z
          .enum(["overall", "collections", "occupancy", "utilities", "contracts", "revenue"])
          .optional()
      })
      .default({})
  })
};
