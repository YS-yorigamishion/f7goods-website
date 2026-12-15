'use strict';

/**
 * Bilibili video archive crawler.
 *
 * The public web search API only exposes the first ~1000 hits for any one
 * query, so a single keyword can never enumerate a whole topic. We slice the
 * publication range into disjoint windows and recurse whenever a window is
 * still capped at 1000, then page each leaf window to completion.
 */

const crypto = require('crypto');
const { upsertItems, getMeta, setMeta } = require('../db');

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
  + '(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SEARCH_URL = 'https://api.bilibili.com/x/web-interface/wbi/search/type';
const NAV_URL = 'https://api.bilibili.com/x/web-interface/nav';
const COOKIE_URL = 'https://api.bilibili.com/x/frontend/finger/spi';
const PAGE_SIZE = 50;
const RESULT_CAP = 1000;
const MIXIN_TAB = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
  27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
  37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
  22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52,
];

const DEFAULT_KEYWORDS = ['永远的7日之都', '永远的七日之都', '7日之都', '七日之都'];

let wbiKeys = null;
let wbiExpire = 0;
let deviceCookie = null;
let cookieExpire = 0;
let lastRequestAt = 0;
let paceMs = 1200;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function log(...args) {
  console.log('[bilibili]', ...args);
}

async function pace() {
  const wait = lastRequestAt + paceMs - Date.now();
  if (wait > 0) await sleep(wait);
  lastRequestAt = Date.now();
}

async function fetchJson(url, headers = {}) {
  let response;
  try {
    response = await fetch(url, {
      headers: {
        'User-Agent': UA,
        Accept: 'application/json, text/plain, */*',
        'Accept-Language': 'zh-CN,zh;q=0.9',
        ...headers,
      },
      signal: AbortSignal.timeout(20000),
    });
  } catch (err) {
    const error = new Error(`request failed: ${err.message}`);
    error.retryable = true;
    throw error;
  }
  const text = await response.text();
  if (response.status === 412) {
    const error = new Error('Bilibili returned HTTP 412 (risk control)');
    error.retryable = true;
    throw error;
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`HTTP ${response.status}: ${text.slice(0, 120)}`);
  }
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status} ${data.message || ''}`);
    error.retryable = response.status === 429 || response.status >= 500;
    throw error;
  }
  return data;
}

async function ensureKeys() {
  if (wbiKeys && Date.now() < wbiExpire) return wbiKeys;
  const data = await fetchJson(NAV_URL, { Referer: 'https://www.bilibili.com/' });
  const wbi = data && data.data && data.data.wbi_img;
  if (!wbi || !wbi.img_url || !wbi.sub_url) {
    throw new Error('cannot get wbi_img from nav');
  }
  const keyFromUrl = (url) => url.slice(url.lastIndexOf('/') + 1).split('.')[0];
  wbiKeys = { img: keyFromUrl(wbi.img_url), sub: keyFromUrl(wbi.sub_url) };
  wbiExpire = Date.now() + 20 * 60 * 1000;
  return wbiKeys;
}

async function ensureCookie() {
  if (deviceCookie && Date.now() < cookieExpire) return deviceCookie;
  try {
    const data = await fetchJson(COOKIE_URL);
    if (data && data.data && data.data.b_3) {
      deviceCookie = `buvid3=${data.data.b_3}; buvid4=${data.data.b_4 || ''}`;
      cookieExpire = Date.now() + 30 * 60 * 1000;
    }
  } catch (err) {
    console.warn('[bilibili] anonymous device cookie unavailable:', err.message);
    deviceCookie = '';
    cookieExpire = Date.now() + 60 * 1000;
  }
  return deviceCookie;
}

function signParams(params, keys) {
  const raw = keys.img + keys.sub;
  const mixin = MIXIN_TAB.map((index) => raw[index] || '').join('').slice(0, 32);
  const wts = Math.floor(Date.now() / 1000);
  const query = Object.keys(params)
    .sort()
    .map((key) => {
      const value = String(params[key]).replace(/[!'()*]/g, '');
      return `${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
    })
    .join('&') + `&wts=${wts}`;
  const wRid = crypto.createHash('md5').update(query + mixin).digest('hex');
  return `${query}&w_rid=${wRid}`;
}

