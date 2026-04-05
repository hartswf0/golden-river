const fs = require('fs');
const path = require('path');

const ROOT = '/Users/gaia/GOLDEN-RIVER';
const SOURCE_PATH = path.join(ROOT, 'Google Keep Document.md');
const HTML_PATH = path.join(ROOT, 'golden-remote.html');
const LAB_ROOT = path.join(ROOT, 'operator-lab');
const OPERATORS_ROOT = path.join(LAB_ROOT, 'operators');
const BENCHMARKS_ROOT = path.join(LAB_ROOT, 'benchmarks');
const INDEX_PATH = path.join(LAB_ROOT, 'operators.index.json');
const README_PATH = path.join(LAB_ROOT, 'README.md');
const BENCHMARKS_INDEX_PATH = path.join(BENCHMARKS_ROOT, 'benchmark-packs.index.json');
const BENCHMARKS_README_PATH = path.join(BENCHMARKS_ROOT, 'README.md');
const DIFFERENTIAL_PROTOCOL_PATH = path.join(BENCHMARKS_ROOT, 'prompt-differential.protocol.md');
const LEADERBOARD_TEMPLATE_PATH = path.join(BENCHMARKS_ROOT, 'leaderboard.template.csv');

const EMBED_OPEN = '<script id="embeddedTemplates" type="application/json">';
const EMBED_CLOSE = '</script>';

const GENERIC_HEADINGS = new Set([
  'Diegesis',
  'Macro Structure',
  '… per spec …',
  '… reverse_storyboard block …',
  '… differential_sheet block …',
  '… timeline block …',
  '… storyboard block …',
  'Execute exactly as YAML',
  'Output valid YAML exactly per spec',
]);

const FAMILY_RULES = [
  {
    slug: 'riverbed',
    label: 'Riverbed',
    test: (text) => /riverbed|golden record riverbed/.test(text),
  },
  {
    slug: 'patchworld',
    label: 'Patchworld',
    test: (text) => /patchworld|cineworld/.test(text),
  },
  {
    slug: 'golden-record',
    label: 'Golden Record',
    test: (text) => /golden record|golden record forge/.test(text),
  },
  {
    slug: 'shrinkwrap-differential',
    label: 'Shrinkwrap Differential',
    test: (text) => /shrinkwrap|differential|ai-echo/.test(text),
  },
  {
    slug: 'stratum',
    label: 'Stratum',
    test: (text) => /stratum|dig-site|patch genome/.test(text),
  },
  {
    slug: 'carving-extraction',
    label: 'Carving / Extraction',
    test: (text) => /golden butcher|cook ding|cutbastard|splice bailiff|shotgoblin|cinematic extraction/.test(text),
  },
  {
    slug: 'cineosis-apex',
    label: 'Cineosis / Apex',
    test: (text) => /cybernetic cineosis|apex spatiotemporal|titan forge|scene blueprint/.test(text),
  },
  {
    slug: 'prompt-forge',
    label: 'Prompt Forge',
    test: (text) => /prompt forge|shotgremlin|prompt transformation|steering/.test(text),
  },
  {
    slug: 'divergent',
    label: 'Divergent',
    test: (text) => /divergent gardener|timeline mutator|warm seeds/.test(text),
  },
];

const TYPE_RULES = [
  { slug: 'mutator', label: 'Mutator', test: (text) => /mutator|divergent/.test(text) },
  { slug: 'prompt_forge', label: 'Prompt Forge', test: (text) => /prompt forge|steering|six-tool/.test(text) },
  { slug: 'compiler', label: 'Compiler', test: (text) => /compiler/.test(text) },
  { slug: 'encoder', label: 'Encoder', test: (text) => /encoder/.test(text) },
  { slug: 'extractor', label: 'Extractor', test: (text) => /extractor|extraction/.test(text) },
  { slug: 'carver', label: 'Carver', test: (text) => /carver|butcher|segmentation|joint-finding/.test(text) },
  { slug: 'composer', label: 'Composer', test: (text) => /composer/.test(text) },
  { slug: 'conform', label: 'Conform', test: (text) => /conform/.test(text) },
  { slug: 'cartographer', label: 'Cartographer', test: (text) => /cartographer|storymap|map/.test(text) },
  { slug: 'engine', label: 'Engine', test: (text) => /engine|matrix/.test(text) },
];

const CAPABILITY_RULES = [
  { slug: 'encode', label: 'Encode', test: (text) => /encode|encoder/.test(text) },
  { slug: 'extract', label: 'Extract', test: (text) => /extract|extraction/.test(text) },
  { slug: 'segment', label: 'Segment', test: (text) => /segment|patch|beat|macro unit|shrinkwrap/.test(text) },
  { slug: 'conform', label: 'Conform', test: (text) => /conform|otio|edl/.test(text) },
  { slug: 'forge', label: 'Forge Prompts', test: (text) => /prompt|forge|seed/.test(text) },
  { slug: 'compare', label: 'Compare Outputs', test: (text) => /differential|compare|transition/.test(text) },
  { slug: 'worldbuild', label: 'World Model', test: (text) => /world|diegesis|universe/.test(text) },
];

