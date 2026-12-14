# Evaluation / Evaluación

## Three separate results

1. **Deterministic findings:** evidence-producing measurements and heuristics; no global quality claim.
2. **Mechanical index:** 0–100 for long-sentence fraction, long-paragraph fraction and punctuation accumulation only. `null` below 30 words. It cannot rank persuasiveness.
3. **Editorial score:** client-rated rubric normalized over rated applicable weight, with coverage. `insufficient` contributes no points and reduces completeness; `not_applicable` is removed from the denominator only when justified. All-applicable-but-unrated = coverage 0, not zero quality.

Commercial hypotheses are aggregated separately. A score is not a conversion forecast.

## Rubrics

`knowledge/rubrics.json` defines one criterion bank, format profiles and objective modifiers. There are 16 specific format profiles plus `general`: email, landing, sales page, ad, social, headline, CTA, product, newsletter, sequence, proposal, corporate, article, script, storytelling and offer. Relationship excludes offer/objections/CTA; inform excludes persuasion and transaction criteria; sale/lead/recovery change weights. All selected profile weights normalize to 100.

Criterion kinds are `semantic`, `editorial` and `commercial_hypothesis`. Required context is enforced before accepting a rating. A rated criterion must have a score and at least one exact evidence quote; the server validates `text.slice(start,end) === quote` but does not judge whether the evidence supports the score.

## Version comparison

`compare_versions` uses the first version as baseline, analyzes each version, tracks multiset number additions/removals, required phrases, literal fact presence, vocabulary deltas, negations and resolved/new deterministic rules. A recommendation requires complete client ratings on every version and no literal preservation alerts. It still requires semantic review; equal or missing evidence produces no winner.

## Rubric comparison

`compare_rubrics` reports version and definition/weight drift. Scores are directly comparable only for an identical rubric ID, version and criteria payload; otherwise rescore both texts on a shared definition.
