# GOLDEN-RIVER

This repo is a prompt corpus plus an evaluation lab.

The source archive is [Google Keep Document.md](/Users/gaia/GOLDEN-RIVER/Google%20Keep%20Document.md). The builder normalizes that archive into operator records, embeds them into [golden-remote.html](/Users/gaia/GOLDEN-RIVER/golden-remote.html), and generates a per-operator workspace under [operator-lab](/Users/gaia/GOLDEN-RIVER/operator-lab/README.md).

## What Matters

The old weak point was comparison. We had folders for prompts and renders, but no hard rule for deciding what was actually better.

The repo now works on four layers:

1. Source corpus: raw system instructions in [Google Keep Document.md](/Users/gaia/GOLDEN-RIVER/Google%20Keep%20Document.md).
2. Operator registry: normalized metadata in [operators.index.json](/Users/gaia/GOLDEN-RIVER/operator-lab/operators.index.json).
3. Operator workspaces: per-operator prompts, runs, renders, notes, and scorecards in [operator-lab](/Users/gaia/GOLDEN-RIVER/operator-lab/README.md).
4. Benchmark packs: shared exams and rubrics in [operator-lab/benchmarks](/Users/gaia/GOLDEN-RIVER/operator-lab/benchmarks/README.md).

## Comparison Rules

- There is no single best prompt across the whole repo.
- Only compare operators that do the same job.
- Use the same benchmark case, model, temperature policy, seed policy, and sample count across contenders.
- Eliminate any run that fails a hard gate before looking at weighted scores.
- Use prompt differential only for revisions of the same operator on the same benchmark case.

## Benchmark Tracks

- `render-generation`: final cinematic prompt and render-ready output operators
- `structural-extraction`: scene parsing, segmentation, mapping, blueprint, and extraction operators
- `differential-analysis`: continuity, delta, conform, and change-modeling operators
- `prompt-transformation`: prompt rewriting and steering operators
- `variation-exploration`: branching and mutation operators

Each track has:

- a shared benchmark pack JSON
- three starter case templates
- a weighted rubric
- hard gates
- a shared leaderboard CSV template

## Operator Workspace

Each operator folder contains:

- `source.prompt.md`
- `operator.json`
- `lab/inputs/`
- `lab/renders/`
- `lab/comparisons/` for human scorecards
- `lab/scorecards/` for machine-readable scorecards
- `lab/exports/`
- `lab/notes/`
- `lab/shot-plan.template.json`

## Leaderboards

Use [aggregate-scorecards.js](/Users/gaia/GOLDEN-RIVER/scripts/aggregate-scorecards.js) to generate real rankings from filled scorecards.

```bash
node /Users/gaia/GOLDEN-RIVER/scripts/aggregate-scorecards.js
```

It scans filled operator scorecards, ignores untouched blanks, ranks each benchmark case using the best gate-passing run per operator, and writes generated outputs under `operator-lab/benchmarks/leaderboards/`.

## Prompt Differential

The repo includes a dedicated protocol at [prompt-differential.protocol.md](/Users/gaia/GOLDEN-RIVER/operator-lab/benchmarks/prompt-differential.protocol.md).

Use it to compare prompt revisions of the same operator. Do not use it to rank unrelated prompts that solve different tasks.

The runnable tool is [prompt-diff.js](/Users/gaia/GOLDEN-RIVER/scripts/prompt-diff.js). It computes:

- normalized Levenshtein character shift
- word-set Jaccard distance
- bigram/trigram phrasing shift
- TF-IDF keyword shift against the current repo prompt corpus
- a weighted `Delta P` composite

If you also provide completion embeddings, it computes exact cosine `Delta O`. If you only provide completion text, it logs a text proxy and marks it as a proxy.

## Rebuild

```bash
node /Users/gaia/GOLDEN-RIVER/scripts/build-golden-remote.js
```

This rebuilds the operator payload, benchmark packs, and per-operator scaffolds.
