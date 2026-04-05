const fs = require('fs');
const path = require('path');

const ROOT = '/Users/gaia/GOLDEN-RIVER';
const SOURCE_PATH = path.join(ROOT, 'Google Keep Document.md');
const HTML_PATH = path.join(ROOT, 'golden-remote.html');
const LAB_ROOT = path.join(ROOT, 'operator-lab');
const OPERATORS_ROOT = path.join(LAB_ROOT, 'operators');
const INDEX_PATH = path.join(LAB_ROOT, 'operators.index.json');
const README_PATH = path.join(LAB_ROOT, 'README.md');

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

const COMPARISON_AXES = [
  'identity retention',
  'camera continuity',
  'lighting continuity',
  'motion fidelity',
  'structure drift',
  'operator-specific constraints',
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
    exports_dir_rel: path.posix.join(labDirRel, 'exports'),
    notes_dir_rel: path.posix.join(labDirRel, 'notes'),
  };
}

function buildShotPlan(template) {
  const shots = ['001', '002', '003'].map((num) => ({
    shot_id: `shot-${num}`,
    input_prompt_path: path.posix.join(template.workspace.inputs_dir_rel, `shot-${num}.md`),
    render_output_dir: path.posix.join(template.workspace.renders_dir_rel, `shot-${num}`),
    comparison_notes_path: path.posix.join(template.workspace.comparisons_dir_rel, `shot-${num}.md`),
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
    usage: 'Use one shot file per source prompt or shot variant. Render into the paired renders directory, then score outputs in the comparison notes.',
    comparison_axes: COMPARISON_AXES,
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
    '## Lab Layout',
    `- Prompt source: \`${path.basename(template.workspace.source_prompt_rel)}\``,
    `- Operator manifest: \`${path.basename(template.workspace.operator_manifest_rel)}\``,
    `- Shot plan: \`${path.basename(template.workspace.shot_plan_rel)}\``,
    `- Inputs: \`${template.workspace.inputs_dir_rel}\``,
    `- Renders: \`${template.workspace.renders_dir_rel}\``,
    `- Comparisons: \`${template.workspace.comparisons_dir_rel}\``,
    `- Exports: \`${template.workspace.exports_dir_rel}\``,
    `- Notes: \`${template.workspace.notes_dir_rel}\``,
    '',
    '## Testing Loop',
    '1. Put one prompt or source brief in each `inputs/shot-###.md` file.',
    '2. Render outputs for that shot into the matching `renders/shot-###/` directory.',
    '3. Record operator-specific failures and wins in `comparisons/shot-###.md`.',
    '4. Export chosen outputs or matrices into `exports/`.',
    '',
    'This file is generated by `scripts/build-golden-remote.js`.',
    '',
  ].join('\n');
}

function buildComparisonTemplate(template, shotId) {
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
    '## Inputs',
    '- Source brief:',
    '- Render command / model:',
    '- Seed / settings:',
    '',
    '## Comparison Axes',
    ...COMPARISON_AXES.map((axis) => `- ${axis}:`),
    '',
    '## Decision',
    '- Keep:',
    '- Reject:',
    '- Notes:',
    '',
  ].join('\n');
}

function buildInputTemplate(template, shotId) {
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
    '## Source Brief',
    '',
    '## Shot Goal',
    '',
    '## Constraints',
    '',
    '## References',
    '',
  ].join('\n');
}

function writeOperatorWorkspace(template) {
  const operatorAbs = toAbs(template.workspace.operator_dir_rel);
  const labAbs = toAbs(template.workspace.lab_dir_rel);

  ensureDir(operatorAbs);
  ensureDir(labAbs);
  ensureDir(toAbs(template.workspace.inputs_dir_rel));
  ensureDir(toAbs(template.workspace.renders_dir_rel));
  ensureDir(toAbs(template.workspace.comparisons_dir_rel));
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

    return {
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
      'This lab is the execution layer for the Cinematic World Remote.',
      'It takes the source operator corpus from the Keep document, normalizes each system instruction, and gives every operator a stable testing workspace.',
      '',
      '## What This Lab Holds',
      `- ${payload.instruction_count} operators in the current build`,
      `- ${payload.families.length} operator families`,
      `- ${payload.types.length} operator types`,
      '- branded short tags, display names, and call signs for fast scan',
      '- per-operator shot scaffolds for render-and-compare workflows',
      '',
      '## Folder Model',
      'Each operator lives under `operator-lab/operators/` with:',
      '- `operator.json` for structured metadata',
      '- `source.prompt.md` for the normalized system instruction',
      '- `README.md` for operator-specific orientation',
      '- `lab/inputs/` for test prompts or shot briefs',
      '- `lab/renders/` for rendered outputs',
      '- `lab/comparisons/` for side-by-side evaluations',
      '- `lab/exports/` for selected deliverables',
      '- `lab/notes/` for operator-specific notes',
      '- `lab/shot-plan.template.json` for a three-shot comparison scaffold',
      '',
      '## Standard Loop',
      '1. Choose an operator in `golden-remote.html`.',
      '2. Open its folder in `operator-lab/operators/<operator>/`.',
      '3. Put one prompt or source brief into each `lab/inputs/shot-###.md` file.',
      '4. Render outputs into the paired `lab/renders/shot-###/` folder.',
      '5. Score the outputs in `lab/comparisons/shot-###.md`.',
      '6. Move approved assets or matrices into `lab/exports/`.',
      '',
      '## Naming System',
      '- `short_tag`: fast visual tag for the UI and filenames',
      '- `display_name`: the readable branded operator name with version',
      '- `call_sign`: the spoken name for conversation on set or in review',
      '- `source_label`: the original long source prompt title',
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
  writeLabIndex(payload);

  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const nextHtml = injectPayload(html, payload);
  fs.writeFileSync(HTML_PATH, nextHtml);

  process.stdout.write(
    `Embedded ${payload.instruction_count} instructions and generated ${payload.instruction_count} operator lab folders\n`
  );
}

main();
