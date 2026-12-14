import { z } from "zod";

export const MAX_TEXT = 60_000;
const short = z.string().trim().min(1).max(2_000);
export const textSchema = z
  .string()
  .min(1)
  .max(MAX_TEXT)
  .refine(
    (s) => s.trim().length > 0,
    "Text must contain non-whitespace characters",
  );
export const formats = [
  "general",
  "email",
  "landing",
  "sales_page",
  "ad",
  "social",
  "headline",
  "cta",
  "product",
  "newsletter",
  "sequence",
  "proposal",
  "corporate",
  "article",
  "script",
  "storytelling",
  "offer",
] as const;
export const contextSchema = z.strictObject({
  language: z.literal("es-ES").default("es-ES"),
  format: z.enum(formats).default("general"),
  objective: z
    .enum(["sale", "relationship", "lead", "recovery", "inform"])
    .optional(),
  audience: short.optional(),
  channel: short.optional(),
  awareness: z
    .enum(["unaware", "problem", "solution", "product", "most"])
    .optional(),
  offer: short.optional(),
  commercialContext: short.optional(),
  brandTone: short.optional(),
  sector: short.optional(),
  constraints: z.array(short).max(30).default([]),
  facts: z.array(short).max(50).default([]),
  terminology: z.array(short).max(30).default([]),
  requiredPhrases: z.array(short).max(30).default([]),
  excludedRules: z.array(z.string().max(80)).max(40).default([]),
});
export type Context = z.infer<typeof contextSchema>;
export const auditInputSchema = z.strictObject({
  text: textSchema,
  context: contextSchema.default(() => contextSchema.parse({})),
  subject: z.string().min(1).max(300).optional(),
  maxFindings: z.number().int().min(1).max(100).default(30),
});
export const lookupSchema = z.strictObject({
  query: z.string().max(500).default(""),
  id: z.string().max(100).optional(),
  author: z.string().max(100).optional(),
  technique: z.string().max(100).optional(),
  problem: z.string().max(100).optional(),
  channel: z.string().max(100).optional(),
  objective: z.string().max(100).optional(),
  audience: z.string().max(100).optional(),
  category: z.string().max(100).optional(),
  context: z.string().max(300).optional(),
  limit: z.number().int().min(1).max(10).default(5),
});
export type Lookup = z.infer<typeof lookupSchema>;
const list = z.array(z.string().min(1).max(2_000)).min(1).max(40);
export const sourceSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: short,
  author: short,
  url: z.url(),
  accessed: z.iso.date(),
  type: z.enum(["primary", "interview", "publisher", "secondary", "research"]),
  scope: short,
});
export const principleSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: short,
  description: short,
  author: short,
  sourceIds: list,
  locator: short,
  evidence: z.enum(["documented", "interpretation", "hypothesis"]),
  category: short,
  tags: list,
  channels: list,
  objectives: list,
  audiences: list,
  applications: list,
  exceptions: list,
  problems: list,
  misuse: list,
  example: short,
  counterexample: short,
  languages: z.array(z.literal("es-ES")).min(1).default(["es-ES"]),
  related: z.array(z.string().max(100)).max(20).default([]),
});
export type Principle = z.infer<typeof principleSchema>;
export const packSchema = z.strictObject({
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  sources: z.array(sourceSchema).min(1).max(100),
  principles: z.array(principleSchema).min(1).max(250),
});
export type Pack = z.infer<typeof packSchema>;
export const criterionSchema = z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9_]*$/),
  label: short,
  weight: z.number().positive().max(100),
  kind: z.enum(["semantic", "editorial", "commercial_hypothesis"]),
  question: short,
  anchors: z.tuple([short, short, short]),
  requiredContext: z
    .array(z.enum(["audience", "objective", "offer", "awareness", "brandTone"]))
    .max(5),
});
export const rubricSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  format: z.enum(formats),
  criteria: z.array(criterionSchema).min(1).max(20),
});
export type Rubric = z.infer<typeof rubricSchema>;
export const ratingSchema = z.strictObject({
  criterionId: z.string().max(80),
  status: z.enum(["rated", "not_applicable", "insufficient"]),
  score: z.number().min(0).max(100).optional(),
  evidence: z
    .array(
      z.strictObject({
        quote: z.string().min(1).max(500),
        start: z.number().int().nonnegative(),
        end: z.number().int().nonnegative(),
      }),
    )
    .max(10)
    .default([]),
  rationale: short,
});
export type Rating = z.infer<typeof ratingSchema>;
export type Span = { text: string; start: number; end: number };
export type Finding = {
  id: string;
  ruleId: string;
  category: string;
  severity: "low" | "medium" | "high";
  description: string;
  evidence: string;
  position: {
    start: number;
    end: number;
    line: number;
    column: number;
    field: "text" | "subject";
  };
  confidence: number;
  basis: "measurement" | "heuristic";
  explanation: string;
  recommendation: string;
  principleIds: string[];
};