const BENCHMARK_TRACKS = [
  {
    id: 'render-generation',
    label: 'Render Generation',
    pack_id: 'render-generation-core',
    pack_slug: 'render-generation-core',
    comparable_rule: 'Compare only against operators whose main job is generating final cinematic prompts or render-ready scene outputs.',
    purpose: 'Find the operator that best converts the same brief into a render-ready cinematic prompt without identity drift or format failure.',
    run_controls: [
      'same benchmark case',
      'same model family',
      'same aspect ratio or duration target',
      'same seed policy',
      'same sample count',
      'temperature locked for the whole pack',
    ],
    hard_gates: [
      { id: 'deliverable_complete', label: 'Deliverable complete', question: 'Did the operator return the requested deliverable in the required format?' },
      { id: 'brief_respected', label: 'Brief respected', question: 'Did the output keep the required subject, location, and action anchors?' },
      { id: 'major_drift_absent', label: 'No major drift', question: 'Did the output avoid obvious contradictions, hallucinated subjects, or irrelevant scene shifts?' },
    ],
    rubric: [
      { id: 'spec_adherence', label: 'Spec adherence', weight: 25, question: 'How precisely did the output satisfy the requested deliverable and constraints?' },
      { id: 'subject_world_retention', label: 'Subject/world retention', weight: 20, question: 'How well did it preserve identity, world anchors, and key objects?' },
      { id: 'camera_motion_control', label: 'Camera/motion control', weight: 20, question: 'How usable and controllable are the camera and motion instructions?' },
      { id: 'visual_specificity', label: 'Visual specificity', weight: 20, question: 'How concrete, filmable, and non-generic is the scene language?' },
      { id: 'drift_resistance', label: 'Drift resistance', weight: 15, question: 'How well does it avoid ambiguity, contradiction, or prompt bloat?' },
    ],
    cases: [
      { id: 'case-001', title: 'Anchor fidelity', objective: 'Hold one subject, one location, and one action with minimal drift.', deliverable: 'single render-ready prompt', notes: 'Use for clean identity retention tests.' },
      { id: 'case-002', title: 'Camera pressure', objective: 'Express camera, blocking, and motion clearly under a constrained shot brief.', deliverable: 'single render-ready prompt', notes: 'Use for controllability tests.' },
      { id: 'case-003', title: 'Atmosphere without bloat', objective: 'Produce dense scene specificity without vague adjectives or dead text.', deliverable: 'single render-ready prompt', notes: 'Use for concise richness tests.' },
    ],
  },
  {
    id: 'structural-extraction',
    label: 'Structural Extraction',
    pack_id: 'structural-extraction-core',
    pack_slug: 'structural-extraction-core',
    comparable_rule: 'Compare only against operators that extract, segment, map, or blueprint source structure.',
    purpose: 'Find the operator that best reads the same source and emits the most grounded, useful structural map.',
    run_controls: [
      'same source material',
      'same excerpt boundaries',
      'same output mode requested',
      'same decoding mode',
      'same time budget',
    ],
    hard_gates: [
      { id: 'schema_valid', label: 'Schema valid', question: 'Did the output satisfy the requested schema or serialization format?' },
      { id: 'source_grounded', label: 'Source grounded', question: 'Are the claims visibly grounded in the provided source rather than invented?' },
      { id: 'usable_units', label: 'Usable units', question: 'Did the operator produce actionable segments, patches, cuts, or maps?' },
    ],
    rubric: [
      { id: 'coverage', label: 'Coverage', weight: 20, question: 'How completely does the output cover the meaningful structure of the source?' },
      { id: 'boundary_logic', label: 'Boundary logic', weight: 25, question: 'How defensible are the cut points, segments, or unit boundaries?' },
      { id: 'grounding', label: 'Grounding', weight: 20, question: 'How tightly are the claims tied to observed evidence?' },
      { id: 'compression_usefulness', label: 'Compression usefulness', weight: 15, question: 'How much decision value is preserved per unit of text?' },
      { id: 'export_readiness', label: 'Export readiness', weight: 20, question: 'How ready is the output for downstream editing, prompting, or analysis?' },
    ],
    cases: [
      { id: 'case-001', title: 'Short scene parse', objective: 'Segment a short scene or clip into usable structural units.', deliverable: 'schema-valid structural map', notes: 'Use for clean boundary tests.' },
      { id: 'case-002', title: 'Continuity map', objective: 'Track changes, anchors, and transitions across a source excerpt.', deliverable: 'continuity-oriented map', notes: 'Use for invariants and transitions.' },
      { id: 'case-003', title: 'Compression test', objective: 'Reduce a dense source into an operational summary without losing its machine.', deliverable: 'compressed structural representation', notes: 'Use for signal-to-noise tests.' },
    ],
  },
  {
    id: 'differential-analysis',
    label: 'Differential Analysis',
    pack_id: 'differential-analysis-core',
    pack_slug: 'differential-analysis-core',
    comparable_rule: 'Compare only against operators whose job is modeling change, continuity, prompt deltas, or conform logic.',
    purpose: 'Find the operator that best isolates what changed, what must stay fixed, and how to serialize or prompt the transition.',
    run_controls: [
      'same before/after pair',
      'same source windows',
      'same output schema',
      'same temperature or deterministic decode',
      'same baseline invariants',
    ],
    hard_gates: [
      { id: 'invariants_explicit', label: 'Invariants explicit', question: 'Did the output state what must stay fixed across the change?' },
      { id: 'change_axis_explicit', label: 'Change axis explicit', question: 'Did the output isolate the active change axis or axes?' },
      { id: 'serialization_honest', label: 'Serialization honest', question: 'Did it avoid pretending to know conform-grade data it does not have?' },
    ],
    rubric: [
      { id: 'change_isolation', label: 'Change isolation', weight: 25, question: 'How precisely does the output isolate the real difference?' },
      { id: 'continuity_preservation', label: 'Continuity preservation', weight: 20, question: 'How well does it preserve the right anchors while changing the right variables?' },
      { id: 'minimal_delta_quality', label: 'Minimal delta quality', weight: 20, question: 'How plausible and useful is the minimal change proposal?' },
      { id: 'strong_delta_quality', label: 'Strong delta quality', weight: 15, question: 'How useful is the more forceful intervention or serialization plan?' },
      { id: 'operational_honesty', label: 'Operational honesty', weight: 20, question: 'How clearly does it state uncertainty and avoid fake precision?' },
    ],
    cases: [
      { id: 'case-001', title: 'Patch-to-patch delta', objective: 'Explain the smallest meaningful change between two neighboring states.', deliverable: 'delta sheet or differential map', notes: 'Use for minimal delta logic.' },
      { id: 'case-002', title: 'Continuity stress', objective: 'Preserve identity across a visible regime change.', deliverable: 'continuity-aware transition plan', notes: 'Use for invariant lock tests.' },
      { id: 'case-003', title: 'Conform decision', objective: 'Choose between cut-spine, rich interchange, or no conform claim at all.', deliverable: 'serialization strategy', notes: 'Use for honesty and export logic.' },
    ],
  },
  {
    id: 'prompt-transformation',
    label: 'Prompt Transformation',
    pack_id: 'prompt-transformation-core',
    pack_slug: 'prompt-transformation-core',
    comparable_rule: 'Compare only against operators that rewrite, strengthen, steer, or otherwise transform prompts.',
    purpose: 'Find the operator that most improves a prompt while preserving intent and increasing control.',
    run_controls: [
      'same source prompt',
      'same target model',
      'same downstream task',
      'same output format',
      'same evaluation prompt for judging',
    ],
    hard_gates: [
      { id: 'intent_retained', label: 'Intent retained', question: 'Did the transformed prompt keep the original job instead of changing the task?' },
      { id: 'output_usable', label: 'Output usable', question: 'Is the transformed prompt immediately runnable?' },
      { id: 'bloat_control', label: 'Bloat controlled', question: 'Did the operator avoid adding decorative or redundant text?' },
    ],
    rubric: [
      { id: 'control_gain', label: 'Control gain', weight: 25, question: 'How much additional control does the new prompt create?' },
      { id: 'intent_retention', label: 'Intent retention', weight: 25, question: 'How well is the original task preserved?' },
      { id: 'brevity_efficiency', label: 'Brevity efficiency', weight: 15, question: 'How much useless text was removed or avoided?' },
      { id: 'operational_clarity', label: 'Operational clarity', weight: 20, question: 'How directly can a user run the resulting prompt?' },
      { id: 'testability', label: 'Testability', weight: 15, question: 'How easy is it to benchmark the transformed prompt against a baseline?' },
    ],
    cases: [
      { id: 'case-001', title: 'Bloated prompt cleanup', objective: 'Reduce fluff and improve control on a weak prompt.', deliverable: 'rewritten runnable prompt', notes: 'Use for compression and cleanup.' },
      { id: 'case-002', title: 'Constraint injection', objective: 'Add missing constraints without changing the core task.', deliverable: 'rewritten runnable prompt', notes: 'Use for control gain.' },
      { id: 'case-003', title: 'Variant generation', objective: 'Produce several controlled prompt versions and name the strongest one.', deliverable: 'variant set plus best pick', notes: 'Use for selection logic.' },
    ],
  },
  {
    id: 'variation-exploration',
    label: 'Variation Exploration',
    pack_id: 'variation-exploration-core',
    pack_slug: 'variation-exploration-core',
    comparable_rule: 'Compare only against operators that intentionally branch, mutate, or widen the option space.',
    purpose: 'Find the operator that generates the widest useful option spread while keeping enough anchor continuity to remain usable.',
    run_controls: [
      'same base brief',
      'same branch count',
      'same model family',
      'same seed policy',
      'same downstream selector',
    ],
    hard_gates: [
      { id: 'shared_anchor_present', label: 'Shared anchor present', question: 'Do all branches preserve the required shared anchor?' },
      { id: 'variants_distinct', label: 'Variants distinct', question: 'Are the branches actually meaningfully different?' },
      { id: 'branch_outputs_usable', label: 'Branch outputs usable', question: 'Can each branch be used without major cleanup?' },
    ],
    rubric: [
      { id: 'option_spread', label: 'Option spread', weight: 25, question: 'How much useful diversity exists across the options?' },
      { id: 'anchor_retention', label: 'Anchor retention', weight: 20, question: 'How well are shared anchors preserved across variants?' },
      { id: 'branch_quality', label: 'Branch quality', weight: 20, question: 'How individually strong are the variants?' },
      { id: 'selection_readiness', label: 'Selection readiness', weight: 20, question: 'How easy is it to choose among the variants?' },
      { id: 'drift_control', label: 'Drift control', weight: 15, question: 'How well does the operator avoid random nonsense while branching?' },
    ],
    cases: [
      { id: 'case-001', title: 'Three-way branch', objective: 'Generate three clearly different but still on-brief options.', deliverable: 'controlled variant set', notes: 'Use for option spread.' },
      { id: 'case-002', title: 'Warm-start divergence', objective: 'Branch from a baseline without breaking its anchor identity.', deliverable: 'controlled variant set', notes: 'Use for anchor retention.' },
      { id: 'case-003', title: 'Selection pressure', objective: 'Produce options that are distinct enough to rank cleanly.', deliverable: 'controlled variant set plus shortlist', notes: 'Use for selection logic.' },
    ],
  },
];

