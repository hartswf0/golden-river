# Prompt Transformation

Pack: `prompt-transformation-core`
Track: `prompt-transformation`
Purpose: Find the operator that most improves a prompt while preserving intent and increasing control.
Rule: Compare only against operators that rewrite, strengthen, steer, or otherwise transform prompts.
Scoring: pack_score = average_passed_case_score * (passed_cases / total_cases_in_pack)

No completed gate-passing runs yet.

## Cases

### case-001 Bloated prompt cleanup
Objective: Reduce fluff and improve control on a weak prompt.

No ranked runs for this case.

### case-002 Constraint injection
Objective: Add missing constraints without changing the core task.

No ranked runs for this case.

### case-003 Variant generation
Objective: Produce several controlled prompt versions and name the strongest one.

No ranked runs for this case.

