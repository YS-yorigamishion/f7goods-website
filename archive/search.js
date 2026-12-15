#!/usr/bin/env node
'use strict';

/**
 * Query the unified archive index from the command line.
 *
 *   node archive/search.js "七都 角色"
 *   node archive/search.js "箱庭" --source bilibili --limit 10 --json
 */

const db = require('./db');

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) {
      args._.push(token);
      continue;
    }
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) {
      args[key] = true;
    } else {
      args[key] = next;
      i += 1;
    }
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const query = args._.join(' ').trim();
  if (!query) {
    console.error('用法：node archive/search.js <关键词> [--source bilibili,tieba] [--limit 20] [--offset 0] [--json]');
    process.exitCode = 2;
    return;
  }
  const sources = typeof args.source === 'string'
    ? args.source.split(/[,，]/).map((s) => s.trim()).filter(Boolean)
    : [];
  const result = db.search(query, {
    sources,
    limit: args.limit ? Number(args.limit) : 20,
    offset: args.offset ? Number(args.offset) : 0,
  });
  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.log(`query=${result.query} total=${result.total} fts=${result.fts}`);
  for (const item of result.items) {
    const date = item.publishedAt ? item.publishedAt.slice(0, 10) : '----------';
    console.log(`[${item.source}/${item.type}] ${date} ${item.title}${item.author ? ` — ${item.author}` : ''}`);
    if (item.summary) console.log(`    ${item.summary.slice(0, 120)}`);
    if (item.url) console.log(`    ${item.url}`);
  }
}

if (require.main === module) {
  try {
    main();
  } catch (err) {
    console.error(`[archive] ${err.message}`);
    process.exitCode = 1;
  } finally {
    db.close();
  }
}
