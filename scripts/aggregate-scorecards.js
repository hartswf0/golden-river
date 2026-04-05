#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const ROOT = '/Users/gaia/GOLDEN-RIVER';
const BENCHMARKS_ROOT = path.join(ROOT, 'operator-lab', 'benchmarks');
const SCORECARDS_ROOT = path.join(ROOT, 'operator-lab', 'operators');
const LEADERBOARDS_ROOT = path.join(BENCHMARKS_ROOT, 'leaderboards');
const BENCHMARK_PACKS_INDEX_PATH = path.join(BENCHMARKS_ROOT, 'benchmark-packs.index.json');

function printUsage() {
  process.stdout.write(
    [
      'Usage:',
      '  node /Users/gaia/GOLDEN-RIVER/scripts/aggregate-scorecards.js',
      '    [--root <repo-root>]',
      '    [--out-dir <dir>]',
      '    [--scorecard <file>]...',
      '    [--json]',
      '',
      'Behavior:',
      '  - scans filled scorecards from operator labs',
      '  - ignores untouched blank templates',
      '  - ranks per benchmark case using best gate-passing run per operator',
      '  - builds a pack leaderboard using average passed-case score times coverage',
      '',
    ].join('\n')
  );
}

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = {
    root: ROOT,
    outDir: '',
    scorecards: [],
    json: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--root') args.root = argv[++i];
    else if (arg === '--out-dir') args.outDir = argv[++i];
    else if (arg === '--scorecard') args.scorecards.push(argv[++i]);
    else if (arg === '--json') args.json = true;
    else if (arg === '--help' || arg === '-h') {
      printUsage();
      process.exit(0);
    } else {
      fail(`Unknown argument: ${arg}`);
    }
  }

  args.root = path.resolve(args.root);
  args.benchmarksRoot = path.join(args.root, 'operator-lab', 'benchmarks');
  args.scorecardsRoot = path.join(args.root, 'operator-lab', 'operators');
  args.outDir = args.outDir
    ? path.resolve(args.outDir)
    : path.join(args.benchmarksRoot, 'leaderboards');
  args.benchmarkPacksIndexPath = path.join(args.benchmarksRoot, 'benchmark-packs.index.json');

  if (!fs.existsSync(args.benchmarkPacksIndexPath)) {
    fail(`Benchmark packs index not found: ${args.benchmarkPacksIndexPath}`);
  }

  return args;
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, value) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

function writeText(filePath, text) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, text);
}

function walk(dirPath, visit) {
  if (!fs.existsSync(dirPath)) return;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const absPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      walk(absPath, visit);
    } else if (entry.isFile()) {
      visit(absPath);
    }
  }
}

function isJsonFile(filePath) {
  return filePath.endsWith('.json');
}

function collectScorecardPaths(args) {
  if (args.scorecards.length) {
    return args.scorecards.map((filePath) => path.resolve(filePath));
  }

  const hits = [];
  walk(args.scorecardsRoot, (filePath) => {
    if (!isJsonFile(filePath)) return;
    if (!filePath.includes(`${path.sep}lab${path.sep}scorecards${path.sep}`)) return;
    hits.push(filePath);
  });
  return hits.sort();
}

function toRel(root, target) {
  return path.relative(root, target).split(path.sep).join('/');
}

function normalizeString(value) {
  return String(value || '').trim();
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function parseGateStatus(value) {
  if (typeof value === 'boolean') return value ? 'pass' : 'fail';
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized || normalized === 'untested' || normalized === 'pending') return 'incomplete';
  if (['pass', 'passed', 'true', 'yes', 'y'].includes(normalized)) return 'pass';
  if (['fail', 'failed', 'false', 'no', 'n'].includes(normalized)) return 'fail';
  return 'incomplete';
}

function round(value) {
  if (!Number.isFinite(value)) return value;
  return Number(value.toFixed(4));
}

