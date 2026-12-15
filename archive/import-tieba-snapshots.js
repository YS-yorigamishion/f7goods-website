#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { setTimeout: sleep } = require('node:timers/promises');
const { parseArgs } = require('./crawl');
const archive = require('./db');

const DEFAULT_FORUM = '永远的7日之都';
const DATE_SOURCE = 'tieba-mobile-first-floor';

function captureTime(stamp) {
  const parts = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(stamp);
  if (!parts) return null;
  const [year, month, day, hour, minute, second] = parts.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  const reformatted = date.toISOString().slice(0, 19).replace(/[-T:]/g, '');
  return reformatted === stamp ? date.getTime() : null;
}

function normalizeCandidates(rows) {
  if (!Array.isArray(rows) || !rows.length) throw new Error('补档清单必须是非空 JSON 数组');
  const merged = new Map();
  for (const row of rows) {
    const id = String(row?.id ?? '');
    const captures = Array.isArray(row?.captures) ? row.captures : [];
    const references = Array.isArray(row?.references) ? row.references : [];
    if (!/^[1-9]\d*$/.test(id) || (!captures.length && !references.length) ||
      captures.some(stamp => typeof stamp !== 'string' || captureTime(stamp) === null) ||
      references.some(value => typeof value !== 'string' || !/^https?:\/\//i.test(value) || !URL.canParse(value))) {
      throw new Error('补档清单中有无效的帖子 ID、快照时间或引用链接');
    }
    const archiveTitle = captures.length && typeof row.archiveTitle === 'string' ? row.archiveTitle.trim() : '';
    const saved = merged.get(id);
    merged.set(id, { id, captures: [...new Set([...(saved?.captures || []), ...captures])].sort(),
      references: [...new Set([...(saved?.references || []), ...references])].sort(),
      archiveTitle: saved?.archiveTitle || archiveTitle });
  }
  return [...merged.values()].sort((a, b) => a.id.localeCompare(b.id));
}

async function fetchDetail(id) {
  const url = new URL('https://tieba.baidu.com/mg/p/getPbData');
  url.search = new URLSearchParams({ kz: id, pn: 1, rn: 10, only_post: 1 });
  const response = await fetch(url, {
    headers: { Accept: 'application/json' }, redirect: 'manual', signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) {
    const error = new Error(`帖子 ${id} 的百度详情返回 HTTP ${response.status}`);
    error.retryable = response.status >= 500;
    throw error;
  }
  const payload = await response.json().catch(() => null);
  if (!payload) throw new Error('百度详情没有返回 JSON');
  return payload;
}

function verify(payload, candidate, forum) {
  const { id, captures, references } = candidate;
  const code = Number(payload.errno ?? payload.error_code);
  if (code === 350008) return { reason: 'deleted-by-tieba' };
  if (code === 320002) return { reason: 'thread-not-found' };
  if (code === 2820106) return { reason: 'tieba-2820106' };
  if (code !== 0) throw new Error(`帖子 ${id} 的详情接口返回异常错误码 ${code}`);

  const data = payload.data;
  const thread = data?.thread;
  if (data?.forum?.name !== forum || String(thread?.id ?? '') !== id) return { reason: 'forum-or-id-mismatch' };
  const first = Array.isArray(data.post_list) ? data.post_list.find(post => Number(post?.floor) === 1) : null;
  const published = Number(thread.create_time);
  const liveTitle = [thread.title, first?.title].find(value => typeof value === 'string' && value.replace(/<[^>]+>/g, '').trim());
  const title = liveTitle || candidate.archiveTitle;
  if (!title) return { reason: 'missing-title' };
  const publishedAt = published * 1000;
  const latestPossible = captures.length ? captureTime(captures[0]) : Date.now();
  if (!Number.isSafeInteger(published) || published <= 0 || Number(first?.time) !== published || publishedAt > latestPossible) {
    return { reason: 'unverified-first-floor-date' };
  }
  const discovery = captures.length ? 'wayback-forum-list' : 'external-reference';
  return {
    item: {
      source: 'tieba', sourceId: id, type: 'thread', title: title.trim(),
      author: thread.author?.name_show || thread.author?.name || first.author?.name_show || first.author?.name || '',
      publishedAt, url: `https://tieba.baidu.com/p/${id}`, tags: ['贴吧', forum],
      extra: { forum, dateSource: DATE_SOURCE, discovery,
        ...(captures.length ? { captures } : {}), ...(references.length ? { references } : {}),
        ...(liveTitle ? {} : { titleSource: 'wayback-forum-list' }) },
    },
  };
}

function initialState() {
  return { next: 0, inserted: 0, backfilled: 0, alreadyDated: 0, unavailable: [], earliest: null, stop: null };
}

function summarize(forum, candidates, state) {
  const { next, earliest, unavailable, ...counts } = state;
  return { forum, candidates: candidates.length, processed: next, ...counts,
    unavailable, earliest: earliest === null ? null : new Date(earliest).toISOString() };
}

async function importSnapshots(rows, { forum = DEFAULT_FORUM, maxItems = Infinity, sleepMs = 4000, getDetail = fetchDetail, statusOnly = false } = {}) {
  const candidates = normalizeCandidates(rows);
  const identity = candidates.map(({ id, captures, references }) =>
    references.length ? { id, captures, references } : { id, captures });
  const hash = createHash('sha256').update(JSON.stringify([forum, identity])).digest('hex');
  const key = `tieba-wayback:v2:${hash}`;
  const saved = archive.getMeta(key);
  let state = saved ? JSON.parse(saved) : initialState();
  if (statusOnly || state.next >= candidates.length) return summarize(forum, candidates, state);

  const database = archive.open();
  database.pragma('busy_timeout = 5000');
  const find = database.prepare("SELECT uid, published_at, extra FROM items WHERE source_id = ? AND source = 'tieba'");
  const updateDate = database.prepare('UPDATE items SET published_at = ?, extra = ?, updated_at = ? WHERE uid = ? AND published_at IS NULL');
  const apply = database.transaction((candidate, verified) => {
    const existing = find.get(candidate.id);
    const next = { ...state, next: state.next + 1, stop: null };
    if (existing?.published_at != null) {
      next.alreadyDated++;
    } else if (verified?.item) {
      const { item } = verified;
      if (existing) {
        let extra;
        try { extra = JSON.parse(existing.extra); } catch { extra = {}; }
        next.backfilled += updateDate.run(item.publishedAt, JSON.stringify({ ...extra, ...item.extra }), Date.now(), existing.uid).changes;
      } else {
        next.inserted += archive.upsertItems([item]);
      }
      if (next.earliest === null || item.publishedAt < next.earliest) next.earliest = item.publishedAt;
    } else {
      next.unavailable = [...state.unavailable, { id: candidate.id, reason: verified?.reason || 'unverified-first-floor-date' }];
    }
    if (next.next === candidates.length) next.stop = 'end-of-manifest';
    archive.setMeta(key, JSON.stringify(next));
    return next;
  });

  let requestAt = 0;
  const request = async (id) => {
    for (let attempt = 0; ; attempt++) {
      const wait = requestAt + sleepMs - Date.now();
      if (wait > 0) await sleep(wait);
      requestAt = Date.now();
      try {
        return await getDetail(id);
      } catch (error) {
        if (attempt >= 1 || !(error.retryable || error.name === 'TimeoutError' || error.message === 'fetch failed')) throw error;
        await sleep(3000);
      }
    }
  };

  try {
    const end = Math.min(state.next + maxItems, candidates.length);
    while (state.next < end) {
      const candidate = candidates[state.next];
      const existing = find.get(candidate.id);
      const verified = existing?.published_at != null ? null : verify(await request(candidate.id), candidate, forum);
      state = apply.immediate(candidate, verified);
      if (state.next % 25 === 0) {
        console.log(`[tieba-wayback] ${state.next}/${candidates.length} checked, ${state.inserted} inserted, ${state.unavailable.length} unavailable`);
      }
    }
  } catch (error) {
    archive.setMeta(key, JSON.stringify({ ...state, stop: `paused: ${error.message}` }));
    throw error;
  }
  if (state.next < candidates.length) {
    state = { ...state, stop: 'item-budget' };
    archive.setMeta(key, JSON.stringify(state));
  }
  return summarize(forum, candidates, state);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('用法：node archive/import-tieba-snapshots.js --input 补档清单.json [--max-items 每次条数] [--status]');
    return;
  }
  if (typeof args.input !== 'string') throw new Error('缺少 --input 补档清单文件');
  const maxItems = Number(args['max-items'] ?? Infinity);
  if (args['max-items'] === true || (maxItems !== Infinity && (!Number.isSafeInteger(maxItems) || maxItems < 1))) {
    throw new Error('--max-items 必须为正整数');
  }
  const rows = JSON.parse(fs.readFileSync(args.input, 'utf8').replace(/^\uFEFF/, ''));
  console.log(JSON.stringify(await importSnapshots(rows, { maxItems, statusOnly: Boolean(args.status) })));
}

if (require.main === module) {
  main().catch(error => {
    console.error('[tieba-wayback]', error.message);
    process.exitCode = 1;
  }).finally(() => archive.close());
}

module.exports = { importSnapshots };
