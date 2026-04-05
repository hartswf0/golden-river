# Cinematic World Remote

This repository turns the system-instruction corpus in [Google Keep Document.md](/Users/gaia/GOLDEN-RIVER/Google%20Keep%20Document.md) into a usable operator surface for cinematic worldbuilding, prompt testing, render comparison, and operator selection.

The core idea is simple: the Keep document is the source archive, [golden-remote.html](/Users/gaia/GOLDEN-RIVER/golden-remote.html) is the operator console, and `operator-lab/` is the working floor where each operator gets its own test workspace.

## What It Is

This is a cinematic world remote.

It does four jobs:

1. Parse the mixed prompt corpus in the Keep document, including escaped POML and markdown-style blocks.
2. Normalize each operator into a structured record with family, type, version, brand name, short tag, and call sign.
3. Embed the operator payload directly into the browser UI so the remote works as a self-contained local artifact.
4. Generate a per-operator lab folder for testing multiple shots, storing renders, and comparing outputs.

## Main Files

- [Google Keep Document.md](/Users/gaia/GOLDEN-RIVER/Google%20Keep%20Document.md)
  The source corpus. This is the raw prompt archive.

- [golden-remote.html](/Users/gaia/GOLDEN-RIVER/golden-remote.html)
  The operator browser. Use this to scan operators by family and type, inspect prompt source, and jump into each operator lab.

- [index.html](/Users/gaia/GOLDEN-RIVER/index.html)
  The landing page for the whole system. Open this first if you want the project framed as a cinematic world remote instead of a raw tool dump.

- [operator-lab/README.md](/Users/gaia/GOLDEN-RIVER/operator-lab/README.md)
  The lab-level guide.

- [operator-lab/operators.index.json](/Users/gaia/GOLDEN-RIVER/operator-lab/operators.index.json)
  The generated structured index for all operators.

- [build-golden-remote.js](/Users/gaia/GOLDEN-RIVER/scripts/build-golden-remote.js)
  The builder that parses the source, refreshes the lab, and rewrites the embedded payload in the remote.

## Operator Model

Each operator is given a lighter naming system on top of the original source title:

- `short_tag`
  Fast scan code for the UI, for example `RB`, `PW`, `TF`, `SG`.

- `display_name`
  Readable branded name plus version, for example `Riverbed v8.0`.

- `call_sign`
  Spoken form for fast review conversations, for example `Riverbed Eight`.

- `source_label`
  The original long prompt title from the source corpus.

This keeps the original archive intact while reducing cognitive load for DPs, directors, editors, prompt operators, and review sessions.

## Lab Structure

Each operator gets a stable folder under `operator-lab/operators/<operator>/` with:

- `operator.json`
- `source.prompt.md`
- `README.md`
- `lab/inputs/`
- `lab/renders/`
- `lab/comparisons/`
- `lab/exports/`
- `lab/notes/`
- `lab/shot-plan.template.json`

The intended use is:

1. Write one shot brief per file in `lab/inputs/shot-###.md`.
2. Render the outputs into the matching `lab/renders/shot-###/` folder.
3. Score the results in `lab/comparisons/shot-###.md`.
4. Save approved outputs or structured deliverables into `lab/exports/`.

## Rebuild

Run:

```bash
node /Users/gaia/GOLDEN-RIVER/scripts/build-golden-remote.js
```

This will:

- re-parse [Google Keep Document.md](/Users/gaia/GOLDEN-RIVER/Google%20Keep%20Document.md)
- refresh the embedded payload in [golden-remote.html](/Users/gaia/GOLDEN-RIVER/golden-remote.html)
- regenerate `operator-lab/operators.index.json`
- refresh the per-operator lab scaffolds

## Working Principle

This system is not just a prompt list.

It is a remote for selecting cinematic operators, testing them against the same shots, comparing their behavior, and building a reusable operator language for world generation and scene construction.

Open [index.html](/Users/gaia/GOLDEN-RIVER/index.html) to start from the project view.
# golden-river
