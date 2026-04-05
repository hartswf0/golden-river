# Cinematic World Remote: Operator Lab

Generated from `Google Keep Document.md`.

This lab is the execution and evaluation layer for the operator corpus.
It normalizes each system instruction, gives every operator a stable workspace, and adds shared benchmark packs so comparisons happen on the same exam.

## What This Lab Holds
- 30 operators in the current build
- 9 operator families
- 8 operator types
- 5 benchmark tracks
- per-operator run scaffolds with human and JSON scorecards
- shared benchmark packs for track-specific operator comparisons

## Comparison Rules
- There is no single best prompt across the whole repo.
- Only compare operators inside the same benchmark track.
- Use the same benchmark case, model, temperature policy, seed policy, and sample count across contenders.
- Eliminate any run that fails a hard gate before looking at weighted scores.
- Use prompt differential only for revisions of the same operator on the same case.

## Folder Model
Each operator lives under `operator-lab/operators/` with:
- `operator.json` for structured metadata
- `source.prompt.md` for the normalized system instruction
- `README.md` for operator-specific orientation
- `lab/inputs/` for test prompts or shot briefs
- `lab/renders/` for rendered outputs
- `lab/comparisons/` for human-readable scorecards
- `lab/scorecards/` for machine-readable scorecards
- `lab/exports/` for selected deliverables
- `lab/notes/` for operator-specific notes
- `lab/shot-plan.template.json` for a three-shot benchmark scaffold

## Benchmark Layer
Shared benchmark packs live under `operator-lab/benchmarks/` with:
- one `benchmark-pack.template.json` per track
- three starter benchmark case templates per track
- `leaderboard.template.csv` for result logging
- `prompt-differential.protocol.md` for same-operator revision analysis
- `scripts/prompt-diff.js` for grounded `Delta P` calculation
- `scripts/aggregate-scorecards.js` for per-pack leaderboard generation
- `operator-lab/benchmarks/leaderboards/` for generated rankings

## Standard Loop
1. Pick one benchmark pack that matches the operator job.
2. Pick one benchmark case and copy the exact shared input into each contender run.
3. Run all contenders under the same controls.
4. Fill in the human scorecard and the JSON scorecard.
5. Reject any run that fails a hard gate.
6. Run `node /Users/gaia/GOLDEN-RIVER/scripts/aggregate-scorecards.js` to generate case and pack leaderboards.
7. Rank the survivors by weighted score and log any promotion decision.

Regenerate with:

```bash
node /Users/gaia/GOLDEN-RIVER/scripts/build-golden-remote.js
```
