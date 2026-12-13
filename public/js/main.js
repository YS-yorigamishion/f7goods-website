// f7goods Main JS — Navbar, Footer, Utilities
// i18n 运行时见 /js/i18n.js（须在本文件之前加载）

// Category labels (defaults, will be overridden by API)
let CATEGORIES = {
  figure: '手办/模型',
  goods: '周边杂货',
  doujin: '同人志',
  cd: '音乐CD',
  apparel: '服饰',
  other: '其他'
};
let CATEGORIES_ORDERED = [
  { id: 'figure', name: '手办/模型' },
  { id: 'goods', name: '周边杂货' },
  { id: 'doujin', name: '同人志' },
  { id: 'cd', name: '音乐CD' },
  { id: 'apparel', name: '服饰' },
  { id: 'other', name: '其他' }
];

let STATUS_LABELS = {
  on_sale: '发售中',
  pre_order: '预约中',
  sold_out: '已售罄',
  coming_soon: '即将发售'
};
let STATUS_ORDERED = [
  { id: 'on_sale', name: '发售中' },
  { id: 'pre_order', name: '预约中' },
  { id: 'sold_out', name: '已售罄' },
  { id: 'coming_soon', name: '即将发售' }
];

let PROJECT_STATUS_LABELS = {
  recruiting: '招募中',
  in_progress: '进行中',
  completed: '已完成',
  cancelled: '已取消'
};
let PROJECT_STATUS_ORDERED = [
  { id: 'recruiting', name: '招募中' },
  { id: 'in_progress', name: '进行中' },
  { id: 'completed', name: '已完成' },
  { id: 'cancelled', name: '已取消' }
];

let PROJECT_CATEGORIES = {
  game: '游戏',
  music: '音乐',
  art: '画集',
  event: '活动',
  other: '其他'
};
let PROJECT_CATEGORIES_ORDERED = [
  { id: 'game', name: '游戏' },
  { id: 'music', name: '音乐' },
  { id: 'art', name: '画集' },
  { id: 'event', name: '活动' },
  { id: 'other', name: '其他' }
];

let EVENT_STATUS_LABELS = {};
let EVENT_STATUS_ORDERED = [];

let CIRCLE_CATEGORIES = {};
let CIRCLE_CATEGORIES_ORDERED = [];

let UPDATE_CATEGORIES = {};
let UPDATE_CATEGORIES_ORDERED = [];
let UPDATE_STATUS_LABELS = {};
let UPDATE_STATUS_ORDERED = [];

function tCat(cat) {
  if (_lang === 'zh') return cat.name;
  const suffix = _lang.charAt(0).toUpperCase() + _lang.slice(1);
  return cat['name' + suffix] || cat.name;
}

// Load categories from API
async function loadCategoriesFromAPI() {
  try {
    const _fetch = typeof fetchWithTimeout === 'function' ? fetchWithTimeout : fetch;
    const res = await _fetch('/api/categories');
    if (!res.ok) return;
    const cats = await res.json();
    // Guard: never wipe built-in maps when API returns empty/malformed
    if (cats && typeof cats === 'object' && !Array.isArray(cats)) {
      if (Array.isArray(cats.works) && cats.works.length) {
        const sorted = [...cats.works].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
        CATEGORIES_ORDERED = sorted;
        CATEGORIES = {};
        sorted.forEach(c => CATEGORIES[c.id] = tCat(c));
      }
      if (Array.isArray(cats.workStatus) && cats.workStatus.length) {
        const sorted = [...cats.workStatus].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
        STATUS_ORDERED = sorted;
        STATUS_LABELS = {};
        sorted.forEach(c => STATUS_LABELS[c.id] = tCat(c));
      }
      if (Array.isArray(cats.projects) && cats.projects.length) {
        const sorted = [...cats.projects].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
        PROJECT_CATEGORIES_ORDERED = sorted;
        PROJECT_CATEGORIES = {};
        sorted.forEach(c => PROJECT_CATEGORIES[c.id] = tCat(c));
      }
      if (Array.isArray(cats.projectStatus) && cats.projectStatus.length) {
        const sorted = [...cats.projectStatus].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
        PROJECT_STATUS_ORDERED = sorted;
        PROJECT_STATUS_LABELS = {};
        sorted.forEach(c => PROJECT_STATUS_LABELS[c.id] = tCat(c));
      }
      if (Array.isArray(cats.eventStatus) && cats.eventStatus.length) {
        const sorted = [...cats.eventStatus].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
        EVENT_STATUS_ORDERED = sorted;
        EVENT_STATUS_LABELS = {};
        sorted.forEach(c => EVENT_STATUS_LABELS[c.id] = tCat(c));
      }
      if (Array.isArray(cats.circleCategories) && cats.circleCategories.length) {
        const sorted = [...cats.circleCategories].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
        CIRCLE_CATEGORIES_ORDERED = sorted;
        CIRCLE_CATEGORIES = {};
        sorted.forEach(c => CIRCLE_CATEGORIES[c.id] = tCat(c));
      }
      if (Array.isArray(cats.updateCategories) && cats.updateCategories.length) {
        const sorted = [...cats.updateCategories].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
        UPDATE_CATEGORIES_ORDERED = sorted;
        UPDATE_CATEGORIES = {};
        sorted.forEach(c => UPDATE_CATEGORIES[c.id] = tCat(c));
      }
      if (Array.isArray(cats.updateStatus) && cats.updateStatus.length) {
        const sorted = [...cats.updateStatus].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
        UPDATE_STATUS_ORDERED = sorted;
        UPDATE_STATUS_LABELS = {};
        sorted.forEach(c => UPDATE_STATUS_LABELS[c.id] = tCat(c));
      }
    }
  } catch (e) {
    // Use defaults if API fails
  }
}

// Load settings from API
let siteSettings = null;
let settingsPromise = null;
async function loadSettingsFromAPI() {
  if (settingsPromise) return settingsPromise;
  settingsPromise = (async () => {
  try {
    const _fetch = typeof fetchWithTimeout === 'function' ? fetchWithTimeout : fetch;
    const res = await _fetch('/api/settings');
    if (!res.ok) return;
    siteSettings = await res.json();
    if (!siteSettings.pages) siteSettings.pages = {};
  } catch (e) {
    console.warn('[loadSettingsFromAPI] failed:', e.message || e);
  } finally {
    // Ensure settings-pending elements are always revealed (2s safety)
    setTimeout(() => {
      document.querySelectorAll('.settings-pending').forEach(el => el.classList.remove('settings-pending'));
    }, 2000);
  }
  })();
  return settingsPromise;
}

function getPageSettings(pageKey) {
  const ps = siteSettings?.pages?.[pageKey] || {};
  if (_lang === 'zh') return ps;
  const suffix = _lang.charAt(0).toUpperCase() + _lang.slice(1); // En, Ja, Ko
  const result = {};
  for (const [key, val] of Object.entries(ps)) {
    if (key.endsWith('Input') || key === 'heroBg' || key === 'contactLinks') {
      result[key] = val; // Non-text fields pass through
    } else {
      const langKey = key + suffix;
      result[key] = (ps[langKey] !== undefined && ps[langKey] !== '') ? ps[langKey] : val;
    }
  }
  return result;
}

function getSiteSettings() {
  return siteSettings?.site || {};
}

// Apply hero background from page settings
function applyHeroBg(pageKey) {
  const ps = getPageSettings(pageKey);
  const hero = document.querySelector('.hero');
  if (!hero) return;
  if (ps.heroBg) {
    hero.style.background = `linear-gradient(rgba(34,32,30,0.55), rgba(34,32,30,0.65)), url('${ps.heroBg}') center/cover no-repeat`;
    hero.style.color = '#FFFCF7';
    hero.querySelectorAll('h1, p').forEach(el => {
      el.style.color = el.tagName === 'P' ? 'rgba(255,252,247,0.82)' : '#FFFCF7';
    });
  }
}

// Apply favicon from settings
function applyFavicon() {
  const site = getSiteSettings();
  if (site.favicon) {
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = site.favicon;
  }
}

// Render announcement button for page headers
function renderAnnouncementButton() {
  return '<a href="/announcements.html" class="announcement-btn" title="' + t('common.viewAnnouncement') + '">' + t('common.announcement') + '</a>';
}

