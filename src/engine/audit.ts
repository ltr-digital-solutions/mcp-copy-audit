import { createHash } from "node:crypto";
import { auditInputSchema, type Finding, type Span } from "../core/schemas.js";
import { spanishProfile } from "../languages/es.js";

const mean = (values: number[]) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
const round = (n: number) => Math.round(n * 100) / 100;
const clip = (n: number) => Math.min(100, Math.max(0, n));
export function analyze(input: unknown, categories?: readonly string[]) {
  const { text, context, maxFindings } = auditInputSchema.parse(input);
  const profile = spanishProfile;
  const tokens = profile.words(text);
  const sentences = profile.sentences(text);
  const paragraphs = profile.paragraphs(text);
  const sentenceLengths = sentences.map((s) => profile.words(s.text).length);
  const paragraphLengths = paragraphs.map((s) => profile.words(s.text).length);
  const average = mean(sentenceLengths);
  const variation = average
    ? Math.sqrt(mean(sentenceLengths.map((n) => (n - average) ** 2))) / average
    : null;
  const syllableCount = tokens
    .filter((w) => /\p{L}/u.test(w.text))
    .reduce((n, w) => n + profile.syllables(w.text), 0);
  const lexicalCount = tokens.filter((w) => /\p{L}/u.test(w.text)).length;
  const readability =
    lexicalCount >= 100 && sentences.length >= 3
      ? round(
          206.835 -
            (62.3 * syllableCount) / lexicalCount -
            lexicalCount / sentences.length,
        )
      : null;
  const findings: Finding[] = [];
  const ruleCounts: Record<string, number> = {};
  let totalFindings = 0;
  const lineStarts = [0];
  for (let i = 0; i < text.length; i++)
    if (text[i] === "\n") lineStarts.push(i + 1);
  const locate = (start: number) => {
    let low = 0;
    let high = lineStarts.length;
    while (low + 1 < high) {
      const mid = (low + high) >>> 1;
      if ((lineStarts[mid] ?? 0) <= start) low = mid;
      else high = mid;
    }
    return { line: low + 1, column: start - (lineStarts[low] ?? 0) + 1 };
  };
  const add = (
    ruleId: string,
    category: string,
    span: Span,
    description: string,
    recommendation: string,
    principle: string,
    confidence = 0.7,
    basis: Finding["basis"] = "heuristic",
    severity: Finding["severity"] = "low",
  ) => {
    if (
      context.excludedRules.includes(ruleId) ||
      (categories && !categories.includes(category))
    )
      return;
    totalFindings++;
    ruleCounts[ruleId] = (ruleCounts[ruleId] ?? 0) + 1;
    if (findings.length >= 2_000) return;
    const evidence = span.text.slice(0, 240);
    findings.push({
      id: `${ruleId}:${span.start}`,
      ruleId,
      category,
      severity,
      description,
      evidence,
      position: {
        start: span.start,
        end: span.start + evidence.length,
        ...locate(span.start),
        field: "text",
      },
      confidence,
      basis,
      explanation:
        basis === "measurement"
          ? "Recuento reproducible; el umbral es una decisión editorial, no una prueba de mala escritura."
          : "Coincidencia heurística; comprueba el significado y el contexto antes de editar.",
      recommendation,
      principleIds: [principle],
    });
  };
  for (const rule of profile.patterns) {
    for (const m of text.matchAll(new RegExp(rule.pattern)))
      add(
        rule.id,
        rule.category,
        { text: m[0], start: m.index, end: m.index + m[0].length },
        rule.description,
        rule.recommendation,
        rule.principle,
        rule.confidence,
        "heuristic",
        rule.category === "claim_verification" ? "high" : "low",
      );
  }
  sentences.forEach((s, i) => {
    if ((sentenceLengths[i] ?? 0) > 40)
      add(
        "long-sentence",
        "rhythm",
        s,
        `Frase de ${sentenceLengths[i]} palabras`,
        "Revisa subordinadas y puntos de apoyo; no dividas una frase que conserve claridad o tensión narrativa.",
        "ed-rhythm",
        1,
        "measurement",
        "medium",
      );
    if ((s.text.match(/[,;:]/gu) ?? []).length > 6)
      add(
        "clause-load",
        "syntax",
        s,
        "Más de seis separadores internos",
        "Comprueba relaciones lógicas; la puntuación no equivale al número real de cláusulas.",
        "ed-rhythm",
        0.6,
      );
    const contrast = s.text.match(/\bno solo\b/iu);
    if (contrast && /\bsino(?: también)?\b/iu.test(s.text))
      add(
        "balanced-contrast",
        "style_pattern",
        s,
        "Estructura «no solo…, sino…»",
        "Mantén el contraste si añade información; revisa su repetición en el documento.",
        "ed-patterns",
        0.6,
      );
  });
  paragraphs.forEach((p, i) => {
    if ((paragraphLengths[i] ?? 0) > 100)
      add(
        "long-paragraph",
        "visual_rhythm",
        p,
        `Párrafo de ${paragraphLengths[i]} palabras`,
        "Valora separar unidades argumentales según el canal; no fragmentes condiciones contractuales.",
        "ed-rhythm",
        1,
        "measurement",
        "medium",
      );
  });
  for (const m of text.matchAll(/[!?¡¿]{3,}|\.{4,}|…{2,}|;{2,}/gu))
    add(
      "punctuation",
      "punctuation",
      { text: m[0], start: m.index, end: m.index + m[0].length },
      "Acumulación de signos",
      "Comprueba énfasis, registro y puntuación normativa.",
      "ed-rhythm",
      1,
      "measurement",
    );
  const frequencies = new Map<string, Span[]>();
  for (const token of tokens) {
    const key = token.text.toLocaleLowerCase("es");
    if (profile.nominalizations.has(key))
      add(
        "nominalization",
        "syntax",
        token,
        "Nominalización de un proceso",
        "Valora un verbo y un agente explícito; conserva terminología necesaria.",
        "ed-economy",
        0.65,
      );
    if (key.length > 3 && !profile.stopwords.has(key) && /\p{L}/u.test(key)) {
      const spans = frequencies.get(key) ?? [];
      spans.push(token);
      frequencies.set(key, spans);
    }
  }
  for (const [key, occurrences] of frequencies) {
    if (
      occurrences.length >= 4 &&
      occurrences.length / Math.max(1, tokens.length) > 0.035 &&
      !context.terminology.some((t) => t.toLocaleLowerCase("es") === key)
    ) {
      const span = occurrences[1];
      if (span)
        add(
          "repetition",
          "repetition",
          span,
          `«${key}» aparece ${occurrences.length} veces`,
          "Revisa si aporta cohesión o repite una idea. No busques sinónimos para términos técnicos estables.",
          "ed-economy",
          0.7,
        );
    }
  }
  const connectorMatches = Array.from(
    text.matchAll(new RegExp(profile.connectors)),
  );
  const connectorCounts = new Map<string, number>();
  for (const m of connectorMatches)
    connectorCounts.set(
      m[0].toLocaleLowerCase("es"),
      (connectorCounts.get(m[0].toLocaleLowerCase("es")) ?? 0) + 1,
    );
  for (const [connector, count] of connectorCounts) {
    const m = connectorMatches.find(
      (m) => m[0].toLocaleLowerCase("es") === connector,
    );
    if (m && count >= 3)
      add(
        "connector-repetition",
        "style_pattern",
        { text: m[0], start: m.index, end: m.index + m[0].length },
        `Conector repetido ${count} veces`,
        "Revisa si las relaciones son necesarias; no sustituyas automáticamente conectores.",
        "ed-patterns",
        0.8,
      );
  }
  const adjectiveCount = tokens.filter((w) =>
    profile.adjectives.has(w.text.toLocaleLowerCase("es")),
  ).length;
  if (tokens.length >= 15 && adjectiveCount / tokens.length > 0.12) {
    const span = tokens.find((w) =>
      profile.adjectives.has(w.text.toLocaleLowerCase("es")),
    );
    if (span)
      add(
        "adjective-load",
        "style_pattern",
        span,
        "Alta proporción de calificativos del léxico de revisión",
        "Sustituye valoraciones por hechos si existen. Es un léxico limitado, no etiquetado gramatical.",
        "ib-concrete",
        0.55,
        "heuristic",
        "medium",
      );
  }
  if (sentences.length >= 6 && variation !== null && variation < 0.12) {
    const span = sentences[0];
    if (span)
      add(
        "uniform-rhythm",
        "style_pattern",
        span,
        "Longitudes de frase muy homogéneas",
        "Revisa el ritmo al leer en voz alta. La regularidad puede ser intencionada.",
        "ed-patterns",
        0.5,
      );
  }
  const actions = Array.from(text.matchAll(new RegExp(profile.cta)), (m) => ({
    text: m[0],
    start: m.index,
    end: m.index + m[0].length,
  }));
  const longFraction =
    sentenceLengths.filter((n) => n > 40).length /
    Math.max(1, sentences.length);
  const blockFraction =
    paragraphLengths.filter((n) => n > 100).length /
    Math.max(1, paragraphs.length);
  const mechanical =
    tokens.length >= 30
      ? round(
          clip(
            100 -
              35 * longFraction -
              25 * blockFraction -
              Math.min(20, (ruleCounts.punctuation ?? 0) * 4),
          ),
        )
      : null;
  const rank = { high: 0, medium: 1, low: 2 };
  findings.sort(
    (a, b) =>
      rank[a.severity] - rank[b.severity] ||
      a.position.start - b.position.start ||
      a.ruleId.localeCompare(b.ruleId),
  );
  return {
    engineVersion: "1.0.0",
    language: context.language,
    document: {
      sha256: createHash("sha256").update(text).digest("hex"),
      characters: text.length,
      offsetUnit: "UTF-16",
      endExclusive: true,
    },
    metrics: {
      words: tokens.length,
      sentences: sentences.length,
      paragraphs: paragraphs.length,
      meanSentenceWords: round(average),
      maxSentenceWords: Math.max(0, ...sentenceLengths),
      meanParagraphWords: round(mean(paragraphLengths)),
      sentenceLengthCV: variation === null ? null : round(variation),
      lexicalDiversity: tokens.length
        ? round(
            new Set(tokens.map((w) => w.text.toLocaleLowerCase("es"))).size /
              tokens.length,
          )
        : null,
      adjectiveLexiconMatches: adjectiveCount,
      nominalizationMatches: tokens.filter((w) =>
        profile.nominalizations.has(w.text.toLocaleLowerCase("es")),
      ).length,
      numericTokens: tokens.filter((w) => /^\d/u.test(w.text)).length,
      listLines: (text.match(/^\s*(?:[-*•]|\d+[.)])\s+/gmu) ?? []).length,
      headings: (text.match(/^#{1,6}\s+/gmu) ?? []).length,
      ctaCandidates: actions.slice(0, 20),
      totalCtaCandidates: actions.length,
      readability: {
        method: "Flesch-Szigriszt (estimated syllables)",
        raw: readability,
        band:
          readability === null
            ? null
            : readability < 40
              ? "muy difícil"
              : readability < 55
                ? "algo difícil"
                : readability < 65
                  ? "normal"
                  : readability <= 80
                    ? "bastante fácil"
                    : "muy fácil",
        limitation:
          "Aproximación silábica. Solo se informa con >=100 palabras léxicas y >=3 frases; sin validación comercial. La validación INFLESZ usó muestras de al menos 500 palabras.",
      },
    },
    deterministicScore: {
      value: mechanical,
      scale: 100,
      rubric: "mechanical-1.0.0",
      meaning:
        "Índice limitado de longitud y puntuación; no mide calidad global ni conversión.",
      components: {
        longSentencePenalty: round(35 * longFraction),
        longParagraphPenalty: round(25 * blockFraction),
        punctuationPenalty: Math.min(20, (ruleCounts.punctuation ?? 0) * 4),
      },
    },
    findings: findings.slice(0, maxFindings),
    totalFindings,
    ruleCounts,
    findingsTruncated: totalFindings > maxFindings,
    limitations: [
      "No atribuye autoría IA.",
      "No verifica hechos, ortografía completa, semántica, diseño renderizado ni conversión.",
      "Densidad informativa, repeticiones de significado y complejidad sintáctica real requieren evaluación semántica.",
      "Candidatos CTA no prueban una llamada a la acción adecuada.",
    ],
  };
}
export type Analysis = ReturnType<typeof analyze>;
