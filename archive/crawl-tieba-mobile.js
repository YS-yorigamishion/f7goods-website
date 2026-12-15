#!/usr/bin/env node
'use strict';

const { setTimeout: sleep } = require('node:timers/promises');
const { parseArgs } = require('./crawl');
const archive = require('./db');

const DEFAULT_FORUM = '永远的7日之都';
const PAGE_SIZE = 100;
const HOME_REFRESH_PAGES = 50;
const DATE_SOURCE = 'tieba-mobile-create-time';

function keyFor(forum) {
  return `tieba-mobile:v1:${forum}:${PAGE_SIZE}`;
}

function readState(key) {
  const saved = archive.getMeta(key);
  return saved ? JSON.parse(saved) : {
    nextPage: 1, pages: 0, unique: 0, inserted: 0, backfilled: 0,
    skipped: 0, earliest: null, homepage: [], done: false,
  };
}

function timestamp(value) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number <= 0) return null;
  const millis = number < 100000000000 ? number * 1000 : number;
  return Number.isFinite(new Date(millis).getTime()) ? millis : null;
}

function threadId(thread) {
  const id = String(thread?.id ?? '');
  return /^[1-9]\d*$/.test(id) ? id : null;
}

function normalizeThread(thread, id, forum) {
  const publishedAt = timestamp(thread.create_time);
  const title = typeof thread.title === 'string' ? thread.title : '';
  return {
    source: 'tieba', sourceId: id, type: 'thread', title,
    summary: Array.isArray(thread.abstract) ? thread.abstract.map(part => part?.text || '').join(' ') : '',
    author: thread.author?.name_show || thread.author?.name || '',
    publishedAt, url: `https://tieba.baidu.com/p/${id}`, tags: ['贴吧', forum],
    extra: {
      forum, replyCount: Number(thread.reply_num) || 0,
      lastReplyAt: timestamp(thread.last_time_int), isTop: Boolean(Number(thread.is_top)),
      ...(publishedAt ? { dateSource: DATE_SOURCE } : {}),
    },
  };
}

function hasSamePosts(ids, reference) {
  if (!ids.length || !reference.length) return false;
  const baseline = new Set(reference);
  const overlap = ids.filter(id => baseline.has(id)).length;
  return overlap >= Math.ceil(Math.max(ids.length, reference.length) * 0.8);
}

