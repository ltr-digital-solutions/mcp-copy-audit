import type { Span } from "../core/schemas.js";

export const words = (text: string): Span[] =>
  Array.from(
    text.matchAll(/\p{L}[\p{L}\p{M}]*(?:[’'-]\p{L}+)*|\d+(?:[.,]\d+)*/gu),
    (m) => ({ text: m[0], start: m.index, end: m.index + m[0].length }),
  );
const segmenter = new Intl.Segmenter("es-ES", { granularity: "sentence" });
const abbreviation =
  /(?:\b(?:Sr|Sra|Srta|Dr|Dra|D|Dña|Ud|Uds|pág|núm|aprox|etc)|\bp\.\s?ej)\.$/iu;
export function sentences(text: string): Span[] {
  const result: Span[] = [];
  for (const part of segmenter.segment(text)) {
    const value = part.segment.trim();
    if (!value || !words(value).length) continue;
    const start = part.index + part.segment.indexOf(value);
    const previous = result.at(-1);
    if (previous && abbreviation.test(previous.text)) {
      previous.end = start + value.length;
      previous.text = text.slice(previous.start, previous.end);
    } else result.push({ text: value, start, end: start + value.length });
  }
  return result;
}
export function paragraphs(text: string): Span[] {
  const result: Span[] = [];
  for (const line of text.matchAll(/[^\r\n]+/gu)) {
    const value = line[0].trim();
    if (!value) continue;
    const start = line.index + line[0].indexOf(value);
    const previous = result.at(-1);
    const gap = previous ? text.slice(previous.end, start) : "";
    if (previous && !/\r?\n[\t ]*\r?\n/u.test(gap)) {
      previous.end = start + value.length;
      previous.text = text.slice(previous.start, previous.end);
    } else result.push({ text: value, start, end: start + value.length });
  }
  return result;
}
export function syllables(input: string): number {
  const word = input
    .toLocaleLowerCase("es")
    .replace(/qu(?=[eiéí])|gu(?=[eiéí])/gu, (s) => s[0] ?? "")
    .replace(/h/gu, "")
    .replace(/y$/u, "i");
  const groups = word.match(/[aeiouáéíóúü]+/gu) ?? [];
  let count = 0;
  for (const group of groups) {
    let previous = "";
    for (const vowel of group) {
      if (
        !previous ||
        /[íú]/u.test(vowel) ||
        /[íú]/u.test(previous) ||
        (/[aeoáéó]/u.test(vowel) && /[aeoáéó]/u.test(previous)) ||
        vowel === previous
      )
        count++;
      previous = vowel;
    }
  }
  return Math.max(1, count);
}
export type Pattern = {
  id: string;
  category: string;
  pattern: RegExp;
  description: string;
  recommendation: string;
  principle: string;
  confidence: number;
};
export const patterns: Pattern[] = [
  {
    id: "corporate",
    category: "generic_language",
    pattern:
      /\b(?:soluciones? integrales?|equipo multidisciplinar|líder(?:es)? (?:en el|del) sector|sinergias|excelencia empresarial|a la vanguardia|valor añadido|orientad[oa]s? a resultados)\b/giu,
    description: "Expresión corporativa poco concreta",
    recommendation:
      "Sustituye la etiqueta por qué haces, para quién y con qué prueba, si está disponible.",
    principle: "ib-concrete",
    confidence: 0.85,
  },
  {
    id: "cliche",
    category: "generic_language",
    pattern:
      /\b(?:lleva\p{L}* (?:tu|su) negocio al siguiente nivel|marca(?:r)? la diferencia|la solución definitiva|revoluciona\p{L}* tu|no busques más|en un mundo (?:cada vez más|en constante)|en la era digital)\b/giu,
    description: "Cliché o introducción genérica",
    recommendation:
      "Abre con una situación del lector o una diferencia demostrable.",
    principle: "ib-opening",
    confidence: 0.85,
  },
  {
    id: "redundancy",
    category: "redundancy",
    pattern:
      /\b(?:subir arriba|bajar abajo|volver a repetir|totalmente gratis|completamente gratuito|resultado final|prever con antelación)\b/giu,
    description: "Posible redundancia léxica",
    recommendation:
      "Comprueba si el matiz es necesario; elimina solo lo que no aporte significado.",
    principle: "ed-economy",
    confidence: 0.8,
  },
  {
    id: "wordiness",
    category: "verbosity",
    pattern:
      /\b(?:con el objetivo de|con la finalidad de|en el caso de que|a efectos de|proceder a|llevar a cabo|cabe destacar que|es importante (?:destacar|señalar) que)\b/giu,
    description: "Perífrasis o muletilla que puede simplificarse",
    recommendation:
      "Prueba una formulación directa sin borrar un matiz jurídico o técnico.",
    principle: "ed-economy",
    confidence: 0.75,
  },
  {
    id: "passive",
    category: "syntax",
    pattern:
      /\b(?:es|son|fue|fueron|será|serán|ha sido|han sido)\s+\p{L}{2,30}(?:ad[oa]s?|id[oa]s?)\s+por\b/giu,
    description: "Posible pasiva perifrástica con agente",
    recommendation:
      "Valora hacer explícito el agente al principio; conserva la pasiva si centra bien el tema.",
    principle: "ed-economy",
    confidence: 0.65,
  },
  {
    id: "grandiose",
    category: "style_pattern",
    pattern:
      /\b(?:sin precedentes|inigualable|revolucionari[oa]s?|extraordinari[oa]s?|increíblemente|transformador[ae]s?|se erige como|rico tapiz|sumérgete en)\b/giu,
    description: "Intensificador o expresión grandilocuente",
    recommendation:
      "Revisa la necesidad del énfasis y aporta evidencia, sin asumir que la expresión sea incorrecta.",
    principle: "ib-concrete",
    confidence: 0.65,
  },
  {
    id: "promise",
    category: "claim_verification",
    pattern:
      /\b(?:resultados garantizados|sin (?:ningún )?riesgo|éxito asegurado|duplic[ae]\p{L}* tus ventas|gana dinero sin esfuerzo|100\s*% garantizado)\b/giu,
    description: "Promesa que requiere sustento y condiciones",
    recommendation:
      "Solicita pruebas y alcance; no inventes resultados ni garantías.",
    principle: "ed-truth",
    confidence: 0.8,
  },
  {
    id: "urgency",
    category: "claim_verification",
    pattern:
      /\b(?:últimas? plazas?|solo hoy|sólo hoy|oferta limitada|última oportunidad|quedan \d+ (?:unidades|plazas))\b/giu,
    description: "Urgencia o escasez que requiere verificación",
    recommendation:
      "Comprueba el límite real y sus condiciones. La frase por sí sola no demuestra engaño.",
    principle: "ci-scarcity",
    confidence: 0.8,
  },
  {
    id: "anglicism",
    category: "register",
    pattern:
      /\b(?:end-to-end|game changer|best-in-class|state-of-the-art|customer-centric|next level|expertise)\b/giu,
    description: "Anglicismo o calco que puede añadir fricción",
    recommendation:
      "Comprueba el vocabulario del público antes de traducir términos técnicos de uso establecido.",
    principle: "ib-voice",
    confidence: 0.65,
  },
];
export const connectors =
  /\b(?:además|asimismo|por otro lado|en conclusión|en resumen|sin embargo|cabe destacar que)\b/giu;
export const cta =
  /\b(?:compra|comprar|reserva|reservar|solicita|solicitar|descarga|descargar|suscríbete|suscribirse|responde|responder|llama|llamar|pide|pedir|apúntate|regístrate|escríbenos|contacta|contrata|añade al carrito|ver precios|consulta disponibilidad)\b/giu;
export const stopwords = new Set(
  "a al algo ante bajo con contra de del desde durante e el ella ellas ellos en entre era es esa ese eso esta este esto fue ha hasta hay la las le les lo los más me mi muy ni no nos o os para pero por que qué se si sin sobre son su sus te tu tus un una unas uno unos y ya".split(
    " ",
  ),
);
export const adjectives = new Set(
  "excelente excepcional innovador innovadora integral integrales exclusivo exclusiva único única únicos únicas increíble increíblemente extraordinario extraordinaria revolucionario revolucionaria eficiente eficaz personalizado personalizada potente fantástico fantástica magnífico magnífica mejor mejores óptimo óptima".split(
    " ",
  ),
);
export const nominalizations = new Set(
  "implementación optimización realización utilización consecución maximización dinamización potenciación articulación operacionalización".split(
    " ",
  ),
);
export const spanishProfile = {
  language: "es-ES",
  words,
  sentences,
  paragraphs,
  syllables,
  patterns,
  connectors,
  cta,
  stopwords,
  adjectives,
  nominalizations,
} as const;
