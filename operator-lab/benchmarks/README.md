# Operator Benchmarks

This directory is the decision layer for the operator lab.

Use these benchmark packs to compare operators that do the same job on the same case under the same run controls.

## Rules
- Do not ask for a global best prompt across the entire repository.
- Compare only within the same benchmark track.
- Use the same benchmark case, model, temperature policy, seed policy, and sample count for all contenders.
- Eliminate any run that fails a hard gate before looking at weighted scores.
- Use prompt differential only for revisions of the same operator on the same case.

## Tracks
- `render-generation`: final cinematic prompt and render-ready output operators
- `structural-extraction`: scene parsing, segmentation, mapping, blueprint, and extraction operators
- `differential-analysis`: continuity, delta, conform, and change-modeling operators
- `prompt-transformation`: prompt rewriting and steering operators
- `variation-exploration`: branching and mutation operators

## Files
- one benchmark pack per track
- three starter case templates per track
- `leaderboard.template.csv` for cross-operator result logging
- `prompt-differential.protocol.md` for revision-level delta analysis
- `scripts/prompt-diff.js` for grounded prompt-difference measurement
- `scripts/aggregate-scorecards.js` for generated per-pack leaderboards
- `leaderboards/` for generated ranking outputs

