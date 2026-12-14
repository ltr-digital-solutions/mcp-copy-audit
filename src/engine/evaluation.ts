import { join } from "node:path";
import { z } from "zod";
import {
  contextSchema,
  criterionSchema,
  rubricSchema,
  ratingSchema,
  textSchema,
  formats,
  type Context,
  type Rubric,
} from "../core/schemas.js";
import { knowledgeDirectory, readJson } from "./knowledge.js";

const catalogSchema = z.strictObject({
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  criteria: z.array(criterionSchema).min(1).max(30),
  profiles: z.record(
    z.enum(formats),
    z.record(z.string(), z.number().positive().max(100)),
  ),
  objectives: z.record(
    z.enum(["sale", "lead", "relationship", "recovery", "inform"]),
    z.strictObject({
      exclude: z.array(z.string()).max(20),
      multiply: z.record(z.string(), z.number().positive().max(3)),
    }),
  ),
});
export class EvaluationEngine {
  private readonly catalog: z.infer<typeof catalogSchema>;
  constructor(data: unknown) {
    this.catalog = catalogSchema.parse(data);
    const ids = new Set(this.catalog.criteria.map((c) => c.id));
    if (ids.size !== this.catalog.criteria.length)
      throw new Error("Duplicate criterion");
    const references = [
      ...Object.values(this.catalog.profiles).flatMap(Object.keys),
      ...Object.values(this.catalog.objectives).flatMap((o) => [
        ...o.exclude,
        ...Object.keys(o.multiply),
      ]),
    ];
    if (references.some((id) => !ids.has(id)))
      throw new Error("Unknown rubric criterion");
  }
  rubric(context: Context): Rubric {
    const weights = this.catalog.profiles[context.format];
    const modifier = context.objective
      ? this.catalog.objectives[context.objective]
      : undefined;
    const selected = this.catalog.criteria.filter(
      (c) => weights[c.id] && !modifier?.exclude.includes(c.id),
    );
    const total = selected.reduce(
      (sum, c) => sum + (weights[c.id] ?? 0) * (modifier?.multiply[c.id] ?? 1),
      0,
    );
    return rubricSchema.parse({
      id: `${context.format.replaceAll("_", "-")}-${context.objective ?? "unspecified"}`,
      version: this.catalog.version,
      format: context.format,
      criteria: selected.map((c) => ({
        ...c,
        weight:
          (100 * (weights[c.id] ?? 0) * (modifier?.multiply[c.id] ?? 1)) /
          total,
      })),
    });
  }
}
export const loadEvaluation = async () =>
  new EvaluationEngine(
    await readJson(join(knowledgeDirectory, "rubrics.json")),
  );