function csvEscape(value) {
  const text = String(value == null ? '' : value);
  if (!/[",\n]/.test(text)) return text;
  return `"${text.replace(/"/g, '""')}"`;
}

function compareStrings(a, b) {
  return String(a || '').localeCompare(String(b || ''));
}

function isBlankTemplate(data) {
  const caseId = normalizeString(data?.benchmark?.case_id);
  const sharedInput = normalizeString(data?.benchmark?.shared_input_path);
  const gateTouched = Array.isArray(data?.hard_gates)
    && data.hard_gates.some((gate) => parseGateStatus(gate?.status) !== 'incomplete' || normalizeString(gate?.evidence));
  const rubricTouched = Array.isArray(data?.rubric)
    && data.rubric.some((item) => isFiniteNumber(item?.score) || normalizeString(item?.evidence));
  const totalsTouched = (
    data?.totals?.gate_passed != null
    || isFiniteNumber(data?.totals?.weighted_score)
    || normalizeString(data?.totals?.rank_on_case)
    || data?.totals?.promote_to_finals != null
  );
  const decisionTouched = normalizeString(data?.decision?.winner_on_case)
    || normalizeString(data?.decision?.keep_note)
    || normalizeString(data?.decision?.kill_note)
    || normalizeString(data?.decision?.notes);

  return !caseId && !sharedInput && !gateTouched && !rubricTouched && !totalsTouched && !decisionTouched;
}

function computeGateResult(scorecard) {
  const gates = Array.isArray(scorecard?.hard_gates) ? scorecard.hard_gates : [];
  if (!gates.length && typeof scorecard?.totals?.gate_passed === 'boolean') {
    return {
      status: scorecard.totals.gate_passed ? 'pass' : 'fail',
      fromTotals: true,
    };
  }

  if (!gates.length) {
    return { status: 'incomplete', fromTotals: false };
  }

  let sawIncomplete = false;
  for (const gate of gates) {
    const status = parseGateStatus(gate?.status);
    if (status === 'fail') {
      return { status: 'fail', fromTotals: false };
    }
    if (status === 'incomplete') {
      sawIncomplete = true;
    }
  }

  if (sawIncomplete) {
    return { status: 'incomplete', fromTotals: false };
  }

  return { status: 'pass', fromTotals: false };
}

function computeWeightedScore(scorecard) {
  const rubric = Array.isArray(scorecard?.rubric) ? scorecard.rubric : [];
  const scored = rubric.filter((item) => isFiniteNumber(item?.score) && isFiniteNumber(item?.weight));
  const totalWeight = scored.reduce((sum, item) => sum + item.weight, 0);
  const complete = rubric.length > 0 && scored.length === rubric.length && totalWeight > 0;

  if (complete) {
    const weighted = scored.reduce((sum, item) => sum + (item.score * item.weight), 0);
    return {
      value: (weighted / (5 * totalWeight)) * 100,
      method: 'computed_from_rubric',
      complete: true,
    };
  }

  if (isFiniteNumber(scorecard?.totals?.weighted_score)) {
    return {
      value: scorecard.totals.weighted_score,
      method: 'taken_from_totals',
      complete: true,
    };
  }

  return {
    value: null,
    method: 'missing',
    complete: false,
  };
}

function loadBenchmarkPacks(indexPath, root) {
  const index = readJson(indexPath);
  const packs = new Map();

  for (const item of Array.isArray(index) ? index : []) {
    const rel = item?.benchmark_pack_rel;
    if (!rel) continue;
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) continue;
    const pack = readJson(abs);
    packs.set(pack.benchmark_pack_id, {
      ...pack,
      benchmark_pack_rel: rel,
      benchmark_pack_abs: abs,
      cases_by_id: new Map((pack.cases || []).map((testCase) => [testCase.case_id, testCase])),
    });
  }

  return packs;
}

function buildRunRecord(scorecardPath, scorecard, packMap, root) {
  if (isBlankTemplate(scorecard)) {
    return {
      kind: 'ignored_template',
      scorecard_path: scorecardPath,
      scorecard_rel: toRel(root, scorecardPath),
    };
  }

  const warnings = [];
  const packId = normalizeString(scorecard?.benchmark?.pack_id);
  const caseId = normalizeString(scorecard?.benchmark?.case_id);
  const operatorId = normalizeString(scorecard?.operator?.template_id);
  const shortTag = normalizeString(scorecard?.operator?.short_tag);
  const displayName = normalizeString(scorecard?.operator?.display_name);
  const runId = normalizeString(scorecard?.run_id) || path.basename(scorecardPath, '.json');
  const model = normalizeString(scorecard?.run_controls?.model);
  const temperature = normalizeString(scorecard?.run_controls?.temperature);
  const seed = normalizeString(scorecard?.run_controls?.seed);
  const notes = [
    normalizeString(scorecard?.decision?.keep_note),
    normalizeString(scorecard?.decision?.kill_note),
    normalizeString(scorecard?.decision?.notes),
  ].filter(Boolean).join(' | ');

  if (!packId) warnings.push('Missing benchmark.pack_id');
  if (!caseId) warnings.push('Missing benchmark.case_id');
  if (!operatorId) warnings.push('Missing operator.template_id');

  const pack = packMap.get(packId) || null;
  if (!pack && packId) warnings.push(`Unknown benchmark pack: ${packId}`);

  const caseMeta = pack?.cases_by_id.get(caseId) || null;
  if (pack && caseId && !caseMeta) warnings.push(`Unknown benchmark case for pack ${packId}: ${caseId}`);

  const gate = computeGateResult(scorecard);
  const weighted = computeWeightedScore(scorecard);

  if (isFiniteNumber(scorecard?.totals?.weighted_score) && weighted.method === 'computed_from_rubric') {
    const diff = Math.abs(scorecard.totals.weighted_score - weighted.value);
    if (diff > 0.05) {
      warnings.push(`Stored weighted_score (${scorecard.totals.weighted_score}) differs from computed rubric score (${round(weighted.value)})`);
    }
  }

  let status = 'incomplete';
  if (operatorId && packId && caseId && weighted.complete) {
    if (gate.status === 'pass') status = 'rankable';
    else if (gate.status === 'fail') status = 'failed';
  }

  return {
    kind: 'run',
    status,
    scorecard_path: scorecardPath,
    scorecard_rel: toRel(root, scorecardPath),
    run_id: runId,
    benchmark_pack_id: packId,
    benchmark_pack_label: pack?.benchmark_pack_label || normalizeString(scorecard?.benchmark?.track_label),
    track_id: pack?.track_id || normalizeString(scorecard?.benchmark?.track_id),
    case_id: caseId,
    case_title: caseMeta?.title || '',
    operator_id: operatorId,
    short_tag: shortTag,
    display_name: displayName,
    family: normalizeString(scorecard?.operator?.family),
    type: normalizeString(scorecard?.operator?.type),
    model,
    temperature,
    seed,
    gate_status: gate.status,
    gate_passed: gate.status === 'pass',
    weighted_score: weighted.value == null ? null : round(weighted.value),
    weighted_method: weighted.method,
    completed: weighted.complete && gate.status !== 'incomplete' && Boolean(operatorId && packId && caseId),
    notes,
    warnings,
  };
}

function groupBy(items, keyFn) {
  const map = new Map();
  for (const item of items) {
    const key = keyFn(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
}

function sortRunsForRanking(left, right) {
  return (
    (right.weighted_score ?? -Infinity) - (left.weighted_score ?? -Infinity)
    || compareStrings(left.operator_id, right.operator_id)
    || compareStrings(left.run_id, right.run_id)
  );
}

function assignRanks(items, scoreKey) {
  let lastScore = null;
  let lastRank = 0;
  return items.map((item, index) => {
    const score = item[scoreKey];
    if (lastScore == null || Math.abs(score - lastScore) > 1e-9) {
      lastRank = index + 1;
      lastScore = score;
    }
    return {
      ...item,
      rank: lastRank,
    };
  });
}

function bestRun(runs) {
  if (!runs.length) return null;
  return runs.slice().sort(sortRunsForRanking)[0];
}

function summarizeCase(pack, caseMeta, runs) {
  const byOperator = groupBy(runs, (run) => run.operator_id || run.run_id);
  const rankedCandidates = [];
  const failed = [];
  const incomplete = [];

  for (const [operatorId, operatorRuns] of byOperator.entries()) {
    const rankable = operatorRuns.filter((run) => run.status === 'rankable');
    const failedRuns = operatorRuns.filter((run) => run.status === 'failed');
    const incompleteRuns = operatorRuns.filter((run) => run.status === 'incomplete');

    if (rankable.length) {
      rankedCandidates.push(bestRun(rankable));
      continue;
    }

    if (failedRuns.length) {
      const chosen = bestRun(failedRuns);
      failed.push({
        operator_id: operatorId,
        short_tag: chosen.short_tag,
        display_name: chosen.display_name,
        best_score: chosen.weighted_score,
        best_run_id: chosen.run_id,
        runs: failedRuns.length,
      });
      continue;
    }

    const chosen = bestRun(incompleteRuns.length ? incompleteRuns : operatorRuns);
    incomplete.push({
      operator_id: operatorId,
      short_tag: chosen?.short_tag || '',
      display_name: chosen?.display_name || '',
      best_run_id: chosen?.run_id || '',
      runs: operatorRuns.length,
      reasons: uniqueStrings(operatorRuns.flatMap((run) => run.warnings)).slice(0, 6),
    });
  }

  const ranked = assignRanks(rankedCandidates.sort(sortRunsForRanking), 'weighted_score').map((run) => ({
    rank: run.rank,
    operator_id: run.operator_id,
    short_tag: run.short_tag,
    display_name: run.display_name,
    family: run.family,
    type: run.type,
    weighted_score: run.weighted_score,
    run_id: run.run_id,
    model: run.model,
    temperature: run.temperature,
    seed: run.seed,
    scorecard_rel: run.scorecard_rel,
  }));

  return {
    case_id: caseMeta.case_id,
    title: caseMeta.title,
    objective: caseMeta.objective,
    deliverable: caseMeta.deliverable,
    notes: caseMeta.notes,
    total_submissions: runs.length,
    ranked_count: ranked.length,
    failed_count: failed.length,
    incomplete_count: incomplete.length,
    winner: ranked[0] || null,
    ranked,
    failed: failed.sort((left, right) => compareStrings(left.operator_id, right.operator_id)),
    incomplete: incomplete.sort((left, right) => compareStrings(left.operator_id, right.operator_id)),
  };
}

function uniqueStrings(items) {
  return Array.from(new Set(items.filter(Boolean)));
}

function summarizePack(pack, runs) {
  const runsByCase = groupBy(runs, (run) => run.case_id);
  const caseResults = (pack.cases || []).map((caseMeta) => summarizeCase(pack, caseMeta, runsByCase.get(caseMeta.case_id) || []));

  const caseResultMap = new Map(caseResults.map((result) => [result.case_id, result]));
  const operators = new Map();

  for (const caseResult of caseResults) {
    const operatorIds = new Set([
      ...caseResult.ranked.map((item) => item.operator_id),
      ...caseResult.failed.map((item) => item.operator_id),
      ...caseResult.incomplete.map((item) => item.operator_id),
    ]);

    for (const operatorId of operatorIds) {
      if (!operators.has(operatorId)) {
        const meta = pack.operators.find((item) => item.template_id === operatorId) || {};
        operators.set(operatorId, {
          operator_id: operatorId,
          short_tag: meta.short_tag || '',
          display_name: meta.display_name || '',
          family: meta.family || '',
          type: meta.type || '',
          case_results: [],
        });
      }

      const operatorSummary = operators.get(operatorId);
      const ranked = caseResult.ranked.find((item) => item.operator_id === operatorId);
      const failed = caseResult.failed.find((item) => item.operator_id === operatorId);
      const incomplete = caseResult.incomplete.find((item) => item.operator_id === operatorId);

      if (ranked) {
        operatorSummary.case_results.push({
          case_id: caseResult.case_id,
          title: caseResult.title,
          status: 'passed',
          weighted_score: ranked.weighted_score,
          rank: ranked.rank,
          run_id: ranked.run_id,
        });
      } else if (failed) {
        operatorSummary.case_results.push({
          case_id: caseResult.case_id,
          title: caseResult.title,
          status: 'failed',
          weighted_score: failed.best_score,
          rank: null,
          run_id: failed.best_run_id,
        });
      } else if (incomplete) {
        operatorSummary.case_results.push({
          case_id: caseResult.case_id,
          title: caseResult.title,
          status: 'incomplete',
          weighted_score: null,
          rank: null,
          run_id: incomplete.best_run_id,
        });
      }
    }
  }

  const totalCases = caseResults.length || 1;
  const packRanking = [];

  for (const operator of operators.values()) {
    const passed = operator.case_results.filter((item) => item.status === 'passed');
    const completed = operator.case_results.filter((item) => item.status !== 'incomplete');
    const averagePassedScore = passed.length
      ? passed.reduce((sum, item) => sum + item.weighted_score, 0) / passed.length
      : null;
    const coverage = passed.length / totalCases;
    const packScore = averagePassedScore == null ? null : averagePassedScore * coverage;

    packRanking.push({
      ...operator,
      total_cases: totalCases,
      passed_cases: passed.length,
      completed_cases: completed.length,
      coverage: round(coverage),
      average_passed_score: averagePassedScore == null ? null : round(averagePassedScore),
      pack_score: packScore == null ? null : round(packScore),
      full_coverage: passed.length === totalCases,
    });
  }

  const rankedPack = assignRanks(
    packRanking
      .filter((item) => item.pack_score != null)
      .sort((left, right) => (
        (right.pack_score ?? -Infinity) - (left.pack_score ?? -Infinity)
        || (right.passed_cases - left.passed_cases)
        || (right.average_passed_score ?? -Infinity) - (left.average_passed_score ?? -Infinity)
        || compareStrings(left.operator_id, right.operator_id)
      )),
    'pack_score'
  );

  const rankedById = new Map(rankedPack.map((item) => [item.operator_id, item.rank]));
  const finalPackRanking = packRanking
    .map((item) => ({ ...item, rank: rankedById.get(item.operator_id) || null }))
    .sort((left, right) => {
      const leftRank = left.rank == null ? Number.POSITIVE_INFINITY : left.rank;
      const rightRank = right.rank == null ? Number.POSITIVE_INFINITY : right.rank;
      return (
        leftRank - rightRank
        || compareStrings(left.operator_id, right.operator_id)
      );
    });

  return {
    benchmark_pack_id: pack.benchmark_pack_id,
    benchmark_pack_label: pack.benchmark_pack_label,
    track_id: pack.track_id,
    purpose: pack.purpose,
    comparable_rule: pack.comparable_rule,
    decision_rule: pack.decision_rule,
    scoring_formula: 'pack_score = average_passed_case_score * (passed_cases / total_cases_in_pack)',
    total_runs: runs.length,
    ranked_operator_count: rankedPack.length,
    case_results: caseResults,
    pack_ranking: finalPackRanking,
    pack_winner: finalPackRanking.find((item) => item.rank === 1) || null,
  };
}

function renderPackMarkdown(summary) {
  const lines = [];
  lines.push(`# ${summary.benchmark_pack_label}`);
  lines.push('');
  lines.push(`Pack: \`${summary.benchmark_pack_id}\``);
  lines.push(`Track: \`${summary.track_id}\``);
  lines.push(`Purpose: ${summary.purpose}`);
  lines.push(`Rule: ${summary.comparable_rule}`);
  lines.push(`Scoring: ${summary.scoring_formula}`);
  lines.push('');

  if (!summary.pack_ranking.some((item) => item.rank != null)) {
    lines.push('No completed gate-passing runs yet.');
    lines.push('');
  } else {
    lines.push('## Pack Ranking');
    lines.push('');
    lines.push('| Rank | Operator | Passed Cases | Avg Passed Score | Coverage | Pack Score |');
    lines.push('| ---: | :--- | ---: | ---: | ---: | ---: |');
    for (const item of summary.pack_ranking) {
      lines.push(
        `| ${item.rank ?? '-'} | ${item.short_tag} ${item.display_name} | ${item.passed_cases}/${item.total_cases} | ${item.average_passed_score ?? '-'} | ${item.coverage} | ${item.pack_score ?? '-'} |`
      );
    }
    lines.push('');
  }

  lines.push('## Cases');
  lines.push('');
  for (const caseResult of summary.case_results) {
    lines.push(`### ${caseResult.case_id} ${caseResult.title}`);
    lines.push(`Objective: ${caseResult.objective}`);
    lines.push('');
    if (!caseResult.ranked.length) {
      lines.push('No ranked runs for this case.');
      lines.push('');
    } else {
      lines.push('| Rank | Operator | Score | Run |');
      lines.push('| ---: | :--- | ---: | :--- |');
      for (const item of caseResult.ranked) {
        lines.push(`| ${item.rank} | ${item.short_tag} ${item.display_name} | ${item.weighted_score} | ${item.run_id} |`);
      }
      lines.push('');
    }

    if (caseResult.failed.length) {
      lines.push('Failed gate:');
      for (const item of caseResult.failed) {
        lines.push(`- ${item.short_tag} ${item.display_name} (${item.best_run_id})`);
      }
      lines.push('');
    }

    if (caseResult.incomplete.length) {
      lines.push('Incomplete:');
      for (const item of caseResult.incomplete) {
        lines.push(`- ${item.short_tag} ${item.display_name} (${item.best_run_id || 'no run id'})`);
      }
      lines.push('');
    }
  }

  return `${lines.join('\n')}\n`;
}

function renderIndexMarkdown(index) {
  const lines = [];
  lines.push('# Benchmark Leaderboards');
  lines.push('');
  lines.push(`Generated: ${index.generated_at}`);
  lines.push('');

  if (!index.packs.length) {
    lines.push('No benchmark packs found.');
    lines.push('');
    return `${lines.join('\n')}\n`;
  }

  lines.push('| Pack | Winner | Ranked Operators | Parsed Runs |');
  lines.push('| :--- | :--- | ---: | ---: |');
  for (const pack of index.packs) {
    const winner = pack.pack_winner
      ? `${pack.pack_winner.short_tag} ${pack.pack_winner.display_name}`
      : 'No winner yet';
    lines.push(`| ${pack.benchmark_pack_id} | ${winner} | ${pack.ranked_operator_count} | ${pack.total_runs} |`);
  }
  lines.push('');
  return `${lines.join('\n')}\n`;
}

function renderRunsCsv(runs) {
  const headers = [
    'benchmark_pack_id',
    'case_id',
    'operator_id',
    'short_tag',
    'display_name',
    'run_id',
    'model',
    'temperature',
    'seed',
    'status',
    'gate_passed',
    'weighted_score',
    'scorecard_rel',
    'notes',
  ];

  const rows = [headers.join(',')];
  for (const run of runs) {
    rows.push([
      run.benchmark_pack_id,
      run.case_id,
      run.operator_id,
      run.short_tag,
      run.display_name,
      run.run_id,
      run.model,
      run.temperature,
      run.seed,
      run.status,
      run.gate_passed,
      run.weighted_score,
      run.scorecard_rel,
      run.notes,
    ].map(csvEscape).join(','));
  }
  rows.push('');
  return rows.join('\n');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const packMap = loadBenchmarkPacks(args.benchmarkPacksIndexPath, args.root);
  const scorecardPaths = collectScorecardPaths(args);

  const records = [];
  for (const filePath of scorecardPaths) {
    const scorecard = readJson(filePath);
    records.push(buildRunRecord(filePath, scorecard, packMap, args.root));
  }

  const ignoredTemplates = records.filter((item) => item.kind === 'ignored_template');
  const runs = records.filter((item) => item.kind === 'run');
  const runsByPack = groupBy(runs.filter((run) => run.benchmark_pack_id), (run) => run.benchmark_pack_id);

  const packSummaries = [];
  for (const pack of packMap.values()) {
    const summary = summarizePack(pack, runsByPack.get(pack.benchmark_pack_id) || []);
    packSummaries.push(summary);
  }

  packSummaries.sort((left, right) => compareStrings(left.benchmark_pack_id, right.benchmark_pack_id));

  const index = {
    generated_at: new Date().toISOString(),
    root: args.root,
    scorecard_path_count: scorecardPaths.length,
    parsed_run_count: runs.length,
    ignored_template_count: ignoredTemplates.length,
    ranked_run_count: runs.filter((run) => run.status === 'rankable').length,
    failed_run_count: runs.filter((run) => run.status === 'failed').length,
    incomplete_run_count: runs.filter((run) => run.status === 'incomplete').length,
    packs: packSummaries.map((summary) => ({
      benchmark_pack_id: summary.benchmark_pack_id,
      benchmark_pack_label: summary.benchmark_pack_label,
      ranked_operator_count: summary.ranked_operator_count,
      total_runs: summary.total_runs,
      pack_winner: summary.pack_winner,
      output_json_rel: toRel(args.root, path.join(args.outDir, `${summary.benchmark_pack_id}.json`)),
      output_md_rel: toRel(args.root, path.join(args.outDir, `${summary.benchmark_pack_id}.md`)),
    })),
  };

  ensureDir(args.outDir);
  for (const summary of packSummaries) {
    writeJson(path.join(args.outDir, `${summary.benchmark_pack_id}.json`), summary);
    writeText(path.join(args.outDir, `${summary.benchmark_pack_id}.md`), renderPackMarkdown(summary));
  }
  writeJson(path.join(args.outDir, 'index.json'), index);
  writeText(path.join(args.outDir, 'index.md'), renderIndexMarkdown(index));
  writeText(path.join(args.outDir, 'all-runs.csv'), renderRunsCsv(runs));

  if (args.json) {
    process.stdout.write(`${JSON.stringify(index, null, 2)}\n`);
    return;
  }

  process.stdout.write(
    [
      `Wrote leaderboards for ${packSummaries.length} benchmark packs`,
      `parsed runs: ${index.parsed_run_count}`,
      `rankable runs: ${index.ranked_run_count}`,
      `failed runs: ${index.failed_run_count}`,
      `incomplete runs: ${index.incomplete_run_count}`,
      `ignored blank templates: ${index.ignored_template_count}`,
      `output dir: ${args.outDir}`,
      '',
    ].join('\n')
  );
}

main();
