#!/usr/bin/env node
'use strict';

/**
 * Archive crawler CLI.
 *
 *   node archive/crawl.js own
 *   node archive/crawl.js bilibili --keywords "永远的7日之都,永远的七日之都"
 *       --from 2016-01-01 --to 2026-12-15 --window-days 30
 *   node archive/crawl.js bilibili --incremental
 *   node archive/crawl.js tieba --forum 永远的7日之都 --max-pages 20
 *   node archive/crawl.js stats
 */

const { crawlBilibili, DEFAULT_KEYWORDS } = require('./sources/bilibili');
const { crawlTieba, DEFAULT_FORUM } = require('./sources/tieba');
const { crawlOwn } = require('./sources/own');
const db = require('./db');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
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

function printStats() {
  const stats = db.stats();
  console.log(JSON.stringify(stats, null, 2));
}

async function main() {
  const [command = 'help', ...rest] = process.argv.slice(2);
  const args = parseArgs(rest);

  if (command === 'help' || command === '--help' || command === '-h') {
    console.log('用法：node archive/crawl.js <own|bilibili|tieba|stats> [options]');
    console.log('bilibili 选项：--keywords a,b --from YYYY-MM-DD --to YYYY-MM-DD --window-days 30 --incremental');
    console.log(`默认关键词：${DEFAULT_KEYWORDS.join('、')}`);
    console.log(`贴吧默认吧名：${DEFAULT_FORUM}（需要 TIEBA_BDUSS 环境变量）`);
    return;
  }

  if (command === 'stats') {
    printStats();
    return;
  }

  if (command === 'own') {
    const result = await crawlOwn();
    console.log(JSON.stringify(result));
    return;
  }

  if (command === 'bilibili') {
    const keywords = typeof args.keywords === 'string'
      ? args.keywords.split(/[,，]/).map((keyword) => keyword.trim()).filter(Boolean)
      : DEFAULT_KEYWORDS;
    const result = await crawlBilibili({
      keywords,
      from: args.from || undefined,
      to: args.to || undefined,
      windowDays: args['window-days'] ? Number(args['window-days']) : undefined,
      minWindowSeconds: args['min-window-seconds'] ? Number(args['min-window-seconds']) : undefined,
      sleepMs: args['sleep-ms'] ? Number(args['sleep-ms']) : undefined,
      incremental: Boolean(args.incremental),
      overlapDays: args['overlap-days'] ? Number(args['overlap-days']) : undefined,
      maxWindows: args['max-windows'] ? Number(args['max-windows']) : undefined,
      dryRun: Boolean(args['dry-run']),
    });
    console.log(JSON.stringify(result));
    return;
  }

  if (command === 'tieba') {
    const result = await crawlTieba({
      forum: args.forum || DEFAULT_FORUM,
      startPage: args['start-page'] ? Number(args['start-page']) : undefined,
      maxPages: args['max-pages'] ? Number(args['max-pages']) : undefined,
      sleepMs: args['sleep-ms'] ? Number(args['sleep-ms']) : undefined,
      bduss: args.bduss || undefined,
    });
    console.log(JSON.stringify(result));
    return;
  }

  console.error(`未知命令：${command}`);
  process.exitCode = 2;
}

if (require.main === module) {
  main().then(() => {
    db.close();
  }).catch((err) => {
    console.error(`[archive] ${err.message}`);
    try { db.close(); } catch {}
    process.exitCode = 1;
  });
}

module.exports = { parseArgs };