export const evaluationInputSchema = z.strictObject({
  text: textSchema,
  context: contextSchema.default(() => contextSchema.parse({})),
  rubric: rubricSchema,
  ratings: z.array(ratingSchema).max(20),
});
export function scoreEvaluation(input: unknown) {
  const { text, rubric, ratings, context } = evaluationInputSchema.parse(input);
  const ids = rubric.criteria.map((c) => c.id);
  if (new Set(ids).size !== ids.length)
    throw new Error("Duplicate rubric criterion");
  const ratingIds = ratings.map((r) => r.criterionId);
  if (
    new Set(ratingIds).size !== ratingIds.length ||
    ratingIds.some((id) => !ids.includes(id))
  )
    throw new Error("Duplicate or unknown rating criterion");
  const results = rubric.criteria.map((criterion) => {
    const rating = ratings.find((r) => r.criterionId === criterion.id);
    if (!rating)
      return {
        criterionId: criterion.id,
        status: "insufficient" as const,
        weight: criterion.weight,
        score: null,
        rationale: "No se ha aportado valoración.",
        contribution: 0,
      };
    if (
      rating.status !== "rated" &&
      (rating.score !== undefined || rating.evidence.length)
    )
      throw new Error("Unrated criteria cannot contain scores or evidence");
    if (rating.status === "rated") {
      if (rating.score === undefined || !rating.evidence.length)
        throw new Error("A rated criterion needs a score and textual evidence");
      if (criterion.requiredContext.some((key) => !context[key]))
        throw new Error("Rating requires missing commercial context");
      for (const e of rating.evidence)
        if (e.end <= e.start || text.slice(e.start, e.end) !== e.quote)
          throw new Error("Rating evidence does not match document offsets");
    }
    return {
      ...rating,
      weight: criterion.weight,
      score: rating.score ?? null,
      contribution:
        rating.status === "rated" ? criterion.weight * (rating.score ?? 0) : 0,
    };
  });
  const summarize = (kind: "editorial_semantic" | "commercial_hypothesis") => {
    const subset = results.filter(
      (r) =>
        (rubric.criteria.find((c) => c.id === r.criterionId)?.kind ===
          "commercial_hypothesis") ===
        (kind === "commercial_hypothesis"),
    );
    const applicableWeight = subset
      .filter((r) => r.status !== "not_applicable")
      .reduce((s, r) => s + r.weight, 0);
    const assessedWeight = subset
      .filter((r) => r.status === "rated")
      .reduce((s, r) => s + r.weight, 0);
    const excludedWeight = subset
      .filter((r) => r.status === "not_applicable")
      .reduce((s, r) => s + r.weight, 0);
    const value = assessedWeight
      ? Math.round(
          (subset.reduce((s, r) => s + r.contribution, 0) / assessedWeight) *
            100,
        ) / 100
      : null;
    return {
      value,
      scale: 100,
      assessedWeight,
      applicableWeight,
      excludedWeight,
      coverage: applicableWeight
        ? Math.round((10000 * assessedWeight) / applicableWeight) / 100
        : null,
      complete:
        applicableWeight > 0 &&
        Math.abs(applicableWeight - assessedWeight) < 1e-8,
    };
  };
  return {
    rubricId: rubric.id,
    rubricVersion: rubric.version,
    editorial: summarize("editorial_semantic"),
    commercialHypothesis: summarize("commercial_hypothesis"),
    results,
    provenance:
      "Client-supplied judgments; evidence alignment is verified, but the server cannot verify whether the judgment is sound.",
    warning:
      "A partial score describes assessed criteria only. It is not a conversion prediction or a deterministic copy-quality score.",
  };
}
export const rubricComparisonSchema = z.strictObject({
  before: rubricSchema,
  after: rubricSchema,
});
export function compareRubrics(input: unknown) {
  const { before, after } = rubricComparisonSchema.parse(input);
  const ensureUnique = (r: Rubric) => {
    if (new Set(r.criteria.map((c) => c.id)).size !== r.criteria.length)
      throw new Error("Duplicate criterion");
  };
  ensureUnique(before);
  ensureUnique(after);
  const oldIds = new Set(before.criteria.map((c) => c.id));
  const newIds = new Set(after.criteria.map((c) => c.id));
  const shared = before.criteria.flatMap((c) => {
    const next = after.criteria.find((n) => n.id === c.id);
    return next
      ? [
          {
            id: c.id,
            beforeWeight: c.weight,
            afterWeight: next.weight,
            definitionChanged:
              JSON.stringify({ ...c, weight: 0 }) !==
              JSON.stringify({ ...next, weight: 0 }),
          },
        ]
      : [];
  });
  return {
    before: `${before.id}@${before.version}`,
    after: `${after.id}@${after.version}`,
    added: [...newIds].filter((id) => !oldIds.has(id)),
    removed: [...oldIds].filter((id) => !newIds.has(id)),
    shared,
    directlyComparable:
      before.id === after.id &&
      before.version === after.version &&
      JSON.stringify(before.criteria) === JSON.stringify(after.criteria),
    recommendation:
      "Para comparar puntuaciones históricas, vuelve a valorar ambos textos con la misma definición y pesos. No conviertas puntuaciones entre rúbricas distintas mediante una regla de tres.",
  };
}