async function fetchPage(forum, page) {
  const url = new URL('https://tieba.baidu.com/mg/f/getFrsData');
  url.search = new URLSearchParams({ kw: forum, pn: page, rn: PAGE_SIZE, sort_type: 0 });
  const response = await fetch(url, {
    headers: { Accept: 'application/json' }, redirect: 'manual', signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const error = new Error(`百度列表返回 HTTP ${response.status}`);
    error.retryable = response.status >= 500;
    throw error;
  }
  const payload = await response.json().catch(() => null);
  if (!payload || Number(payload.errno) !== 0) {
    throw new Error(payload ? `百度列表返回错误码 ${String(payload.errno)}` : '百度列表没有返回 JSON');
  }
  return payload.data;
}

function inspectPage(data, forum, page) {
  if (data?.forum?.name !== forum || !Array.isArray(data.thread_list) || !data.page) {
    throw new Error(`第 ${page} 页的吧名或列表结构发生变化`);
  }
  const threads = new Map();
  for (const thread of data.thread_list) {
    const id = threadId(thread);
    if (id && !threads.has(id)) threads.set(id, thread);
  }
  if (!threads.size && data.thread_list.length) throw new Error(`第 ${page} 页没有可读的帖子 ID`);
  return { threads, ids: [...threads.keys()], meta: data.page };
}

function createWriter(database, key, forum) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS tieba_mobile_seen (
      crawl_key TEXT NOT NULL,
      source_id TEXT NOT NULL,
      PRIMARY KEY (crawl_key, source_id)
    ) WITHOUT ROWID
  `);
  const markSeen = database.prepare('INSERT OR IGNORE INTO tieba_mobile_seen VALUES (?, ?)');
  const find = database.prepare("SELECT uid, published_at, extra FROM items WHERE source_id = ? AND source = 'tieba'");
  const saveDate = database.prepare('UPDATE items SET published_at = ?, extra = ?, updated_at = ? WHERE uid = ? AND published_at IS NULL');
  return database.transaction((page, state, pn) => {
    const next = { ...state, pages: state.pages + 1, nextPage: pn + 1, lastPage: pn, stop: null };
    const additions = [];
    for (const [id, thread] of page.threads) {
      const item = normalizeThread(thread, id, forum);
      const existing = find.get(id);
      if (!existing) {
        // A missing or invalid title should leave no half-created archive item.
        if (!item.title.trim() || !item.title.replace(/<[^>]+>/g, '').trim()) {
          next.skipped++;
          continue;
        }
        additions.push(item);
      } else if (existing.published_at === null && item.publishedAt !== null) {
        let extra;
        try { extra = JSON.parse(existing.extra); } catch { extra = {}; }
        const changes = saveDate.run(item.publishedAt, JSON.stringify({ ...extra, dateSource: DATE_SOURCE }), Date.now(), existing.uid);
        next.backfilled += changes.changes;
      }
      next.unique += markSeen.run(key, id).changes;
      const recorded = existing?.published_at ?? item.publishedAt;
      if (recorded !== null && (next.earliest === null || recorded < next.earliest)) next.earliest = recorded;
    }
    next.inserted += archive.upsertItems(additions);
    if (Number(page.meta.has_more) === 0) {
      next.done = true;
      next.stop = 'end-of-list';
    }
    archive.setMeta(key, JSON.stringify(next));
    return next;
  });
}

function report(forum, state) {
  const { homepage, earliest, ...progress } = state;
  return { forum, ...progress, earliest: earliest === null ? null : new Date(earliest).toISOString() };
}

async function crawlMobileTieba({ forum = DEFAULT_FORUM, maxPages = Infinity, sleepMs = 1250, getPage = fetchPage } = {}) {
  const database = archive.open();
  database.pragma('busy_timeout = 5000');
  const key = keyFor(forum);
  let state = readState(key);
  if (state.done) return report(forum, state);
  const write = createWriter(database, key, forum);
  let previousRequestAt = 0;
  let lastGoodIds = [];
  const request = async (pn) => {
    for (let attempt = 0; ; attempt++) {
      const wait = previousRequestAt + sleepMs - Date.now();
      if (wait > 0) await sleep(wait);
      previousRequestAt = Date.now();
      try {
        return inspectPage(await getPage(forum, pn), forum, pn);
      } catch (error) {
        const transportFailure = error.name === 'TimeoutError' ||
          (error.name === 'TypeError' && error.message === 'fetch failed');
        if (attempt >= 2 || !(error.retryable || transportFailure)) throw error;
        console.warn(`[tieba-mobile] 第 ${pn} 页请求失败，重试 ${attempt + 1}/2`);
        await sleep(3000 * (attempt + 1));
      }
    }
  };
  const stop = (reason, done = false) => {
    state = { ...state, stop: reason, done };
    archive.setMeta(key, JSON.stringify(state));
    return report(forum, state);
  };

  let home;
  const repeatsHome = (ids) => hasSamePosts(ids, home.ids) || hasSamePosts(ids, state.homepage);
  try {
    home = await request(1);
    if (!home.ids.length) throw new Error('首页没有可读数据');
    for (let count = 0; count < maxPages && !state.done; count++) {
      const pn = state.nextPage;
      if (pn > 1 && pn % HOME_REFRESH_PAGES === 0) {
        const fresh = await request(1);
        if (fresh.ids.length) home = fresh;
      }
      let page = pn === 1 ? home : await request(pn);
      if (pn > 1 && repeatsHome(page.ids)) return stop('repeated-homepage', true);
      if (hasSamePosts(page.ids, lastGoodIds)) {
        page = await request(pn);
        if (repeatsHome(page.ids)) return stop('repeated-homepage', true);
        if (hasSamePosts(page.ids, lastGoodIds)) return stop('repeated-previous-page');
      }
      if (Number(page.meta.current_page) !== pn) throw new Error(`请求第 ${pn} 页，接口报告第 ${page.meta.current_page} 页`);
      if (!page.ids.length) {
        if (Number(page.meta.has_more) === 0) return stop('end-of-list', true);
        throw new Error(`第 ${pn} 页为空，但接口仍报告有下一页`);
      }
      state = write.immediate(page, { ...state, homepage: state.homepage.length ? state.homepage : home.ids }, pn);
      lastGoodIds = page.ids;
      if (pn % 25 === 0 || pn <= 2) console.log('[tieba-mobile]', JSON.stringify(report(forum, state)));
    }
  } catch (error) {
    stop(`paused: ${error.message}`);
    throw error;
  }
  return state.done ? report(forum, state) : stop('page-budget');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const forum = String(args.forum || DEFAULT_FORUM).trim();
  if (args.help) {
    console.log('用法：node archive/crawl-tieba-mobile.js [--forum 吧名] [--max-pages 每次页数] [--status]');
    return;
  }
  if (!forum) throw new Error('缺少贴吧名');
  if (args.status) {
    console.log(JSON.stringify(report(forum, readState(keyFor(forum)))));
    return;
  }
  const maxPages = Number(args['max-pages'] ?? Infinity);
  if (args['max-pages'] === true || (maxPages !== Infinity && (!Number.isSafeInteger(maxPages) || maxPages < 1))) {
    throw new Error('--max-pages 必须为正整数');
  }
  console.log(JSON.stringify(await crawlMobileTieba({ forum, maxPages })));
}

if (require.main === module) {
  main().catch(error => {
    console.error('[tieba-mobile]', error.message);
    process.exitCode = 1;
  }).finally(() => archive.close());
}

module.exports = { crawlMobileTieba };