async function searchPage({ keyword, beginSec, endSec, page }) {
  const keys = await ensureKeys();
  const cookie = await ensureCookie();
  const params = {
    search_type: 'video',
    keyword,
    page,
    page_size: PAGE_SIZE,
    order: 'pubdate',
    platform: 'pc',
    web_location: 1430654,
  };
  if (Number.isFinite(beginSec)) params.pubtime_begin_s = beginSec;
  if (Number.isFinite(endSec)) params.pubtime_end_s = endSec;
  const query = signParams(params, keys);
  const url = `${SEARCH_URL}?${query}`;
  const headers = {
    Referer: `https://search.bilibili.com/video?keyword=${encodeURIComponent(keyword)}`,
    Origin: 'https://search.bilibili.com',
    ...(cookie ? { Cookie: cookie } : {}),
  };
  await pace();
  const data = await fetchJson(url, headers);
  if (data.code === -412) {
    const error = new Error('Bilibili search returned code -412 (risk control)');
    error.retryable = true;
    throw error;
  }
  if (data.code !== 0) {
    throw new Error(`Bilibili search code=${data.code} ${data.message || ''}`);
  }
  const payload = data.data || {};
  if (payload.v_voucher) {
    const error = new Error('Bilibili search returned v_voucher (risk control)');
    error.retryable = true;
    throw error;
  }
  return payload;
}

async function withRetry(label, fn) {
  let lastError;
  for (let attempt = 0; attempt <= 4; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === 4 || !err.retryable) break;
      const backoff = Math.min(3000 * (2 ** attempt), 60000)
        + Math.floor(Math.random() * 1000);
      console.warn(`[bilibili] ${label} failed (${err.message}), retry in ${backoff}ms`);
      await sleep(backoff);
    }
  }
  throw lastError;
}

function toInt(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(String(value).replace(/,/g, ''));
  return Number.isFinite(num) ? Math.round(num) : null;
}

function normalizeVideo(raw) {
  const bvid = String(raw.bvid || '').trim();
  const aid = String(raw.aid || raw.id || '').trim();
  const sourceId = bvid || aid;
  if (!sourceId) return null;
  const pic = String(raw.pic || '');
  return {
    source: 'bilibili',
    sourceId,
    type: 'video',
    title: raw.title || '',
    summary: raw.description || raw.desc || '',
    author: raw.author || '',
    publishedAt: raw.pubdate || raw.senddate || null,
    url: bvid ? `https://www.bilibili.com/video/${bvid}` : (raw.arcurl || ''),
    cover: pic.startsWith('//') ? `https:${pic}` : pic,
    tags: String(raw.tag || ''),
    extra: {
      aid,
      mid: raw.mid || null,
      play: toInt(raw.play),
      like: toInt(raw.like),
      favorites: toInt(raw.favorites),
      danmaku: toInt(raw.danmaku),
      review: toInt(raw.review),
      duration: raw.duration || null,
      typename: raw.typename || '',
    },
  };
}

async function ingestPage(payload, stats) {
  const rawItems = Array.isArray(payload.result) ? payload.result : [];
  const items = rawItems.map(normalizeVideo).filter(Boolean);
  if (items.length) upsertItems(items);
  stats.fetched += rawItems.length;
  stats.upserted += items.length;
  return items.length;
}

async function crawlWindow(keyword, beginSec, endSec, options, stats, depth = 0) {
  if (endSec <= beginSec) return;
  const label = `${keyword} ${new Date(beginSec * 1000).toISOString().slice(0, 10)}..`
    + `${new Date(endSec * 1000).toISOString().slice(0, 10)}`;
  let payload;
  try {
    payload = await withRetry(label, () => searchPage({
      keyword,
      beginSec,
      endSec,
      page: 1,
    }));
  } catch (err) {
    console.warn(`[bilibili] skip ${label}: ${err.message}`);
    stats.failedWindows += 1;
    return;
  }

  const total = Number(payload.numResults) || 0;
  const span = endSec - beginSec;
  const canSplit = total >= RESULT_CAP && span > options.minWindowSeconds;
  if (canSplit) {
    const mid = beginSec + Math.floor(span / 2);
    log(`${label} capped at ${RESULT_CAP}, splitting (depth ${depth + 1})`);
    await crawlWindow(keyword, beginSec, mid, options, stats, depth + 1);
    await crawlWindow(keyword, mid, endSec, options, stats, depth + 1);
    return;
  }

  const maxPages = total >= RESULT_CAP
    ? Math.ceil(RESULT_CAP / PAGE_SIZE)
    : Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageCount = Math.min(50, maxPages);
  log(`${label} total=${total} pages=${pageCount}${total >= RESULT_CAP ? ' (window too small to split; capped)' : ''}`);

  if (total >= RESULT_CAP) stats.truncatedWindows += 1;
  try {
    await ingestPage(payload, stats);
    for (let page = 2; page <= pageCount; page += 1) {
      const pagePayload = await withRetry(`${label} p${page}`, () => searchPage({
        keyword,
        beginSec,
        endSec,
        page,
      }));
      await ingestPage(pagePayload, stats);
    }
    stats.windows += 1;
  } catch (err) {
    stats.failedWindows += 1;
    console.warn(`[bilibili] page loop failed for ${label}: ${err.message}`);
  }
}