// Popup announcement system
function getSeenPopups() {
  try { return JSON.parse(localStorage.getItem('f7seenPopups') || '[]'); } catch { return []; }
}

async function checkPopupAnnouncements() {
  try {
    const res = await fetch('/api/announcements/popup', { cache: 'no-store' });
    const announcements = await res.json();
    if (!announcements || announcements.length === 0) return;
    const seen = getSeenPopups();
    const unseen = announcements.filter(a => !seen.includes(a.id));
    if (unseen.length === 0) return;
    const byNewest = (a, b) => new Date(b.publishDate || 0) - new Date(a.publishDate || 0);
    let next;
    if (seen.length === 0) {
      // 首次到访：先展示置顶公告，让新用户先看到站点说明。
      const pinned = unseen.filter(a => a.pinned).sort(byNewest)[0];
      next = pinned || unseen.slice().sort(byNewest)[0];
    } else {
      // 后续到访：只展示尚未确认过的最新公告。
      next = unseen.slice().sort(byNewest)[0];
    }
    if (next) showAnnouncementPopup(next);
  } catch (e) {}
}

// Image lightbox with zoom support
function showImageLightbox(src) {
  var overlay = document.createElement('div');
  overlay.id = 'imageLightbox';
  overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.9);z-index:10001;display:flex;align-items:center;justify-content:center;cursor:zoom-out;';
  
  var scale = 1;
  var img = document.createElement('img');
  img.src = src;
  img.style.cssText = 'max-width:90vw;max-height:90vh;object-fit:contain;border-radius:8px;transition:transform 0.2s;cursor:grab;';
  img.onload = function() { img.style.cursor = 'grab'; };
  
  // Zoom with mouse wheel
  overlay.addEventListener('wheel', function(e) {
    e.preventDefault();
    var delta = e.deltaY > 0 ? -0.1 : 0.1;
    scale = Math.max(0.5, Math.min(5, scale + delta));
    img.style.transform = 'scale(' + scale + ')';
  });
  
  // Close on click outside image
  overlay.addEventListener('click', function(e) {
    if (e.target === overlay) {
      overlay.remove();
    }
  });
  
  // Close button
  var closeBtn = document.createElement('button');
  closeBtn.innerHTML = '×';
  closeBtn.style.cssText = 'position:absolute;top:1rem;right:1rem;background:rgba(255,255,255,0.2);border:none;color:white;font-size:2rem;width:40px;height:40px;border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center;';
  closeBtn.onclick = function() { overlay.remove(); };
  
  // Zoom hint
  var hint = document.createElement('div');
  hint.textContent = '滚轮缩放，点击空白处关闭';
  hint.style.cssText = 'position:absolute;bottom:1rem;left:50%;transform:translateX(-50%);color:rgba(255,255,255,0.6);font-size:0.85rem;';
  
  overlay.appendChild(img);
  overlay.appendChild(closeBtn);
  overlay.appendChild(hint);
  document.body.appendChild(overlay);
  
  // ESC key to close
  document.addEventListener('keydown', function handler(e) {
    if (e.key === 'Escape') {
      overlay.remove();
      document.removeEventListener('keydown', handler);
    }
  });
}

function showAnnouncementPopup(ann) {
  var chips = [];
  if (ann.pinned) chips.push('<span class="ann-popup-chip pin">置顶</span>');
  if (ann.popup) chips.push('<span class="ann-popup-chip pop">弹窗公告</span>');
  var chipsHtml = chips.length ? '<div class="ann-popup-chips">' + chips.join('') + '</div>' : '';
  var imagesHtml = '';
  if (ann.images && ann.images.length > 0) {
    imagesHtml = '<div class="ann-popup-images">' +
      ann.images.map(function(url) {
        return '<img src="' + escapeHtml(imgUrl(url, 800)) + '" alt="" loading="lazy" onclick="showImageLightbox(this.src)">';
      }).join('') +
    '</div>';
  }
  var overlay = document.createElement('div');
  overlay.id = 'annPopupOverlay';
  overlay.className = 'ann-popup-overlay';
  overlay.innerHTML = '<div class="ann-popup" role="dialog" aria-modal="true" aria-label="' + escapeHtml(ann.title) + '">' +
    '<div class="ann-popup-bar"><span class="ann-popup-label">公告</span>' +
    '<button class="ann-popup-close" aria-label="关闭" onclick="closeAnnouncementPopup(\'' + ann.id + '\')">×</button></div>' +
    '<div class="ann-popup-scroll">' +
      chipsHtml +
      '<h3 class="ann-popup-title">' + escapeHtml(ann.title) + '</h3>' +
      '<div class="ann-popup-date">' + formatDate(ann.publishDate) + '</div>' +
      '<div class="ann-popup-content">' + nl2br(ann.content) + '</div>' +
      imagesHtml +
    '</div>' +
    '<div class="ann-popup-foot"><button class="btn btn-primary ann-popup-btn" onclick="closeAnnouncementPopup(\'' + ann.id + '\')">' + t('common.gotIt') + '</button></div>' +
  '</div>';
  document.body.appendChild(overlay);
  overlay._previousFocus = document.activeElement;
  overlay.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') { e.preventDefault(); closeAnnouncementPopup(ann.id); }
  });
  overlay.addEventListener('click', function(e) { if (e.target === overlay) closeAnnouncementPopup(ann.id); });
  requestAnimationFrame(function() {
    overlay.classList.add('open');
    var dialog = overlay.querySelector('.ann-popup');
    if (dialog) {
      dialog.setAttribute('tabindex', '-1');
      dialog.focus({ preventScroll: true });
    }
  });
}

function closeAnnouncementPopup(id) {
  var overlay = document.getElementById('annPopupOverlay');
  if (overlay) {
    var previous = overlay._previousFocus;
    overlay.classList.remove('open');
    setTimeout(function() { overlay.remove(); }, 200);
    if (previous && typeof previous.focus === 'function') setTimeout(function() { previous.focus(); }, 0);
  }
  var seen = getSeenPopups();
  if (!seen.includes(id)) {
    seen.push(id);
    localStorage.setItem('f7seenPopups', JSON.stringify(seen));
  }
}

// Build app shell (rail + topbar + mobile tabbar)
const AUTHOR_NAV_PROFILE_KEY = 'f7author_nav_profile';

function getAuthorNavProfile() {
  try {
    const profile = JSON.parse(localStorage.getItem(AUTHOR_NAV_PROFILE_KEY) || 'null');
    return profile && typeof profile === 'object' ? profile : null;
  } catch { return null; }
}

function getAuthorNavScope() {
  try {
    return localStorage.getItem('f7author_actAs') || localStorage.getItem('f7author_circleId') || '';
  } catch { return ''; }
}

function authorLoginNavHtml() {
  return `<a href="/author.html" class="nav-author-btn" id="navAuthorEntry">${t('common.authorLogin')}</a>`;
}

function authorNavEntryHtml() {
  let token = '';
  try { token = localStorage.getItem('f7author_token') || ''; } catch {}
  if (!token) return authorLoginNavHtml();
  const scope = getAuthorNavScope();
  let profile = getAuthorNavProfile();
  if (profile && profile.id && scope && String(profile.id) !== String(scope)) profile = null;
  const name = profile?.name || '作者';
  const initial = (name.trim().charAt(0) || '作');
  const logo = profile?.logo ? imgUrl(profile.logo, 80) : '';
  return `<a href="/author.html" class="nav-author-avatar" id="navAuthorEntry" title="作者后台" aria-label="作者后台 · ${escapeHtml(name)}">${logo ? `<img src="${escapeHtml(logo)}" alt="${escapeHtml(name)}" loading="lazy">` : `<span class="nav-author-fallback">${escapeHtml(initial)}</span>`}</a>`;
}

function cacheAuthorNavProfile(profile) {
  if (!profile) return;
  try {
    const scope = localStorage.getItem('f7author_actAs') || profile.id || localStorage.getItem('f7author_circleId') || '';
    const value = JSON.stringify({
      id: scope,
      name: profile.name || '作者',
      logo: profile.logo || ''
    });
    if (localStorage.getItem(AUTHOR_NAV_PROFILE_KEY) !== value) {
      localStorage.setItem(AUTHOR_NAV_PROFILE_KEY, value);
    }
  } catch {}
}

