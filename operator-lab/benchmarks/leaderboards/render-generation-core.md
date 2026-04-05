# Render Generation

Pack: `render-generation-core`
Track: `render-generation`
Purpose: Find the operator that best converts the same brief into a render-ready cinematic prompt without identity drift or format failure.
Rule: Compare only against operators whose main job is generating final cinematic prompts or render-ready scene outputs.
Scoring: pack_score = average_passed_case_score * (passed_cases / total_cases_in_pack)

No completed gate-passing runs yet.

## Cases

### case-001 Anchor fidelity
Objective: Hold one subject, one location, and one action with minimal drift.

No ranked runs for this case.

### case-002 Camera pressure
Objective: Express camera, blocking, and motion clearly under a constrained shot brief.

No ranked runs for this case.

### case-003 Atmosphere without bloat
Objective: Produce dense scene specificity without vague adjectives or dead text.

No ranked runs for this case.

