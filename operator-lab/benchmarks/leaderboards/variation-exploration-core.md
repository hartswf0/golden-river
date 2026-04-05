# Variation Exploration

Pack: `variation-exploration-core`
Track: `variation-exploration`
Purpose: Find the operator that generates the widest useful option spread while keeping enough anchor continuity to remain usable.
Rule: Compare only against operators that intentionally branch, mutate, or widen the option space.
Scoring: pack_score = average_passed_case_score * (passed_cases / total_cases_in_pack)

No completed gate-passing runs yet.

## Cases

### case-001 Three-way branch
Objective: Generate three clearly different but still on-brief options.

No ranked runs for this case.

### case-002 Warm-start divergence
Objective: Branch from a baseline without breaking its anchor identity.

No ranked runs for this case.

### case-003 Selection pressure
Objective: Produce options that are distinct enough to rank cleanly.

No ranked runs for this case.

