# Knowledge model / Base de conocimiento

## Structure

`knowledge/foundation.json` is a validated, versioned pack. Each principle has an ID, name, original description, author/current, source IDs, locator, evidence level, tags, channels, objectives, audiences, applications, exceptions, problems, misuse notes, an original example/counterexample, supported language and related principles.

Sources are a separate ledger with author, URL, access date, source type and consultation scope. Validation checks strict fields, identifier format, source resolution, unique IDs and file limits at startup.

## Coverage

Version 1.0.0 contains 35 principles and 18 public sources: 18 Isra Bravo entries, 14 complementary-author entries, and three LTR technical/editorial integrity principles. The precise counts and coverage are also regression-tested rather than trusting this document.

## Retrieval

`knowledge_lookup` uses accent-insensitive lexical token matching, weighted title/tags and field conjunction (ID, author, technique, problem, channel, objective, audience, category). Context terms only add a small score. Results are capped at 1–10 and include only sources for selected principles. This favors bounded token use; it is not semantic search and may miss synonyms.

## Intellectual property

The pack stores original summaries and examples, not book text, copied articles, course material or collected quotations. External links identify source provenance; linking is not redistribution. Isra Bravo is cited as a methodological reference, not as project identity or endorsement. Complementary sources range from primary/public research to publisher pages and clearly-labeled secondary summaries; scope limits are part of the record.

Owner-provided packs can be loaded only via startup CLI plus explicit rights confirmation. They are validated but their license and factual truth remain the owner's responsibility.