async function hydrateNavAuthor() {
  const entry = document.getElementById('navAuthorEntry');
  if (!entry) return;
  let token = '';
  try { token = localStorage.getItem('f7author_token') || ''; } catch {}
  if (!token) {
    if (entry.classList.contains('nav-author-avatar')) entry.outerHTML = authorLoginNavHtml();
    return;
  }
  if (!entry.classList.contains('nav-author-avatar')) entry.outerHTML = authorNavEntryHtml();
  const actAs = (() => { try { return localStorage.getItem('f7author_actAs') || ''; } catch { return ''; } })();
  const headers = { Authorization: 'Bearer ' + token };
  if (actAs) headers['X-Act-As'] = actAs;
  try {
    const res = await fetch('/api/author/profile', { headers, cache: 'no-store' });
    if (res.status === 401 || res.status === 403) {
      try {
        localStorage.removeItem('f7author_token');
        localStorage.removeItem('f7author_circleId');
        localStorage.removeItem('f7author_actAs');
        localStorage.removeItem(AUTHOR_NAV_PROFILE_KEY);
      } catch {}
      const current = document.getElementById('navAuthorEntry');
      if (current) current.outerHTML = authorLoginNavHtml();
      return;
    }
    if (!res.ok) return;
    const profile = await res.json();
    cacheAuthorNavProfile(profile);
    const current = document.getElementById('navAuthorEntry');
    if (current) current.outerHTML = authorNavEntryHtml();
  } catch {}
}

function buildNavbar(activePage) {
  const site = getSiteSettings();
  const logoText = site.logoText || '';
  const brandName = site.brandName || 'f7goods';
  const favicon = site.favicon;
  const logoTextEsc = escapeHtml(logoText || 'F7');
  const logoContent = favicon
    ? `<img class="rail-logo-img" src="${escapeHtml(favicon)}" alt="${escapeHtml(brandName)}" width="36" height="36" data-fb="${logoTextEsc}" onerror="this.onerror=null;var d=document.createElement('div');d.className='rail-logo';d.textContent=this.getAttribute('data-fb')||'F7';if(this.parentNode)this.parentNode.replaceChild(d,this);">`
    : `<div class="rail-logo">${logoTextEsc}</div>`;
  const langOptions = ['zh', 'ko', 'en', 'ja'].map(code =>
    `<button class="lang-btn ${_lang === code ? 'active' : ''}" data-lang="${code}" onclick="loadLang('${code}');document.querySelector('.lang-dropdown').classList.remove('open')">${getLangName(code)}</button>`
  ).join('');
  const currentLangName = getLangName(_lang);
  const items = [
    { key: 'works', href: '/', label: t('nav.works'), icon: 'grid' },
    { key: 'events', href: '/events.html', label: t('nav.events'), icon: 'cal' },
    { key: 'circles', href: '/circles.html', label: t('nav.circles'), icon: 'user' },
    { key: 'projects', href: '/projects.html', label: t('nav.projects'), icon: 'list' },
    { key: 'updates', href: '/updates.html', label: t('nav.updates'), icon: 'news' },
    { key: 'app', href: '/app/', label: 'App', icon: 'app' }
  ];
  const icons = {
    grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6"/></svg>',
    list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h14"/></svg>',
    news: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v12H4z"/><path d="M8 10h8M8 14h5"/></svg>',
    app: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 5h4M11 18.5h2"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>'
  };
  const railBtns = items.map(it =>
    `<a href="${it.href}" class="rail-btn ${activePage === it.key ? 'active' : ''} ${it.key === 'app' ? 'rail-app' : ''}" aria-label="${it.label}">${icons[it.icon]}<span>${it.label}</span></a>`
  ).join('');
  const tabBtns = items.slice(0, 5).map(it =>
    `<a href="${it.href}" class="tab-btn ${activePage === it.key ? 'active' : ''}">${icons[it.icon]}<span>${it.label}</span></a>`
  ).join('');
  const pageTitleMap = {
    works: t('nav.works'),
    events: t('nav.events'),
    circles: t('nav.circles'),
    projects: t('nav.projects'),
    updates: t('nav.updates'),
    app: '战术终端',
    contact: t('nav.contact'),
    author: t('common.authorLogin')
  };
  const pageTitle = pageTitleMap[activePage] || brandName;
  return `
    <a class="skip-link" href="#mainContent">跳到主要内容</a>
    <aside class="app-rail" aria-label="主导航">
      <a href="/" class="rail-home" aria-label="${brandName}">${logoContent}</a>
      ${railBtns}
      <div class="rail-spacer"></div>
    </aside>
    <header class="app-topbar">
      <div class="app-title" id="appPageTitle">${pageTitle}</div>
      <div class="app-search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3-3"/></svg>
        <input type="search" id="appGlobalSearch" placeholder="${tText('common.globalSearch', tText('common.searchPlaceholder', '搜索…'))}" title="${tText('common.globalSearch', tText('common.searchPlaceholder', '搜索…'))}" autocomplete="off" />
      </div>
      <div class="app-topbar-right">
        <div class="lang-switcher-nav">
          <button class="lang-current" onclick="this.nextElementSibling.classList.toggle('open')" aria-label="Language">${currentLangName}</button>
          <div class="lang-dropdown">${langOptions}</div>
        </div>
        ${authorNavEntryHtml()}
      </div>
    </header>
    <nav class="app-tabbar" aria-label="底部导航">${tabBtns}</nav>
  `;
}

// Build footer HTML
function buildFooter() {
  const site = getSiteSettings();
  const footer = siteSettings?.footer || {};
  const brandName = site.brandName || 'f7goods';
  // Get description in current language from settings API
  const descSuffix = _lang === 'zh' ? '' : _lang.charAt(0).toUpperCase() + _lang.slice(1);
  const description = footer['description' + descSuffix] || footer.description || '';
  const socialLinks = (footer.socialLinks || [
    { name: 'Twitter / X', url: '#', icon: '🐦' },
    { name: 'Weibo', url: '#', icon: '📱' }
  ]).filter(link => link && link.url && link.url !== '#' && !/baidu\.com/i.test(link.url));

  return `
    <div class="footer-inner">
      <div>
        <div class="footer-brand">${escapeHtml(brandName)}</div>
        <p class="footer-desc">${escapeHtml(description)}</p>
      </div>
      <div class="footer-col">
        <h4>${t('common.browse')}</h4>
        <ul class="footer-links">
          <li><a href="/">${t('nav.works')}</a></li>
          <li><a href="/events.html">${t('nav.events')}</a></li>
          <li><a href="/circles.html">${t('nav.circles')}</a></li>
          <li><a href="/projects.html">${t('nav.projects')}</a></li>
          <li><a href="/updates.html">${t('nav.updates')}</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h4>${t('common.about')}</h4>
        <ul class="footer-links">
          <li><a href="/author.html">${t('common.authorLogin')}</a></li>
          <li><a href="/app/">战术终端 App</a></li>

        </ul>
      </div>
      <div class="footer-col">
        <h4>${t('common.follow')}</h4>
        <ul class="footer-links">
          ${socialLinks.map(link => {
            let url = link.url || '#';
            if (url && url !== '#' && !url.startsWith('http://') && !url.startsWith('https://')) {
              url = 'https://' + url;
            }
            return `<li><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.icon || '')} ${escapeHtml(link.name || '')}</a></li>`;
          }).join('')}
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <p><a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">苏ICP备2026054886号-1</a></p>
      <p><a href="https://www.beian.gov.cn/portal/registerSystemInfo?recordcode=32040002010754" target="_blank" rel="noopener noreferrer">苏公网安备32040002010754号</a></p>
    </div>
  `;
}

