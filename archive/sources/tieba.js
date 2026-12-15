'use strict';

/**
 * Tieba forum thread-list archive source.
 *
 * Uses the classic client endpoint (/c/f/frs/page) with the same signing
 * scheme as the Android app. Reading public forums still trips Baidu's risk
 * control without a logged-in cookie, so BDUSS must be supplied through
 * TIEBA_BDUSS (or --bduss) and is never stored in the index.
 *
 * Thread list is ordered by last reply, not creation time. Incremental runs
 * therefore catch active threads first; --start-page/--max-pages allow walking
 * deeper into the archive over time.
 */

const crypto = require('crypto');
const { upsertItems, getMeta, setMeta } = require('../db');

const SECRET = 'tiebaclient!!!';
const UA = 'bdtb for Android 8.2.2';
const ENDPOINT = 'https://c.tieba.baidu.com/c/f/frs/page';
const DEFAULT_FORUM = '永远的7日之都';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function extractBduss(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  const match = text.match(/(?:^|;\s*)BDUSS=([^;]+)/i);
  if (match) return match[1];
  return text;
}

function signParams(params, timestamp) {
  const sorted = Object.entries(params).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  let raw = '';
  let form = '';
  for (const [key, value] of sorted) {
    const encodedKey = encodeURIComponent(key);
    const encodedValue = encodeURIComponent(String(value));
    if (form) form += '&';
    form += `${encodedKey}=${encodedValue}`;
    raw += `${key}=${value}&`;
  }
  const sign = crypto.createHash('md5').update(`${raw}${SECRET}`).digest('hex');
  return `${form}&sign=${sign}`;
}

function buildRequestParams(kw, page, bduss) {
  const ts = String(Date.now());
  return {
    BDUSS: bduss,
    kw,
    pn: String(page),
    rn: '20',
    sort_type: '0',
    q_type: '2',
    st_type: 'tb_forumlist',
    with_group: '0',
    client_type: '2',
    client_version: '8.2.2',
    from: 'baidu_appstore',
    timestamp: ts,
    client_id: `wappc_${ts}_123`,
  };
}

function clean(value) {
  return String(value || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function parseThreads(payload, forumName) {
  const data = payload && payload.data;
  const list = data && Array.isArray(data.thread_list) ? data.thread_list : [];
  const items = [];
  for (const thread of list) {
    const id = String(thread.id || thread.tid || '').trim();
    if (!id) continue;
    const title = clean(thread.title || thread.subject || '');
    if (!title) continue;
    const author = clean(
      (thread.author && (thread.author.name || thread.author.name_show))
      || thread.author_name || thread.user_name || ''
    );
    const lastTime = toNumber(thread.last_time);
    const createTime = toNumber(thread.create_time);
    const tags = ['贴吧', forumName];
    if (thread.is_good || thread.is_good_thread) tags.push('精品');
    if (thread.is_top) tags.push('置顶');
    items.push({
      source: 'tieba',
      sourceId: id,
      type: 'thread',
      title,
      summary: clean(thread.abstract || thread.content || thread.first_post_content || ''),
      author,
      publishedAt: createTime || lastTime || null,
      url: `https://tieba.baidu.com/p/${id}`,
      cover: '',
      tags,
      extra: {
        forum: forumName,
        replyCount: toNumber(thread.reply_num),
        viewCount: toNumber(thread.view_num),
        lastReplyAt: lastTime || null,
        createTime: createTime || null,
        isGood: Boolean(thread.is_good || thread.is_good_thread),
        isTop: Boolean(thread.is_top),
      },
    });
  }
  return items;
}

async function requestPage(kw, page, bduss, retry = 0) {
  const params = buildRequestParams(kw, page, bduss);
  const form = signParams(params, params.timestamp);
  let response;
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'User-Agent': UA,
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: 'ka=open',
      },
      body: form,
      signal: AbortSignal.timeout(20000),
    });
  } catch (err) {
    if (retry < 2) {
      await sleep(3000 * (retry + 1));
      return requestPage(kw, page, bduss, retry + 1);
    }
    throw new Error(`tieba request failed: ${err.message}`);
  }
  const text = await response.text();
  if (response.status === 429 || response.status >= 500) {
    if (retry < 2) {
      await sleep(5000 * (retry + 1));
      return requestPage(kw, page, bduss, retry + 1);
    }
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`tieba returned HTTP ${response.status}: ${text.slice(0, 100)}`);
  }
  if (data.error_code && Number(data.error_code) !== 0) {
    const message = `tieba error ${data.error_code}: ${data.error_msg || '未知错误'}`;
    throw new Error(message);
  }
  return data;
}

async function crawlTieba(options = {}) {
  const forumName = String(options.forum || DEFAULT_FORUM).trim() || DEFAULT_FORUM;
  const bduss = extractBduss(options.bduss || process.env.TIEBA_BDUSS || '');
  if (!bduss) {
    throw new Error('缺少 TIEBA_BDUSS；设置环境变量后再运行贴吧归档');
  }
  const maxPages = Math.max(1, Number(options.maxPages) || 20);
  const startPage = Math.max(1, Number(options.startPage) || 1);
  const sleepMs = Math.max(400, Number(options.sleepMs) || 1500);
  const stats = { pages: 0, fetched: 0, upserted: 0, failedPages: 0, forum: forumName };
  const startedAt = Date.now();

  for (let page = startPage; page < startPage + maxPages; page += 1) {
    let payload;
    try {
      payload = await requestPage(forumName, page, bduss);
    } catch (err) {
      stats.failedPages += 1;
      console.warn(`[tieba] page ${page} failed: ${err.message}`);
      if (stats.pages === 0) throw err;
      break;
    }
    const items = parseThreads(payload, forumName);
    stats.pages += 1;
    stats.fetched += items.length;
    if (items.length) {
      upsertItems(items);
      stats.upserted += items.length;
    }
    console.log(`[tieba] page=${page} threads=${items.length} upserted=${items.length}`);
    if (items.length === 0) break;
    await sleep(sleepMs + Math.floor(Math.random() * 600));
  }

  if (stats.pages > 0) {
    setMeta('tieba:lastRunAt', new Date().toISOString());
    setMeta('tieba:lastStats', JSON.stringify(stats));
    setMeta('tieba:lastPage', String(startPage + stats.pages - 1));
  }
  stats.elapsedMs = Date.now() - startedAt;
  console.log(`[tieba] done pages=${stats.pages} fetched=${stats.fetched} failed=${stats.failedPages} elapsed=${(stats.elapsedMs / 1000).toFixed(1)}s`);
  return stats;
}

module.exports = {
  DEFAULT_FORUM,
  buildRequestParams,
  signParams,
  parseThreads,
  crawlTieba,
};
