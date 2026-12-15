'use strict';

/**
 * Unified archive index.
 *
 * One SQLite file under data/archive/index.db stores every source in the same
 * shape. Source-specific modules only need to hand over a normalized record:
 *
 *   {
 *     source: 'bilibili' | 'tieba' | 'own' | ...,
 *     sourceId: 'BV...' | '123456' | 'work:...',
 *     type: 'video' | 'thread' | 'work' | 'event' | ...,
 *     title, summary, author, publishedAt (Date | string | number), url, cover,
 *     tags: string[], extra: object
 *   }
 */

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DB_PATH = process.env.ARCHIVE_DB_PATH
  || path.join(__dirname, '..', 'data', 'archive', 'index.db');

let db = null;
let ftsEnabled = false;
let statements = null;

function ensureDir(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
}

function open() {
  if (db) return db;
  ensureDir(DB_PATH);
  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('temp_store = MEMORY');
  db.pragma('cache_size = -32000'); // ~32 MB page cache; keeps the 2 GB host comfortable

  db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      uid TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      type TEXT NOT NULL,
      source_id TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      author TEXT NOT NULL DEFAULT '',
      published_at INTEGER,
      url TEXT NOT NULL DEFAULT '',
      cover TEXT NOT NULL DEFAULT '',
      tags TEXT NOT NULL DEFAULT '[]',
      extra TEXT NOT NULL DEFAULT '{}',
      first_seen INTEGER NOT NULL,
      last_seen INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_items_source ON items(source);
    CREATE INDEX IF NOT EXISTS idx_items_published ON items(published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_items_source_id ON items(source, source_id);
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  try {
    db.exec(`
      CREATE VIRTUAL TABLE IF NOT EXISTS items_fts USING fts5(
        uid UNINDEXED,
        title,
        summary,
        author,
        tags,
        content='items',
        content_rowid='rowid',
        tokenize='trigram'
      );
      CREATE TRIGGER IF NOT EXISTS items_ai AFTER INSERT ON items BEGIN
        INSERT INTO items_fts(rowid, uid, title, summary, author, tags)
        VALUES (new.rowid, new.uid, new.title, new.summary, new.author, new.tags);
      END;
      CREATE TRIGGER IF NOT EXISTS items_ad AFTER DELETE ON items BEGIN
        INSERT INTO items_fts(items_fts, rowid, uid, title, summary, author, tags)
        VALUES ('delete', old.rowid, old.uid, old.title, old.summary, old.author, old.tags);
      END;
      CREATE TRIGGER IF NOT EXISTS items_au AFTER UPDATE ON items BEGIN
        INSERT INTO items_fts(items_fts, rowid, uid, title, summary, author, tags)
        VALUES ('delete', old.rowid, old.uid, old.title, old.summary, old.author, old.tags);
        INSERT INTO items_fts(rowid, uid, title, summary, author, tags)
        VALUES (new.rowid, new.uid, new.title, new.summary, new.author, new.tags);
      END;
    `);
    ftsEnabled = true;
  } catch (err) {
    console.warn('[archive] FTS5 unavailable, falling back to LIKE search:', err.message);
    ftsEnabled = false;
  }

  statements = {
    upsert: db.prepare(`
      INSERT INTO items (
        uid, source, type, source_id, title, summary, author,
        published_at, url, cover, tags, extra, first_seen, last_seen, updated_at
      ) VALUES (
        @uid, @source, @type, @source_id, @title, @summary, @author,
        @published_at, @url, @cover, @tags, @extra, @first_seen, @last_seen, @updated_at
      )
      ON CONFLICT(uid) DO UPDATE SET
        type = excluded.type,
        title = excluded.title,
        summary = excluded.summary,
        author = excluded.author,
        published_at = excluded.published_at,
        url = excluded.url,
        cover = excluded.cover,
        tags = excluded.tags,
        extra = excluded.extra,
        last_seen = excluded.last_seen,
        updated_at = excluded.updated_at
    `),
    metaGet: db.prepare('SELECT value FROM meta WHERE key = ?'),
    metaSet: db.prepare(`
      INSERT INTO meta (key, value) VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `),
  };

  return db;
}

function decodeEntities(value) {
  return String(value || '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

function cleanText(value, max) {
  let text = decodeEntities(value)
    .replace(/<em\s+class=["']keyword["']>/gi, '')
    .replace(/<\/em>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (max && text.length > max) text = text.slice(0, max);
  return text;
}

function toMillis(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') {
    // Bilibili timestamps arrive in seconds; already-millisecond values are huge.
    if (value > 0 && value < 100000000000) return Math.round(value * 1000);
    return Math.round(value);
  }
  const num = Number(value);
  if (Number.isFinite(num) && String(value).trim() !== '') {
    return num > 0 && num < 100000000000 ? Math.round(num * 1000) : Math.round(num);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.getTime();
}

function normalizeTags(tags) {
  if (Array.isArray(tags)) {
    return tags.map((tag) => cleanText(tag, 80)).filter(Boolean);
  }
  return String(tags || '')
    .split(/[,，]/)
    .map((tag) => cleanText(tag, 80))
    .filter(Boolean);
}

function normalizeItem(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('item must be an object');
  const source = cleanText(raw.source, 40).toLowerCase();
  const sourceId = cleanText(raw.sourceId ?? raw.id, 160);
  if (!source || !sourceId) throw new Error('item needs source and sourceId');
  const title = cleanText(raw.title, 300);
  if (!title) throw new Error(`item ${source}:${sourceId} has no title`);
  const now = Date.now();
  const extra = raw.extra && typeof raw.extra === 'object' ? raw.extra : {};
  return {
    uid: `${source}:${sourceId}`,
    source,
    type: cleanText(raw.type || 'item', 40),
    source_id: sourceId,
    title,
    summary: cleanText(raw.summary, 1000),
    author: cleanText(raw.author, 200),
    published_at: toMillis(raw.publishedAt),
    url: String(raw.url || '').slice(0, 1000),
    cover: String(raw.cover || '').slice(0, 1000),
    tags: JSON.stringify(normalizeTags(raw.tags).slice(0, 30)),
    extra: JSON.stringify(extra),
    first_seen: now,
    last_seen: now,
    updated_at: now,
  };
}

function upsertItems(items) {
  if (!Array.isArray(items) || items.length === 0) return 0;
  open();
  const rows = items.map(normalizeItem);
  const tx = db.transaction((batch) => {
    for (const row of batch) statements.upsert.run(row);
  });
  tx(rows);
  return rows.length;
}

function setMeta(key, value) {
  open();
  statements.metaSet.run(String(key), String(value));
}

function getMeta(key) {
  open();
  const row = statements.metaGet.get(String(key));
  return row ? row.value : null;
}

function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

// published_at is stored as an epoch-millisecond value. Calendar days are
// grouped in China Standard Time so the archive page and the crawler agree
// on dates such as 2026-12-15.
const ARCHIVE_TZ_OFFSET_MS = 8 * 60 * 60 * 1000;

function monthRange(month) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(month || ''));
  if (!match) return null;
  const year = Number(match[1]);
  const mon = Number(match[2]);
  return {
    month: `${year}-${String(mon).padStart(2, '0')}`,
    start: Date.UTC(year, mon - 1, 1) - ARCHIVE_TZ_OFFSET_MS,
    end: Date.UTC(year, mon, 1) - ARCHIVE_TZ_OFFSET_MS,
  };
}

function dayRange(day) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
  if (!match) return null;
  const year = Number(match[1]);
  const mon = Number(match[2]);
  const date = Number(match[3]);
  const check = new Date(Date.UTC(year, mon - 1, date));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== mon - 1 || check.getUTCDate() !== date) return null;
  const start = Date.UTC(year, mon - 1, date) - ARCHIVE_TZ_OFFSET_MS;
  return {
    date: `${year}-${String(mon).padStart(2, '0')}-${String(date).padStart(2, '0')}`,
    start,
    end: start + 24 * 60 * 60 * 1000,
  };
}

function hydrate(row) {
  if (!row) return null;
  let tags = [];
  let extra = {};
  try { tags = JSON.parse(row.tags || '[]'); } catch { tags = []; }
  try { extra = JSON.parse(row.extra || '{}'); } catch { extra = {}; }
  return {
    uid: row.uid,
    source: row.source,
    type: row.type,
    id: row.source_id,
    title: row.title,
    summary: row.summary,
    author: row.author,
    publishedAt: row.published_at ? new Date(row.published_at).toISOString() : null,
    url: row.url,
    cover: row.cover,
    tags,
    extra,
  };
}

function search(query, options = {}) {
  const q = cleanText(query, 200);
  const limit = Math.min(Math.max(Number(options.limit) || 20, 1), 50);
  const offset = Math.min(Math.max(Number(options.offset) || 0, 0), 100000);
  const date = options.date ? dayRange(options.date) : null;
  if (options.date && !date) throw new Error('invalid date');
  if (!q && !date) return { query: '', date: null, total: 0, items: [], fts: ftsEnabled };
  open();

  const sources = Array.isArray(options.sources)
    ? options.sources.map((s) => String(s).trim().toLowerCase()).filter(Boolean)
    : [];
  const sourceClause = sources.length
    ? ` AND i.source IN (${sources.map((_, i) => `@s${i}`).join(',')})`
    : '';
  const sourceParams = {};
  sources.forEach((source, i) => { sourceParams[`s${i}`] = source; });
  const dateClause = date ? ' AND i.published_at >= @dateStart AND i.published_at < @dateEnd' : '';
  const dateParams = date ? { dateStart: date.start, dateEnd: date.end } : {};

  // FTS5 trigram needs at least three characters; short queries (e.g. "七都")
  // fall through to a LIKE scan, which is fine at this archive's size.
  const terms = q.split(/\s+/).filter(Boolean);
  if (ftsEnabled && terms.length === 1 && q.length >= 3) {
    try {
      const match = `"${q.replace(/"/g, '""')}"`;
      // Start with the FTS matches even when a source filter is present.
      const countRow = db.prepare(`
        SELECT COUNT(*) AS total
        FROM items_fts
        CROSS JOIN items i
        WHERE i.rowid = items_fts.rowid AND items_fts MATCH @match ${sourceClause} ${dateClause}
      `).get({ match, ...sourceParams, ...dateParams });
      const total = countRow ? countRow.total : 0;
      const rows = db.prepare(`
        SELECT i.*
        FROM items_fts
        CROSS JOIN items i
        WHERE i.rowid = items_fts.rowid AND items_fts MATCH @match ${sourceClause} ${dateClause}
        ORDER BY bm25(items_fts), COALESCE(i.published_at, 0) DESC
        LIMIT @limit OFFSET @offset
      `).all({ match, limit, offset, ...sourceParams, ...dateParams });
      return { query: q, date: date ? date.date : null, total, items: rows.map(hydrate), fts: true };
    } catch (err) {
      // Malformed FTS queries are rare, but never let them take down search.
      console.warn('[archive] FTS query failed, retrying LIKE:', err.message);
    }
  }

  const likeParams = {};
  const likeClauses = terms.map((term, index) => {
    const key = `like${index}`;
    likeParams[key] = `%${escapeLike(term)}%`;
    return `(i.title LIKE @${key} ESCAPE '\\' OR i.summary LIKE @${key} ESCAPE '\\'
      OR i.author LIKE @${key} ESCAPE '\\' OR i.tags LIKE @${key} ESCAPE '\\')`;
  });
  const likeClause = likeClauses.length ? `(${likeClauses.join(' AND ')})` : '1=1';
  const where = `
    ${likeClause}
    ${sourceClause}
    ${dateClause}
  `;
  const countRow = db.prepare(`SELECT COUNT(*) AS total FROM items i WHERE ${where}`)
    .get({ ...likeParams, ...sourceParams, ...dateParams });
  const rows = db.prepare(`
    SELECT i.* FROM items i
    WHERE ${where}
    ORDER BY COALESCE(i.published_at, 0) DESC, i.updated_at DESC
    LIMIT @limit OFFSET @offset
  `).all({ ...likeParams, limit, offset, ...sourceParams, ...dateParams });
  return {
    query: q,
    date: date ? date.date : null,
    total: countRow ? countRow.total : 0,
    items: rows.map(hydrate),
    fts: false,
  };
}

function calendar(month, options = {}) {
  const range = monthRange(month);
  if (!range) throw new Error('invalid month');
  open();
  const sources = Array.isArray(options.sources)
    ? options.sources.map((s) => String(s).trim().toLowerCase()).filter(Boolean)
    : [];
  const sourceClause = sources.length
    ? ` AND source IN (${sources.map((_, i) => `@s${i}`).join(',')})`
    : '';
  const sourceParams = {};
  sources.forEach((source, i) => { sourceParams[`s${i}`] = source; });
  const rows = db.prepare(`
    SELECT strftime('%Y-%m-%d', published_at / 1000, 'unixepoch', '+8 hours') AS day,
           COUNT(*) AS count
    FROM items
    WHERE published_at IS NOT NULL
      AND published_at >= @start
      AND published_at < @end
      ${sourceClause}
    GROUP BY day
    ORDER BY day
  `).all({ start: range.start, end: range.end, ...sourceParams });
  const days = rows.map((row) => ({ date: row.day, count: row.count }));
  return {
    month: range.month,
    timezone: 'Asia/Shanghai',
    total: days.reduce((sum, row) => sum + row.count, 0),
    days,
  };
}

function stats() {
  open();
  const total = db.prepare('SELECT COUNT(*) AS total FROM items').get().total;
  const sources = db.prepare(`
    SELECT source, COUNT(*) AS count,
           MAX(updated_at) AS lastUpdated,
           MIN(published_at) AS earliest,
           MAX(published_at) AS latest
    FROM items GROUP BY source ORDER BY count DESC
  `).all().map((row) => ({
    source: row.source,
    count: row.count,
    lastUpdated: row.lastUpdated ? new Date(row.lastUpdated).toISOString() : null,
    earliest: row.earliest ? new Date(row.earliest).toISOString() : null,
    latest: row.latest ? new Date(row.latest).toISOString() : null,
  }));
  return {
    total,
    fts: ftsEnabled,
    dbPath: DB_PATH,
    sources,
    updatedAt: new Date().toISOString(),
  };
}

function close() {
  if (db) {
    db.close();
    db = null;
    statements = null;
  }
}

module.exports = {
  DB_PATH,
  open,
  close,
  normalizeItem,
  upsertItems,
  search,
  calendar,
  stats,
  setMeta,
  getMeta,
};