// Init page structure
async function initPage(activePage, itemId) {
  try {
    document.body.classList.add('app-mode');
    document.documentElement.lang = _lang;

    // Load language first
    await loadLang(_lang, true);

    // Load settings (needed by buildNavbar, buildFooter, applyFavicon)
    await loadSettingsFromAPI();
    applyFavicon();

    const navbar = document.getElementById('navbar');
    if (navbar) {
      navbar.dataset.activePage = activePage;
      navbar.className = 'app-shell';
      navbar.innerHTML = buildNavbar(activePage);
      hydrateNavAuthor();
    const mainEl = document.querySelector('main');
    if (mainEl && !mainEl.id) mainEl.id = 'mainContent';
      // Close lang dropdown when clicking outside
      document.addEventListener('click', (e) => {
        const dropdown = document.querySelector('.lang-dropdown');
        const switcher = document.querySelector('.lang-switcher-nav');
        if (dropdown && switcher && !switcher.contains(e.target)) {
          dropdown.classList.remove('open');
        }
      });
      // 全局搜索：统一进入「搜索结果」页，按类型分组展示。
      // 事件委托绑定在 document 上，切换语言重建 navbar 后仍然有效。
      if (!window.__f7GlobalSearchBound) {
        window.__f7GlobalSearchBound = true;
        document.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter') return;
          if (!e.target || e.target.id !== 'appGlobalSearch') return;
          const q = (e.target.value || '').trim();
          if (q) location.href = '/search.html?q=' + encodeURIComponent(q);
        });
      }
    }

    const footer = document.getElementById('footer');
    if (footer) footer.innerHTML = buildFooter();

    initCardAccessibility();

    // Navbar scroll effect + back to top button
    window.addEventListener('scroll', () => {
      const btn = document.getElementById('backToTop');
      if (btn) btn.classList.toggle('show', window.scrollY > 300);
    });

    // Page view tracking (fire and forget)
    const pvBody = { page: activePage };
    if (itemId) pvBody.itemId = itemId;
    fetch('/api/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pvBody)
    }).catch(() => {});

    // Check for popup announcements
    checkPopupAnnouncements();
  } catch (e) {
    console.error('[initPage] failed:', e);
  }
}

