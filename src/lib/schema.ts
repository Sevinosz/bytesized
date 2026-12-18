import { z } from "zod";
const base = { prompt: z.string().min(5), misconception_tag: z.string().min(2), explanation: z.string().min(5) };
export const LogPayload = z.object({ ...base, lines: z.array(z.string()).min(2), answers: z.array(z.number().int().nonnegative()).min(1) })
  .refine(p => p.answers.every(i => i < p.lines.length), "answer index out of range");
export const CommandPayload = z.object({ ...base, tokens: z.array(z.string()).min(2), answer: z.array(z.string()).min(1) })
  .refine(p => p.answer.every(t => p.tokens.includes(t)), "answer uses tokens not in the palette");
export const PolicyPayload = z.object({ ...base, options: z.array(z.string()).min(2), answer: z.number().int().nonnegative() })
  .refine(p => p.answer < p.options.length, "answer index out of range");
export const Scenario = z.object({
  id: z.string().uuid().optional(), cert_code: z.enum(["CC", "SEC+", "CYSA+", "PT+"]), slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(3), schema_version: z.number().int().default(1),
  status: z.enum(["draft", "published", "archived"]).default("draft"), version: z.number().int().optional(),
  reviewed_by: z.string().uuid().nullable().optional(), reviewed_at: z.string().nullable().optional(),
  kind: z.enum(["log", "command", "policy"]), payload: z.unknown(),
}).superRefine((s, ctx) => {
  const r = { log: LogPayload, command: CommandPayload, policy: PolicyPayload }[s.kind].safeParse(s.payload);
  if (!r.success) r.error.issues.forEach(i => ctx.addIssue({ code: "custom", message: i.message, path: ["payload", ...i.path] }));
  if (s.status === "published" && !s.reviewed_at) ctx.addIssue({ code: "custom", path: ["reviewed_at"], message: "published content must be human-reviewed" });
});
export type ScenarioT = z.infer<typeof Scenario>;
