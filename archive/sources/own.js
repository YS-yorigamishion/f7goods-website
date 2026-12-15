'use strict';

/**
 * Index the site's own JSON data (works, events, projects, updates).
 * Keeps the unified search useful even before any external crawl has run.
 */

const fs = require('fs');
const path = require('path');
const { upsertItems } = require('../db');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');

function readArray(name) {
  const file = path.join(DATA_DIR, name);
  if (!fs.existsSync(file)) return [];
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.items)) return data.items;
    return [];
  } catch (err) {
    console.warn(`[own] cannot read ${name}: ${err.message}`);
    return [];
  }
}

function clean(value) {
  return String(value || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isWorkPublic(work) {
  if (!work) return false;
  if (!work.approvalStatus || work.approvalStatus === 'approved') return true;
  return !!(work.published && (work.approvalStatus === 'pending' || work.approvalStatus === 'rejected'));
}

function publicWorkView(work) {
  const view = work.published ? { ...work, ...work.published } : { ...work };
  delete view.pendingRevision;
  delete view.published;
  if (view.approvalStatus && view.approvalStatus !== 'approved') view.approvalStatus = 'approved';
  return view;
}

// Mirror the public visibility rules used by server.js. Events, projects and
// updates can keep an older approved snapshot while a newer revision waits
// for review; drafts and rejected items without a snapshot stay private.
function isPublicRevision(item) {
  if (!item) return false;
  if (!item.approvalStatus || item.approvalStatus === 'approved') return true;
  return !!item.published;
}

function publicRevisionView(item) {
  const approved = !item.approvalStatus || item.approvalStatus === 'approved';
  const view = (!approved && item.published)
    ? { ...item, ...item.published, approvalStatus: 'approved' }
    : { ...item };
  delete view.published;
  delete view.pendingRevision;
  return view;
}

async function crawlOwn() {
  const works = readArray('works.json').filter(isWorkPublic).map(publicWorkView);
  const events = readArray('events.json').filter(isPublicRevision).map(publicRevisionView);
  const projects = readArray('projects.json').filter(isPublicRevision).map(publicRevisionView);
  const updates = readArray('updates.json').filter(isPublicRevision).map(publicRevisionView);
  const circles = readArray('circles.json');
  const circleName = new Map((circles || []).map((circle) => [circle.id, circle.name]));

  const items = [];
  for (const work of works) {
    const authors = (work.circles || []).map((id) => circleName.get(id)).filter(Boolean);
    items.push({
      source: 'own',
      sourceId: `work:${work.id}`,
      type: 'work',
      title: work.title,
      summary: clean(work.description).slice(0, 300),
      author: authors.join(' / '),
      publishedAt: work.createdAt || work.createTime || null,
      url: `/work-detail.html?id=${encodeURIComponent(work.id)}`,
      cover: work.images && work.images[0] ? work.images[0] : '',
      tags: work.tags || [],
      extra: {
        price: work.price || '',
        status: work.status || '',
        category: work.category || '',
        endDate: work.endDate || '',
      },
    });
  }

  for (const event of events) {
    items.push({
      source: 'own',
      sourceId: `event:${event.id}`,
      type: 'event',
      title: event.title,
      summary: clean(event.description).slice(0, 300),
      author: '',
      publishedAt: event.date || null,
      url: `/event-detail.html?id=${encodeURIComponent(event.id)}`,
      cover: event.coverImage || (event.images && event.images[0]) || '',
      tags: [event.date, event.location, event.type].filter(Boolean),
      extra: {
        date: event.date || '',
        endDate: event.endDate || '',
        location: event.location || '',
        status: event.status || '',
        type: event.type || '',
      },
    });
  }

  for (const project of projects) {
    const authors = (project.circles || []).map((id) => circleName.get(id)).filter(Boolean);
    items.push({
      source: 'own',
      sourceId: `project:${project.id}`,
      type: 'project',
      title: project.title,
      summary: clean(project.description).slice(0, 300),
      author: authors.join(' / '),
      publishedAt: project.createdAt || project.startDate || null,
      url: `/project-detail.html?id=${encodeURIComponent(project.id)}`,
      cover: project.coverImage || (project.images && project.images[0]) || '',
      tags: project.tags || [],
      extra: {
        status: project.status || '',
        category: project.category || '',
        startDate: project.startDate || '',
        endDate: project.endDate || '',
      },
    });
  }

  for (const update of updates) {
    items.push({
      source: 'own',
      sourceId: `update:${update.id}`,
      type: 'article',
      title: update.title,
      summary: clean(update.content).slice(0, 300),
      author: update.authorName || '',
      publishedAt: update.publishDate || update.createdAt || null,
      url: `/update-detail.html?id=${encodeURIComponent(update.id)}`,
      cover: update.coverImage || (update.images && update.images[0]) || '',
      tags: update.tags || [],
      extra: {},
    });
  }

  const valid = items.filter((item) => item && item.title);
  const upserted = upsertItems(valid);
  console.log(`[own] works=${works.length} events=${events.length} projects=${projects.length} updates=${updates.length} upserted=${upserted}`);
  return { total: valid.length, upserted };
}

module.exports = {
  crawlOwn,
};