function parseDate(value, endOfDay = false) {
  if (value instanceof Date) return value;
  const text = String(value || '').trim();
  if (!text) return new Date();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const [year, month, day] = text.split('-').map(Number);
    return new Date(Date.UTC(
      year, month - 1, day,
      endOfDay ? 23 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 59 : 0
    ));
  }
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) throw new Error(`invalid date: ${text}`);
  return date;
}

function defaultFromDate() {
  return '2016-01-01';
}

async function crawlBilibili(options = {}) {
  const keywords = (Array.isArray(options.keywords) && options.keywords.length
    ? options.keywords
    : DEFAULT_KEYWORDS)
    .map((keyword) => String(keyword).trim())
    .filter(Boolean);
  if (!keywords.length) throw new Error('no keywords');

  paceMs = Number(options.sleepMs) >= 200 ? Number(options.sleepMs) : 1200;
  const fromDate = parseDate(options.from || defaultFromDate());
  const toDate = parseDate(options.to || new Date(), true);
  const windowMs = Math.max(1, Number(options.windowDays) || 30) * 86400 * 1000;
  const optionsForCrawl = {
    minWindowSeconds: Math.max(60, Number(options.minWindowSeconds) || 3600),
  };
  const fromSec = Math.floor(fromDate.getTime() / 1000);
  const toSec = Math.floor(toDate.getTime() / 1000);
  if (toSec <= fromSec) throw new Error('"to" must be after "from"');

  let incrementalStart = fromSec;
  if (options.incremental) {
    const last = Number(getMeta('bilibili:lastEndSec'));
    if (Number.isFinite(last) && last > 0) {
      const overlap = Math.max(0, Number(options.overlapDays ?? 2)) * 86400;
      incrementalStart = Math.max(fromSec, Math.floor(last - overlap));
      log(`incremental from ${new Date(incrementalStart * 1000).toISOString()} (last=${new Date(last * 1000).toISOString()})`);
    }
  }

  const stats = {
    fetched: 0,
    upserted: 0,
    windows: 0,
    failedWindows: 0,
    truncatedWindows: 0,
    keywords: keywords.length,
  };
  const startedAt = Date.now();
  log(`keywords=${keywords.length} range=${new Date(incrementalStart * 1000).toISOString()}..${toDate.toISOString()} pace=${paceMs}ms`);

  let rangeComplete = true;
  for (const keyword of keywords) {
    let cursor = incrementalStart;
    while (cursor < toSec) {
      const end = Math.min(cursor + windowMs, toSec);
      await crawlWindow(keyword, cursor, end, optionsForCrawl, stats);
      cursor = end;
      if (options.maxWindows && stats.windows >= Number(options.maxWindows)) {
        log(`maxWindows=${options.maxWindows} reached, stopping early`);
        rangeComplete = false;
        break;
      }
    }
    if (options.maxWindows && stats.windows >= Number(options.maxWindows)) break;
  }

  if (!options.dryRun) {
    // Never move the incremental watermark past failed or skipped windows.
    if (rangeComplete && stats.failedWindows === 0 && stats.truncatedWindows === 0) {
      setMeta('bilibili:lastEndSec', String(toSec));
    }
    setMeta('bilibili:lastRunAt', new Date().toISOString());
    setMeta('bilibili:lastStats', JSON.stringify(stats));
  }
  stats.elapsedMs = Date.now() - startedAt;
  log(`done fetched=${stats.fetched} upserted=${stats.upserted} windows=${stats.windows} failed=${stats.failedWindows} truncated=${stats.truncatedWindows} elapsed=${(stats.elapsedMs / 1000).toFixed(1)}s`);
  return stats;
}

module.exports = {
  DEFAULT_KEYWORDS,
  crawlBilibili,
  searchPage,
};
