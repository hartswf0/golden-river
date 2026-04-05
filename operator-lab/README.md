# Cinematic World Remote: Operator Lab

Generated from `Google Keep Document.md`.

This lab is the execution layer for the Cinematic World Remote.
It takes the source operator corpus from the Keep document, normalizes each system instruction, and gives every operator a stable testing workspace.

## What This Lab Holds
- 30 operators in the current build
- 9 operator families
- 8 operator types
- branded short tags, display names, and call signs for fast scan
- per-operator shot scaffolds for render-and-compare workflows

## Folder Model
Each operator lives under `operator-lab/operators/` with:
- `operator.json` for structured metadata
- `source.prompt.md` for the normalized system instruction
- `README.md` for operator-specific orientation
- `lab/inputs/` for test prompts or shot briefs
- `lab/renders/` for rendered outputs
- `lab/comparisons/` for side-by-side evaluations
- `lab/exports/` for selected deliverables
- `lab/notes/` for operator-specific notes
- `lab/shot-plan.template.json` for a three-shot comparison scaffold

## Standard Loop
1. Choose an operator in `golden-remote.html`.
2. Open its folder in `operator-lab/operators/<operator>/`.
3. Put one prompt or source brief into each `lab/inputs/shot-###.md` file.
4. Render outputs into the paired `lab/renders/shot-###/` folder.
5. Score the outputs in `lab/comparisons/shot-###.md`.
6. Move approved assets or matrices into `lab/exports/`.

## Naming System
- `short_tag`: fast visual tag for the UI and filenames
- `display_name`: the readable branded operator name with version
- `call_sign`: the spoken name for conversation on set or in review
- `source_label`: the original long source prompt title

Regenerate with:

```bash
node /Users/gaia/GOLDEN-RIVER/scripts/build-golden-remote.js
```
