# Prompt Differential Protocol

Use this only for revisions of the same operator on the same benchmark case.

## Scope
- same operator
- same benchmark case
- same model family
- same temperature policy
- same seed policy
- same output contract

Do not use prompt differential to compare unrelated operators that do different jobs.

## Input Change: `Delta P`
Treat prompt change as a composite, not a single edit count.

1. Character shift
- Metric: normalized Levenshtein distance.
- Use: catches typos, punctuation shifts, and tokenization-adjacent edits.

2. Vocabulary shift
- Metric: `1 - Jaccard(word_set_A, word_set_B)`.
- Use: catches concept introduction or removal regardless of order.

3. Phrasing shift
- Metric: bigram and trigram overlap distance.
- Use: catches instruction reordering and phrase-level rewrites.

4. Keyword shift
- Metric: `1 - cosine(TF-IDF_A, TF-IDF_B)` using the repo prompt corpus as the default IDF basis.
- Use: weights functional words lower and high-information terms higher.

5. Composite prompt distance
- Default weights in `scripts/prompt-diff.js`: character `0.10`, vocabulary `0.20`, phrasing `0.30`, keyword `0.40`.
- Formula: `Delta P = 0.10*d_char + 0.20*d_vocab + 0.30*d_phrase + 0.40*d_keyword`.

## Output Change: `Delta O`
Preferred method:
- cosine distance between completion embeddings

Fallback when embeddings are unavailable:
- log a proxy text distance, but mark it as a proxy, not a semantic embedding result

## Ratio
- `DD = Delta O / Delta P`
- Interpret only relative to other revisions of the same operator on the same case.

## Interpretation
- High `DD`: small edit, large output move. Isolate the changed token or phrase and verify it moved toward the target, not just away from baseline.
- Low `DD`: large rewrite, little output move. Treat the added text as dead weight unless it improves gate pass rate or weighted score.
- Guardrail rule: reject any high-`DD` edit that moves into failure states, hallucination states, or spec violations.

## Required Log Fields
- baseline prompt path
- candidate prompt path
- benchmark case id
- model and run controls
- `Delta P`
- `Delta P` components
- `Delta O`
- `DD`
- target alignment note
- guardrail verdict

## Tooling
- Script: `node /Users/gaia/GOLDEN-RIVER/scripts/prompt-diff.js --prompt-a <A> --prompt-b <B>`
- Add `--completion-a`, `--completion-b` for text-proxy output comparison.
- Add `--embedding-a`, `--embedding-b` for exact cosine distance on vector files.

## Decision Rule
Keep the candidate revision only if it improves benchmark performance and survives the guardrail check. Raw displacement is not a win condition.