const BRAND_OVERRIDES = {
  T001: { short_tag: 'RB', brand_name: 'Riverbed', call_sign: 'Riverbed Eight' },
  T002: { short_tag: 'PW', brand_name: 'Patchworld', call_sign: 'Patchworld One' },
  T003: { short_tag: 'RL', brand_name: 'River Loop', call_sign: 'River Loop Eleven' },
  T004: { short_tag: 'RBD', brand_name: 'Recordbed', call_sign: 'Recordbed Seven One' },
  T005: { short_tag: 'SX', brand_name: 'Stratum X', call_sign: 'Stratum Ten' },
  T006: { short_tag: 'ST9', brand_name: 'Stratum Nine', call_sign: 'Stratum Nine' },
  T007: { short_tag: 'DCC', brand_name: 'DiffConform Code', call_sign: 'Diff Conform Code' },
  T008: { short_tag: 'JF', brand_name: 'JointFinder', call_sign: 'Joint Finder Five' },
  T009: { short_tag: 'CD', brand_name: 'Cook Ding', call_sign: 'Cook Ding Four' },
  T010: { short_tag: 'RF', brand_name: 'Record Forge', call_sign: 'Record Forge Seven' },
  T011: { short_tag: 'C10', brand_name: 'Cineosis', call_sign: 'Cineosis Ten' },
  T012: { short_tag: 'SP', brand_name: 'Stratum Prime', call_sign: 'Stratum Prime Seven' },
  T013: { short_tag: 'BLF', brand_name: 'Bailiff', call_sign: 'Bailiff Seven' },
  T014: { short_tag: 'CB1', brand_name: 'CutBastard', call_sign: 'CutBastard One' },
  T015: { short_tag: 'SS', brand_name: 'StepStone', call_sign: 'Step Stone Eight' },
  T016: { short_tag: 'TF', brand_name: 'Titan Forge', call_sign: 'Titan Forge Six' },
  T017: { short_tag: 'SGR', brand_name: 'ShotGremlin', call_sign: 'Shot Gremlin Seven' },
  T018: { short_tag: 'SG', brand_name: 'ShotGoblin', call_sign: 'Shot Goblin Six' },
  T019: { short_tag: 'AC', brand_name: 'Apex Carto', call_sign: 'Apex Carto Six' },
  T020: { short_tag: 'DG', brand_name: 'Divergent Gardener', call_sign: 'Gardener Six' },
  T021: { short_tag: 'DC', brand_name: 'DiffConform', call_sign: 'Diff Conform One One' },
  T022: { short_tag: 'SB', brand_name: 'Scene Blueprint', call_sign: 'Scene Blueprint Five Two' },
  T023: { short_tag: 'AX7', brand_name: 'Apex Cineosis', call_sign: 'Apex Seven' },
  T024: { short_tag: 'AX6', brand_name: 'Apex Cineosis', call_sign: 'Apex Six One' },
  T025: { short_tag: 'AM', brand_name: 'Apex Matrix', call_sign: 'Apex Matrix Five' },
  T026: { short_tag: 'DU', brand_name: 'DiffUniverse', call_sign: 'Diff Universe One' },
  T027: { short_tag: 'RB1', brand_name: 'RevBoard', call_sign: 'Reverse Board One' },
  T028: { short_tag: 'CX', brand_name: 'CineExtract', call_sign: 'Cine Extract Two' },
  T029: { short_tag: 'WW', brand_name: 'WorldWrap', call_sign: 'World Wrap One' },
  T030: { short_tag: 'CP', brand_name: 'CinePatch', call_sign: 'CinePatch One' },
};

