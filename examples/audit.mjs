import {
  analyze,
  loadKnowledge,
  loadEvaluation,
  CopyAuditService,
} from "../dist/core/index.js";

const knowledge = await loadKnowledge();
const service = new CopyAuditService(knowledge, await loadEvaluation());
const text = "Ofrecemos soluciones integrales. Solicita una revisión.";
const context = {
  format: "email",
  objective: "lead",
  audience: "Responsables de talleres pequeños",
  channel: "email",
  awareness: "problem",
  offer: "Revisión documental; condiciones por confirmar",
  brandTone: "Directo, cercano, sin tacos",
  constraints: ["No inventar resultados ni garantías"],
};

const direct = analyze({ text, context });
const audit = service.audit("audit_email", { text, context });
console.log(
  JSON.stringify(
    {
      words: direct.metrics.words,
      finding: direct.findings[0] && {
        ruleId: direct.findings[0].ruleId,
        evidence: direct.findings[0].evidence,
        position: direct.findings[0].position,
      },
      ctaCandidates: direct.metrics.ctaCandidates,
      deterministicScore: direct.deterministicScore.value,
      semanticStatus: audit.semanticEvaluation.status,
      rubric: `${audit.rubric.id}@${audit.rubric.version}`,
    },
    null,
    2,
  ),
);
