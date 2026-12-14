import {
  loadKnowledge,
  loadEvaluation,
  CopyAuditService,
} from "../dist/core/index.js";

const service = new CopyAuditService(
  await loadKnowledge(),
  await loadEvaluation(),
);
const result = service.compare({
  context: {
    format: "email",
    objective: "lead",
    requiredPhrases: ["No incluye reparación."],
    facts: ["90 euros"],
  },
  versions: [
    {
      label: "original",
      text: "La revisión cuesta 90 euros. No incluye reparación.",
    },
    {
      label: "revision",
      text: "La revisión cuesta 80 euros. Incluye reparación.",
    },
  ],
});
console.log(
  JSON.stringify(
    {
      recommendation: result.recommendation,
      changes: result.results[1]?.differences,
      requiresFactReview: result.results[1]?.requiresFactReview,
    },
    null,
    2,
  ),
);
