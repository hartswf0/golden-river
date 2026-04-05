#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const ROOT = '/Users/gaia/GOLDEN-RIVER';

const DEFAULT_WEIGHTS = {
  character: 0.10,
  vocabulary: 0.20,
  phrasing: 0.30,
  keyword: 0.40,
};

const DEFAULT_OUTPUT_PROXY_WEIGHTS = {
  vocabulary: 0.25,
  phrasing: 0.35,
  keyword: 0.40,
};

function printUsage() {
  process.stdout.write(
    [
      'Usage:',
      '  node /Users/gaia/GOLDEN-RIVER/scripts/prompt-diff.js \\',
      '    --prompt-a <file> --prompt-b <file> \\',
      '    [--completion-a <file> --completion-b <file>] \\',
      '    [--embedding-a <json> --embedding-b <json>] \\',
      '    [--corpus <path>]... [--write <output.json>] [--json]',
      '',
      'Notes:',
      '  - `Delta P` is computed from character, vocabulary, phrasing, and TF-IDF keyword shift.',
      '  - `Delta O` is exact only when embedding vector files are provided.',
      '  - If only completion files are provided, the script logs a proxy text distance, not an embedding semantic distance.',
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
    corpus: [],
    json: false,
    write: '',
    weights: { ...DEFAULT_WEIGHTS },
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--prompt-a') args.promptA = argv[++i];
    else if (arg === '--prompt-b') args.promptB = argv[++i];
    else if (arg === '--completion-a') args.completionA = argv[++i];
    else if (arg === '--completion-b') args.completionB = argv[++i];
    else if (arg === '--embedding-a') args.embeddingA = argv[++i];
    else if (arg === '--embedding-b') args.embeddingB = argv[++i];
    else if (arg === '--corpus') args.corpus.push(argv[++i]);
    else if (arg === '--write') args.write = argv[++i];
    else if (arg === '--json') args.json = true;
    else if (arg === '--weights') args.weights = parseWeights(argv[++i]);
    else if (arg === '--help' || arg === '-h') {
      printUsage();
      process.exit(0);
    } else {
      fail(`Unknown argument: ${arg}`);
    }
  }

  if (!args.promptA || !args.promptB) {
    printUsage();
    fail('Both --prompt-a and --prompt-b are required.');
  }

  if ((args.completionA && !args.completionB) || (!args.completionA && args.completionB)) {
    fail('Provide both --completion-a and --completion-b, or neither.');
  }

  if ((args.embeddingA && !args.embeddingB) || (!args.embeddingA && args.embeddingB)) {
    fail('Provide both --embedding-a and --embedding-b, or neither.');
  }

  return args;
}

function parseWeights(raw) {
  const weights = { ...DEFAULT_WEIGHTS };
  const pairs = String(raw || '').split(',');
  for (const pair of pairs) {
    const [key, value] = pair.split('=');
    if (!key || value == null) continue;
    const normalizedKey = key.trim().toLowerCase();
    if (!(normalizedKey in weights)) {
      fail(`Unknown weight key: ${normalizedKey}`);
    }
    const num = Number(value);
    if (!Number.isFinite(num) || num < 0) {
      fail(`Invalid weight value for ${normalizedKey}: ${value}`);
    }
    weights[normalizedKey] = num;
  }
  return normalizeWeights(weights);
}

function normalizeWeights(weights) {
  const total = Object.values(weights).reduce((sum, value) => sum + value, 0);
  if (!total) {
    fail('Weight total must be greater than zero.');
  }

  const normalized = {};
  for (const [key, value] of Object.entries(weights)) {
    normalized[key] = value / total;
  }
  return normalized;
}

function readText(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function tokenize(text) {
  return String(text || '').toLowerCase().match(/[a-z0-9]+(?:'[a-z0-9]+)?/g) || [];
}

function countMap(items) {
  const map = new Map();
  for (const item of items) {
    map.set(item, (map.get(item) || 0) + 1);
  }
  return map;
}

function unique(items) {
  return Array.from(new Set(items));
}

function ngrams(tokens, size) {
  const grams = [];
  if (tokens.length < size) return grams;
  for (let i = 0; i <= tokens.length - size; i += 1) {
    grams.push(tokens.slice(i, i + size).join(' '));
  }
  return grams;
}

function normalizedLevenshtein(a, b) {
  const left = String(a || '');
  const right = String(b || '');
  if (left === right) return { distance: 0, normalized: 0 };
  if (!left.length || !right.length) {
    const distance = Math.max(left.length, right.length);
    return { distance, normalized: distance / Math.max(left.length, right.length, 1) };
  }

  const rows = right.length + 1;
  let previous = new Uint32Array(rows);
  let current = new Uint32Array(rows);

  for (let j = 0; j < rows; j += 1) previous[j] = j;

  for (let i = 1; i <= left.length; i += 1) {
    current[0] = i;
    const leftChar = left.charCodeAt(i - 1);
    for (let j = 1; j < rows; j += 1) {
      const cost = leftChar === right.charCodeAt(j - 1) ? 0 : 1;
      const insertCost = current[j - 1] + 1;
      const deleteCost = previous[j] + 1;
      const replaceCost = previous[j - 1] + cost;
      current[j] = Math.min(insertCost, deleteCost, replaceCost);
    }
    const swap = previous;
    previous = current;
    current = swap;
  }

  const distance = previous[rows - 1];
  return {
    distance,
    normalized: distance / Math.max(left.length, right.length, 1),
  };
}

function jaccardSimilarity(aItems, bItems) {
  const a = new Set(aItems);
  const b = new Set(bItems);
  const union = new Set([...a, ...b]);
  if (!union.size) return { similarity: 1, distance: 0, shared: [], onlyA: [], onlyB: [] };

  const shared = [...a].filter((item) => b.has(item)).sort();
  const onlyA = [...a].filter((item) => !b.has(item)).sort();
  const onlyB = [...b].filter((item) => !a.has(item)).sort();

  const similarity = shared.length / union.size;
  return {
    similarity,
    distance: 1 - similarity,
    shared,
    onlyA,
    onlyB,
  };
}

function multisetJaccard(aItems, bItems) {
  const a = countMap(aItems);
  const b = countMap(bItems);
  const keys = new Set([...a.keys(), ...b.keys()]);
  if (!keys.size) return 1;

  let intersection = 0;
  let union = 0;

  for (const key of keys) {
    const left = a.get(key) || 0;
    const right = b.get(key) || 0;
    intersection += Math.min(left, right);
    union += Math.max(left, right);
  }

  return union ? intersection / union : 1;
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

function collectDefaultCorpus(promptPaths) {
  const files = new Set();

  const indexPath = path.join(ROOT, 'operator-lab', 'operators.index.json');
  if (fs.existsSync(indexPath)) {
    const index = readJson(indexPath);
    const templates = Array.isArray(index?.templates) ? index.templates : [];
    for (const template of templates) {
      if (template?.workspace?.source_prompt_rel) {
        files.add(path.join(ROOT, template.workspace.source_prompt_rel));
      }
    }
  } else {
    walk(path.join(ROOT, 'operator-lab', 'operators'), (absPath) => {
      if (path.basename(absPath) === 'source.prompt.md') files.add(absPath);
    });
  }

  walk(path.join(ROOT, 'operator-lab', 'benchmarks'), (absPath) => {
    if (absPath.includes(`${path.sep}cases${path.sep}`) && absPath.endsWith('.md')) {
      files.add(absPath);
    }
  });

  for (const promptPath of promptPaths) {
    files.add(path.resolve(promptPath));
  }

  return Array.from(files);
}

function collectExplicitCorpus(inputs) {
  const files = new Set();

  for (const input of inputs) {
    const absPath = path.resolve(input);
    if (!fs.existsSync(absPath)) {
      fail(`Corpus path does not exist: ${input}`);
    }

    const stat = fs.statSync(absPath);
    if (stat.isDirectory()) {
      walk(absPath, (filePath) => {
        if (/\.(md|txt|text)$/i.test(filePath)) {
          files.add(filePath);
        }
      });
    } else {
      files.add(absPath);
    }
  }

  return Array.from(files);
}

function buildIdfDocuments(docPaths) {
  return docPaths.map((filePath) => {
    const text = readText(filePath);
    return {
      file_path: filePath,
      text,
      tokens: unique(tokenize(text)),
    };
  });
}

function buildIdf(corpusDocs) {
  const docCount = corpusDocs.length;
  const df = new Map();

  for (const doc of corpusDocs) {
    for (const term of doc.tokens) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  return {
    docCount,
    weight(term) {
      const docFreq = df.get(term) || 0;
      return Math.log((1 + docCount) / (1 + docFreq)) + 1;
    },
  };
}

function tfidfVector(tokens, idf) {
  const counts = countMap(tokens);
  const total = tokens.length || 1;
  const vector = new Map();
  for (const [term, count] of counts.entries()) {
    vector.set(term, (count / total) * idf.weight(term));
  }
  return vector;
}

function cosineSimilaritySparse(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const value of a.values()) normA += value * value;
  for (const value of b.values()) normB += value * value;

  const smaller = a.size <= b.size ? a : b;
  const larger = a.size <= b.size ? b : a;

  for (const [term, value] of smaller.entries()) {
    dot += value * (larger.get(term) || 0);
  }

  if (!normA || !normB) return 1;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function topKeywordShift(tokensA, tokensB, idf, limit = 10) {
  const aSet = new Set(tokensA);
  const bSet = new Set(tokensB);
  const aOnly = [...aSet].filter((term) => !bSet.has(term))
    .map((term) => ({ term, idf: idf.weight(term) }))
    .sort((left, right) => right.idf - left.idf)
    .slice(0, limit);

  const bOnly = [...bSet].filter((term) => !aSet.has(term))
    .map((term) => ({ term, idf: idf.weight(term) }))
    .sort((left, right) => right.idf - left.idf)
    .slice(0, limit);

  return { removed: aOnly, added: bOnly };
}

function round(value) {
  if (!Number.isFinite(value)) return value;
  return Number(value.toFixed(6));
}

function buildPromptDelta(textA, textB, corpusDocPaths, weights) {
  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);

  const character = normalizedLevenshtein(textA, textB);
  const vocabulary = jaccardSimilarity(tokensA, tokensB);
  const bigramSimilarity = multisetJaccard(ngrams(tokensA, 2), ngrams(tokensB, 2));
  const trigramSimilarity = multisetJaccard(ngrams(tokensA, 3), ngrams(tokensB, 3));
  const phrasing = {
    bigram_similarity: bigramSimilarity,
    bigram_distance: 1 - bigramSimilarity,
    trigram_similarity: trigramSimilarity,
    trigram_distance: 1 - trigramSimilarity,
    combined_distance: (0.4 * (1 - bigramSimilarity)) + (0.6 * (1 - trigramSimilarity)),
  };

  const corpusDocs = buildIdfDocuments(corpusDocPaths);
  const idf = buildIdf(corpusDocs);
  const tfidfA = tfidfVector(tokensA, idf);
  const tfidfB = tfidfVector(tokensB, idf);
  const keywordSimilarity = cosineSimilaritySparse(tfidfA, tfidfB);
  const keywordShift = {
    tfidf_cosine_similarity: keywordSimilarity,
    tfidf_distance: 1 - keywordSimilarity,
    corpus_documents: corpusDocs.length,
    keyword_examples: topKeywordShift(tokensA, tokensB, idf),
  };

  const contributions = {
    character: weights.character * character.normalized,
    vocabulary: weights.vocabulary * vocabulary.distance,
    phrasing: weights.phrasing * phrasing.combined_distance,
    keyword: weights.keyword * keywordShift.tfidf_distance,
  };

  const composite = Object.values(contributions).reduce((sum, value) => sum + value, 0);
  const dominantComponent = Object.entries(contributions)
    .sort((left, right) => right[1] - left[1])[0]?.[0] || 'character';

  return {
    prompt_a: {
      characters: String(textA).length,
      tokens: tokensA.length,
    },
    prompt_b: {
      characters: String(textB).length,
      tokens: tokensB.length,
    },
    delta_p: {
      character_shift: {
        levenshtein_distance: character.distance,
        normalized_distance: character.normalized,
      },
      vocabulary_shift: {
        jaccard_similarity: vocabulary.similarity,
        jaccard_distance: vocabulary.distance,
        shared_terms: vocabulary.shared.slice(0, 25),
        removed_terms: vocabulary.onlyA.slice(0, 25),
        added_terms: vocabulary.onlyB.slice(0, 25),
      },
      phrasing_shift: phrasing,
      keyword_shift: keywordShift,
      composite: {
        weights,
        contributions,
        delta_p: composite,
        dominant_component: dominantComponent,
      },
    },
  };
}

function extractEmbeddingVector(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.embedding)) return payload.embedding;
  if (Array.isArray(payload?.vector)) return payload.vector;
  if (Array.isArray(payload?.data?.[0]?.embedding)) return payload.data[0].embedding;
  fail('Could not find an embedding array in the provided JSON file.');
}

function cosineDistanceDense(left, right) {
  if (left.length !== right.length) {
    fail('Embedding vectors must have the same length.');
  }

  let dot = 0;
  let normLeft = 0;
  let normRight = 0;

  for (let i = 0; i < left.length; i += 1) {
    dot += left[i] * right[i];
    normLeft += left[i] * left[i];
    normRight += right[i] * right[i];
  }

  if (!normLeft || !normRight) return 0;
  return 1 - (dot / (Math.sqrt(normLeft) * Math.sqrt(normRight)));
}

function buildOutputDelta(args, warnings) {
  if (args.embeddingA && args.embeddingB) {
    const vectorA = extractEmbeddingVector(readJson(args.embeddingA));
    const vectorB = extractEmbeddingVector(readJson(args.embeddingB));
    return {
      method: 'embedding_cosine',
      distance: cosineDistanceDense(vectorA, vectorB),
      details: {
        embedding_a_path: path.resolve(args.embeddingA),
        embedding_b_path: path.resolve(args.embeddingB),
        dimensions: vectorA.length,
      },
    };
  }

  if (args.completionA && args.completionB) {
    const textA = readText(args.completionA);
    const textB = readText(args.completionB);
    const tokensA = tokenize(textA);
    const tokensB = tokenize(textB);
    const vocabulary = jaccardSimilarity(tokensA, tokensB);
    const bigramSimilarity = multisetJaccard(ngrams(tokensA, 2), ngrams(tokensB, 2));
    const trigramSimilarity = multisetJaccard(ngrams(tokensA, 3), ngrams(tokensB, 3));
    const phrasingDistance = (0.4 * (1 - bigramSimilarity)) + (0.6 * (1 - trigramSimilarity));
    const idf = buildIdf([
      { tokens: unique(tokensA) },
      { tokens: unique(tokensB) },
    ]);
    const keywordSimilarity = cosineSimilaritySparse(tfidfVector(tokensA, idf), tfidfVector(tokensB, idf));
    const keywordDistance = 1 - keywordSimilarity;
    const proxyDistance =
      (DEFAULT_OUTPUT_PROXY_WEIGHTS.vocabulary * vocabulary.distance) +
      (DEFAULT_OUTPUT_PROXY_WEIGHTS.phrasing * phrasingDistance) +
      (DEFAULT_OUTPUT_PROXY_WEIGHTS.keyword * keywordDistance);

    warnings.push('Delta O was computed from a text proxy because no embedding vectors were provided.');

    return {
      method: 'text_proxy',
      distance: proxyDistance,
      details: {
        vocabulary_distance: vocabulary.distance,
        phrasing_distance: phrasingDistance,
        keyword_distance: keywordDistance,
      },
    };
  }

  return null;
}

function buildReport(args) {
  const warnings = [];
  const promptAPath = path.resolve(args.promptA);
  const promptBPath = path.resolve(args.promptB);
  const promptA = readText(promptAPath);
  const promptB = readText(promptBPath);

  const corpusPaths = args.corpus.length
    ? collectExplicitCorpus(args.corpus)
    : collectDefaultCorpus([promptAPath, promptBPath]);

  const promptDelta = buildPromptDelta(promptA, promptB, corpusPaths, args.weights);
  const outputDelta = buildOutputDelta(args, warnings);
  const deltaP = promptDelta.delta_p.composite.delta_p;
  const dd = outputDelta && deltaP > 0 ? outputDelta.distance / deltaP : null;

  if (outputDelta && deltaP === 0) {
    warnings.push('Delta P is zero, so DD is undefined.');
  }

  return {
    prompt_a_path: promptAPath,
    prompt_b_path: promptBPath,
    corpus: {
      document_count: corpusPaths.length,
      sample_paths: corpusPaths.slice(0, 12),
    },
    ...promptDelta,
    delta_o: outputDelta
      ? {
          method: outputDelta.method,
          distance: round(outputDelta.distance),
          details: outputDelta.details,
        }
      : null,
    dd: dd == null ? null : round(dd),
    warnings,
  };
}

function formatNumber(value) {
  if (value == null || !Number.isFinite(value)) return 'n/a';
  return value.toFixed(6);
}

function renderHuman(report) {
  const lines = [];
  lines.push('Prompt Differential');
  lines.push(`- prompt A: ${report.prompt_a_path}`);
  lines.push(`- prompt B: ${report.prompt_b_path}`);
  lines.push(`- corpus documents: ${report.corpus.document_count}`);
  lines.push(`- Delta P composite: ${formatNumber(report.delta_p.composite.delta_p)}`);
  lines.push(`- character shift: ${formatNumber(report.delta_p.character_shift.normalized_distance)}`);
  lines.push(`- vocabulary shift: ${formatNumber(report.delta_p.vocabulary_shift.jaccard_distance)}`);
  lines.push(`- phrasing shift: ${formatNumber(report.delta_p.phrasing_shift.combined_distance)}`);
  lines.push(`- keyword shift: ${formatNumber(report.delta_p.keyword_shift.tfidf_distance)}`);
  lines.push(`- dominant component: ${report.delta_p.composite.dominant_component}`);

  const keywordAdds = report.delta_p.keyword_shift.keyword_examples.added.slice(0, 5).map((item) => item.term);
  const keywordRemoves = report.delta_p.keyword_shift.keyword_examples.removed.slice(0, 5).map((item) => item.term);

  if (keywordAdds.length) lines.push(`- added keywords: ${keywordAdds.join(', ')}`);
  if (keywordRemoves.length) lines.push(`- removed keywords: ${keywordRemoves.join(', ')}`);

  if (report.delta_o) {
    lines.push(`- Delta O method: ${report.delta_o.method}`);
    lines.push(`- Delta O distance: ${formatNumber(report.delta_o.distance)}`);
    lines.push(`- DD: ${formatNumber(report.dd)}`);
  } else {
    lines.push('- Delta O: not computed');
  }

  if (report.warnings.length) {
    lines.push('- warnings:');
    for (const warning of report.warnings) {
      lines.push(`  - ${warning}`);
    }
  }

  return `${lines.join('\n')}\n`;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const report = buildReport(args);
  const json = `${JSON.stringify(report, null, 2)}\n`;

  if (args.write) {
    fs.writeFileSync(path.resolve(args.write), json);
  }

  if (args.json) {
    process.stdout.write(json);
    return;
  }

  process.stdout.write(renderHuman(report));
}

main();