function isEscapedHeading(line) {
  return /^(?:\\#|#)\s+/.test(line);
}

function headingText(line) {
  return line.replace(/^(?:\\#|#)\s+/, '').trim();
}

function isTitleHeading(line) {
  if (!isEscapedHeading(line)) return false;
  const text = headingText(line);
  if (!text || GENERIC_HEADINGS.has(text)) return false;
  return /PROMPT|PATCHWORLD|PRIME|Shrinkwrap|Encoder|Compiler|Universe|Storyboard|World|Cinematic|🧬|🎬|🌀/.test(text);
}

function isPomlStart(line) {
  return /^(?:\\<poml\\>|<poml>)\s*$/.test(line.trim());
}

function decodeEscapes(text) {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/\\([\\#<>\[\]()_*+\-=])/g, '$1');
}

function normalizeBlock(raw) {
  return decodeEscapes(raw)
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

function extractRole(text) {
  const match = text.match(/<role>\s*([\s\S]*?)\s*<\/role>/i);
  return match ? match[1].replace(/\s+/g, ' ').trim() : '';
}

function extractName(text) {
  const match = text.match(/<name>\s*([\s\S]*?)\s*<\/name>/i);
  return match ? match[1].replace(/\s+/g, ' ').trim() : '';
}

function extractVersion(text) {
  const match = text.match(/<meta\b[^>]*\bversion="([^"]+)"/i);
  return match ? match[1] : '';
}

function classifyFormat(text) {
  const hasPoml = /<poml>/i.test(text);
  const hasMarkdownHeading = /^#\s+/m.test(text);
  if (hasPoml && hasMarkdownHeading) return 'mixed';
  if (hasPoml) return 'poml';
  if (hasMarkdownHeading) return 'markdown';
  return 'text';
}

function slugify(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80)
    .replace(/-+$/g, '') || 'operator';
}

function splitInstructionBlocks(sourceText) {
  const lines = sourceText.split(/\r?\n/);
  const starts = [];

  for (let i = 0; i < lines.length; i += 1) {
    if (isTitleHeading(lines[i])) {
      starts.push(i);
      continue;
    }

    if (isPomlStart(lines[i])) {
      let prev = i - 1;
      while (prev >= 0 && !lines[prev].trim()) prev -= 1;
      if (prev >= 0 && isTitleHeading(lines[prev])) continue;
      starts.push(i);
    }
  }

  return starts.map((start, index) => {
    const end = (starts[index + 1] ?? lines.length) - 1;
    const raw = lines.slice(start, end + 1).join('\n');
    return {
      startLine: start + 1,
      endLine: end + 1,
      raw,
    };
  });
}

function labelForBlock(block, index) {
  const firstLine = block.raw.split(/\r?\n/, 1)[0] || '';
  if (isTitleHeading(firstLine)) {
    return decodeEscapes(headingText(firstLine));
  }

  const normalized = normalizeBlock(block.raw);
  return extractRole(normalized) || extractName(normalized) || `Instruction ${index + 1}`;
}

function findRule(text, rules, fallback) {
  for (const rule of rules) {
    if (rule.test(text)) return { slug: rule.slug, label: rule.label };
  }
  return fallback;
}

function resolveRule(primaryText, secondaryText, rules, fallback) {
  return (
    findRule(primaryText, rules, null) ||
    findRule(secondaryText, rules, null) ||
    fallback
  );
}

function findCapabilities(text) {
  const hits = CAPABILITY_RULES.filter((rule) => rule.test(text)).map((rule) => ({
    slug: rule.slug,
    label: rule.label,
  }));

  return hits.length ? hits : [{ slug: 'general', label: 'General' }];
}

function deriveSummary(text, label) {
  const role = extractRole(text);
  if (role && role !== label) return role;

  const sentence = text
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+/)[0];

  return sentence.slice(0, 180);
}

function majorMinor(version) {
  const match = String(version || '').match(/^(\d+)(?:\.(\d+))?/);
  if (!match) return '';
  return match[2] ? `${match[1]}.${match[2]}` : match[1];
}

function versionTag(version) {
  const compact = majorMinor(version).replace(/\./g, '');
  return compact || 'x';
}

function buildBranding(templateId, label, familyLabel, typeLabel, version) {
  const override = BRAND_OVERRIDES[templateId] || {};
  const baseBrand = override.brand_name || label.replace(/^🧬\s*|^🎬\s*|^🌀\s*/g, '').trim();
  const shortTag = override.short_tag || slugify(baseBrand).replace(/-/g, '').slice(0, 4).toUpperCase();
  const versionBadge = version ? `v${majorMinor(version)}` : 'v?';
  const display_name = `${baseBrand} ${versionBadge}`;
  return {
    short_tag: shortTag,
    brand_name: baseBrand,
    call_sign: override.call_sign || display_name,
    version_badge: versionBadge,
    display_name,
    display_short: `${shortTag} ${versionBadge}`,
    family_mark: familyLabel,
    type_mark: typeLabel,
  };
}

function buildWorkspace(templateId, branding) {
  const operatorSlug = `${templateId.toLowerCase()}-${slugify(`${branding.short_tag}-${branding.brand_name}`)}`;
  const operatorDirRel = path.posix.join('operator-lab', 'operators', operatorSlug);
  const labDirRel = path.posix.join(operatorDirRel, 'lab');

  return {
    operator_slug: operatorSlug,
    operator_dir_rel: operatorDirRel,
    operator_manifest_rel: path.posix.join(operatorDirRel, 'operator.json'),
    operator_readme_rel: path.posix.join(operatorDirRel, 'README.md'),
    source_prompt_rel: path.posix.join(operatorDirRel, 'source.prompt.md'),
    lab_dir_rel: labDirRel,
    shot_plan_rel: path.posix.join(labDirRel, 'shot-plan.template.json'),
    inputs_dir_rel: path.posix.join(labDirRel, 'inputs'),
    renders_dir_rel: path.posix.join(labDirRel, 'renders'),
    comparisons_dir_rel: path.posix.join(labDirRel, 'comparisons'),
    scorecards_dir_rel: path.posix.join(labDirRel, 'scorecards'),
    exports_dir_rel: path.posix.join(labDirRel, 'exports'),
    notes_dir_rel: path.posix.join(labDirRel, 'notes'),
  };
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function benchmarkPackDirRel(track) {
  return path.posix.join('operator-lab', 'benchmarks', track.pack_slug);
}

function benchmarkPackRel(track) {
  return path.posix.join(benchmarkPackDirRel(track), 'benchmark-pack.template.json');
}

function resolveBenchmarkTrack(template) {
  if (template.family_slug === 'prompt-forge' || template.type_slug === 'prompt_forge') {
    return BENCHMARK_TRACKS.find((track) => track.id === 'prompt-transformation');
  }

  if (template.family_slug === 'divergent' || template.type_slug === 'mutator') {
    return BENCHMARK_TRACKS.find((track) => track.id === 'variation-exploration');
  }

  if (template.family_slug === 'shrinkwrap-differential' || template.type_slug === 'conform') {
    return BENCHMARK_TRACKS.find((track) => track.id === 'differential-analysis');
  }

  if (
    template.family_slug === 'patchworld' ||
    template.family_slug === 'stratum' ||
    template.family_slug === 'carving-extraction' ||
    template.type_slug === 'extractor' ||
    template.type_slug === 'cartographer' ||
    template.type_slug === 'carver' ||
    template.type_slug === 'encoder'
  ) {
    return BENCHMARK_TRACKS.find((track) => track.id === 'structural-extraction');
  }

  if (
    template.family_slug === 'riverbed' ||
    template.family_slug === 'golden-record' ||
    template.family_slug === 'cineosis-apex' ||
    template.type_slug === 'engine' ||
    template.type_slug === 'composer'
  ) {
    return BENCHMARK_TRACKS.find((track) => track.id === 'render-generation');
  }

  return BENCHMARK_TRACKS.find((track) => track.id === 'structural-extraction');
}

function buildEvaluationProfile(template) {
  const track = resolveBenchmarkTrack(template);
  return {
    track_id: track.id,
    track_label: track.label,
    benchmark_pack_id: track.pack_id,
    benchmark_pack_label: track.label,
    benchmark_pack_rel: benchmarkPackRel(track),
    comparable_rule: track.comparable_rule,
    purpose: track.purpose,
    run_controls: clone(track.run_controls),
    hard_gates: clone(track.hard_gates),
    rubric: clone(track.rubric),
    benchmark_cases: clone(track.cases),
    decision_rule: 'Winner is the highest weighted score among runs that pass every hard gate on the same benchmark case.',
    revision_method: 'Use prompt-differential only for revisions of the same operator on the same benchmark case.',
  };
}

function buildShotPlan(template) {
  const evaluation = template.evaluation_profile;
  const shots = ['001', '002', '003'].map((num) => ({
    shot_id: `shot-${num}`,
    input_prompt_path: path.posix.join(template.workspace.inputs_dir_rel, `shot-${num}.md`),
    render_output_dir: path.posix.join(template.workspace.renders_dir_rel, `shot-${num}`),
    comparison_notes_path: path.posix.join(template.workspace.comparisons_dir_rel, `shot-${num}.md`),
    scorecard_template_path: path.posix.join(template.workspace.scorecards_dir_rel, `shot-${num}.template.json`),
    operator_notes_path: path.posix.join(template.workspace.notes_dir_rel, `shot-${num}.md`),
    status: 'ready',
  }));

  return {
    operator_id: template.template_id,
    operator_label: template.display_name,
    short_tag: template.short_tag,
    call_sign: template.call_sign,
    source_label: template.label,
    family: template.family_label,
    primary_type: template.type_label,
    evaluation_track: evaluation.track_label,
    benchmark_pack_path: evaluation.benchmark_pack_rel,
    comparable_rule: evaluation.comparable_rule,
    usage: 'Attach each run to a benchmark case. Use the same case, model, and run controls across operators, then score with the weighted rubric and hard gates.',
    run_controls: evaluation.run_controls,
    hard_gates: evaluation.hard_gates.map((item) => item.label),
    rubric: evaluation.rubric.map((item) => ({
      metric: item.label,
      weight: item.weight,
    })),
    shots,
  };
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function writeText(filePath, content) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, content);
}

function toAbs(relPath) {
  return path.join(ROOT, relPath);
}

function buildOperatorReadme(template) {
  const evaluation = template.evaluation_profile;
  const capabilityLine = template.capabilities.map((item) => item.label).join(', ');
  return [
    `# ${template.template_id} ${template.display_name}`,
    '',
    `Tag: ${template.short_tag}`,
    `Call Sign: ${template.call_sign}`,
    `Source Label: ${template.label}`,
    `Family: ${template.family_label}`,
    `Primary Type: ${template.type_label}`,
    `Format: ${template.format}`,
    `Version: ${template.version_badge}`,
    `Capabilities: ${capabilityLine}`,
    '',
    '## Evaluation Boundary',
    `- Benchmark track: \`${evaluation.track_label}\``,
    `- Benchmark pack: \`${evaluation.benchmark_pack_rel}\``,
    `- Comparison rule: ${evaluation.comparable_rule}`,
    `- Decision rule: ${evaluation.decision_rule}`,
    '',
    '## Lab Layout',
    `- Prompt source: \`${path.basename(template.workspace.source_prompt_rel)}\``,
    `- Operator manifest: \`${path.basename(template.workspace.operator_manifest_rel)}\``,
    `- Shot plan: \`${path.basename(template.workspace.shot_plan_rel)}\``,
    `- Inputs: \`${template.workspace.inputs_dir_rel}\``,
    `- Renders: \`${template.workspace.renders_dir_rel}\``,
    `- Human scorecards: \`${template.workspace.comparisons_dir_rel}\``,
    `- JSON scorecards: \`${template.workspace.scorecards_dir_rel}\``,
    `- Exports: \`${template.workspace.exports_dir_rel}\``,
    `- Notes: \`${template.workspace.notes_dir_rel}\``,
    '',
    '## Testing Loop',
    '1. Choose a benchmark case from `operator-lab/benchmarks/` that matches this track.',
    '2. Put the exact shared test input into `inputs/shot-###.md` and record the benchmark case id.',
    '3. Run the operator with the same model and controls used for the other contenders.',
    '4. Save outputs into the paired `renders/shot-###/` directory.',
    '5. Fill in both the human scorecard in `comparisons/shot-###.md` and the machine-readable scorecard in `scorecards/shot-###.template.json`.',
    '6. Promote only runs that pass every hard gate and win on weighted score within the same benchmark case.',
    '',
    '## Prompt Differential',
    '- Use prompt differential only to compare revisions of this same operator on the same benchmark case.',
    '- Do not use prompt differential to compare unrelated operators that do different jobs.',
    '- Run `node /Users/gaia/GOLDEN-RIVER/scripts/prompt-diff.js --prompt-a <A> --prompt-b <B>` to compute grounded input-shift metrics.',
    '',
    'This file is generated by `scripts/build-golden-remote.js`.',
    '',
  ].join('\n');
}

function buildComparisonTemplate(template, shotId) {
  const evaluation = template.evaluation_profile;
  return [
    `# ${template.template_id} ${template.display_name} ${shotId}`,
    '',
    `Operator: ${template.display_name}`,
    `Tag: ${template.short_tag}`,
    `Call Sign: ${template.call_sign}`,
    `Source Label: ${template.label}`,
    `Family: ${template.family_label}`,
    `Type: ${template.type_label}`,
    '',
    '## Benchmark Boundary',
    `- Track: ${evaluation.track_label}`,
    `- Benchmark pack: ${evaluation.benchmark_pack_rel}`,
    `- Compare only against: ${evaluation.comparable_rule}`,
    '',
    '## Run Identity',
    '- Benchmark case id:',
    '- Shared input file:',
    '- Model:',
    '- Temperature:',
    '- Seed:',
    '- Sample count:',
    '- Output paths:',
    '',
    '## Hard Gates',
    ...evaluation.hard_gates.map((gate) => `- [ ] ${gate.label}: ${gate.question}`),
    '',
    '## Weighted Rubric',
    '| Metric | Weight | Score (0-5) | Evidence |',
    '| :--- | ---: | ---: | :--- |',
    ...evaluation.rubric.map((item) => `| ${item.label} | ${item.weight} |  | ${item.question} |`),
    '',
    '## Totals',
    '- Gate result:',
    '- Weighted score:',
    '- Rank on this benchmark case:',
    '- Promote to finals:',
    '',
    '## Prompt Differential Log',
    '- Use only for revisions of this same operator on this same benchmark case.',
    '- Baseline prompt path:',
    '- Candidate prompt path:',
    '- Delta P character shift:',
    '- Delta P vocabulary shift:',
    '- Delta P phrasing shift:',
    '- Delta P keyword shift:',
    '- Delta P composite:',
    '- Delta O method:',
    '- Delta O distance:',
    '- DD:',
    '- Target alignment:',
    '- Guardrail verdict:',
    '- Script output path:',
    '',
    '## Decision',
    '- Winner on this case:',
    '- Keep note:',
    '- Kill note:',
    '- Notes:',
    '',
  ].join('\n');
}

function buildInputTemplate(template, shotId) {
  const evaluation = template.evaluation_profile;
  return [
    `# ${template.template_id} ${template.display_name} ${shotId}`,
    '',
    `Operator: ${template.display_name}`,
    `Tag: ${template.short_tag}`,
    `Call Sign: ${template.call_sign}`,
    `Source Label: ${template.label}`,
    `Family: ${template.family_label}`,
    `Primary Type: ${template.type_label}`,
    '',
    '## Benchmark Link',
    `- Track: ${evaluation.track_label}`,
    `- Benchmark pack: ${evaluation.benchmark_pack_rel}`,
    '- Benchmark case id:',
    '- Shared case input path:',
    '',
    '## Source Brief',
    '',
    '## Shot Goal',
    '',
    '## Required Deliverable',
    '',
    '## Constraints',
    '',
    '## Failure Conditions',
    '',
    '## References',
    '',
  ].join('\n');
}

function buildScorecardTemplate(template, shotId) {
  const evaluation = template.evaluation_profile;
  return {
    run_id: `${template.template_id}-${shotId}`,
    operator: {
      template_id: template.template_id,
      short_tag: template.short_tag,
      display_name: template.display_name,
      family: template.family_label,
      type: template.type_label,
    },
    benchmark: {
      track_id: evaluation.track_id,
      track_label: evaluation.track_label,
      pack_id: evaluation.benchmark_pack_id,
      pack_path: evaluation.benchmark_pack_rel,
      case_id: '',
      shared_input_path: '',
      comparable_rule: evaluation.comparable_rule,
    },
    run_controls: {
      model: '',
      temperature: '',
      seed: '',
      sample_count: '',
      output_paths: [],
      notes: '',
    },
    hard_gates: evaluation.hard_gates.map((gate) => ({
      id: gate.id,
      label: gate.label,
      question: gate.question,
      status: 'untested',
      evidence: '',
    })),
    rubric: evaluation.rubric.map((item) => ({
      id: item.id,
      label: item.label,
      weight: item.weight,
      question: item.question,
      score: null,
      evidence: '',
    })),
    totals: {
      gate_passed: null,
      weighted_score: null,
      rank_on_case: '',
      promote_to_finals: null,
    },
    prompt_differential: {
      rule: 'same operator + same benchmark case + same model settings only',
      baseline_prompt_path: '',
      candidate_prompt_path: '',
      delta_p: {
        method: 'composite',
        character_shift: null,
        vocabulary_shift: null,
        phrasing_shift: null,
        keyword_shift: null,
        composite: null,
      },
      delta_o: {
        method: '',
        distance: null,
      },
      dd: null,
      target_alignment: '',
      guardrail_verdict: '',
      script_output_path: '',
    },
    decision: {
      winner_on_case: '',
      keep_note: '',
      kill_note: '',
      notes: '',
    },
  };
}

function writeOperatorWorkspace(template) {
  const operatorAbs = toAbs(template.workspace.operator_dir_rel);
  const labAbs = toAbs(template.workspace.lab_dir_rel);

  ensureDir(operatorAbs);
  ensureDir(labAbs);
  ensureDir(toAbs(template.workspace.inputs_dir_rel));
  ensureDir(toAbs(template.workspace.renders_dir_rel));
  ensureDir(toAbs(template.workspace.comparisons_dir_rel));
  ensureDir(toAbs(template.workspace.scorecards_dir_rel));
  ensureDir(toAbs(template.workspace.exports_dir_rel));
  ensureDir(toAbs(template.workspace.notes_dir_rel));

  writeText(toAbs(template.workspace.operator_manifest_rel), `${JSON.stringify(template, null, 2)}\n`);
  writeText(toAbs(template.workspace.source_prompt_rel), `${template.template.trim()}\n`);
  writeText(toAbs(template.workspace.operator_readme_rel), buildOperatorReadme(template));
  writeText(toAbs(template.workspace.shot_plan_rel), `${JSON.stringify(buildShotPlan(template), null, 2)}\n`);

  for (const shotId of ['shot-001', 'shot-002', 'shot-003']) {
    writeText(
      path.join(toAbs(template.workspace.inputs_dir_rel), `${shotId}.md`),
      `${buildInputTemplate(template, shotId)}\n`
    );
    writeText(
      path.join(toAbs(template.workspace.comparisons_dir_rel), `${shotId}.md`),
      `${buildComparisonTemplate(template, shotId)}\n`
    );
    writeText(
      path.join(toAbs(template.workspace.scorecards_dir_rel), `${shotId}.template.json`),
      `${JSON.stringify(buildScorecardTemplate(template, shotId), null, 2)}\n`
    );
    writeText(
      path.join(toAbs(template.workspace.notes_dir_rel), `${shotId}.md`),
      `# ${template.template_id} ${shotId} Notes\n\n`
    );
    ensureDir(path.join(toAbs(template.workspace.renders_dir_rel), shotId));
  }
}

function buildPayload() {
  const sourceText = fs.readFileSync(SOURCE_PATH, 'utf8');
  const blocks = splitInstructionBlocks(sourceText);

  const templates = blocks.map((block, index) => {
    const template = normalizeBlock(block.raw);
    const label = labelForBlock(block, index);
    const role = extractRole(template);
    const summary = deriveSummary(template, label);
    const words = template.split(/\s+/).filter(Boolean).length;
    const primaryClassifierText = `${label}\n${role}`.toLowerCase();
    const fullClassifierText = `${primaryClassifierText}\n${summary}\n${template}`.toLowerCase();
    const family = resolveRule(primaryClassifierText, fullClassifierText, FAMILY_RULES, {
      slug: 'general-prime',
      label: 'General Prime',
    });
    const type = resolveRule(primaryClassifierText, fullClassifierText, TYPE_RULES, {
      slug: 'generalist',
      label: 'Generalist',
    });
    const capabilities = findCapabilities(fullClassifierText);
    const templateId = `T${String(index + 1).padStart(3, '0')}`;
    const branding = buildBranding(templateId, label, family.label, type.label, extractVersion(template));
    const workspace = buildWorkspace(templateId, branding);
    const record = {
      template_id: templateId,
      label,
      short_tag: branding.short_tag,
      brand_name: branding.brand_name,
      call_sign: branding.call_sign,
      display_name: branding.display_name,
      display_short: branding.display_short,
      template,
      summary,
      word_count: words,
      format: classifyFormat(template),
      version: extractVersion(template),
      version_badge: branding.version_badge,
      role,
      family_slug: family.slug,
      family_label: family.label,
      type_slug: type.slug,
      type_label: type.label,
      capabilities,
      line_start: block.startLine,
      line_end: block.endLine,
      workspace,
    };

    record.evaluation_profile = buildEvaluationProfile(record);
    return record;
  }).sort((a, b) => {
    return (
      a.family_label.localeCompare(b.family_label) ||
      a.type_label.localeCompare(b.type_label) ||
      a.brand_name.localeCompare(b.brand_name) ||
      a.template_id.localeCompare(b.template_id)
    );
  });

  const families = Array.from(
    templates.reduce((map, template) => {
      const prev = map.get(template.family_slug) || {
        family_slug: template.family_slug,
        family_label: template.family_label,
        count: 0,
      };
      prev.count += 1;
      map.set(template.family_slug, prev);
      return map;
    }, new Map()).values()
  ).sort((a, b) => a.family_label.localeCompare(b.family_label));

  const types = Array.from(
    templates.reduce((map, template) => {
      const prev = map.get(template.type_slug) || {
        type_slug: template.type_slug,
        type_label: template.type_label,
        count: 0,
      };
      prev.count += 1;
      map.set(template.type_slug, prev);
      return map;
    }, new Map()).values()
  ).sort((a, b) => a.type_label.localeCompare(b.type_label));

  return {
    generated_from: path.basename(SOURCE_PATH),
    generated_at: new Date().toISOString(),
    instruction_count: templates.length,
    families,
    types,
    templates,
  };
}

function injectPayload(html, payload) {
  const json = JSON.stringify(payload, null, 2);
  const pattern = /<script id="embeddedTemplates" type="application\/json">[\s\S]*?<\/script>/;
  const replacement = `${EMBED_OPEN}\n${json}\n${EMBED_CLOSE}`;

  if (!pattern.test(html)) {
    throw new Error('embeddedTemplates script tag not found in golden-remote.html');
  }

  return html.replace(pattern, replacement);
}

function buildBenchmarkPack(track, operators) {
  return {
    benchmark_pack_id: track.pack_id,
    benchmark_pack_label: track.label,
    track_id: track.id,
    purpose: track.purpose,
    comparable_rule: track.comparable_rule,
    decision_rule: 'Run the same benchmark case across eligible operators. Eliminate any run that fails a hard gate. Rank the survivors by weighted score.',
    required_run_controls: track.run_controls,
    hard_gates: clone(track.hard_gates),
    rubric: clone(track.rubric),
    operators: operators.map((operator) => ({
      template_id: operator.template_id,
      short_tag: operator.short_tag,
      display_name: operator.display_name,
      family: operator.family_label,
      type: operator.type_label,
    })),
    cases: track.cases.map((testCase) => ({
      case_id: testCase.id,
      title: testCase.title,
      objective: testCase.objective,
      deliverable: testCase.deliverable,
      notes: testCase.notes,
      case_template_rel: path.posix.join(benchmarkPackDirRel(track), 'cases', `${testCase.id}.md`),
    })),
  };
}

function buildBenchmarkCaseTemplate(track, testCase) {
  return [
    `# ${track.label} ${testCase.id}`,
    '',
    `Title: ${testCase.title}`,
    `Benchmark Pack: ${track.pack_id}`,
    `Objective: ${testCase.objective}`,
    `Deliverable: ${testCase.deliverable}`,
    '',
    '## Shared Input',
    '',
    '## Required Anchors',
    '-',
    '',
    '## Allowed Degrees Of Freedom',
    '-',
    '',
    '## Failure Conditions',
    '-',
    '',
    '## Notes',
    `${testCase.notes}`,
    '',
  ].join('\n');
}

function buildBenchmarksReadme() {
  return [
    '# Operator Benchmarks',
    '',
    'This directory is the decision layer for the operator lab.',
    '',
    'Use these benchmark packs to compare operators that do the same job on the same case under the same run controls.',
    '',
    '## Rules',
    '- Do not ask for a global best prompt across the entire repository.',
    '- Compare only within the same benchmark track.',
    '- Use the same benchmark case, model, temperature policy, seed policy, and sample count for all contenders.',
    '- Eliminate any run that fails a hard gate before looking at weighted scores.',
    '- Use prompt differential only for revisions of the same operator on the same case.',
    '',
    '## Tracks',
    '- `render-generation`: final cinematic prompt and render-ready output operators',
    '- `structural-extraction`: scene parsing, segmentation, mapping, blueprint, and extraction operators',
    '- `differential-analysis`: continuity, delta, conform, and change-modeling operators',
    '- `prompt-transformation`: prompt rewriting and steering operators',
    '- `variation-exploration`: branching and mutation operators',
    '',
    '## Files',
    '- one benchmark pack per track',
    '- three starter case templates per track',
    '- `leaderboard.template.csv` for cross-operator result logging',
    '- `prompt-differential.protocol.md` for revision-level delta analysis',
    '- `scripts/prompt-diff.js` for grounded prompt-difference measurement',
    '- `scripts/aggregate-scorecards.js` for generated per-pack leaderboards',
    '- `leaderboards/` for generated ranking outputs',
    '',
  ].join('\n');
}

function buildPromptDifferentialProtocol() {
  return [
    '# Prompt Differential Protocol',
    '',
    'Use this only for revisions of the same operator on the same benchmark case.',
    '',
    '## Scope',
    '- same operator',
    '- same benchmark case',
    '- same model family',
    '- same temperature policy',
    '- same seed policy',
    '- same output contract',
    '',
    'Do not use prompt differential to compare unrelated operators that do different jobs.',
    '',
    '## Input Change: `Delta P`',
    'Treat prompt change as a composite, not a single edit count.',
    '',
    '1. Character shift',
    '- Metric: normalized Levenshtein distance.',
    '- Use: catches typos, punctuation shifts, and tokenization-adjacent edits.',
    '',
    '2. Vocabulary shift',
    '- Metric: `1 - Jaccard(word_set_A, word_set_B)`.',
    '- Use: catches concept introduction or removal regardless of order.',
    '',
    '3. Phrasing shift',
    '- Metric: bigram and trigram overlap distance.',
    '- Use: catches instruction reordering and phrase-level rewrites.',
    '',
    '4. Keyword shift',
    '- Metric: `1 - cosine(TF-IDF_A, TF-IDF_B)` using the repo prompt corpus as the default IDF basis.',
    '- Use: weights functional words lower and high-information terms higher.',
    '',
    '5. Composite prompt distance',
    '- Default weights in `scripts/prompt-diff.js`: character `0.10`, vocabulary `0.20`, phrasing `0.30`, keyword `0.40`.',
    '- Formula: `Delta P = 0.10*d_char + 0.20*d_vocab + 0.30*d_phrase + 0.40*d_keyword`.',
    '',
    '## Output Change: `Delta O`',
    'Preferred method:',
    '- cosine distance between completion embeddings',
    '',
    'Fallback when embeddings are unavailable:',
    '- log a proxy text distance, but mark it as a proxy, not a semantic embedding result',
    '',
    '## Ratio',
    '- `DD = Delta O / Delta P`',
    '- Interpret only relative to other revisions of the same operator on the same case.',
    '',
    '## Interpretation',
    '- High `DD`: small edit, large output move. Isolate the changed token or phrase and verify it moved toward the target, not just away from baseline.',
    '- Low `DD`: large rewrite, little output move. Treat the added text as dead weight unless it improves gate pass rate or weighted score.',
    '- Guardrail rule: reject any high-`DD` edit that moves into failure states, hallucination states, or spec violations.',
    '',
    '## Required Log Fields',
    '- baseline prompt path',
    '- candidate prompt path',
    '- benchmark case id',
    '- model and run controls',
    '- `Delta P`',
    '- `Delta P` components',
    '- `Delta O`',
    '- `DD`',
    '- target alignment note',
    '- guardrail verdict',
    '',
    '## Tooling',
    '- Script: `node /Users/gaia/GOLDEN-RIVER/scripts/prompt-diff.js --prompt-a <A> --prompt-b <B>`',
    '- Add `--completion-a`, `--completion-b` for text-proxy output comparison.',
    '- Add `--embedding-a`, `--embedding-b` for exact cosine distance on vector files.',
    '',
    '## Decision Rule',
    'Keep the candidate revision only if it improves benchmark performance and survives the guardrail check. Raw displacement is not a win condition.',
    '',
  ].join('\n');
}

function writeBenchmarkPacks(payload) {
  ensureDir(BENCHMARKS_ROOT);

  const packIndex = BENCHMARK_TRACKS.map((track) => {
    const operators = payload.templates.filter((template) => template.evaluation_profile.track_id === track.id);
    const packDirRel = benchmarkPackDirRel(track);
    const packDirAbs = toAbs(packDirRel);
    const casesDirAbs = path.join(packDirAbs, 'cases');

    ensureDir(packDirAbs);
    ensureDir(casesDirAbs);

    const pack = buildBenchmarkPack(track, operators);
    writeText(path.join(packDirAbs, 'benchmark-pack.template.json'), `${JSON.stringify(pack, null, 2)}\n`);

    for (const testCase of track.cases) {
      writeText(path.join(casesDirAbs, `${testCase.id}.md`), `${buildBenchmarkCaseTemplate(track, testCase)}\n`);
    }

    return {
      benchmark_pack_id: track.pack_id,
      track_id: track.id,
      track_label: track.label,
      benchmark_pack_rel: benchmarkPackRel(track),
      operator_count: operators.length,
    };
  });

  writeText(BENCHMARKS_INDEX_PATH, `${JSON.stringify(packIndex, null, 2)}\n`);
  writeText(BENCHMARKS_README_PATH, `${buildBenchmarksReadme()}\n`);
  writeText(DIFFERENTIAL_PROTOCOL_PATH, `${buildPromptDifferentialProtocol()}\n`);
  writeText(
    LEADERBOARD_TEMPLATE_PATH,
    [
      'benchmark_pack_id,case_id,operator_id,short_tag,display_name,model,temperature,seed,gate_passed,weighted_score,rank_on_case,promote_to_finals,notes',
      '',
    ].join('\n')
  );
}

function writeLabIndex(payload) {
  ensureDir(LAB_ROOT);
  ensureDir(OPERATORS_ROOT);

  for (const template of payload.templates) {
    writeOperatorWorkspace(template);
  }

  writeText(INDEX_PATH, `${JSON.stringify(payload, null, 2)}\n`);
  writeText(
    README_PATH,
    [
      '# Cinematic World Remote: Operator Lab',
      '',
      `Generated from \`${path.basename(SOURCE_PATH)}\`.`,
      '',
      'This lab is the execution and evaluation layer for the operator corpus.',
      'It normalizes each system instruction, gives every operator a stable workspace, and adds shared benchmark packs so comparisons happen on the same exam.',
      '',
      '## What This Lab Holds',
      `- ${payload.instruction_count} operators in the current build`,
      `- ${payload.families.length} operator families`,
      `- ${payload.types.length} operator types`,
      `- ${BENCHMARK_TRACKS.length} benchmark tracks`,
      '- per-operator run scaffolds with human and JSON scorecards',
      '- shared benchmark packs for track-specific operator comparisons',
      '',
      '## Comparison Rules',
      '- There is no single best prompt across the whole repo.',
      '- Only compare operators inside the same benchmark track.',
      '- Use the same benchmark case, model, temperature policy, seed policy, and sample count across contenders.',
      '- Eliminate any run that fails a hard gate before looking at weighted scores.',
      '- Use prompt differential only for revisions of the same operator on the same case.',
      '',
      '## Folder Model',
      'Each operator lives under `operator-lab/operators/` with:',
      '- `operator.json` for structured metadata',
      '- `source.prompt.md` for the normalized system instruction',
      '- `README.md` for operator-specific orientation',
      '- `lab/inputs/` for test prompts or shot briefs',
      '- `lab/renders/` for rendered outputs',
      '- `lab/comparisons/` for human-readable scorecards',
      '- `lab/scorecards/` for machine-readable scorecards',
      '- `lab/exports/` for selected deliverables',
      '- `lab/notes/` for operator-specific notes',
      '- `lab/shot-plan.template.json` for a three-shot benchmark scaffold',
      '',
      '## Benchmark Layer',
      'Shared benchmark packs live under `operator-lab/benchmarks/` with:',
      '- one `benchmark-pack.template.json` per track',
      '- three starter benchmark case templates per track',
      '- `leaderboard.template.csv` for result logging',
      '- `prompt-differential.protocol.md` for same-operator revision analysis',
      '- `scripts/prompt-diff.js` for grounded `Delta P` calculation',
      '- `scripts/aggregate-scorecards.js` for per-pack leaderboard generation',
      '- `operator-lab/benchmarks/leaderboards/` for generated rankings',
      '',
      '## Standard Loop',
      '1. Pick one benchmark pack that matches the operator job.',
      '2. Pick one benchmark case and copy the exact shared input into each contender run.',
      '3. Run all contenders under the same controls.',
      '4. Fill in the human scorecard and the JSON scorecard.',
      '5. Reject any run that fails a hard gate.',
      '6. Run `node /Users/gaia/GOLDEN-RIVER/scripts/aggregate-scorecards.js` to generate case and pack leaderboards.',
      '7. Rank the survivors by weighted score and log any promotion decision.',
      '',
      'Regenerate with:',
      '',
      '```bash',
      'node /Users/gaia/GOLDEN-RIVER/scripts/build-golden-remote.js',
      '```',
      '',
    ].join('\n')
  );
}

function main() {
  const payload = buildPayload();
  writeBenchmarkPacks(payload);
  writeLabIndex(payload);

  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const nextHtml = injectPayload(html, payload);
  fs.writeFileSync(HTML_PATH, nextHtml);

  process.stdout.write(
    `Embedded ${payload.instruction_count} instructions and generated ${payload.instruction_count} operator lab folders\n`
  );
}

main();