// Back to top
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Custom confirm dialog
function showConfirm(message, options = {}) {
  return new Promise((resolve) => {
    const { title = t('common.confirm'), confirmText = t('common.ok'), cancelText = t('common.cancel'), danger = false } = options;
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;padding:1rem;';
    overlay.innerHTML = `<div style="background:var(--card-bg);border-radius:var(--radius);padding:1.5rem;max-width:400px;width:100%;box-shadow:var(--shadow-lg);">
      <h3 style="margin:0 0 1rem;font-size:1.1rem;">${title}</h3>
      <p style="color:var(--ink);margin:0 0 1.5rem;line-height:1.6;white-space:pre-wrap;">${message}</p>
      <div style="display:flex;gap:0.8rem;justify-content:flex-end;">
        <button class="btn" id="confirmCancel" style="background:var(--paper);border:1px solid var(--line);color:var(--ink);">${cancelText}</button>
        <button class="btn" id="confirmOk" style="background:var(--accent);border:1px solid var(--accent);color:#fff;">${confirmText}</button>
      </div>
    </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#confirmCancel').onclick = () => { overlay.remove(); resolve(false); };
    overlay.querySelector('#confirmOk').onclick = () => { overlay.remove(); resolve(true); };
    overlay.addEventListener('click', (e) => { if (e.target === overlay) { overlay.remove(); resolve(false); } });
  });
}

// Toast notification
function showToast(message, type = 'info', duration = 3000) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = `toast ${type}`;
  requestAnimationFrame(() => {
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), duration);
  });
}

// Format date
function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString(({zh:'zh-CN',en:'en-US',ja:'ja-JP',ko:'ko-KR'}[_lang]||'zh-CN'), { year: 'numeric', month: 'long', day: 'numeric' });
}

// Parse price string to number (0 if free / invalid)
function parsePriceNum(p) {
  if (p == null || p === '') return 0;
  const raw = String(p);
  if (/无料|免费|free/i.test(raw)) return 0;
  const s = raw.replace(/[¥￥,，\s]/g, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

/** 空/0/无料 → 无料；有数字 → ¥xx */
function formatPriceLabel(p) {
  const freeLabel = (typeof t === 'function' && t('common.free') !== 'common.free') ? t('common.free') : '无料';
  if (p == null || String(p).trim() === '') return freeLabel;
  const raw = String(p).trim();
  if (/无料|免费|free/i.test(raw)) return freeLabel;
  const n = parsePriceNum(raw);
  if (!n) return freeLabel;
  return (Number.isInteger(n) ? '¥' + n : '¥' + n.toFixed(2));
}

// Check if endDate is within 15 days (deadline approaching)
function isDeadlineSoon(endDate) {
  if (!endDate) return false;
  const end = new Date(endDate + 'T23:59:59');
  const now = new Date();
  const diff = end - now;
  return diff > 0 && diff <= 15 * 24 * 60 * 60 * 1000;
}

// Escape HTML entities
function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Attribute-safe image URL: escape entities, reject quotes/angle brackets/whitespace.
function safeImgUrl(url) {
  const s = String(url == null ? '' : url).trim();
  if (!s) return '';
  return /^[^"'<>\s]+$/.test(s) ? escapeHtml(s) : '';
}

// JS-string-safe argument for inline handlers.
function jsArg(v) { return escapeHtml(JSON.stringify(v == null ? '' : String(v))); }

// Localized work title: use titleEn/Ja/Ko when available, fall back to title.
function workTitle(work) {
  if (!work) return '';
  const suffix = { en: 'En', ja: 'Ja', ko: 'Ko' }[_lang] || '';
  const localized = suffix ? work['title' + suffix] : '';
  return localized || work.title || '';
}

// Resized upload URL. Non-upload (external) images are returned unchanged.
function imgUrl(url, width = 640) {
  const s = String(url == null ? '' : url);
  const m = s.match(/^\/uploads\/([^/?#]+)$/) || s.match(/^https?:\/\/[^/]+\/uploads\/([^/?#]+)$/);
  if (!m) return s;
  return '/img/' + encodeURIComponent(m[1]) + '?w=' + encodeURIComponent(width);
}

function imgSrcset(url, widths = [320, 640]) {
  return widths.map(w => `${imgUrl(url, w)} ${w}w`).join(', ');
}

// Make cards keyboard-accessible
function initCardAccessibility() {
  document.querySelectorAll('.card[onclick]').forEach(card => {
    if (!card.hasAttribute('tabindex')) {
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'link');
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          card.click();
        }
      });
    }
  });
}

// Convert newlines to <br> for HTML display (escapes HTML first)
function nl2br(str) {
  if (!str) return '';
  return escapeHtml(str).replace(/\n/g, '<br>');
}

// Share = pure copy link
async function sharePage(title, url) {
  try {
    await navigator.clipboard.writeText(url);
    showToast(t('common.copied'), 'success');
  } catch (e) {
    prompt(t('common.copyLink') + ':', url);
  }
}

function renderShareButton(title, url) {
  const safeTitle = encodeURIComponent(title);
  const safeUrl = encodeURIComponent(url);
  return `<button class="want-btn act-share" data-share-title="${safeTitle}" data-share-url="${safeUrl}" onclick="sharePage(decodeURIComponent(this.dataset.shareTitle), decodeURIComponent(this.dataset.shareUrl))">${t('common.share')}</button>`;
}

// Like functionality
function getUid() {
  var uid = localStorage.getItem('f7uid');
  if (!uid) {
    uid = Date.now().toString(36) + Math.random().toString(36).substr(2, 12);
    localStorage.setItem('f7uid', uid);
  }
  return uid;
}

function getLikedWorks() {
  try { return JSON.parse(localStorage.getItem('f7liked') || '[]'); } catch { return []; }
}

function isLiked(workId) {
  return getLikedWorks().includes(workId);
}

function renderLikeButton(workId, likes) {
  const liked = isLiked(workId);
  const count = likes || 0;
  return '<button class="like-btn ' + (liked ? 'liked' : '') + '" data-work-id="' + workId + '" onclick="event.preventDefault();event.stopPropagation();toggleLike(\'' + workId + '\',this)" title="' + (liked ? t('common.unlike') : t('common.like')) + '"><span class="like-icon">' + (liked ? '❤️' : '🤍') + '</span><span class="like-count">' + (count > 0 ? count : '') + '</span></button>';
}

function updateLikeButtons(workId, liked, count) {
  document.querySelectorAll('.like-btn[data-work-id="' + workId + '"]').forEach(function(b) {
    b.disabled = false;
    if (liked) b.classList.add('liked'); else b.classList.remove('liked');
    b.querySelector('.like-icon').textContent = liked ? '❤️' : '🤍';
    b.querySelector('.like-count').textContent = count > 0 ? count : '';
    b.title = liked ? t('common.unlike') : t('common.like');
  });
  // Also update want buttons if like count changed
  document.querySelectorAll('.want-btn[data-work-id="' + workId + '"]').forEach(function(b) {
    b.disabled = false;
  });
}

async function toggleLike(workId, btn) {
  if (btn.disabled) return;
  btn.disabled = true;
  var liked = isLiked(workId);
  var endpoint = liked ? '/api/works/' + workId + '/unlike' : '/api/works/' + workId + '/like';
  try {
    var res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });

    // Check HTTP status code
    if (!res.ok) {
      var errData = await res.json().catch(function() { return {}; });
      if (res.status === 429) {
        showToast(t('common.rateLimit'), 'warning');
      } else {
        showToast(errData.error || t('common.error'), 'error');
      }
      btn.disabled = false;
      return;
    }

    var data = await res.json();

    // Handle alreadyLiked response - sync localStorage
    if (data.alreadyLiked) {
      var likedList = getLikedWorks();
      if (likedList.indexOf(workId) === -1) {
        likedList.push(workId);
        localStorage.setItem('f7liked', JSON.stringify(likedList));
      }
      updateLikeButtons(workId, true, data.likes);
      // Update allWorks data
      if (typeof allWorks !== 'undefined') {
        var w = allWorks.find(function(w) { return w.id === workId; });
        if (w) w.likes = data.likes;
      }
      return;
    }

    var likedList = getLikedWorks();
    if (liked) {
      likedList = likedList.filter(function(id) { return id !== workId; });
    } else {
      if (likedList.indexOf(workId) === -1) likedList.push(workId);
    }
    localStorage.setItem('f7liked', JSON.stringify(likedList));

    // Update ALL buttons for this work (not just clicked one)
    var newLiked = !liked;
    updateLikeButtons(workId, newLiked, data.likes);

    // Update allWorks data
    if (typeof allWorks !== 'undefined') {
      var w = allWorks.find(function(w) { return w.id === workId; });
      if (w) w.likes = data.likes;
    }
  } catch (e) {
    console.error('Like failed:', e);
    btn.disabled = false;
    showToast(t('common.error'), 'error');
  }
}

// Want (我想要) functionality
function getWantedWorks() {
  try { return JSON.parse(localStorage.getItem('f7wanted') || '[]'); } catch { return []; }
}

function isWanted(workId) {
  return getWantedWorks().includes(workId);
}

function renderWantButton(workId, wants) {
  const wanted = isWanted(workId);
  const count = wants || 0;
  if (wanted) {
    return '<button class="want-btn want-btn--done" data-work-id="' + workId + '" onclick="event.preventDefault();event.stopPropagation();confirmUnwant(\'' + workId + '\',' + count + ')">' + t('common.cancel') + (count > 0 ? ' (' + count + ')' : '') + '</button>';
  }
  return '<button class="want-btn" data-work-id="' + workId + '" onclick="event.preventDefault();event.stopPropagation();openWantModal(\'' + workId + '\',' + count + ')">' + t('common.want') + (count > 0 ? ' (' + count + ')' : '') + '</button>';
}

function updateWantButtons(workId, wanted, count) {
  document.querySelectorAll('.want-btn[data-work-id="' + workId + '"]').forEach(function(b) {
    b.outerHTML = renderWantButton(workId, count);
  });
  // Catalog card star (想要) mirrors the same state/count
  document.querySelectorAll('.cl-w-want[data-wid="' + workId + '"]').forEach(function(el) {
    el.classList.toggle('on', !!wanted);
    var c = el.querySelector('.cl-w-want-count');
    if (c) c.textContent = count > 0 ? count : '';
    el.title = wanted ? t('common.cancel') : t('common.want');
  });
}

function openWantModal(workId, currentCount) {
  var overlay = document.getElementById('wantModalOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'wantModalOverlay';
    overlay.className = 'want-modal-overlay';
    overlay.innerHTML = '<div class="want-modal">' +
      '<button class="want-modal-close" onclick="closeWantModal()">&times;</button>' +
      '<div class="want-modal-body">' +
        '<h3 style="margin-bottom:1rem;font-size:1.1rem;">' + t('common.wantTitle') + '</h3>' +
        '<p style="color:var(--haze);font-size:0.85rem;line-height:1.8;margin-bottom:1rem;">' + t('common.wantDesc') + '</p>' +
        '<input type="text" class="form-input want-modal-input" id="wantModalInput" placeholder="' + t('common.wantConfirm') + '" autocomplete="off">' +
        '<div id="wantModalError" style="color:var(--accent);font-size:0.8rem;margin-top:0.4rem;display:none;"></div>' +
        '<button class="btn btn-primary want-modal-submit" id="wantModalSubmit" onclick="submitWant()">' + t('common.ok') + '</button>' +
      '</div>' +
    '</div>';
    document.body.appendChild(overlay);
    overlay.addEventListener('click', function(e) { if (e.target === overlay) closeWantModal(); });
  }
  document.getElementById('wantModalInput').value = '';
  document.getElementById('wantModalError').style.display = 'none';
  document.getElementById('wantModalSubmit').disabled = false;
  document.getElementById('wantModalSubmit').textContent = t('common.ok');
  overlay.classList.add('open');
  overlay.dataset.workId = workId;
  overlay.dataset.currentCount = currentCount;
  setTimeout(function() { document.getElementById('wantModalInput').focus(); }, 100);
}

function closeWantModal() {
  var overlay = document.getElementById('wantModalOverlay');
  if (overlay) overlay.classList.remove('open');
}

async function submitWant() {
  var overlay = document.getElementById('wantModalOverlay');
  var workId = overlay.dataset.workId;
  var currentCount = parseInt(overlay.dataset.currentCount) || 0;
  var input = document.getElementById('wantModalInput');
  var errorEl = document.getElementById('wantModalError');
  var btn = document.getElementById('wantModalSubmit');

  var wantText = {zh:'我想要', en:'I Want', ja:'欲しい', ko:'갖고싶다'}[_lang] || '我想要';
  if (input.value.trim() !== wantText) {
    errorEl.textContent = t('common.wantConfirm');
    errorEl.style.display = 'block';
    input.focus();
    return;
  }

  btn.disabled = true;
  btn.textContent = t('common.wanting');
  errorEl.style.display = 'none';

  try {
    var res = await fetch('/api/works/' + workId + '/want', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });

    // Check HTTP status code
    if (!res.ok) {
      var errData = await res.json().catch(function() { return {}; });
      if (res.status === 429) {
        errorEl.textContent = t('common.rateLimit');
      } else {
        errorEl.textContent = errData.error || t('common.failSubmit');
      }
      errorEl.style.display = 'block';
      btn.disabled = false;
      btn.textContent = t('common.ok');
      return;
    }

    var data = await res.json();

    var wantedList = getWantedWorks();
    if (wantedList.indexOf(workId) === -1) wantedList.push(workId);
    localStorage.setItem('f7wanted', JSON.stringify(wantedList));

    if (typeof allWorks !== 'undefined') {
      var w = allWorks.find(function(w) { return w.id === workId; });
      if (w) w.wants = data.wants;
    }

    updateWantButtons(workId, true, data.wants);
    closeWantModal();
    showToast(t('common.wantSuccess'), 'success');
  } catch (e) {
    console.error('Want failed:', e);
    btn.disabled = false;
    btn.textContent = t('common.ok');
    errorEl.textContent = t('common.failSubmit');
    errorEl.style.display = 'block';
  }
}

async function confirmUnwant(workId, currentCount) {
  if (!await showConfirm(t('common.unwantConfirm'), { danger: true })) return;
  doUnwant(workId, currentCount);
}

async function doUnwant(workId, currentCount) {
  try {
    var res = await fetch('/api/works/' + workId + '/unwant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });

    // Check HTTP status code
    if (!res.ok) {
      var errData = await res.json().catch(function() { return {}; });
      if (res.status === 429) {
        showToast(t('common.rateLimit'), 'warning');
      } else {
        showToast(errData.error || t('common.cancelFail'), 'error');
      }
      return;
    }

    var data = await res.json();

    var wantedList = getWantedWorks();
    wantedList = wantedList.filter(function(id) { return id !== workId; });
    localStorage.setItem('f7wanted', JSON.stringify(wantedList));

    if (typeof allWorks !== 'undefined') {
      var w = allWorks.find(function(w) { return w.id === workId; });
      if (w) w.wants = data.wants;
    }

    updateWantButtons(workId, false, data.wants);
  } catch (e) {
    console.error('Unwant failed:', e);
    showToast(t('common.cancelFail'), 'error');
  }
}

// ===== Follow System (关注) =====
function getFollowedCircles() {
  try { return JSON.parse(localStorage.getItem('f7followed') || '[]'); } catch { return []; }
}

function isFollowing(circleId) {
  return getFollowedCircles().includes(circleId);
}

function renderFollowButton(circleId, follows) {
  var following = isFollowing(circleId);
  if (following) {
    return '<button class="follow-btn follow-btn--done" data-circle-id="' + circleId + '" onclick="event.preventDefault();event.stopPropagation();toggleFollow(\'' + circleId + '\',this)">' + t('common.followed') + '</button>';
  }
  return '<button class="follow-btn" data-circle-id="' + circleId + '" onclick="event.preventDefault();event.stopPropagation();toggleFollow(\'' + circleId + '\',this)">' + t('common.follow') + '</button>';
}

async function toggleFollow(circleId, btn) {
  if (btn.disabled) return;
  btn.disabled = true;
  var following = isFollowing(circleId);
  var endpoint = following ? '/api/circles/' + circleId + '/unfollow' : '/api/circles/' + circleId + '/follow';
  try {
    var res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: getUid() })
    });

    if (!res.ok) {
      var errData = await res.json().catch(function() { return {}; });
      if (res.status === 429) {
        showToast(t('common.rateLimit'), 'warning');
      } else {
        showToast(errData.error || t('common.error'), 'error');
      }
      btn.disabled = false;
      return;
    }

    var data = await res.json();

    if (data.alreadyFollowing) {
      var followedList = getFollowedCircles();
      if (followedList.indexOf(circleId) === -1) {
        followedList.push(circleId);
        localStorage.setItem('f7followed', JSON.stringify(followedList));
      }
      updateFollowButtons(circleId, true, data.follows);
      return;
    }

    var followedList = getFollowedCircles();
    if (following) {
      followedList = followedList.filter(function(id) { return id !== circleId; });
    } else {
      if (followedList.indexOf(circleId) === -1) followedList.push(circleId);
    }
    localStorage.setItem('f7followed', JSON.stringify(followedList));

    var newFollowing = !following;
    updateFollowButtons(circleId, newFollowing, data.follows);
  } catch (e) {
    console.error('Follow failed:', e);
    btn.disabled = false;
    showToast(t('common.error'), 'error');
  }
}

function updateFollowButtons(circleId, following, count) {
  document.querySelectorAll('.follow-btn[data-circle-id="' + circleId + '"]').forEach(function(b) {
    b.disabled = false;
    if (following) {
      b.classList.add('follow-btn--done');
      b.textContent = t('common.followed');
    } else {
      b.classList.remove('follow-btn--done');
      b.textContent = t('common.follow');
    }
  });
}

// Debounce utility
function debounce(fn, delay = 300) {
  let timer;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

// Lightbox
let lightboxImages = [];
let lightboxIndex = 0;
let lbZoom = {
  scale: 1, tx: 0, ty: 0,
  targetScale: 1, targetTx: 0, targetTy: 0,
  dragging: false, startX: 0, startY: 0, startTx: 0, startTy: 0,
  raf: 0, animTimer: 0
};
let lbTouch = { swiping: false, dragging: false, pinching: false, swipeStartX: 0, swipeStartY: 0, swipeStartTime: 0, pinchStartDist: 0, pinchStartScale: 1, pinchOriginX: 0, pinchOriginY: 0, dragStartX: 0, dragStartY: 0, dragStartTx: 0, dragStartTy: 0, moved: false };

function getTouchDist(touches) {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

function lbClampScale(s) {
  return Math.max(0.5, Math.min(4, s));
}

function lbCancelLerp() {
  if (lbZoom.raf) {
    cancelAnimationFrame(lbZoom.raf);
    lbZoom.raf = 0;
  }
}

function lbSyncZoomClasses(img, scale) {
  const on = scale > 1.001;
  img.classList.toggle('lightbox-zoomed', on);
  const stage = img.closest('.lightbox-stage');
  if (stage) stage.classList.toggle('is-zooming', on);
}

function lbWriteTransform(img) {
  img.style.transform = `translate(${lbZoom.tx}px, ${lbZoom.ty}px) scale(${lbZoom.scale})`;
  lbSyncZoomClasses(img, lbZoom.scale);
}

function lbApplyImmediate(img) {
  lbCancelLerp();
  img.classList.remove('lightbox-animating');
  img.style.transition = 'none';
  lbZoom.targetScale = lbZoom.scale;
  lbZoom.targetTx = lbZoom.tx;
  lbZoom.targetTy = lbZoom.ty;
  lbWriteTransform(img);
}

// 连续输入（滚轮）用 rAF 插值，避免一格一格地跳
function lbLerpTo(img, scale, tx, ty) {
  lbZoom.targetScale = lbClampScale(scale);
  lbZoom.targetTx = tx;
  lbZoom.targetTy = ty;
  if (lbZoom.raf) return;
  const step = () => {
    const k = 0.22;
    const ds = lbZoom.targetScale - lbZoom.scale;
    const dx = lbZoom.targetTx - lbZoom.tx;
    const dy = lbZoom.targetTy - lbZoom.ty;
    if (Math.abs(ds) < 0.0006 && Math.abs(dx) < 0.35 && Math.abs(dy) < 0.35) {
      lbZoom.scale = lbZoom.targetScale;
      lbZoom.tx = lbZoom.targetTx;
      lbZoom.ty = lbZoom.targetTy;
      img.style.transition = 'none';
      lbWriteTransform(img);
      lbZoom.raf = 0;
      return;
    }
    lbZoom.scale += ds * k;
    lbZoom.tx += dx * k;
    lbZoom.ty += dy * k;
    img.style.transition = 'none';
    img.classList.remove('lightbox-animating');
    lbWriteTransform(img);
    lbZoom.raf = requestAnimationFrame(step);
  };
  lbZoom.raf = requestAnimationFrame(step);
}

// 离散动作（双击 / 回弹到 1 倍）用 CSS 缓动
function lbAnimateTo(img, scale, tx, ty, duration = 320) {
  lbCancelLerp();
  if (lbZoom.animTimer) clearTimeout(lbZoom.animTimer);
  scale = lbClampScale(scale);
  lbZoom.scale = scale;
  lbZoom.tx = tx;
  lbZoom.ty = ty;
  lbZoom.targetScale = scale;
  lbZoom.targetTx = tx;
  lbZoom.targetTy = ty;
  img.classList.remove('lightbox-dragging');
  img.classList.add('lightbox-animating');
  img.style.transition = `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1)`;
  img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  lbSyncZoomClasses(img, scale);
  lbZoom.animTimer = setTimeout(() => {
    img.classList.remove('lightbox-animating');
    if (!lbZoom.dragging && !lbTouch.dragging && !lbTouch.pinching) {
      img.style.transition = '';
    }
  }, duration + 40);
}

function openLightbox(images, startIndex = 0) {
  lightboxImages = images;
  lightboxIndex = startIndex;

  let overlay = document.getElementById('lightboxOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'lightboxOverlay';
    overlay.className = 'lightbox-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '图片查看器');
    overlay.innerHTML = `
      <button class="lightbox-close" aria-label="关闭图片查看器" onclick="closeLightbox()">&times;</button>
      <button class="lightbox-nav lightbox-prev" aria-label="上一张" onclick="event.stopPropagation();navLightbox(-1)">&#8249;</button>
      <div class="lightbox-stage"><img src="" alt="图片预览"></div>
      <button class="lightbox-nav lightbox-next" aria-label="下一张" onclick="event.stopPropagation();navLightbox(1)">&#8250;</button>
      <div class="lightbox-counter"></div>
    `;
    overlay.addEventListener('click', (e) => {
      if (e.target.tagName === 'IMG') return;
      // 长图滚动时点空白不关闭，避免误触
      const stage = e.target.closest?.('.lightbox-stage');
      if (stage && stage.classList.contains('is-scroll') && e.target === stage) return;
      if (e.target === overlay || e.target.tagName !== 'IMG') closeLightbox();
    });
    overlay._prevFocus = document.activeElement;
    document.body.appendChild(overlay);
    overlay.querySelector('.lightbox-close')?.focus();

    const stage = overlay.querySelector('.lightbox-stage');
    const img = overlay.querySelector('img');

    img.addEventListener('dblclick', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (lbZoom.scale > 1.05) {
        resetZoom(img);
      } else {
        // 以点击点为中心放大
        const rect = img.getBoundingClientRect();
        const scale = 2.5;
        const px = e.clientX - rect.left - rect.width / 2;
        const py = e.clientY - rect.top - rect.height / 2;
        const tx = px - (px - lbZoom.tx) * (scale / (lbZoom.scale || 1));
        const ty = py - (py - lbZoom.ty) * (scale / (lbZoom.scale || 1));
        lbAnimateTo(img, scale, tx, ty, 340);
      }
    });

    // 长图未放大时滚轮/触控板竖滑交给原生滚动；其余情况平滑缩放
    stage.addEventListener('wheel', (e) => {
      const canScroll = stage.classList.contains('is-scroll') && lbZoom.scale <= 1.001 && lbZoom.targetScale <= 1.001;
      if (canScroll && !e.ctrlKey) return;
      e.preventDefault();
      const base = lbZoom.raf || lbZoom.scale > 1.001 ? lbZoom.targetScale : lbZoom.scale;
      const factor = Math.exp(-e.deltaY * 0.0018);
      const next = lbClampScale(base * factor);
      // 以指针为锚点缩放，减少“突然跑掉”的感觉
      const rect = img.getBoundingClientRect();
      const px = e.clientX - rect.left - rect.width / 2;
      const py = e.clientY - rect.top - rect.height / 2;
      const cur = lbZoom.scale || 1;
      const ratio = next / cur;
      const tx = px - (px - lbZoom.tx) * ratio;
      const ty = py - (py - lbZoom.ty) * ratio;
      lbLerpTo(img, next, tx, ty);
    }, { passive: false });

    img.addEventListener('load', () => fitLightboxImage(img));

    img.addEventListener('mousedown', (e) => {
      if (lbZoom.scale <= 1.001) return;
      e.preventDefault();
      lbCancelLerp();
      if (lbZoom.animTimer) clearTimeout(lbZoom.animTimer);
      img.classList.remove('lightbox-animating');
      lbZoom.dragging = true;
      lbZoom.startX = e.clientX;
      lbZoom.startY = e.clientY;
      lbZoom.startTx = lbZoom.tx;
      lbZoom.startTy = lbZoom.ty;
      img.classList.add('lightbox-dragging');
    });

    document.addEventListener('mousemove', (e) => {
      if (!lbZoom.dragging) return;
      lbZoom.tx = lbZoom.startTx + (e.clientX - lbZoom.startX);
      lbZoom.ty = lbZoom.startTy + (e.clientY - lbZoom.startY);
      lbApplyImmediate(img);
    });

    document.addEventListener('mouseup', () => {
      if (!lbZoom.dragging) return;
      lbZoom.dragging = false;
      img.classList.remove('lightbox-dragging');
    });

    // ===== Touch events =====
    img.addEventListener('touchstart', (e) => {
      const touches = e.touches;
      if (touches.length === 1) {
        const t = touches[0];
        lbTouch.swipeStartX = t.clientX;
        lbTouch.swipeStartY = t.clientY;
        lbTouch.swipeStartTime = Date.now();
        lbTouch.moved = false;
        if (lbZoom.scale > 1.001) {
          lbCancelLerp();
          if (lbZoom.animTimer) clearTimeout(lbZoom.animTimer);
          img.classList.remove('lightbox-animating');
          lbTouch.dragging = true;
          lbTouch.dragStartX = t.clientX;
          lbTouch.dragStartY = t.clientY;
          lbTouch.dragStartTx = lbZoom.tx;
          lbTouch.dragStartTy = lbZoom.ty;
          img.classList.add('lightbox-dragging');
        } else if (!stage.classList.contains('is-scroll')) {
          lbTouch.swiping = true;
        }
      }
      if (touches.length === 2) {
        e.preventDefault();
        lbCancelLerp();
        if (lbZoom.animTimer) clearTimeout(lbZoom.animTimer);
        img.classList.remove('lightbox-animating');
        img.style.transition = 'none';
        lbTouch.swiping = false;
        lbTouch.dragging = false;
        lbTouch.pinching = true;
        lbTouch.moved = true;
        lbTouch.pinchStartDist = getTouchDist(touches);
        lbTouch.pinchStartScale = lbZoom.scale;
        const midX = (touches[0].clientX + touches[1].clientX) / 2;
        const midY = (touches[0].clientY + touches[1].clientY) / 2;
        const rect = img.getBoundingClientRect();
        lbTouch.pinchOriginX = midX - rect.left - rect.width / 2;
        lbTouch.pinchOriginY = midY - rect.top - rect.height / 2;
      }
    }, { passive: false });

    img.addEventListener('touchmove', (e) => {
      const touches = e.touches;
      if (lbTouch.pinching && touches.length === 2) {
        e.preventDefault();
        const dist = getTouchDist(touches);
        const newScale = lbClampScale(lbTouch.pinchStartScale * (dist / lbTouch.pinchStartDist));
        const ratio = newScale / (lbZoom.scale || 1);
        // 双指中心锚定，缩放跟随手指
        lbZoom.tx = lbTouch.pinchOriginX - (lbTouch.pinchOriginX - lbZoom.tx) * ratio;
        lbZoom.ty = lbTouch.pinchOriginY - (lbTouch.pinchOriginY - lbZoom.ty) * ratio;
        lbZoom.scale = newScale;
        lbApplyImmediate(img);
        return;
      }
      if (lbTouch.dragging && touches.length === 1 && lbZoom.scale > 1.001) {
        e.preventDefault();
        const t = touches[0];
        lbZoom.tx = lbTouch.dragStartTx + (t.clientX - lbTouch.dragStartX);
        lbZoom.ty = lbTouch.dragStartTy + (t.clientY - lbTouch.dragStartY);
        lbTouch.moved = true;
        lbApplyImmediate(img);
        return;
      }
      if (lbTouch.swiping && touches.length === 1 && lbZoom.scale <= 1.001) {
        const t = touches[0];
        const dx = t.clientX - lbTouch.swipeStartX;
        const dy = t.clientY - lbTouch.swipeStartY;
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
          e.preventDefault();
          lbTouch.moved = true;
          img.style.transition = 'none';
          img.style.transform = `translateX(${dx * 0.5}px)`;
        }
      }
    }, { passive: false });

    img.addEventListener('touchend', (e) => {
      if (lbTouch.pinching) {
        lbTouch.pinching = false;
        // 松手后若接近原尺寸，平滑回弹到 1 倍
        if (lbZoom.scale <= 1.08) {
          resetZoom(img);
        } else {
          img.style.transition = '';
        }
        return;
      }
      if (lbTouch.dragging) {
        lbTouch.dragging = false;
        img.classList.remove('lightbox-dragging');
        return;
      }
      if (lbTouch.swiping) {
        lbTouch.swiping = false;
        const dx = (e.changedTouches[0]?.clientX || 0) - lbTouch.swipeStartX;
        const elapsed = Date.now() - lbTouch.swipeStartTime;
        const velocity = Math.abs(dx) / elapsed;
        img.style.transition = '';
        if (Math.abs(dx) > 50 || (velocity > 0.3 && Math.abs(dx) > 30)) {
          if (dx > 0) navLightbox(-1);
          else navLightbox(1);
        } else {
          img.style.transform = '';
        }
      }
    }, { passive: true });

  }

  document.addEventListener('keydown', lightboxKeyHandler);
  document.body.style.overflow = 'hidden';
  updateLightbox();
  requestAnimationFrame(() => overlay.classList.add('open'));
}

function applyZoom(img) {
  lbApplyImmediate(img);
}

function resetZoom(img, immediate) {
  if (lbZoom.dragging || lbTouch.dragging || lbTouch.pinching) {
    lbZoom.dragging = false;
    lbTouch.dragging = false;
    img.classList.remove('lightbox-dragging');
  }
  const needsAnim = !immediate && (lbZoom.scale > 1.001 || lbZoom.tx || lbZoom.ty);
  lbZoom.scale = 1;
  lbZoom.tx = 0;
  lbZoom.ty = 0;
  lbZoom.targetScale = 1;
  lbZoom.targetTx = 0;
  lbZoom.targetTy = 0;
  img.classList.remove('lightbox-zoomed', 'lightbox-dragging');
  const stage = img.closest('.lightbox-stage');
  if (stage) stage.classList.remove('is-zooming');
  if (needsAnim) {
    lbAnimateTo(img, 1, 0, 0, 280);
  } else {
    lbCancelLerp();
    if (lbZoom.animTimer) clearTimeout(lbZoom.animTimer);
    img.classList.remove('lightbox-animating');
    img.style.transition = 'none';
    img.style.transform = '';
  }
}

// 长图判定：按整宽展示后仍超过视口高度，则整宽 + 竖向滚动
function fitLightboxImage(img) {
  const stage = img.closest('.lightbox-stage');
  if (!stage || !img.naturalWidth || !img.naturalHeight) return;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const displayW = Math.min(img.naturalWidth, vw);
  const displayH = img.naturalHeight * (displayW / img.naturalWidth);
  const isLong = displayH > vh * 1.02;
  img.classList.toggle('lightbox-long', isLong);
  stage.classList.toggle('is-scroll', isLong);
  if (!isLong) {
    stage.scrollTop = 0;
  }
}

function closeLightbox() {
  const overlay = document.getElementById('lightboxOverlay');
  if (overlay) {
    const img = overlay.querySelector('img');
    const stage = overlay.querySelector('.lightbox-stage');
    resetZoom(img, true);
    img.classList.remove('lightbox-long');
    if (stage) {
      stage.classList.remove('is-scroll', 'is-zooming');
      stage.scrollTop = 0;
    }
    overlay.classList.remove('open');
    const prev = overlay._prevFocus;
    if (prev && typeof prev.focus === 'function') prev.focus();
  }
  document.body.style.overflow = '';
  document.removeEventListener('keydown', lightboxKeyHandler);
}

function navLightbox(dir) {
  lightboxIndex = (lightboxIndex + dir + lightboxImages.length) % lightboxImages.length;
  updateLightbox(dir);
}

function updateLightbox(direction) {
  const overlay = document.getElementById('lightboxOverlay');
  if (!overlay) return;
  const img = overlay.querySelector('img');
  const stage = overlay.querySelector('.lightbox-stage');
  resetZoom(img, true);
  img.classList.remove('lightbox-long');
  if (stage) {
    stage.classList.remove('is-scroll', 'is-zooming');
    stage.scrollTop = 0;
  }
  if (direction) {
    img.style.transition = 'none';
    img.style.transform = `translateX(${direction > 0 ? '30%' : '-30%'})`;
    img.style.opacity = '0.5';
    requestAnimationFrame(() => {
      img.style.transition = 'transform 0.25s ease-out, opacity 0.25s ease-out';
      img.style.transform = 'translateX(0)';
      img.style.opacity = '1';
    });
  }
  img.onload = () => fitLightboxImage(img);
  img.src = lightboxImages[lightboxIndex];
  if (img.complete && img.naturalWidth) fitLightboxImage(img);
  const counter = overlay.querySelector('.lightbox-counter');
  const prev = overlay.querySelector('.lightbox-prev');
  const next = overlay.querySelector('.lightbox-next');
  if (lightboxImages.length > 1) {
    counter.textContent = `${lightboxIndex + 1} / ${lightboxImages.length}`;
    prev.style.display = 'flex';
    next.style.display = 'flex';
  } else {
    counter.textContent = '';
    prev.style.display = 'none';
    next.style.display = 'none';
  }
}

function lightboxKeyHandler(e) {
  const overlay = document.getElementById('lightboxOverlay');
  if (!overlay || !overlay.classList.contains('open')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') navLightbox(-1);
  if (e.key === 'ArrowRight') navLightbox(1);
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    const stage = overlay.querySelector('.lightbox-stage');
    if (stage && stage.classList.contains('is-scroll') && lbZoom.scale <= 1) {
      e.preventDefault();
      stage.scrollBy({ top: e.key === 'ArrowDown' ? 160 : -160, behavior: 'smooth' });
    }
  }
}

// ===== 作者登录态：前台创建入口 =====
function isAuthorLoggedIn() {
  try { return !!localStorage.getItem('f7author_token'); } catch { return false; }
}

// 作者已登录时：右下角入口（默认跳作者后台列表；也可传 href 自定义）
function mountAuthorCreateFab(opts) {
  if (!opts || !opts.label) return;
  if (!opts.tab && !opts.href) return;
  if (!isAuthorLoggedIn()) return;
  if (document.getElementById('authorCreateFab')) return;
  const a = document.createElement('a');
  a.id = 'authorCreateFab';
  a.className = 'author-create-fab';
  a.href = opts.href || ('/author.html?tab=' + encodeURIComponent(opts.tab));
  a.textContent = opts.label;
  a.setAttribute('aria-label', opts.label);
  document.body.appendChild(a);
  // 创建入口占右下角时隐藏「回到顶部」，避免叠按钮
  document.querySelectorAll('.back-to-top').forEach(el => {
    el.style.display = 'none';
  });
}

function authorHomeCircleId() {
  try {
    return localStorage.getItem('f7author_actAs') || localStorage.getItem('f7author_circleId') || '';
  } catch {
    return '';
  }
}

// Live-refresh public branding/footer when admin saves page settings.
if ('BroadcastChannel' in window) {
  const f7SettingsChannel = new BroadcastChannel('f7settings');
  f7SettingsChannel.onmessage = async () => {
    await loadSettingsFromAPI();
    applyFavicon();
    if (typeof _applyPageSettingsText === 'function') _applyPageSettingsText();
    const navbar = document.getElementById('navbar');
    if (navbar && typeof buildNavbar === 'function') navbar.innerHTML = buildNavbar(navbar.dataset.activePage);
    hydrateNavAuthor();
    const footer = document.getElementById('footer');
    if (footer && typeof buildFooter === 'function') footer.innerHTML = buildFooter();
  };
}

// Refresh the top-right author entry when login state changes in another tab,
// or when returning to a cached page after logging in/out.
function refreshAuthorNav() {
  const navbar = document.getElementById('navbar');
  if (!navbar || !navbar.classList.contains('app-shell')) return;
  navbar.innerHTML = buildNavbar(navbar.dataset.activePage);
  hydrateNavAuthor();
}
window.addEventListener('storage', (e) => {
  if (['f7author_token', 'f7author_circleId', 'f7author_actAs', AUTHOR_NAV_PROFILE_KEY].includes(e.key)) {
    refreshAuthorNav();
  }
});
window.addEventListener('pageshow', () => {
  let token = '';
  try { token = localStorage.getItem('f7author_token') || ''; } catch {}
  const hasAvatar = !!document.querySelector('.nav-author-avatar');
  if ((!!token) !== hasAvatar) refreshAuthorNav();
});

// Keep the keyboard-only skip link hidden unless it was reached with Tab.
let skipLinkKeyboardIntent = false;document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    skipLinkKeyboardIntent = true;
    const link = document.querySelector('.skip-link');
    if (link && document.activeElement === link) link.classList.add('is-visible');
  }
}, true);
document.addEventListener('pointerdown', () => {
  skipLinkKeyboardIntent = false;
}, true);
document.addEventListener('focusin', (e) => {
  if (!e.target || !e.target.classList || !e.target.classList.contains('skip-link')) return;
  if (!skipLinkKeyboardIntent) {
    e.target.classList.remove('is-visible');
    e.target.blur();
    return;
  }
  e.target.classList.add('is-visible');
}, true);
document.addEventListener('focusout', (e) => {
  if (e.target && e.target.classList && e.target.classList.contains('skip-link')) {
    e.target.classList.remove('is-visible');
  }
}, true);
function hideRestoredSkipFocus() {
  const link = document.querySelector('.skip-link');
  if (!link) return;
  link.classList.remove('is-visible');
  if (document.activeElement === link && !skipLinkKeyboardIntent) link.blur();
}
window.addEventListener('pageshow', () => setTimeout(hideRestoredSkipFocus, 60));
document.addEventListener('DOMContentLoaded', () => setTimeout(hideRestoredSkipFocus, 0));
