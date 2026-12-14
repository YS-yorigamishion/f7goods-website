// f7goods Admin Panel JS
let CATEGORIES = {
  figure: '手办/模型', goods: '周边杂货', doujin: '同人志',
  cd: '音乐CD', apparel: '服饰', other: '其他'
};
let STATUS_LABELS = {
  on_sale: '发售中', pre_order: '预约中', sold_out: '已售罄', coming_soon: '即将发售'
};
let PROJECT_STATUS_LABELS = {
  recruiting: '招募中', in_progress: '进行中', completed: '已完成', cancelled: '已取消'
};
let PROJECT_CATEGORIES = {
  game: '游戏', music: '音乐', art: '画集', event: '活动', other: '其他'
};
let EVENT_STATUS_LABELS = {};
let EVENT_STATUS_ORDERED = [];
let CIRCLE_CATEGORIES = {};

// Custom confirm dialog
function toggleAdminSidebar(force) {
  const side = document.getElementById('sidebar');
  if (!side) return;
  const next = typeof force === 'boolean' ? force : !side.classList.contains('open');
  side.classList.toggle('open', next);
  document.getElementById('sidebarOverlay')?.classList.toggle('open', next);
  document.querySelector('.mobile-toggle')?.setAttribute('aria-expanded', next ? 'true' : 'false');
}

function showConfirm(message, options = {}) {
  return new Promise((resolve) => {
    const { title = '确认', confirmText = '确定', cancelText = '取消', danger = false } = options;
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;padding:1rem;';
    overlay.innerHTML = `<div style="background:var(--card-bg);border-radius:var(--radius);padding:1.5rem;max-width:400px;width:100%;box-shadow:var(--shadow-lg);">
      <h3 style="margin:0 0 1rem;font-size:1.1rem;">${title}</h3>
      <p style="color:var(--ink);margin:0 0 1.5rem;line-height:1.6;white-space:pre-wrap;">${message}</p>
      <div style="display:flex;gap:0.8rem;justify-content:flex-end;">
        <button class="btn" id="confirmCancel" style="background:var(--paper);border:1px solid var(--line);color:var(--ink);">${cancelText}</button>
        <button class="btn" id="confirmOk" style="background:var(--accent);border:1px solid var(--accent);color:white;">${confirmText}</button>
      </div>
    </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#confirmCancel').onclick = () => { overlay.remove(); resolve(false); };
    overlay.querySelector('#confirmOk').onclick = () => { overlay.remove(); resolve(true); };
    overlay.addEventListener('click', (e) => { if (e.target === overlay) { overlay.remove(); resolve(false); } });
  });
}

function showReasonDialog(title = '拒绝原因') {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;padding:1rem;';
    overlay.innerHTML = `<div style="background:var(--card-bg);border-radius:var(--radius);padding:1.5rem;max-width:440px;width:100%;box-shadow:var(--shadow-lg);">
      <h3 style="margin:0 0 1rem;font-size:1.1rem;">${escText(title)}</h3>
      <textarea class="form-input" id="reasonDialogInput" rows="4" placeholder="可填写拒绝原因，作者会在通知中看到" style="width:100%;box-sizing:border-box;"></textarea>
      <div style="display:flex;gap:0.8rem;justify-content:flex-end;margin-top:1rem;">
        <button class="btn" id="reasonCancel" style="background:var(--border);color:var(--ink);">取消</button>
        <button class="btn" id="reasonOk" style="background:var(--accent);color:white;">确认拒绝</button>
      </div>
    </div>`;
    document.body.appendChild(overlay);
    const input = overlay.querySelector('#reasonDialogInput');
    input.focus();
    const close = (value) => { overlay.remove(); resolve(value); };
    overlay.querySelector('#reasonCancel').onclick = () => close(null);
    overlay.querySelector('#reasonOk').onclick = () => close(input.value.trim());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(null); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(null); });
  });
}

function showPasswordResetDialog() {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;padding:1rem;';
    overlay.innerHTML = `<div style="background:var(--card-bg);border-radius:var(--radius);padding:1.5rem;max-width:400px;width:100%;box-shadow:var(--shadow-lg);">
      <h3 style="margin:0 0 1rem;font-size:1.1rem;">重置作者密码</h3>
      <label style="font-size:0.8rem;color:var(--haze);">新密码（至少 8 位）</label>
      <input class="form-input" id="resetPwInput" type="password" autocomplete="new-password" style="width:100%;box-sizing:border-box;margin-top:0.3rem;">
      <p id="resetPwError" style="color:var(--accent);font-size:0.78rem;margin:0.4rem 0 0;"></p>
      <div style="display:flex;gap:0.5rem;justify-content:space-between;margin-top:1rem;">
        <button class="btn" id="resetPwGenerate" style="background:var(--border);color:var(--ink);">生成随机密码</button>
        <div style="display:flex;gap:0.5rem;">
          <button class="btn" id="resetPwCancel" style="background:var(--border);color:var(--ink);">取消</button>
          <button class="btn" id="resetPwOk" style="background:var(--accent);color:white;">确认重置</button>
        </div>
      </div>
    </div>`;
    document.body.appendChild(overlay);
    const input = overlay.querySelector('#resetPwInput');
    const err = overlay.querySelector('#resetPwError');
    input.focus();
    const close = (value) => { overlay.remove(); resolve(value); };
    overlay.querySelector('#resetPwCancel').onclick = () => close(null);
    overlay.querySelector('#resetPwGenerate').onclick = () => {
      input.value = Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8) + '!';
      input.type = 'text';
      err.textContent = '';
    };
    overlay.querySelector('#resetPwOk').onclick = () => {
      if (!input.value || input.value.length < 8) { err.textContent = '密码至少 8 位'; return; }
      close(input.value);
    };
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(null); });
  });
}

async function loadCategoriesFromAPI() {
  try {
    const res = await fetch('/api/categories');
    if (!res.ok) return;
    const cats = await res.json();
    if (cats.works) {
      CATEGORIES = {};
      cats.works.forEach(c => CATEGORIES[c.id] = c.name);
    }
    if (cats.workStatus) {
      STATUS_LABELS = {};
      cats.workStatus.forEach(c => STATUS_LABELS[c.id] = c.name);
    }
    if (cats.projects) {
      PROJECT_CATEGORIES = {};
      cats.projects.forEach(c => PROJECT_CATEGORIES[c.id] = c.name);
    }
    if (cats.projectStatus) {
      PROJECT_STATUS_LABELS = {};
      cats.projectStatus.forEach(c => PROJECT_STATUS_LABELS[c.id] = c.name);
    }
    if (cats.eventStatus) {
      EVENT_STATUS_ORDERED = [...cats.eventStatus].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
      EVENT_STATUS_LABELS = {};
      EVENT_STATUS_ORDERED.forEach(c => EVENT_STATUS_LABELS[c.id] = c.name);
    }
    if (cats.circleCategories) {
      CIRCLE_CATEGORIES = {};
      cats.circleCategories.forEach(c => CIRCLE_CATEGORIES[c.id] = c.name);
    }
  } catch (e) {
    // Use defaults
  }
}

let token = localStorage.getItem('f7admin_token');

function workCategoryLabel(work) {
  const custom = String(work?.customCategory || '').trim();
  if (work?.category === 'qita' && custom) return custom;
  return CATEGORIES[work?.category] || work?.category || '';
}
let currentPage = 'dashboard';
let adminDirty = false;
let modalDirty = false;
const ADMIN_PAGES = new Set(['dashboard','health','approval','page-stats','author-stats','editlog','works','tags','circles','events','booths','projects','updates','carousel','images','categories','settings','backup','app-release','announcements','contacts']);

function pageFromHash() {
  const page = (location.hash || '').replace(/^#/, '');
  return ADMIN_PAGES.has(page) ? page : 'dashboard';
}
let adminWorksData = [];
let adminWorksSearchData = [];
let adminTagData = [];
let adminUntaggedWorks = [];
let adminEventsData = [];
let adminCirclesData = [];
let adminCirclesSearchData = [];
let adminProjectsData = [];
let adminUpdatesData = [];
let adminCirclesMap = {};

// Pagination state
const PAGE_LIMIT = 20;
let pagination = {
  works: { page: 1, total: 0, totalPages: 0 },
  events: { page: 1, total: 0, totalPages: 0 },
  circles: { page: 1, total: 0, totalPages: 0 },
  projects: { page: 1, total: 0, totalPages: 0 },
  updates: { page: 1, total: 0, totalPages: 0 }
};

// Pagination control renderer
function renderPagination(type, loadFunc) {
  const p = pagination[type];
  if (p.totalPages <= 1) return '';

  let html = '<div style="display:flex;align-items:center;justify-content:center;gap:0.5rem;margin-top:1rem;padding:0.5rem;">';

  // Previous button
  if (p.page > 1) {
    html += `<button class="btn-sm" onclick="${loadFunc}(${p.page - 1})" style="padding:0.3rem 0.6rem;">上一页</button>`;
  }

  // Page numbers
  const maxVisible = 5;
  let startPage = Math.max(1, p.page - Math.floor(maxVisible / 2));
  let endPage = Math.min(p.totalPages, startPage + maxVisible - 1);
  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  if (startPage > 1) {
    html += `<button class="btn-sm" onclick="${loadFunc}(1)" style="padding:0.3rem 0.6rem;">1</button>`;
    if (startPage > 2) html += '<span style="color:var(--haze);">...</span>';
  }

  for (let i = startPage; i <= endPage; i++) {
    const isActive = i === p.page;
    html += `<button class="btn-sm" onclick="${loadFunc}(${i})" style="padding:0.3rem 0.6rem;${isActive ? 'background:var(--accent);color:white;' : ''}">${i}</button>`;
  }

  if (endPage < p.totalPages) {
    if (endPage < p.totalPages - 1) html += '<span style="color:var(--haze);">...</span>';
    html += `<button class="btn-sm" onclick="${loadFunc}(${p.totalPages})" style="padding:0.3rem 0.6rem;">${p.totalPages}</button>`;
  }

  // Next button
  if (p.page < p.totalPages) {
    html += `<button class="btn-sm" onclick="${loadFunc}(${p.page + 1})" style="padding:0.3rem 0.6rem;">下一页</button>`;
  }

  // Info
  html += `<span style="color:var(--haze);font-size:0.85rem;margin-left:1rem;">共 ${p.total} 条</span>`;

  html += '</div>';
  return html;
}

// ===== Auth =====
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const errEl = document.getElementById('loginError');
  errEl.style.display = 'none';

  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: form.username.value, password: form.password.value })
    });
    const data = await res.json();
    if (!res.ok) {
      errEl.textContent = data.error || '登录失败';
      errEl.style.display = 'block';
      return;
    }
    token = data.token;
    localStorage.setItem('f7admin_token', token);
    showAdmin();
  } catch {
    errEl.textContent = '网络错误，请重试';
    errEl.style.display = 'block';
  }
});

document.getElementById('logoutBtn').addEventListener('click', (e) => {
  e.preventDefault();
  token = null;
  localStorage.removeItem('f7admin_token');
  document.getElementById('adminApp').style.display = 'none';
  document.getElementById('loginScreen').style.display = 'flex';
});

async function showAdmin() {
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('adminApp').style.display = 'flex';
  await loadCategoriesFromAPI();
  navigateTo(pageFromHash());
}

// Check existing token on load
if (token) {
  // Verify token by making a lightweight API call
  fetch('/api/admin/pageviews', {
    headers: { 'Authorization': `Bearer ${token}` }
  }).then(res => {
    if (res.ok) showAdmin();
    else {
      token = null;
      localStorage.removeItem('f7admin_token');
    }
  }).catch(() => {});
}

// ===== Navigation =====
document.querySelectorAll('.sidebar-link[data-page]').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    navigateTo(link.dataset.page);
  });
});

window.addEventListener('hashchange', () => navigateTo(pageFromHash()));

// Warn before losing unsaved page-setting edits.
document.addEventListener('input', (e) => {
  if (e.target.closest('#settingsContent')) adminDirty = true;
  if (e.target.closest('#modalBody')) modalDirty = true;
});
document.addEventListener('change', (e) => {
  if (e.target.closest('#settingsContent')) adminDirty = true;
  if (e.target.closest('#modalBody')) modalDirty = true;
});
window.addEventListener('beforeunload', (e) => {
  if (!adminDirty && !modalDirty) return;
  e.preventDefault();
  e.returnValue = '';
});

function navigateTo(page) {
  if (!ADMIN_PAGES.has(page)) page = 'dashboard';
  if (adminDirty && page !== currentPage) {
    if (!confirm('当前设置还没有保存，确定离开吗？')) {
      // Restore the hash so the URL does not point at the abandoned page.
      history.replaceState(null, '', '#' + currentPage);
      return;
    }
    adminDirty = false;
  }
  if (location.hash !== '#' + page) history.replaceState(null, '', '#' + page);
  currentPage = page;
  document.querySelectorAll('.sidebar-link[data-page]').forEach(l => l.classList.remove('active'));
  document.querySelector(`.sidebar-link[data-page="${page}"]`)?.classList.add('active');
  document.querySelectorAll('.admin-page').forEach(p => p.classList.remove('active'));
  document.getElementById(`page-${page}`)?.classList.add('active');
  if (document.getElementById('sidebar')?.classList.contains('open')) toggleAdminSidebar(false);

  const titles = { dashboard: '仪表盘', health: '运维中心', works: '作品管理', tags: '标签管理', events: '活动管理', booths: '摊位管理', circles: '作者管理', projects: '企划管理', updates: '动态管理', carousel: '首页轮播', categories: '分类管理', images: '图片管理', settings: '页面设置', backup: '数据备份', 'app-release': 'App 发布', announcements: '公告管理', editlog: '编辑历史', contacts: '联系消息', 'page-stats': '浏览统计', approval: '审核管理', 'author-stats': '作者统计' };
  document.getElementById('pageTitle').textContent = titles[page] || page;

  // 顶栏分组标签
  const groups = {
    dashboard: '总览', health: '总览', approval: '总览', 'page-stats': '总览', 'author-stats': '总览', editlog: '总览',
    works: '内容', tags: '内容', circles: '内容', events: '内容', booths: '内容', projects: '内容', updates: '内容', carousel: '内容',
    images: '素材', categories: '素材',
    settings: '站点', backup: '站点', 'app-release': '站点', announcements: '站点', contacts: '站点'
  };
  const crumb = document.getElementById('headerCrumb');
  if (crumb) crumb.textContent = groups[page] || '';

  // Load data for the page
  if (page === 'dashboard') loadDashboard();
  else if (page === 'health') loadHealthPage();
  else if (page === 'works') { loadWorks(); syncWorkApprovalToggle(); }
  else if (page === 'tags') loadAdminTags();
  else if (page === 'events') { loadEvents(); syncContentApprovalToggles(); }
  else if (page === 'booths') loadBoothsPage();
  else if (page === 'circles') loadCircles();
  else if (page === 'projects') { loadProjects(); loadAdminSeries(); syncContentApprovalToggles(); }
  else if (page === 'categories') loadCategories();
  else if (page === 'images') loadImages();
  else if (page === 'settings') loadSettings();
  else if (page === 'backup') loadAdminBackups();
  else if (page === 'app-release') loadAppRelease();
  else if (page === 'announcements') loadAnnouncements();
  else if (page === 'updates') { loadUpdates(); syncContentApprovalToggles(); }
  else if (page === 'carousel') loadCarouselAdmin();
  else if (page === 'editlog') loadEditLog();
  else if (page === 'approval') loadApprovalPage();
  else if (page === 'author-stats') loadAuthorStats();
  else if (page === 'page-stats') loadPageStats();
  else if (page === 'contacts') loadContacts();

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('open');
}

function appReleaseSize(bytes) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + ' MB';
  if (n >= 1024) return (n / 1024).toFixed(1) + ' KB';
  return n + ' B';
}

function appReleaseDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? escText(value) : d.toLocaleString('zh-CN', { hour12: false });
}

function renderAppRelease(data) {
  const version = data?.version || {};
  const current = document.getElementById('appReleaseCurrent');
  if (current) {
    if (!version.versionName) {
      current.innerHTML = '<div class="app-release-empty">还没有发布版本。填写下方表单，上传第一个 APK。</div>';
    } else {
      const notes = Array.isArray(version.notes) ? version.notes : [];
      current.innerHTML = `<div class="app-release-current-head">
        <div>
          <div class="app-release-version">${escText(version.versionName)}</div>
          <div class="app-release-meta">
            <span>versionCode ${escText(version.versionCode ?? 0)}</span>
            <span>${escText(version.channel || 'stable')}</span>
            <span>${appReleaseSize(version.size)}</span>
            <span>${escText(appReleaseDate(version.publishedAt))}</span>
          </div>
        </div>
        <a class="btn" href="${escText(version.url || '#')}" target="_blank" rel="noopener">下载当前 APK</a>
      </div>
      ${notes.length ? `<ul class="app-release-notes">${notes.map(n => `<li>${escText(n)}</li>`).join('')}</ul>` : ''}`;
    }
  }
  const list = document.getElementById('appReleaseApkList');
  if (list) {
    const apks = Array.isArray(data?.apks) ? data.apks : [];
    let currentName = '';
    try { currentName = decodeURIComponent(String(version.url || '').split('/').pop() || ''); } catch {}
    list.innerHTML = apks.length
      ? apks.map(apk => {
          const isCurrent = apk.name === currentName;
          return `<div class="app-release-apk-row">
            <div><b>${escText(apk.name)}</b><small>${appReleaseSize(apk.size)} · ${escText(appReleaseDate(apk.modifiedAt))}</small></div>
            <div class="app-release-apk-actions">
              <a href="${escText(apk.url)}" target="_blank" rel="noopener">下载</a>
              ${isCurrent
                ? '<span class="app-release-current-label">当前版本</span>'
                : `<button type="button" class="app-release-delete" onclick="deleteAppRelease('${escText(apk.name)}')">删除</button>`}
            </div>
          </div>`;
        }).join('')
      : '<div class="app-release-empty">还没有上传 APK。</div>';
    const cleanup = document.getElementById('appReleaseCleanupBtn');
    if (cleanup) cleanup.style.display = apks.some(apk => apk.name !== currentName) ? '' : 'none';
  }
  const hint = document.getElementById('appReleaseUploadHint');
  if (hint) hint.textContent = `上传后会立即替换当前版本；最大 ${appReleaseSize(data?.maxSize || 80 * 1024 * 1024)}。`;
}

async function loadAppRelease() {
  void loadAppUsage();
  const current = document.getElementById('appReleaseCurrent');
  if (current) current.innerHTML = '<div class="loading"><div class="spinner"></div><p>加载当前版本...</p></div>';
  try {
    const data = await adminAPI('GET', '/api/admin/app-release');
    if (data?.error) throw new Error(data.error);
    renderAppRelease(data);
  } catch (e) {
    if (current) current.innerHTML = `<div class="app-release-empty">${escText(e.message || '加载失败')}</div>`;
    showToast(e.message || '加载 App 发布信息失败', 'error');
  }
}

let appUsageRange = '30d';

async function loadAppUsage(range = appUsageRange) {
  appUsageRange = ['30d', 'month', 'year'].includes(range) ? range : '30d';
  const summary = document.getElementById('appUsageSummary');
  if (!summary) return;
  const button = document.getElementById('appUsageRefresh');
  if (button.disabled) return;
  button.disabled = true;
  summary.textContent = '加载活跃统计…';
  document.querySelectorAll('.app-usage-range button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.range === appUsageRange);
  });
  try {
    const data = await adminAPI('GET', '/api/admin/app-usage?range=' + encodeURIComponent(appUsageRange));
    if (!data || data.error) throw new Error(data?.error || '读取活跃统计失败');
    const number = value => Number(value).toLocaleString('zh-CN');
    const versions = Array.isArray(data.versions) ? data.versions : [];
    summary.innerHTML = `<div class="app-usage-metrics">
      <div><span>累计安装</span><strong>${number(data.totalInstalls)}</strong></div>
      <div><span>今日活跃安装 · ${escText(data.day)}</span><strong>${number(data.todayActive)}</strong></div>
      <div><span>近 30 天活跃安装</span><strong>${number(data.monthlyActive)}</strong></div>
    </div>
    ${versions.length ? `<table class="admin-table">
      <thead><tr><th>近 30 天最后使用的版本</th><th>活跃安装</th></tr></thead>
      <tbody>${versions.map(item => `<tr><td>${escText(item.versionName)}</td><td>${number(item.count)}</td></tr>`).join('')}</tbody>
    </table>` : '<p>还没有安装上报活跃记录。</p>'}`;
    const title = document.getElementById('appUsageChartTitle');
    if (title) title.textContent = { '30d': '近 30 天安装趋势', month: '本月安装趋势', year: '本年安装趋势' }[appUsageRange];
    await ensureChartJs();
    renderAppUsageChart(data.daily, appUsageRange);
  } catch (e) {
    summary.textContent = e.message || '读取活跃统计失败';
  } finally {
    button.disabled = false;
  }
}

function setAppUsageRange(range) {
  if (range === appUsageRange) return;
  appUsageRange = range;
  loadAppUsage(range);
}

function renderAppUsageChart(daily, range = '30d') {
  const canvas = document.getElementById('appUsageChart');
  if (!canvas || typeof Chart === 'undefined') return;
  const rows = Array.isArray(daily) ? daily : [];
  if (canvas.__chart) canvas.__chart.destroy();
  canvas.__chart = new Chart(canvas, {
    type: 'line',
    data: {
      labels: rows.map(item => {
        const date = String(item.date || '');
        return range === 'year' ? date : date.slice(5);
      }),
      datasets: [
        {
          label: '累计安装',
          data: rows.map(item => Number(item.cumulativeInstalls) || 0),
          borderColor: '#6c5ce7',
          backgroundColor: 'rgba(108,92,231,.10)',
          fill: true,
          tension: 0.28,
          pointRadius: 2,
          pointHoverRadius: 4,
          borderWidth: 2
        },
        {
          label: '每日新增',
          data: rows.map(item => Number(item.newInstalls) || 0),
          borderColor: '#c4434f',
          backgroundColor: 'rgba(196,67,79,.08)',
          fill: false,
          tension: 0.28,
          pointRadius: 2,
          pointHoverRadius: 4,
          borderWidth: 2,
          yAxisID: 'y1'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: true, position: 'top', align: 'end', labels: { boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { size: 11 } } }
      },
      scales: {
        x: { grid: { display: false }, ticks: { maxTicksLimit: 10, font: { size: 10 } } },
        y: { beginAtZero: true, position: 'left', ticks: { precision: 0, font: { size: 10 } } },
        y1: { beginAtZero: true, position: 'right', grid: { drawOnChartArea: false }, ticks: { precision: 0, font: { size: 10 } } }
      }
    }
  });
}

async function submitAppRelease(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const file = document.getElementById('appReleaseApk')?.files?.[0];
  const versionName = document.getElementById('appReleaseVersionName')?.value.trim() || '';
  const versionCode = document.getElementById('appReleaseVersionCode')?.value.trim() || '';
  const btn = document.getElementById('appReleaseSubmit');
  if (!file) { showToast('请选择 APK 文件', 'error'); return; }
  if (!/^\d+(?:\.\d+){1,3}$/.test(versionName)) { showToast('版本名必须是类似 3.0.1 的数字，不能带 v', 'error'); return; }
  if (!/^\d+$/.test(versionCode) || Number(versionCode) < 1) { showToast('版本号必须是大于 0 的整数', 'error'); return; }
  if (file.size > 80 * 1024 * 1024) { showToast('APK 不能超过 80MB', 'error'); return; }
  const data = new FormData(form);
  const oldText = btn?.textContent || '上传并发布';
  if (btn) { btn.disabled = true; btn.textContent = '上传中...'; }
  try {
    const res = await fetch('/api/admin/app-release', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token },
      body: data
    });
    if (res.status === 401) {
      token = null;
      localStorage.removeItem('f7admin_token');
      location.reload();
      return;
    }
    const raw = await res.text();
    let payload = {};
    try {
      payload = raw ? JSON.parse(raw) : {};
    } catch {
      throw new Error(res.status === 413
        ? '上传文件超过服务器限制，请确认 APK 小于 80MB'
        : `服务器返回了非 JSON 响应（HTTP ${res.status}），请检查反向代理上传限制`);
    }
    if (!res.ok) throw new Error(payload.error || '发布失败');
    showToast('App ' + versionName + ' 已发布', 'success');
    form.reset();
    const minSdk = document.getElementById('appReleaseMinSdk');
    if (minSdk) minSdk.value = '24';
    await loadAppRelease();
  } catch (e) {
    showToast(e.message || '发布失败', 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = oldText; }
  }
}

async function deleteAppRelease(name) {
  if (!name) return;
  const ok = await showConfirm(`确定删除 ${name}？`, { title: '删除旧版本', confirmText: '删除', danger: true });
  if (!ok) return;
  try {
    const data = await adminAPI('DELETE', `/api/admin/app-release/${encodeURIComponent(name)}`);
    if (data?.error) throw new Error(data.error);
    showToast('已删除 ' + name, 'success');
    await loadAppRelease();
  } catch (e) {
    showToast(e.message || '删除失败', 'error');
  }
}

async function cleanupOldAppReleases() {
  try {
    const data = await adminAPI('GET', '/api/admin/app-release');
    if (data?.error) throw new Error(data.error);
    let currentName = '';
    try { currentName = decodeURIComponent(String(data?.version?.url || '').split('/').pop() || ''); } catch {}
    const old = (Array.isArray(data?.apks) ? data.apks : []).filter(apk => apk.name !== currentName);
    if (!old.length) { showToast('没有需要清理的旧版本', 'success'); return; }
    const ok = await showConfirm(`将删除 ${old.length} 个旧版本，只保留当前版本，确定继续？`, { title: '清理旧版本', confirmText: '全部删除', danger: true });
    if (!ok) return;
    for (const apk of old) {
      const result = await adminAPI('DELETE', `/api/admin/app-release/${encodeURIComponent(apk.name)}`);
      if (result?.error) throw new Error(result.error);
    }
    showToast(`已清理 ${old.length} 个旧版本`, 'success');
    await loadAppRelease();
  } catch (e) {
    showToast(e.message || '清理失败', 'error');
  }
}

// ===== API Helper =====
async function adminAPI(method, path, body) {
  const opts = {
    method,
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(path, opts);
  if (res.status === 401) {
    token = null;
    localStorage.removeItem('f7admin_token');
    location.reload();
    return;
  }
  if (method !== 'GET' && res.ok) modalDirty = false;
  return res.json();
}

function wrapSaveButton(asyncFn) {
  const btn = document.getElementById('modalSave');
  const origText = btn.textContent;
  btn.disabled = true;
  btn.textContent = '保存中...';
  asyncFn().finally(() => { btn.disabled = false; btn.textContent = origText; });
}

function removeImageButton(extraOnClick) {
  const onclick = extraOnClick ? `this.parentElement.remove();${extraOnClick}` : 'this.parentElement.remove()';
  return `<button onclick="${onclick}" style="position:absolute;top:-4px;right:-4px;width:18px;height:18px;border-radius:50%;background:var(--accent);color:white;border:none;font-size:10px;cursor:pointer;line-height:1;">&times;</button>`;
}

function exportToCSV(filename, headers, rows) {
  if (rows.length === 0) { showToast('没有数据可导出', 'error'); return; }
  const csv = [headers, ...rows].map(r => r.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function uploadImagesToField(inputId, previewId, shape = 'square') {
  const input = document.getElementById(inputId);
  if (!input.files.length) { showToast('请选择图片', 'error'); return; }
  const preview = document.getElementById(previewId);
  const borderRadius = shape === 'circle' ? '50%' : '6px';
  for (const file of input.files) {
    const res = await uploadImage(file);
    if (res.url) {
      const div = document.createElement('div');
      div.style.cssText = 'position:relative;';
      div.innerHTML = `<img src="${safeImgUrl(res.url)}" style="width:80px;height:80px;object-fit:cover;border-radius:${borderRadius};">` + removeImageButton();
      preview.appendChild(div);
    }
  }
  input.value = '';
}

async function uploadImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: formData
  });
  return res.json();
}

// Helper: get current date in Chinese time (UTC+8)
function getChinaDate() {
  const now = new Date();
  const chinaTime = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  return chinaTime.toISOString().slice(0, 10);
}

// Helper: get date N days ago in Chinese time
function getChinaDateDaysAgo(days) {
  const now = new Date();
  const target = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const chinaTime = new Date(target.getTime() + 8 * 60 * 60 * 1000);
  return chinaTime.toISOString().slice(0, 10);
}

// ===== Pageview Cleanup =====
async function cleanupPageviews() {
  if (!await showConfirm('确定要清理365天前的历史浏览数据吗？')) return;
  try {
    const result = await adminAPI('POST', '/api/admin/pageviews/cleanup');
    if (result.success) {
      const removedDaily = result.before.dailyCount - result.after.dailyCount;
      const removedVisitors = result.before.visitorCount - result.after.visitorCount;
      showToast(`清理完成！ | 删除了 ${removedDaily} 天的浏览记录 | 删除了 ${removedVisitors} 天的访客记录`, 'error');
      loadDashboard(); // Refresh dashboard
    } else {
      showToast('清理失败: ' + (result.error || '未知错误'), 'error');
    }
  } catch (e) {
    showToast('清理失败: ' + e.message, 'error');
  }
}

// ===== Admin Notifications =====
let adminNotifications = [];

function loadAdminNotificationsWithData(works, events, circles, projects, updates) {
  adminNotifications = [];

  // Pending events
  const pendingEvents = (events || []).filter(e => e.approvalStatus === 'pending');
  pendingEvents.forEach(e => {
    adminNotifications.push({ type: 'event', id: e.id, title: e.title, message: '新活动待审核' });
  });

  // Pending projects
  const pendingProjects = (projects || []).filter(p => p.approvalStatus === 'pending');
  pendingProjects.forEach(p => {
    adminNotifications.push({ type: 'project', id: p.id, title: p.title, message: '新企划待审核' });
  });

  // Pending updates
  const pendingUpdates = (updates || []).filter(u => u.approvalStatus === 'pending');
  pendingUpdates.forEach(u => {
    adminNotifications.push({ type: 'update', id: u.id, title: u.title, message: '新动态待审核' });
  });

  // Pending works
  const pendingWorks = (works || []).filter(w => w.approvalStatus === 'pending');
  pendingWorks.forEach(w => {
    adminNotifications.push({ type: 'work', id: w.id, title: w.title, message: '新作品待审核' });
  });

  // Update badge
  const badge = document.getElementById('adminNotifBadge');
  if (badge) {
    badge.textContent = adminNotifications.length;
    badge.style.display = adminNotifications.length > 0 ? 'block' : 'none';
  }
}

async function loadAdminNotifications() {
  try {
    const [circles, events, projects, updates, works] = await Promise.all([
      adminAPI('GET', '/api/admin/circles'),
      adminAPI('GET', '/api/admin/events'),
      adminAPI('GET', '/api/admin/projects'),
      adminAPI('GET', '/api/admin/updates'),
      adminAPI('GET', '/api/admin/works')
    ]);
    loadAdminNotificationsWithData(works, events, circles, projects, updates);
  } catch (e) {
    console.error('Failed to load notifications:', e);
  }
}

function showAdminNotifications() {
  const overlay = document.createElement('div');
  overlay.id = 'adminNotifOverlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:1000;display:flex;align-items:center;justify-content:center;padding:1rem;';
  overlay.innerHTML = `<div style="background:var(--card-bg);border-radius:var(--radius);padding:1.5rem;max-width:400px;width:100%;max-height:80vh;overflow-y:auto;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
      <h3 style="margin:0;">🔔 通知</h3>
      <button onclick="document.getElementById('adminNotifOverlay').remove()" style="background:none;border:none;font-size:1.5rem;cursor:pointer;color:var(--haze);">&times;</button>
    </div>
    ${adminNotifications.length === 0 ? '<p style="color:var(--haze);text-align:center;padding:2rem;">暂无待处理通知</p>' :
      adminNotifications.map(n => `<div style="display:flex;align-items:center;gap:1rem;padding:0.6rem 0;border-bottom:1px solid var(--border);cursor:pointer;" onclick="document.getElementById('adminNotifOverlay').remove();navigateTo('approval');">
        <span style="font-size:1.5rem;">${n.type === 'author' ? '🏠' : n.type === 'event' ? '📅' : n.type === 'project' ? '📋' : n.type === 'update' ? '📰' : '🎨'}</span>
        <div style="flex:1;">
          <div style="font-weight:600;">${escapeHtml(n.title)}</div>
          <div style="font-size:0.75rem;color:var(--haze);">${n.message}</div>
        </div>
      </div>`).join('')}
  </div>`;
  document.body.appendChild(overlay);

  // Mark as read
  const badge = document.getElementById('adminNotifBadge');
  if (badge) badge.style.display = 'none';
}

// ===== Dashboard =====
// 侧栏徽标（待办数量）；数量为 0 时隐藏
function setSidebarBadge(page, count, quiet) {
  const el = document.querySelector('.sidebar-link[data-page="' + page + '"] .sidebar-badge');
  if (!el) return;
  const n = Number(count) || 0;
  el.textContent = n;
  el.classList.toggle('show', n > 0);
  if (quiet) el.classList.add('quiet');
}

// Dynamically load Chart.js once; dashboard and App stats share it.
let chartJsPromise = null;
function ensureChartJs() {
  if (typeof Chart !== 'undefined') return Promise.resolve(true);
  if (chartJsPromise) return chartJsPromise;
  chartJsPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = '/admin/vendor/chart.umd.min.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
    setTimeout(() => resolve(typeof Chart !== 'undefined'), 10000);
  }).catch(() => false);
  return chartJsPromise;
}

async function loadDashboard() {
  await ensureChartJs();
  const [stats, pvData] = await Promise.all([
    adminAPI('GET', '/api/admin/stats'),
    adminAPI('GET', '/api/admin/pageviews?summary=true')
  ]);
  document.getElementById('statWorks').textContent = stats?.works || 0;
  document.getElementById('statEvents').textContent = stats?.events || 0;
  document.getElementById('statCircles').textContent = stats?.circles || 0;
  document.getElementById('statProjects').textContent = stats?.projects || 0;
  document.getElementById('statUpdates').textContent = stats?.updates || 0;

  // Pending approval counts
  const activeAuthors = stats?.activeCircles || 0;
  const pendingEvents = stats?.pendingEvents || 0;
  const pendingProjects = stats?.pendingProjects || 0;
  const pendingUpdates = stats?.pendingUpdates || 0;
  const pendingWorks = stats?.pendingWorks || 0;
  document.getElementById('statPendingAuthors').textContent = activeAuthors;
  document.getElementById('statPendingEvents').textContent = pendingEvents;
  document.getElementById('statPendingProjects').textContent = pendingProjects;
  document.getElementById('statPendingUpdates').textContent = pendingUpdates;
  document.getElementById('statPendingWorks').textContent = pendingWorks;
  const dashPending = document.getElementById('dashPendingTotal');
  if (dashPending) dashPending.textContent = pendingWorks + pendingEvents + pendingProjects + pendingUpdates;
  try {
    const [backupData, unusedData] = await Promise.all([
      adminAPI('GET', '/api/admin/backups'),
      adminAPI('GET', '/api/admin/images/unused')
    ]);
    const latest = backupData?.backups?.[0];
    const bt = document.getElementById('dashBackupTime');
    if (bt) bt.textContent = latest ? new Date(latest.mtime).toLocaleDateString('zh-CN') : '暂无备份';
    const ui = document.getElementById('dashUnusedImages');
    if (ui) ui.textContent = (unusedData?.count ?? 0) + ' 张';
  } catch {}

  // 侧栏徽标与待办队列同步
  setSidebarBadge('approval', pendingWorks + pendingEvents + pendingProjects + pendingUpdates);
  setSidebarBadge('works', pendingWorks, true);
  setSidebarBadge('events', pendingEvents, true);
  setSidebarBadge('projects', pendingProjects, true);
  setSidebarBadge('updates', pendingUpdates, true);

  // Load notifications asynchronously
  loadAdminNotifications();

  // Page view stats
  const daily = pvData?.daily || {};
  window._pvDaily = daily;
  const today = getChinaDate(); // Use Chinese time
  const thisMonth = today.slice(0, 7);
  const thisYear = today.slice(0, 4);
  let totalPV = 0, monthPV = 0, yearPV = 0;
  for (const [date, count] of Object.entries(daily)) {
    totalPV += count;
    if (date.startsWith(thisMonth)) monthPV += count;
    if (date.startsWith(thisYear)) yearPV += count;
  }
  document.getElementById('pvToday').textContent = daily[today] || 0;
  document.getElementById('pvMonth').textContent = monthPV;
  document.getElementById('pvYear').textContent = yearPV;
  document.getElementById('pvTotal').textContent = totalPV;

  // Visitor stats
  const visitors = pvData?.visitors || {};
  window._pvVisitors = visitors;
  const todayVisitors = (visitors[today] || []).length;
  // Merge all IPs for month/year/total and deduplicate
  const monthIPs = new Set();
  const yearIPs = new Set();
  const totalIPs = new Set();
  for (const [date, ips] of Object.entries(visitors)) {
    ips.forEach(ip => {
      totalIPs.add(ip);
      if (date.startsWith(thisYear)) yearIPs.add(ip);
      if (date.startsWith(thisMonth)) monthIPs.add(ip);
    });
  }
  document.getElementById('visToday').textContent = todayVisitors;
  document.getElementById('visMonth').textContent = monthIPs.size;
  document.getElementById('visYear').textContent = yearIPs.size;
  document.getElementById('visTotal').textContent = totalIPs.size;

  // Helper: get last N days data (Chinese time)
  function getLastNDays(n) {
    const labels = [], data = [];
    for (let i = n - 1; i >= 0; i--) {
      const key = getChinaDateDaysAgo(i);
      labels.push(key.slice(5)); // MM-DD
      data.push(daily[key] || 0);
    }
    return { labels, data };
  }

  // Chart defaults
  const chartOpts = (title) => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, title: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
    elements: { line: { tension: 0.3 }, point: { radius: 3 } }
  });

  const lineColor = 'rgb(233, 69, 96)';
  const fillColor = 'rgba(233, 69, 96, 0.1)';

  // Charts are optional — skip if Chart.js failed to load
  if (typeof Chart === 'undefined') return;

  // 7-day chart
  const d7 = getLastNDays(7);
  if (window._chart7d) window._chart7d.destroy();
  window._chart7d = new Chart(document.getElementById('chart7d'), {
    type: 'line',
    data: { labels: d7.labels, datasets: [{ data: d7.data, borderColor: lineColor, backgroundColor: fillColor, fill: true }] },
    options: chartOpts()
  });

  // 30-day chart
  const d30 = getLastNDays(30);
  if (window._chart30d) window._chart30d.destroy();
  window._chart30d = new Chart(document.getElementById('chart30d'), {
    type: 'line',
    data: { labels: d30.labels, datasets: [{ data: d30.data, borderColor: lineColor, backgroundColor: fillColor, fill: true }] },
    options: chartOpts()
  });

  // Visitor charts
  const visLine = 'rgb(26, 188, 156)';
  const visFill = 'rgba(26, 188, 156, 0.1)';

  function getVisitorLastNDays(n) {
    const labels = [], data = [];
    const visitors = window._pvVisitors || {};
    for (let i = n - 1; i >= 0; i--) {
      const key = getChinaDateDaysAgo(i);
      labels.push(key.slice(5));
      data.push((visitors[key] || []).length);
    }
    return { labels, data };
  }

  // 7-day visitor chart
  const vd7 = getVisitorLastNDays(7);
  if (window._chartVis7d) window._chartVis7d.destroy();
  window._chartVis7d = new Chart(document.getElementById('chartVis7d'), {
    type: 'line',
    data: { labels: vd7.labels, datasets: [{ data: vd7.data, borderColor: visLine, backgroundColor: visFill, fill: true }] },
    options: chartOpts()
  });

  // 30-day visitor chart
  const vd30 = getVisitorLastNDays(30);
  if (window._chartVis30d) window._chartVis30d.destroy();
  window._chartVis30d = new Chart(document.getElementById('chartVis30d'), {
    type: 'line',
    data: { labels: vd30.labels, datasets: [{ data: vd30.data, borderColor: visLine, backgroundColor: visFill, fill: true }] },
    options: chartOpts()
  });
}

// ===== Page Stats =====
let _pageStatsData = null;
let _pageStatsEntities = null;

async function loadPageStats() {
  const [pvData, works, events, circles, projects, updates] = await Promise.all([
    adminAPI('GET', '/api/admin/pageviews?summary=true'),
    adminAPI('GET', '/api/admin/works'),
    adminAPI('GET', '/api/admin/events'),
    adminAPI('GET', '/api/admin/circles'),
    adminAPI('GET', '/api/admin/projects'),
    adminAPI('GET', '/api/admin/updates')
  ]);
  _pageStatsData = pvData;
  _pageStatsEntities = { works, events, circles, projects, updates };

  // 渲染浏览量概览
  renderPVOverview(pvData);
  renderPVOverviewCharts(pvData);

  // 渲染各页面统计
  renderPageCategoryStats(pvData);
  renderPageCharts(pvData);
  renderItemRanking(pvData, _pageStatsEntities);
  renderCreationStats(_pageStatsEntities);
}

function getPageUrl(key) {
  const urls = {
    works: '/', events: '/events.html', circles: '/circles.html',
    projects: '/projects.html', updates: '/updates.html',
    contact: '/contact.html', announcements: '/announcements.html'
  };
  return urls[key] || '/';
}

function getItemUrl(pageType, itemId) {
  const detailPages = {
    works: '/work-detail.html', events: '/event-detail.html',
    circles: '/circle-detail.html', projects: '/project-detail.html',
    updates: '/update-detail.html'
  };
  return (detailPages[pageType] || '/') + '?id=' + encodeURIComponent(itemId);
}

// ===== Page Stats Search =====
let _pvSearchTimer = null;
function debounceSearchPageStats() {
  clearTimeout(_pvSearchTimer);
  _pvSearchTimer = setTimeout(searchPageStats, 300);
}

function searchPageStats() {
  const query = document.getElementById('pvSearchInput')?.value.trim().toLowerCase() || '';
  const typeFilter = document.getElementById('pvSearchType')?.value || 'all';
  const resultsDiv = document.getElementById('pvSearchResults');

  if (!query) {
    resultsDiv.innerHTML = '';
    return;
  }

  if (!_pageStatsData || !_pageStatsEntities) {
    resultsDiv.innerHTML = '<p style="color:var(--haze);padding:1rem;">请先等待数据加载完成</p>';
    return;
  }

  const today = getChinaDate();
  const pageNames = {
    works: '作品', events: '活动', circles: '圈子',
    projects: '企划', updates: '动态'
  };

  const results = [];

  // 搜索各类型的项目
  for (const [pageType, label] of Object.entries(pageNames)) {
    if (typeFilter !== 'all' && typeFilter !== pageType) continue;

    const entities = _pageStatsEntities[pageType] || [];
    const items = _pageStatsData.items?.[pageType] || {};

    for (const entity of entities) {
      const name = (entity.title || entity.name || '').toLowerCase();
      if (!name.includes(query)) continue;

      const itemData = items[entity.id] || {};
      const dates = itemData.dates || itemData;
      const todayViews = dates[today] || 0;
      const totalViews = itemData.total || Object.values(dates).reduce((a, b) => a + b, 0);

      results.push({
        type: pageType,
        typeLabel: label,
        id: entity.id,
        name: entity.title || entity.name,
        todayViews,
        totalViews
      });
    }
  }

  // 按今日浏览量排序
  results.sort((a, b) => b.todayViews - a.todayViews || b.totalViews - a.totalViews);

  if (results.length === 0) {
    resultsDiv.innerHTML = '<p style="color:var(--haze);padding:1rem;">未找到匹配的结果</p>';
    return;
  }

  resultsDiv.innerHTML = `
    <div class="admin-card" style="overflow-x:auto;">
      <table class="admin-table">
        <thead>
          <tr>
            <th>类型</th>
            <th>名称</th>
            <th>今日浏览</th>
            <th>历史总浏览</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          ${results.slice(0, 50).map(r => `
            <tr>
              <td><span style="background:var(--border);padding:0.2rem 0.5rem;border-radius:4px;font-size:0.8rem;">${r.typeLabel}</span></td>
              <td><a href="${getItemUrl(r.type, r.id)}" target="_blank" style="color:var(--ink);text-decoration:none;">${escapeHtml(r.name)}</a></td>
              <td style="font-weight:600;color:var(--accent);">${r.todayViews}</td>
              <td style="font-weight:600;">${r.totalViews}</td>
              <td><a href="${getItemUrl(r.type, r.id)}" target="_blank" class="btn-sm" style="text-decoration:none;background:var(--accent);color:white;padding:0.2rem 0.5rem;border-radius:4px;font-size:0.8rem;">查看</a></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      ${results.length > 50 ? `<p style="color:var(--haze);padding:0.8rem;text-align:center;font-size:0.85rem;">显示前50条结果，共${results.length}条</p>` : ''}
    </div>
  `;
}

function renderPVOverview(pvData) {
  const daily = pvData.daily || {};
  const visitors = pvData.visitors || {};
  const todayStr = getChinaDate();
  const thisMonth = todayStr.slice(0, 7);
  const thisYear = todayStr.slice(0, 4);

  let totalPV = 0, yearPV = 0, monthPV = 0, todayPV = 0;
  for (const [date, count] of Object.entries(daily)) {
    totalPV += count;
    if (date.startsWith(thisYear)) yearPV += count;
    if (date.startsWith(thisMonth)) monthPV += count;
    if (date === todayStr) todayPV = count;
  }

  const todayVisitors = (visitors[todayStr] || []).length;
  const monthVisitorSet = new Set();
  const yearVisitorSet = new Set();
  const totalVisitorSet = new Set();
  for (const [date, ips] of Object.entries(visitors)) {
    ips.forEach(ip => {
      totalVisitorSet.add(ip);
      if (date.startsWith(thisYear)) yearVisitorSet.add(ip);
      if (date.startsWith(thisMonth)) monthVisitorSet.add(ip);
    });
  }

  const el = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
  el('pvToday2', todayPV);
  el('pvMonth2', monthPV);
  el('pvYear2', yearPV);
  el('pvTotal2', totalPV);
  el('visToday2', todayVisitors);
  el('visMonth2', monthVisitorSet.size);
  el('visYear2', yearVisitorSet.size);
  el('visTotal2', totalVisitorSet.size);
}

function renderPVOverviewCharts(pvData) {
  const daily = pvData.daily || {};
  const visitors = pvData.visitors || {};
  const pvLine = 'rgb(233, 69, 96)';
  const pvFill = 'rgba(233, 69, 96, 0.1)';
  const visLine = 'rgb(26, 188, 156)';
  const visFill = 'rgba(26, 188, 156, 0.1)';

  function getLastNDays(n) {
    const labels = [], data = [];
    for (let i = n - 1; i >= 0; i--) {
      const key = getChinaDateDaysAgo(i);
      labels.push(key.slice(5));
      data.push(daily[key] || 0);
    }
    return { labels, data };
  }

  function getVisitorLastNDays(n) {
    const labels = [], data = [];
    for (let i = n - 1; i >= 0; i--) {
      const key = getChinaDateDaysAgo(i);
      labels.push(key.slice(5));
      data.push((visitors[key] || []).length);
    }
    return { labels, data };
  }

  const chartOpts = () => ({
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { grid: { display: false } } },
    elements: { point: { radius: 3 }, line: { tension: 0.3 } }
  });

  const pv7 = getLastNDays(7);
  const makeChart = (id, labels, data, color, fill) => {
    const ctx = document.getElementById(id);
    if (!ctx) return;
    if (ctx.__chart) ctx.__chart.destroy();
    ctx.__chart = new Chart(ctx, {
      type: 'line',
      data: { labels, datasets: [{ data, borderColor: color, backgroundColor: fill, fill: true }] },
      options: chartOpts()
    });
  };

  makeChart('chart7d_pv', pv7.labels, pv7.data, pvLine, pvFill);
  const pv30 = getLastNDays(30);
  makeChart('chart30d_pv', pv30.labels, pv30.data, pvLine, pvFill);
  const v7 = getVisitorLastNDays(7);
  makeChart('chartVis7d_pv', v7.labels, v7.data, visLine, visFill);
  const v30 = getVisitorLastNDays(30);
  makeChart('chartVis30d_pv', v30.labels, v30.data, visLine, visFill);
}

function showPageCategoryDetail(pageKey) {
  const pvData = _pageStatsData;
  if (!pvData) return;
  const daily = pvData.daily || {};
  const pageNames = { works: '作品', events: '活动', circles: '圈子', projects: '企划', updates: '动态', contact: '联系', announcements: '公告' };
  const label = pageNames[pageKey] || pageKey;

  // 计算今日/本周/本月
  const todayStr = getChinaDate();
  const todayCount = (pvData.pages && pvData.pages[todayStr] && pvData.pages[todayStr][pageKey]) || 0;

  // 本周（周一到今天）
  const now = new Date();
  const chinaNow = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const dayOfWeek = chinaNow.getUTCDay() || 7;
  let weekCount = 0;
  for (let i = 0; i < dayOfWeek; i++) {
    const d = getChinaDateDaysAgo(i);
    weekCount += (pvData.pages && pvData.pages[d] && pvData.pages[d][pageKey]) || 0;
  }

  const thisMonth = todayStr.slice(0, 7);
  let monthCount = 0;
  for (const [date, pageData] of Object.entries(pvData.pages || {})) {
    if (date.startsWith(thisMonth)) {
      monthCount += (pageData[pageKey] || 0);
    }
  }

  // 近30天数据
  const chartLabels = [], chartData = [];
  let total30 = 0, maxDay = 0;
  for (let i = 29; i >= 0; i--) {
    const d = getChinaDateDaysAgo(i);
    const count = (pvData.pages && pvData.pages[d] && pvData.pages[d][pageKey]) || 0;
    chartLabels.push(d.slice(5));
    chartData.push(count);
    total30 += count;
    if (count > maxDay) maxDay = count;
  }

  const pageUrl = getPageUrl(pageKey);

  document.getElementById('modalTitle').textContent = `📊 ${label} — 浏览详情`;
  document.getElementById('modalBody').innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin-bottom:1.5rem;">
      <div style="text-align:center;padding:0.8rem;background:var(--bg);border-radius:var(--radius);">
        <div style="font-size:1.5rem;font-weight:700;color:var(--accent);">${todayCount}</div>
        <div style="font-size:0.8rem;color:var(--muted);">今日</div>
      </div>
      <div style="text-align:center;padding:0.8rem;background:var(--bg);border-radius:var(--radius);">
        <div style="font-size:1.5rem;font-weight:700;color:#3498db;">${weekCount}</div>
        <div style="font-size:0.8rem;color:var(--muted);">本周</div>
      </div>
      <div style="text-align:center;padding:0.8rem;background:var(--bg);border-radius:var(--radius);">
        <div style="font-size:1.5rem;font-weight:700;color:#f39c12;">${monthCount}</div>
        <div style="font-size:0.8rem;color:var(--muted);">本月</div>
      </div>
      <div style="text-align:center;padding:0.8rem;background:var(--bg);border-radius:var(--radius);">
        <div style="font-size:1.5rem;font-weight:700;color:#2ecc71;">${total30}</div>
        <div style="font-size:0.8rem;color:var(--muted);">近30天</div>
      </div>
    </div>
    <div style="margin-bottom:1rem;text-align:center;">
      <a href="${pageUrl}" target="_blank" class="btn btn-primary" style="text-decoration:none;">🔗 访问${label}页面</a>
    </div>
    <div style="height:220px;margin-bottom:1rem;"><canvas id="chartPageDetail30d"></canvas></div>
    <div style="font-size:0.85rem;color:var(--muted);text-align:center;">日均 ${(total30 / 30).toFixed(1)} 次 · 最高 ${maxDay} 次</div>
  `;
  document.getElementById('modalSave').style.display = 'none';
  openModal();

  // 渲染弹窗内的图表
  setTimeout(() => {
    const ctx = document.getElementById('chartPageDetail30d');
    if (!ctx) return;
    if (ctx.__chart) ctx.__chart.destroy();
    ctx.__chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: chartLabels,
        datasets: [{ data: chartData, backgroundColor: 'rgba(233, 69, 96, 0.6)', borderColor: 'rgb(233, 69, 96)', borderWidth: 1 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } }, x: { grid: { display: false } } }
      }
    });
  }, 100);
}

function renderPageCategoryStats(pvData) {
  const today = getChinaDate();
  const todayPages = (pvData.pages && pvData.pages[today]) || {};
  const pageNames = {
    works: '作品', events: '活动', circles: '圈子',
    projects: '企划', updates: '动态', contact: '联系', announcements: '公告'
  };
  const icons = { works: '🎨', events: '📅', circles: '🏠', projects: '📋', updates: '📰', contact: '💬', announcements: '📢' };

  // 计算历史总浏览量
  const totalPages = {};
  for (const [date, pageData] of Object.entries(pvData.pages || {})) {
    for (const [page, count] of Object.entries(pageData)) {
      totalPages[page] = (totalPages[page] || 0) + count;
    }
  }

  const grid = document.getElementById('pageStatsGrid');
  grid.innerHTML = Object.entries(pageNames).map(([key, label]) => {
    const todayCount = todayPages[key] || 0;
    const totalCount = totalPages[key] || 0;
    const url = getPageUrl(key);
    return `<div class="pv-overview-item" onclick="showPageCategoryDetail('${key}')" style="cursor:pointer;">
      <div class="pv-overview-icon">${icons[key] || '📄'}</div>
      <div class="pv-overview-body">
        <div class="pv-overview-number">${todayCount}</div>
        <div class="pv-overview-label"><a href="${url}" target="_blank" onclick="event.stopPropagation()" style="color:inherit;text-decoration:none;">${label}</a></div>
        <div style="font-size:0.7rem;color:var(--haze);margin-top:0.1rem;">总计 ${totalCount}</div>
      </div>
      <div class="pv-overview-arrow">›</div>
    </div>`;
  }).join('');
}

function renderPageCharts(pvData) {
  const today = getChinaDate();
  const pages = (pvData.pages && pvData.pages[today]) || {};
  const pageNames = {
    works: '作品', events: '活动', circles: '圈子',
    projects: '企划', updates: '动态', contact: '联系', announcements: '公告'
  };
  const colors = ['#e94560', '#1abc9c', '#3498db', '#f39c12', '#9b59b6', '#e74c3c', '#2ecc71'];

  // Doughnut chart - today's breakdown
  const ctx1 = document.getElementById('chartPageBreakdown');
  if (!ctx1) return;
  if (ctx1.__chart) ctx1.__chart.destroy();
  ctx1.__chart = new Chart(ctx1, {
    type: 'doughnut',
    data: {
      labels: Object.values(pageNames),
      datasets: [{
        data: Object.keys(pageNames).map(k => pages[k] || 0),
        backgroundColor: colors
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 12 } } }
      }
    }
  });

  // 7-day trend line chart
  const labels = [];
  const datasets = Object.entries(pageNames).map(([key, label], i) => {
    return { label, data: [], borderColor: colors[i], tension: 0.3, fill: false, pointRadius: 2 };
  });

  for (let i = 6; i >= 0; i--) {
    const date = getChinaDateDaysAgo(i);
    labels.push(date.slice(5));
    const dayPages = (pvData.pages && pvData.pages[date]) || {};
    Object.keys(pageNames).forEach((key, idx) => {
      datasets[idx].data.push(dayPages[key] || 0);
    });
  }

  const ctx2 = document.getElementById('chartPageTrend7d');
  if (!ctx2) return;
  if (ctx2.__chart) ctx2.__chart.destroy();
  ctx2.__chart = new Chart(ctx2, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
    }
  });
}

function renderItemRanking(pvData, entities) {
  const pageFilter = document.getElementById('itemPageFilter').value;
  const dateRange = document.getElementById('itemDateRange').value;
  const days = dateRange === 'all' ? 365 : parseInt(dateRange);

  const items = (pvData.items && pvData.items[pageFilter]) || {};
  const today = getChinaDate();

  // Calculate total views per item within date range
  const ranking = Object.entries(items).map(([id, itemData]) => {
    // 兼容新格式 { total, dates } 和旧格式 { date: count }
    const dates = itemData.dates || itemData;
    const itemTotal = itemData.total || 0;
    let total = 0;
    const trendData = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = getChinaDateDaysAgo(i);
      const count = dates[date] || 0;
      total += count;
      if (i < 7) trendData.push(count);
    }
    // 如果日期范围是全部，使用服务端汇总的total
    if (dateRange === 'all' && itemTotal > 0) total = itemTotal;
    return { id, total, trendData };
  }).filter(r => r.total > 0).sort((a, b) => b.total - a.total);

  // Get entity name map
  const entityList = entities[pageFilter] || [];
  const nameMap = {};
  entityList.forEach(e => { nameMap[e.id] = e.title || e.name || e.id; });

  const tbody = document.getElementById('itemRankingBody');
  if (ranking.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--muted);padding:2rem;">暂无数据</td></tr>';
    return;
  }

  tbody.innerHTML = ranking.slice(0, 20).map((item, i) => {
    const sparkId = `spark-${item.id}`;
    const itemUrl = getItemUrl(pageFilter, item.id);
    return `<tr>
      <td style="text-align:center;font-weight:600;">${i + 1}</td>
      <td><a href="${itemUrl}" target="_blank" style="color:var(--ink);text-decoration:none;">${nameMap[item.id] || item.id}</a></td>
      <td style="font-weight:600;">${item.total}</td>
      <td><canvas id="${sparkId}" width="120" height="24"></canvas></td>
    </tr>`;
  }).join('');

  // Render sparklines
  ranking.slice(0, 20).forEach(item => {
    const canvas = document.getElementById(`spark-${item.id}`);
    if (!canvas) return;
    if (canvas.__chart) canvas.__chart.destroy();
    canvas.__chart = new Chart(canvas, {
      type: 'line',
      data: {
        labels: item.trendData.map((_, i) => ''),
        datasets: [{ data: item.trendData, borderColor: '#e94560', borderWidth: 1.5, pointRadius: 0, fill: false, tension: 0.3 }]
      },
      options: {
        responsive: false,
        plugins: { legend: { display: false } },
        scales: { x: { display: false }, y: { display: false, beginAtZero: true } },
        elements: { line: { borderWidth: 1.5 } }
      }
    });
  });

  // Render trend comparison chart for top 5
  renderItemTrendChart(ranking.slice(0, 5), items, days);
}

function refreshItemRanking() {
  if (_pageStatsData && _pageStatsEntities) {
    renderItemRanking(_pageStatsData, _pageStatsEntities);
  }
}

function renderItemTrendChart(topItems, items, days) {
  if (topItems.length === 0) return;

  const labels = [];
  const datasets = topItems.map((item, i) => {
    const colors = ['#e94560', '#1abc9c', '#3498db', '#f39c12', '#9b59b6'];
    const nameMap = {};
    if (_pageStatsEntities) {
      const pageFilter = document.getElementById('itemPageFilter').value;
      (_pageStatsEntities[pageFilter] || []).forEach(e => { nameMap[e.id] = e.title || e.name || e.id; });
    }
    return {
      label: nameMap[item.id] || item.id,
      data: [],
      borderColor: colors[i % colors.length],
      tension: 0.3,
      fill: false,
      pointRadius: 2
    };
  });

  const displayDays = Math.min(days, 30);
  for (let i = displayDays - 1; i >= 0; i--) {
    const date = getChinaDateDaysAgo(i);
    labels.push(date.slice(5));
    topItems.forEach((item, idx) => {
      const itemData = items[item.id];
      const dates = itemData ? (itemData.dates || itemData) : {};
      datasets[idx].data.push(dates[date] || 0);
    });
  }

  const ctx = document.getElementById('chartItemTrend');
  if (!ctx) return;
  if (ctx.__chart) ctx.__chart.destroy();
  ctx.__chart = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
    }
  });
}

// ===== Creation Stats =====
let _creationChart = null;
let _creationRange = 7;

function switchCreationRange(days) {
  _creationRange = days;
  document.querySelectorAll('[data-creation-range]').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.creationRange) === days);
  });
  renderCreationStats(_pageStatsEntities);
}

function showCreationDetail(typeKey) {
  if (!_pageStatsEntities) return;
  const types = { works: '作品', events: '活动', circles: '作者', projects: '企划', updates: '动态' };
  const label = types[typeKey] || typeKey;
  const startStr = getChinaDateDaysAgo(_creationRange - 1);
  const items = (_pageStatsEntities[typeKey] || []).filter(item => {
    const created = (item.createdAt || '').slice(0, 10);
    return created >= startStr;
  }).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  document.getElementById('modalTitle').textContent = `新增${label}明细（近${_creationRange}天）`;
  if (items.length === 0) {
    document.getElementById('modalBody').innerHTML = '<p style="color:var(--haze);text-align:center;padding:2rem;">暂无数据</p>';
  } else {
    document.getElementById('modalBody').innerHTML = `
      <table class="admin-table" style="width:100%;">
        <thead><tr><th>名称</th><th>创建时间</th></tr></thead>
        <tbody>${items.map(item => `<tr>
          <td>${escapeHtml(item.title || item.name || item.id)}</td>
          <td>${(item.createdAt || '').slice(0, 16).replace('T', ' ')}</td>
        </tr>`).join('')}</tbody>
      </table>`;
  }
  document.getElementById('modalSave').style.display = 'none';
  openModal();
  document.getElementById('modalSave').style.display = '';
}

function renderCreationStats(entities) {
  if (!entities) return;
  const days = _creationRange;
  const todayStr = getChinaDate();
  const startStr = getChinaDateDaysAgo(days - 1);

  const types = [
    { key: 'works', label: '作品', color: 'rgba(233,69,96,0.7)' },
    { key: 'events', label: '活动', color: 'rgba(52,152,219,0.7)' },
    { key: 'circles', label: '作者', color: 'rgba(46,204,113,0.7)' },
    { key: 'projects', label: '企划', color: 'rgba(243,156,18,0.7)' },
    { key: 'updates', label: '动态', color: 'rgba(155,89,182,0.7)' }
  ];

  // Build date labels
  const labels = [];
  const dateKeys = [];
  for (let d = new Date(startStr + 'T12:00:00Z'); d <= new Date(todayStr + 'T12:00:00Z'); d.setDate(d.getDate() + 1)) {
    const ds = d.toISOString().slice(0, 10);
    labels.push(ds.slice(5));
    dateKeys.push(ds);
  }

  // Count creations per day per type
  const datasets = types.map(t => {
    const items = entities[t.key] || [];
    const counts = dateKeys.map(dk => {
      return items.filter(item => {
        const created = (item.createdAt || '').slice(0, 10);
        return created === dk;
      }).length;
    });
    return {
      label: t.label,
      data: counts,
      borderColor: t.color,
      backgroundColor: t.color,
      fill: false,
      tension: 0.3,
      pointRadius: 3
    };
  });

  // Summary counts
  const summary = types.map(t => {
    const items = (entities[t.key] || []).filter(item => {
      const created = (item.createdAt || '').slice(0, 10);
      return created >= startStr;
    });
    return { label: t.label, count: items.length, color: t.color, key: t.key };
  });

  // Render summary cards
  document.getElementById('creationStatsSummary').innerHTML = summary.map(s =>
    `<div style="text-align:center;padding:0.6rem;background:var(--card-bg);border-radius:8px;border:1px solid var(--border);cursor:pointer;" onclick="showCreationDetail('${s.key}')">
      <div style="font-size:1.3rem;font-weight:700;color:${s.color};">${s.count}</div>
      <div style="font-size:0.75rem;color:var(--haze);">${s.label}</div>
    </div>`
  ).join('');

  // Render chart
  if (_creationChart) _creationChart.destroy();
  const ctx = document.getElementById('chartCreationStats');
  if (!ctx) return;
  _creationChart = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'top' } },
      scales: {
        x: {},
        y: { beginAtZero: true, ticks: { stepSize: 1 } }
      }
    }
  });
}

// ===== Works =====
function showPVDetail(type) {
  const daily = window._pvDaily || {};
  const todayStr = getChinaDate(); // Use Chinese time
  const thisMonth = todayStr.slice(0, 7);
  const thisYear = todayStr.slice(0, 4);
  // Parse Chinese date components
  const todayYear = parseInt(thisYear);
  const todayMonth = parseInt(thisMonth.split('-')[1]);

  let title = '', entries = [], chartLabels = [], chartData = [], colLabel = '';
  let currentMonthDays = [];

  if (type === 'today') {
    title = '近 30 日每日浏览量';
    colLabel = '日期';
    for (let i = 29; i >= 0; i--) {
      const key = getChinaDateDaysAgo(i);
      const count = daily[key] || 0;
      entries.push([key, count]);
      chartLabels.push(key.slice(5));
      chartData.push(count);
    }
    entries.sort((a, b) => b[0].localeCompare(a[0]));
  } else if (type === 'month') {
    title = '本月浏览 · 往月对比';
    colLabel = '月份';
    // Aggregate daily data by month
    const months = {};
    for (const [d, c] of Object.entries(daily)) {
      const m = d.slice(0, 7);
      months[m] = (months[m] || 0) + c;
    }
    // Generate last 12 months
    for (let i = 11; i >= 0; i--) {
      let m = todayMonth - i;
      let y = todayYear;
      while (m <= 0) { m += 12; y--; }
      const key = `${y}-${String(m).padStart(2, '0')}`;
      const count = months[key] || 0;
      entries.push([key, count]);
      chartLabels.push(key);
      chartData.push(count);
    }
    entries.sort((a, b) => b[0].localeCompare(a[0]));
    // Current month daily breakdown
    const daysInMonth = new Date(todayYear, todayMonth, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      const key = thisMonth + '-' + String(day).padStart(2, '0');
      if (key > todayStr) break;
      currentMonthDays.push([key, daily[key] || 0]);
    }
  } else if (type === 'year') {
    title = '历年浏览量';
    colLabel = '年份';
    const years = {};
    for (const [d, c] of Object.entries(daily)) {
      const y = d.slice(0, 4);
      years[y] = (years[y] || 0) + c;
    }
    const sortedYears = Object.keys(years).sort();
    for (const y of sortedYears) {
      entries.push([y, years[y]]);
      chartLabels.push(y + '年');
      chartData.push(years[y]);
    }
    entries.sort((a, b) => b[0].localeCompare(a[0]));
  } else if (type === 'today-visitors') {
    const visitors = window._pvVisitors || {};
    title = '近 30 日每日访客数';
    colLabel = '日期';
    for (let i = 29; i >= 0; i--) {
      const key = getChinaDateDaysAgo(i);
      const count = (visitors[key] || []).length;
      entries.push([key, count]);
      chartLabels.push(key.slice(5));
      chartData.push(count);
    }
    entries.sort((a, b) => b[0].localeCompare(a[0]));
  } else if (type === 'month-visitors') {
    const visitors = window._pvVisitors || {};
    title = '本月访客 · 往月对比';
    colLabel = '月份';
    const months = {};
    for (const [d, ips] of Object.entries(visitors)) {
      const m = d.slice(0, 7);
      if (!months[m]) months[m] = new Set();
      ips.forEach(ip => months[m].add(ip));
    }
    for (let i = 11; i >= 0; i--) {
      let m = todayMonth - i;
      let y = todayYear;
      while (m <= 0) { m += 12; y--; }
      const key = `${y}-${String(m).padStart(2, '0')}`;
      const count = months[key] ? months[key].size : 0;
      entries.push([key, count]);
      chartLabels.push(key);
      chartData.push(count);
    }
    entries.sort((a, b) => b[0].localeCompare(a[0]));
  } else if (type === 'year-visitors') {
    const visitors = window._pvVisitors || {};
    title = '历年访客数';
    colLabel = '年份';
    const years = {};
    for (const [d, ips] of Object.entries(visitors)) {
      const y = d.slice(0, 4);
      if (!years[y]) years[y] = new Set();
      ips.forEach(ip => years[y].add(ip));
    }
    const sortedYears = Object.keys(years).sort();
    for (const y of sortedYears) {
      entries.push([y, years[y].size]);
      chartLabels.push(y + '年');
      chartData.push(years[y].size);
    }
    entries.sort((a, b) => b[0].localeCompare(a[0]));
  }

  const total = chartData.reduce((s, v) => s + v, 0);
  const avg = chartData.length > 0 ? Math.round(total / chartData.length) : 0;
  const max = Math.max(...chartData, 1);

  document.getElementById('modalTitle').textContent = title;

  const rows = entries.length > 0
    ? entries.map(([d, c]) => `<tr><td style="padding:0.5rem 1rem;border-bottom:1px solid var(--border);">${d}</td><td style="padding:0.5rem 1rem;border-bottom:1px solid var(--border);text-align:right;font-weight:600;">${c.toLocaleString()}</td></tr>`).join('')
    : '<tr><td colspan="2" style="padding:1rem;text-align:center;color:var(--haze);">暂无数据</td></tr>';

  const barRows = entries.length > 0
    ? entries.map(([d, c]) => {
        const pct = max > 0 ? (c / max * 100) : 0;
        return `<div style="display:flex;align-items:center;gap:0.6rem;padding:0.3rem 0;">
          <span style="width:70px;font-size:0.8rem;color:var(--haze);text-align:right;flex-shrink:0;">${d}</span>
          <div style="flex:1;height:20px;background:var(--paper);border-radius:4px;overflow:hidden;">
            <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,var(--accent),var(--accent-alt));border-radius:4px;min-width:${c > 0 ? '2px' : '0'};"></div>
          </div>
          <span style="width:50px;font-size:0.8rem;font-weight:600;text-align:right;">${c.toLocaleString()}</span>
        </div>`;
      }).join('')
    : '<p style="text-align:center;color:var(--haze);padding:1rem;">暂无数据</p>';

  // Current month daily breakdown section
  let currentMonthSection = '';
  if (type === 'month' && currentMonthDays.length > 0) {
    const cmTotal = currentMonthDays.reduce((s, [, c]) => s + c, 0);
    const cmMax = Math.max(...currentMonthDays.map(([, c]) => c), 1);
    const cmBars = currentMonthDays.map(([d, c]) => {
      const pct = cmMax > 0 ? (c / cmMax * 100) : 0;
      return `<div style="display:flex;align-items:center;gap:0.6rem;padding:0.2rem 0;">
        <span style="width:50px;font-size:0.78rem;color:var(--haze);text-align:right;flex-shrink:0;">${d.slice(8)}日</span>
        <div style="flex:1;height:16px;background:var(--paper);border-radius:4px;overflow:hidden;">
          <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#9b59b6,#8e44ad);border-radius:4px;min-width:${c > 0 ? '2px' : '0'};"></div>
        </div>
        <span style="width:40px;font-size:0.78rem;font-weight:600;text-align:right;">${c.toLocaleString()}</span>
      </div>`;
    }).join('');
    currentMonthSection = `
      <details style="margin-bottom:1.2rem;" open>
        <summary style="font-size:0.85rem;font-weight:600;cursor:pointer;color:#9b59b6;padding:0.3rem 0;">${thisMonth} 每日明细（本月累计 ${cmTotal.toLocaleString()}）</summary>
        <div style="margin-top:0.6rem;max-height:280px;overflow-y:auto;">
          ${cmBars}
        </div>
      </details>
    `;
  }

  document.getElementById('modalBody').innerHTML = `
    <div style="display:flex;gap:1rem;margin-bottom:1.2rem;">
      <div style="flex:1;text-align:center;padding:0.8rem;background:rgba(233,69,96,0.06);border-radius:var(--radius-sm);">
        <div style="font-size:1.3rem;font-weight:700;color:var(--accent);">${total.toLocaleString()}</div>
        <div style="font-size:0.75rem;color:var(--haze);">总计</div>
      </div>
      <div style="flex:1;text-align:center;padding:0.8rem;background:rgba(52,152,219,0.06);border-radius:var(--radius-sm);">
        <div style="font-size:1.3rem;font-weight:700;color:#3498db;">${avg.toLocaleString()}</div>
        <div style="font-size:0.75rem;color:var(--haze);">平均</div>
      </div>
      <div style="flex:1;text-align:center;padding:0.8rem;background:rgba(46,204,113,0.06);border-radius:var(--radius-sm);">
        <div style="font-size:1.3rem;font-weight:700;color:#2ecc71;">${max.toLocaleString()}</div>
        <div style="font-size:0.75rem;color:var(--haze);">最高</div>
      </div>
    </div>
    ${currentMonthSection}
    <div style="margin-bottom:1.2rem;">
      <div style="font-size:0.85rem;font-weight:600;margin-bottom:0.6rem;color:var(--ink);">月度趋势</div>
      ${barRows}
    </div>
    <details>
      <summary style="font-size:0.85rem;font-weight:600;cursor:pointer;color:var(--haze);padding:0.3rem 0;">展开详细数据表</summary>
      <div style="margin-top:0.6rem;max-height:240px;overflow-y:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:0.85rem;">
          <thead><tr style="text-align:left;"><th style="padding:0.4rem 1rem;border-bottom:2px solid var(--border);">${colLabel}</th><th style="padding:0.4rem 1rem;border-bottom:2px solid var(--border);text-align:right;">浏览量</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </details>
  `;
  document.getElementById('modalSave').style.display = 'none';
  openModal();
  document.getElementById('modalSave').style.display = '';
}

// Toggle work approval requirement
function notifySettingsChanged() {
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel('f7settings');
      ch.postMessage({ type: 'settings-updated', at: Date.now() });
      ch.close();
    }
  } catch (e) {}
}

async function toggleWorkApproval() {
  const checked = document.getElementById('requireWorkApproval').checked;
  const settings = await adminAPI('GET', '/api/settings') || {};
  if (!settings.site) settings.site = {};
  settings.site.requireWorkApproval = checked;
  const result = await adminAPI('PUT', '/api/admin/settings', settings);
  if (result && result.success) {
    currentSettings = currentSettings || {};
    currentSettings.site = currentSettings.site || {};
    currentSettings.site.requireWorkApproval = checked;
    notifySettingsChanged();
    showToast(checked ? '已开启作品审核' : '已关闭作品审核（免审核）', 'success');
  } else {
    document.getElementById('requireWorkApproval').checked = !checked;
    showToast('保存审核设置失败，请重试', 'error');
  }
}

// 活动 / 企划 / 动态：全局需审核开关（取消勾选 = 免审核直接上架）
async function toggleContentApproval(key, label) {
  const el = document.getElementById(key);
  if (!el) return;
  const checked = el.checked;
  const settings = await adminAPI('GET', '/api/settings') || {};
  if (!settings.site) settings.site = {};
  settings.site[key] = checked;
  const result = await adminAPI('PUT', '/api/admin/settings', settings);
  if (result && result.success) {
    currentSettings = currentSettings || {};
    currentSettings.site = currentSettings.site || {};
    currentSettings.site[key] = checked;
    notifySettingsChanged();
    showToast(checked ? `已开启${label}审核` : `已关闭${label}审核（免审核）`, 'success');
  } else {
    el.checked = !checked;
    showToast('保存审核设置失败，请重试', 'error');
  }
}

// Sync work approval toggle state
async function syncWorkApprovalToggle() {
  try {
    const settings = await adminAPI('GET', '/api/settings');
    const checkbox = document.getElementById('requireWorkApproval');
    if (checkbox && settings?.site) {
      checkbox.checked = settings.site.requireWorkApproval !== false;
      currentSettings = currentSettings || {};
      currentSettings.site = { ...(currentSettings.site || {}), ...settings.site };
    }
  } catch (e) {}
}

// 同步活动/企划/动态审核开关（默认勾选=需审核）
async function syncContentApprovalToggles() {
  try {
    const settings = await adminAPI('GET', '/api/settings');
    const site = settings && settings.site ? settings.site : {};
    const map = [
      ['requireEventApproval', 'requireEventApproval'],
      ['requireProjectApproval', 'requireProjectApproval'],
      ['requireUpdateApproval', 'requireUpdateApproval']
    ];
    map.forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (el) el.checked = site[key] !== false;
    });
    currentSettings = currentSettings || {};
    currentSettings.site = { ...(currentSettings.site || {}), ...site };
  } catch (e) {}
}

async function loadWorks(page = 1) {
  const [worksResp, circles, allWorks] = await Promise.all([
    adminAPI('GET', `/api/admin/works?page=${page}&limit=${PAGE_LIMIT}`),
    adminAPI('GET', '/api/admin/circles'),
    adminAPI('GET', '/api/admin/works')
  ]);
  adminCirclesMap = {};
  adminCirclesData = circles || [];
  adminCirclesData.forEach(c => adminCirclesMap[c.id] = c.name);
  adminWorksSearchData = Array.isArray(allWorks) ? allWorks : [];

  // Handle paginated response
  if (worksResp && worksResp.items) {
    adminWorksData = worksResp.items;
    pagination.works = { page: worksResp.page, total: worksResp.total, totalPages: worksResp.totalPages };
  } else {
    adminWorksData = worksResp || [];
    pagination.works = { page: 1, total: adminWorksData.length, totalPages: 1 };
  }

  renderWorksTable(adminWorksData);
  // Render pagination
  const paginationEl = document.getElementById('worksPagination');
  if (paginationEl) paginationEl.innerHTML = renderPagination('works', 'loadWorks');
  // Re-apply an active search after a reload/save so the result set does not jump back to all works.
  const searchEl = document.getElementById('worksSearch');
  if (searchEl && searchEl.value.trim()) filterWorks();
}

// Reorder function
async function reorderItem(type, id, direction) {
  const dataMap = { works: adminWorksData, events: adminEventsData, circles: adminCirclesData, projects: adminProjectsData };
  const items = dataMap[type];
  if (!items) return;

  const index = items.findIndex(i => i.id === id);
  if (index === -1) return;

  const newIndex = index + direction;
  if (newIndex < 0 || newIndex >= items.length) return;

  // Swap order values
  const temp = items[index].order;
  items[index].order = items[newIndex].order;
  items[newIndex].order = temp;

  // Swap in array
  [items[index], items[newIndex]] = [items[newIndex], items[index]];

  // Save to server
  const orderedIds = items.map(i => i.id);
  await adminAPI('POST', `/api/admin/reorder/${type}`, { orderedIds });

  // Re-render
  if (type === 'works') renderWorksTable(items);
  else if (type === 'events') renderEventsTable(items);
  else if (type === 'circles') renderCirclesTable(items);
  else if (type === 'projects') renderProjectsTable(items);
}

function renderOrderControls(type, id, index, total) {
  const t = escAttr(type);
  return `
    <div style="display:flex;gap:2px;">
      <button class="btn-sm" onclick="reorderItem('${t}', ${jsArg(id)}, -1)" ${index === 0 ? 'disabled style="opacity:0.3"' : ''}>↑</button>
      <button class="btn-sm" onclick="reorderItem('${t}', ${jsArg(id)}, 1)" ${index === total - 1 ? 'disabled style="opacity:0.3"' : ''}>↓</button>
    </div>
  `;
}

function renderWorksTable(works) {
  const tbody = document.getElementById('worksTableBody');
  if (!works || works.length === 0) {
    tbody.innerHTML = '<tr><td colspan="12" style="text-align:center;color:var(--haze);padding:2rem;">暂无作品</td></tr>';
    return;
  }
  tbody.innerHTML = works.map((w, i) => {
    const hasImg = w.images && w.images.length > 0;
    const wid = escAttr(w.id);
    const wtitle = escText(w.title);
    const wprice = escText(w.price);
    const wcat = escText(workCategoryLabel(w));
    const wstatus = escText(STATUS_LABELS[w.status] || w.status || '');
    const wstatusCls = escAttr(String(w.status || '').replace(/[^A-Za-z0-9_-]/g, ''));
    const wimg = safeImgUrl(hasImg ? w.images[0] : '');
    const circleNames = escText((w.circles || []).map(cid => adminCirclesMap[cid] || cid).join(', ') || '-');
    const circlesJson = escAttr(JSON.stringify(w.circles || []));
    const approvalBadge = w.approvalStatus === 'approved' ? '<span style="background:#2ecc71;color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">已批准</span>'
      : w.approvalStatus === 'rejected' ? '<span style="background:var(--accent);color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">已拒绝</span>'
      : w.approvalStatus === 'pending' ? '<span style="background:#f39c12;color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">待审核</span>'
      : '<span style="background:var(--haze);color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">-</span>';
    const revisionBadge = w.pendingRevision ? '<span style="background:#8e44ad;color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.68rem;margin-left:0.3rem;">新版本待审</span>' : '';
    const approveBtn = (w.approvalStatus === 'pending' || w.approvalStatus === 'rejected')
      ? `<button class="btn-sm" style="background:#2ecc71;color:white;" onclick="approveWork(${jsArg(w.id)})">批准</button><button class="btn-sm btn-delete" onclick="rejectWork(${jsArg(w.id)})">拒绝</button>`
      : '';
    return `
    <tr data-work-id="${wid}">
      <td>${renderOrderControls('works', w.id, i, works.length)}</td>
      <td><input type="checkbox" class="work-checkbox" value="${wid}" onchange="updateBatchBtn()" style="width:16px;height:16px;accent-color:var(--accent);"></td>
      <td>
        <div style="display:flex;align-items:center;gap:0.4rem;">
          <div style="position:relative;width:50px;height:50px;border-radius:6px;overflow:hidden;border:1px solid var(--border);flex-shrink:0;background:var(--paper);">
            ${wimg ? `<img src="${safeImgUrl(wimg)}" alt="" style="width:100%;height:100%;object-fit:cover;">` : '<span style="display:flex;align-items:center;justify-content:center;height:100%;color:var(--haze);font-size:1.2rem;">🎨</span>'}
            ${wimg ? `<button onclick="removeWorkImage(${jsArg(w.id)}, 0)" aria-label="移除封面" style="position:absolute;top:-2px;right:-2px;width:16px;height:16px;border-radius:50%;background:var(--accent);color:white;border:none;font-size:9px;cursor:pointer;line-height:1;">&times;</button>` : ''}
          </div>
          <label style="cursor:pointer;font-size:0.7rem;color:var(--accent);flex-shrink:0;" title="上传图片">
            📷
            <input type="file" accept="image/*" style="display:none;" onchange="quickUploadWorkImage(${jsArg(w.id)}, this)">
          </label>
        </div>
      </td>
      <td class="editable-cell" data-value="${escAttr(w.title)}" onclick="makeEditable(this, '${wid}', 'title', this.dataset.value)">${wtitle}<br><span style="font-size:0.6rem;color:var(--haze);">${escText(w.id)}</span></td>
      <td>${approvalBadge}${revisionBadge}</td>
      <td class="editable-cell" data-circles="${circlesJson}" onclick="makeSelectCircles(this, '${wid}', JSON.parse(this.dataset.circles))">${circleNames}</td>
      <td class="editable-cell" onclick="makeSelectCategory(this, '${wid}', '${escAttr(w.category)}')">${wcat}</td>
      <td class="editable-cell" data-value="${escAttr(w.price)}" onclick="makeEditable(this, '${wid}', 'price', this.dataset.value)">${wprice}</td>
      <td style="text-align:center;">${Number(w.likes) || 0}</td>
      <td style="text-align:center;color:#3498db;font-weight:600;">${Number(w.wants) || 0}</td>
      <td class="editable-cell" onclick="makeSelectStatus(this, '${wid}', '${escAttr(w.status)}')"><span class="card-tag ${wstatusCls}">${wstatus}</span></td>
      <td>
        <div class="table-actions">
          ${approveBtn}
          <button class="btn-sm btn-edit" onclick="manageWorkRelations(${jsArg(w.id)})">关联</button>
          <button class="btn-sm btn-edit" onclick="editWork(${jsArg(w.id)})">编辑</button>
          <button class="btn-sm btn-delete" onclick="deleteWork(${jsArg(w.id)})">删除</button>
        </div>
      </td>
    </tr>
  `}).join('');
}

async function approveWork(id) {
  const result = await adminAPI('POST', `/api/admin/works/${id}/approve`);
  if (result && result.success) { showToast('已批准', 'success'); loadWorks(); }
}

async function rejectWork(id) {
  const reason = await showReasonDialog();
  const result = await adminAPI('POST', `/api/admin/works/${id}/reject`, { reason });
  if (result && result.success) { showToast('已拒绝', 'success'); loadWorks(); }
}

// Batch approve/reject — server-side batch endpoints
function approvalPending(type) {
  const preloaded = window._approvalPending && window._approvalPending[type];
  if (Array.isArray(preloaded)) return preloaded.filter(x => x.approvalStatus === 'pending');
  const map = {
    works: typeof adminWorksData !== 'undefined' ? adminWorksData : [],
    events: typeof adminEventsData !== 'undefined' ? adminEventsData : [],
    projects: typeof adminProjectsData !== 'undefined' ? adminProjectsData : [],
    updates: typeof adminUpdatesData !== 'undefined' ? adminUpdatesData : []
  };
  return (map[type] || []).filter(x => x.approvalStatus === 'pending');
}

async function runAdminBatchApproval(type, action, items, itemLabel, reloadFn, scope = 'all') {
  if (!items || items.length === 0) {
    showToast(`没有待审核的${itemLabel}`, 'error');
    return;
  }
  let reason;
  if (action === 'reject') {
    reason = await showReasonDialog();
    if (reason === null) return;
  }
  const verb = action === 'approve' ? '批准' : '拒绝';
  const targetLabel = scope === 'selected' ? '选中的' : '全部';
  if (!await showConfirm(`确定${verb}${targetLabel} ${items.length} 个待审核${itemLabel}？`)) return;

  const ids = [...new Set(items.map(x => x.id).filter(Boolean))];
  let ok = 0;
  const failed = [];
  // The server caps one request at 200; split larger queues.
  for (let i = 0; i < ids.length; i += 200) {
    const chunk = ids.slice(i, i + 200);
    const result = await adminAPI('POST', `/api/admin/${type}/batch-${action}`, {
      ids: chunk,
      ...(reason ? { reason } : {})
    });
    if (!result || result.error) {
      failed.push(...chunk.map(id => ({ id, error: result?.error || '请求失败' })));
      continue;
    }
    ok += result.processed || 0;
    if (Array.isArray(result.failed)) failed.push(...result.failed);
  }
  if (failed.length) showToast(`${itemLabel}: 成功 ${ok}，失败 ${failed.length}`, 'error');
  else showToast(`已${verb} ${ok} 个${itemLabel}`, 'success');
  if (typeof reloadFn === 'function') reloadFn();
}

function selectedApprovalItems(type) {
  const ids = new Set([...document.querySelectorAll(`.approval-cb[data-type="${type}"]:checked`)].map(cb => cb.dataset.id));
  return approvalPending(type).filter(item => ids.has(item.id));
}

async function batchApproveSelected(type) {
  const labels = { works: '作品', events: '活动', projects: '企划', updates: '动态' };
  await runAdminBatchApproval(type, 'approve', selectedApprovalItems(type), labels[type] || '内容', loadApprovalPage, 'selected');
}

async function batchRejectSelected(type) {
  const labels = { works: '作品', events: '活动', projects: '企划', updates: '动态' };
  await runAdminBatchApproval(type, 'reject', selectedApprovalItems(type), labels[type] || '内容', loadApprovalPage, 'selected');
}

async function batchApproveWorks() {
  await runAdminBatchApproval('works', 'approve', approvalPending('works'), '作品', loadApprovalPage);
}

async function batchRejectWorks() {
  await runAdminBatchApproval('works', 'reject', approvalPending('works'), '作品', loadApprovalPage);
}

function escapeHtml(str) {
  if (str == null) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

// ---- Output-encoding helpers (admin) ----
function escText(str) { return escapeHtml(str == null ? '' : String(str)); }
function escAttr(str) { return escapeHtml(str == null ? '' : String(str)); }

const ADMIN_CONTACT_TYPES = [
  ['qq', 'QQ'],
  ['qqGroup', 'QQ群'],
  ['wechat', '微信'],
  ['weibo', '微博'],
  ['bilibili', 'B站'],
  ['custom', '自定义链接']
];
function adminContactType(sl) {
  const found = ADMIN_CONTACT_TYPES.find(([key]) => sl && sl[key]);
  return found ? found[0] : '';
}
function adminContactValue(sl) {
  const type = adminContactType(sl);
  return type && sl ? (sl[type] || '') : '';
}
function adminContactOptions(sl) {
  const type = adminContactType(sl);
  return `<option value="" ${!type ? 'selected' : ''}>无</option>` +
    ADMIN_CONTACT_TYPES.map(([key, label]) => `<option value="${key}" ${type === key ? 'selected' : ''}>${label}</option>`).join('');
}
function adminCollectSocialLinks(prefix, existing) {
  const type = document.getElementById(prefix + 'ContactType')?.value || '';
  const value = document.getElementById(prefix + 'ContactValue')?.value.trim() || '';
  const sl = { ...(existing || {}) };
  ADMIN_CONTACT_TYPES.forEach(([key]) => { delete sl[key]; });
  sl.contactLabel = document.getElementById(prefix + 'ContactLabel')?.value || '';
  sl.website = document.getElementById(prefix + 'Website')?.value || '';
  sl.websiteLabel = document.getElementById(prefix + 'WebsiteLabel')?.value || '';
  if (type) {
    if (value) sl[type] = value;
  }
  return sl;
}
function safeImgUrl(url) {
  const s = String(url == null ? '' : url).trim();
  if (!s) return '';
  if (/^\/uploads\/[^"'<>\s]+$/i.test(s)) return escAttr(s);
  if (/^https?:\/\/[^"'<>\s]+$/i.test(s)) return escAttr(s);
  return '';
}
function safeHref(url) {
  const s = String(url == null ? '' : url).trim();
  if (!s) return '';
  if (/^(https?:\/\/|mailto:|\/)[^"'<>\s]*$/i.test(s)) return escAttr(s);
  return '';
}
function jsArg(v) { return escapeHtml(JSON.stringify(v == null ? '' : String(v))); }

// ===== 标签芯片输入 =====
const TAG_SEP_RE = /[,，、;；]+/;

function parseTagString(str) {
  return String(str || '').split(TAG_SEP_RE).map(t => t.trim()).filter(Boolean);
}

function getTagChipValues(hiddenId) {
  return parseTagString(document.getElementById(hiddenId)?.value || '');
}

function createTagChip(box, text) {
  const chip = document.createElement('span');
  chip.className = 'tag-chip';
  const label = document.createElement('span');
  label.className = 'tag-chip-text';
  label.textContent = text;
  const rm = document.createElement('button');
  rm.type = 'button';
  rm.setAttribute('aria-label', '删除标签 ' + text);
  rm.innerHTML = '&times;';
  rm.addEventListener('click', (e) => {
    e.stopPropagation();
    chip.remove();
    syncTagChipHidden(box);
    box.querySelector('.tag-chip-input')?.focus();
  });
  chip.appendChild(label);
  chip.appendChild(rm);
  return chip;
}

function getTagChipValuesFromBox(box) {
  return [...box.querySelectorAll('.tag-chip .tag-chip-text')].map(el => el.textContent).filter(Boolean);
}

function syncTagChipHidden(box) {
  const hidId = box.dataset.for;
  const hid = hidId ? document.getElementById(hidId) : null;
  const tags = getTagChipValuesFromBox(box);
  if (hid) {
    hid.value = tags.join(', ');
    hid.dispatchEvent(new Event('input', { bubbles: true }));
  }
  return tags;
}

function addTagChip(box, text) {
  const t = String(text || '').trim();
  if (!t) return false;
  if (getTagChipValuesFromBox(box).includes(t)) return false;
  const input = box.querySelector('.tag-chip-input');
  box.insertBefore(createTagChip(box, t), input || null);
  syncTagChipHidden(box);
  return true;
}

function setTagChipValues(box, value) {
  const tags = Array.isArray(value) ? value.map(s => String(s).trim()).filter(Boolean) : parseTagString(value);
  const input = box.querySelector('.tag-chip-input');
  box.querySelectorAll('.tag-chip').forEach(c => c.remove());
  tags.forEach(t => box.insertBefore(createTagChip(box, t), input || null));
  syncTagChipHidden(box);
}

function commitPendingTag(box, force) {
  const input = box.querySelector('.tag-chip-input');
  if (!input) return;
  const raw = input.value;
  const parts = raw.split(TAG_SEP_RE);
  let added = false;
  parts.forEach((p, i) => {
    const t = p.trim();
    if (!t) return;
    if (i < parts.length - 1 || TAG_SEP_RE.test(raw)) {
      if (addTagChip(box, t)) added = true;
    } else if (force) {
      if (addTagChip(box, t)) added = true;
      input.value = '';
    }
  });
  if (TAG_SEP_RE.test(raw) || force) input.value = '';
  else if (parts.length > 1) input.value = parts[parts.length - 1];
  if (added) input.focus();
}

function initTagChipBox(box) {
  if (!box || box.dataset.tagChipReady === '1') return;
  box.dataset.tagChipReady = '1';

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'tag-chip-input';
  input.placeholder = '输入标签后回车';
  input.autocomplete = 'off';
  box.appendChild(input);

  const hidId = box.dataset.for;
  const hid = hidId ? document.getElementById(hidId) : null;
  if (hid) setTagChipValues(box, hid.value);

  input.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      commitPendingTag(box, true);
    } else if (e.key === 'Backspace' && input.value === '') {
      const chips = box.querySelectorAll('.tag-chip');
      if (chips.length) {
        chips[chips.length - 1].remove();
        syncTagChipHidden(box);
      }
    }
  });

  input.addEventListener('input', (e) => {
    if (e.isComposing) return;
    if (TAG_SEP_RE.test(input.value)) commitPendingTag(box, false);
  });

  input.addEventListener('blur', () => {
    if (input.value.trim()) commitPendingTag(box, true);
  });

  box.addEventListener('click', (e) => {
    if (e.target === box || e.target.closest('.tag-chip')) input.focus();
  });
}

function initTagChipBoxes(root) {
  (root || document).querySelectorAll('.tag-chip-box[data-for]').forEach(initTagChipBox);
}

function makeEditable(cell, workId, field, currentValue) {
  if (cell.querySelector('input')) return;
  const original = cell.innerHTML;
  cell.innerHTML = '<input type="text" class="form-input" style="padding:0.3rem 0.5rem;font-size:0.85rem;width:100%;">';
  const input = cell.querySelector('input');
  input.value = currentValue == null ? '' : String(currentValue);
  input.focus();
  input.select();
  const save = async () => {
    const newValue = input.value;
    if (newValue !== currentValue) {
      await inlineUpdateWork(workId, field, newValue);
    }
    cell.innerHTML = original;
    loadWorks();
  };
  input.addEventListener('blur', save);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); if (e.key === 'Escape') { cell.innerHTML = original; } });
}

function makeSelectCategory(cell, workId, currentValue) {
  if (cell.querySelector('select')) return;
  const original = cell.innerHTML;
  const options = Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${k === currentValue ? 'selected' : ''}>${v}</option>`).join('');
  cell.innerHTML = `<select class="form-input" style="padding:0.3rem 0.5rem;font-size:0.85rem;">${options}</select>`;
  const select = cell.querySelector('select');
  select.focus();
  const save = async () => {
    const newValue = select.value;
    if (newValue !== currentValue) {
      await inlineUpdateWork(workId, 'category', newValue);
    }
    cell.innerHTML = original;
    loadWorks();
  };
  select.addEventListener('blur', save);
  select.addEventListener('change', () => select.blur());
}

function makeSelectStatus(cell, workId, currentValue) {
  if (cell.querySelector('select')) return;
  const original = cell.innerHTML;
  const options = Object.entries(STATUS_LABELS).map(([k, v]) => `<option value="${k}" ${k === currentValue ? 'selected' : ''}>${v}</option>`).join('');
  cell.innerHTML = `<select class="form-input" style="padding:0.3rem 0.5rem;font-size:0.85rem;">${options}</select>`;
  const select = cell.querySelector('select');
  select.focus();
  const save = async () => {
    const newValue = select.value;
    if (newValue !== currentValue) {
      await inlineUpdateWork(workId, 'status', newValue);
    }
    cell.innerHTML = original;
    loadWorks();
  };
  select.addEventListener('blur', save);
  select.addEventListener('change', () => select.blur());
}

function makeSelectCircles(cell, workId, currentCircles) {
  if (cell.querySelector('input')) return;
  const original = cell.innerHTML;
  const circles = Array.isArray(currentCircles) ? [...currentCircles] : [];
  const datalistOptions = adminCirclesData.map(c => `<option value="${escText(c.name)}">`).join('');

  function renderCell() {
    const tags = circles.map((cid, i) => {
      const name = adminCirclesMap[cid] || cid;
      return `<span style="display:inline-flex;align-items:center;gap:0.2rem;padding:0.15rem 0.5rem;background:rgba(233,69,96,0.08);border-radius:100px;font-size:0.8rem;">${escapeHtml(name)}<span data-rm="${i}" style="cursor:pointer;color:var(--accent);font-weight:bold;margin-left:0.15rem;">&times;</span></span>`;
    }).join('');
    cell.innerHTML = `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.3rem;">${tags}<input list="circleListInline" style="border:none;outline:none;font-size:0.8rem;width:80px;padding:0.15rem;" placeholder="添加..."><datalist id="circleListInline">${datalistOptions}</datalist></div>`;

    // Remove tag
    cell.querySelectorAll('[data-rm]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.rm);
        circles.splice(idx, 1);
        await inlineUpdateWork(workId, 'circles', circles);
        renderCell();
      });
    });

    // Add tag
    const input = cell.querySelector('input');
    input.addEventListener('keydown', async (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const name = input.value.trim();
        if (!name) return;
        const matched = adminCirclesData.find(c => c.name === name);
        const cid = matched ? matched.id : name;
        if (!circles.includes(cid)) {
          circles.push(cid);
          await inlineUpdateWork(workId, 'circles', circles);
        }
        input.value = '';
        renderCell();
      } else if (e.key === 'Escape') {
        cell.innerHTML = original;
      }
    });
    input.addEventListener('blur', async () => {
      const name = input.value.trim();
      if (name) {
        const matched = adminCirclesData.find(c => c.name === name);
        const cid = matched ? matched.id : name;
        if (!circles.includes(cid)) {
          circles.push(cid);
          await inlineUpdateWork(workId, 'circles', circles);
        }
      }
      input.value = '';
      loadWorks();
    });
  }

  renderCell();
}

async function inlineUpdateWork(workId, field, value) {
  await adminAPI('PUT', `/api/admin/works/${workId}`, { [field]: value, preservePending: true });
  showToast('已保存', 'success');
}

async function quickUploadWorkImage(workId, input) {
  if (!input.files.length) return;
  const works = await adminAPI('GET', '/api/admin/works');
  const work = works.find(w => w.id === workId);
  if (!work) return;
  const res = await uploadImage(input.files[0]);
  if (res.url) {
    const images = [...(work.images || []), res.url];
    await adminAPI('PUT', `/api/admin/works/${workId}`, { ...work, images });
    showToast('图片已上传', 'success');
    loadWorks();
  }
  input.value = '';
}

async function removeWorkImage(workId, index) {
  const works = await adminAPI('GET', '/api/admin/works');
  const work = works.find(w => w.id === workId);
  if (!work) return;
  const images = [...(work.images || [])];
  images.splice(index, 1);
  await adminAPI('PUT', `/api/admin/works/${workId}`, { ...work, images });
  showToast('图片已移除', 'success');
  loadWorks();
}

function filterWorks() {
  const search = document.getElementById('worksSearch').value.trim().toLowerCase();
  const paginationEl = document.getElementById('worksPagination');
  if (!search) {
    renderWorksTable(adminWorksData);
    if (paginationEl) paginationEl.style.display = '';
    return;
  }
  const source = adminWorksSearchData.length ? adminWorksSearchData : adminWorksData;
  const filtered = source.filter(w => {
    const hay = [
      w.title,
      w.description,
      w.price,
      w.category,
      workCategoryLabel(w),
      ...(Array.isArray(w.tags) ? w.tags : []),
      ...(w.circles || []).map(cid => adminCirclesMap[cid] || cid)
    ].filter(Boolean).join(' ').toLowerCase();
    return hay.includes(search);
  });
  renderWorksTable(filtered);
  if (paginationEl) paginationEl.style.display = 'none';
}

async function loadAdminTags() {
  const tagList = document.getElementById('adminTagList');
  if (tagList) tagList.innerHTML = '<div class="loading"><div class="spinner"></div><p>加载中...</p></div>';
  try {
    const [data, works] = await Promise.all([
      adminAPI('GET', '/api/admin/tags'),
      adminAPI('GET', '/api/admin/works')
    ]);
    const allWorks = Array.isArray(works) ? works : (works.items || []);
    adminUntaggedWorks = allWorks.filter(w => !(Array.isArray(w.tags) && w.tags.length));
    adminTagData = (Array.isArray(data?.tags) ? data.tags : []).map(item => ({
      name: item.name || '',
      key: item.key || '',
      category: item.category === 'character' ? 'character' : 'type',
      count: Number(item.count) || 0
    }));
    document.getElementById('tagUniqueCount').textContent = adminTagData.length;
    document.getElementById('taggedWorkCount').textContent = allWorks.length - adminUntaggedWorks.length;
    document.getElementById('untaggedWorkCount').textContent = adminUntaggedWorks.length;
    filterAdminTags();
  } catch (e) {
    if (tagList) tagList.innerHTML = `<div class="tag-empty">标签加载失败：${escText(e.message || '请稍后重试')}</div>`;
  }
}

function renderAdminTagList(tags) {
  const el = document.getElementById('adminTagList');
  const hint = document.getElementById('adminTagCountHint');
  if (!el) return;
  if (hint) hint.textContent = tags.length === adminTagData.length ? `共 ${tags.length} 个标签` : `${tags.length} / ${adminTagData.length} 个标签`;
  if (!tags.length) { el.innerHTML = '<div class="tag-empty">没有匹配的标签</div>'; return; }
  el.innerHTML = tags.map(item => `<div class="admin-tag-row"><span class="name">#${escText(item.name)}</span><span class="count">${item.count} 件作品</span><select data-key="${encodeURIComponent(item.key)}" onchange="setAdminTagCategory(decodeURIComponent(this.dataset.key),this.value)"><option value="character"${item.category === 'character' ? ' selected' : ''}>角色标签</option><option value="type"${item.category === 'type' ? ' selected' : ''}>类型标签</option></select><button class="del" type="button" onclick="deleteAdminTag(decodeURIComponent('${encodeURIComponent(item.key)}'))" ${item.count ? 'disabled title="仍有作品使用，不能删除"' : ''}>删除</button></div>`).join('');
}

function filterAdminTags() {
  const q = (document.getElementById('adminTagSearch')?.value || '').trim().toLowerCase();
  const cat = document.getElementById('adminTagCategoryFilter')?.value || 'all';
  const tags = adminTagData.filter(item => (!q || item.name.toLowerCase().includes(q)) && (cat === 'all' || item.category === cat));
  renderAdminTagList(tags);
}

async function setAdminTagCategory(key, category) {
  const item = adminTagData.find(x => x.key === key);
  if (!item) return;
  try {
    await adminAPI('PUT', '/api/admin/tags', { name: item.name, originalKey: item.key, category });
    item.category = category === 'character' ? 'character' : 'type';
    showToast('标签分类已更新', 'success');
    filterAdminTags();
  } catch (e) {
    showToast(e.message || '更新失败', 'error');
    loadAdminTags();
  }
}

async function addAdminTag() {
  const name = (document.getElementById('adminNewTagName')?.value || '').trim();
  const category = document.getElementById('adminNewTagCategory')?.value || 'type';
  if (!name) { showToast('请填写标签名称', 'error'); return; }
  try {
    await adminAPI('PUT', '/api/admin/tags', { name, category });
    document.getElementById('adminNewTagName').value = '';
    showToast('标签已添加', 'success');
    loadAdminTags();
  } catch (e) { showToast(e.message || '添加失败', 'error'); }
}

async function deleteAdminTag(key) {
  if (!confirm('确定删除这个标签？')) return;
  try {
    await adminAPI('DELETE', '/api/admin/tags/' + encodeURIComponent(key));
    showToast('标签已删除', 'success');
    loadAdminTags();
  } catch (e) { showToast(e.message || '删除失败', 'error'); }
}
// Export works to Excel
async function exportAdminWorks() {  showToast('正在获取全部数据...', 'info');
  const allWorks = await adminAPI('GET', '/api/admin/works');
  if (!allWorks || allWorks.length === 0) { showToast('没有作品可导出', 'error'); return; }
  const headers = ['作品名称', '作者', '分类', '状态', '价格', '发售日期', '标签', '喜爱数', '想要数', '描述'];
  const rows = allWorks.map(w => [
    w.title,
    (w.circles || []).map(cid => adminCirclesMap[cid] || cid).join(', '),
    workCategoryLabel(w),
    STATUS_LABELS[w.status] || w.status || '',
    w.price || '',
    w.releaseDate || '',
    (w.tags || []).join(', '),
    w.likes || 0,
    w.wants || 0,
    w.description || ''
  ]);
  exportToCSV(`作品列表_${new Date().toISOString().slice(0,10)}.csv`, headers, rows);
  showToast(`导出成功，共 ${allWorks.length} 条`, 'success');
}

// Export events to Excel
async function exportAdminEvents() {
  showToast('正在获取全部数据...', 'info');
  const allEvents = await adminAPI('GET', '/api/admin/events');
  if (!allEvents || allEvents.length === 0) { showToast('没有活动可导出', 'error'); return; }
  const headers = ['活动名称', '状态', '开始日期', '结束日期', '地点', '描述'];
  const rows = allEvents.map(e => [
    e.title,
    EVENT_STATUS_LABELS[e.status] || e.status || '',
    e.date || '',
    e.endDate || '',
    e.location || '',
    e.description || ''
  ]);
  exportToCSV(`活动列表_${new Date().toISOString().slice(0,10)}.csv`, headers, rows);
  showToast(`导出成功，共 ${allEvents.length} 条`, 'success');
}

// Export circles to Excel
async function exportAdminCircles() {
  showToast('正在获取全部数据...', 'info');
  const allCircles = await adminAPI('GET', '/api/admin/circles');
  if (!allCircles || allCircles.length === 0) { showToast('没有作者可导出', 'error'); return; }
  const headers = ['作者名称', '分类', '描述', '联系方式'];
  const rows = allCircles.map(c => [
    c.name,
    CIRCLE_CATEGORIES[c.category] || c.category || '',
    c.description || '',
    c.socialLinks?.qq || c.socialLinks?.qqGroup || ''
  ]);
  exportToCSV(`作者列表_${new Date().toISOString().slice(0,10)}.csv`, headers, rows);
  showToast(`导出成功，共 ${allCircles.length} 条`, 'success');
}

// Export projects to Excel
async function exportAdminProjects() {
  showToast('正在获取全部数据...', 'info');
  const allProjects = await adminAPI('GET', '/api/admin/projects');
  if (!allProjects || allProjects.length === 0) { showToast('没有企划可导出', 'error'); return; }
  const headers = ['企划名称', '分类', '状态', '描述'];
  const rows = allProjects.map(p => [
    p.title,
    PROJECT_CATEGORIES[p.category] || p.category || '',
    PROJECT_STATUS_LABELS[p.status] || p.status || '',
    p.description || ''
  ]);
  exportToCSV(`企划列表_${new Date().toISOString().slice(0,10)}.csv`, headers, rows);
  showToast(`导出成功，共 ${allProjects.length} 条`, 'success');
}

// Export updates to Excel
async function exportAdminUpdates() {
  showToast('正在获取全部数据...', 'info');
  const allUpdates = await adminAPI('GET', '/api/admin/updates');
  if (!allUpdates || allUpdates.length === 0) { showToast('没有动态可导出', 'error'); return; }
  const headers = ['标题', '发布日期', '置顶', '内容'];
  const rows = allUpdates.map(u => [
    u.title,
    u.publishDate || '',
    u.pinned ? '是' : '否',
    u.content || ''
  ]);
  exportToCSV(`动态列表_${new Date().toISOString().slice(0,10)}.csv`, headers, rows);
  showToast(`导出成功，共 ${allUpdates.length} 条`, 'success');
}

// Import works from Excel
async function importAdminWorks(input) {
  if (!input.files.length) return;
  const file = input.files[0];
  const formData = new FormData();
  formData.append('file', file);

  try {
    showToast('导入中...', 'info');
    const res = await fetch('/api/admin/works/import', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token },
      body: formData
    });
    const result = await res.json();
    if (result.error) {
      showToast('导入失败: ' + result.error, 'error');
    } else {
      showToast(`导入完成：新增 ${result.added || 0}，更新 ${result.updated || 0}`, 'success');
      loadWorks();
    }
  } catch (e) {
    showToast('导入失败: ' + e.message, 'error');
  }
  input.value = '';
}

// Import events from Excel
async function importAdminEvents(input) {
  if (!input.files.length) return;
  const file = input.files[0];
  const formData = new FormData();
  formData.append('file', file);
  try {
    showToast('导入中...', 'info');
    const res = await fetch('/api/admin/events/import', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token },
      body: formData
    });
    const result = await res.json();
    if (result.error) {
      showToast('导入失败: ' + result.error, 'error');
    } else {
      showToast(`导入完成：新增 ${result.added || 0}，更新 ${result.updated || 0}`, 'success');
      loadEvents();
    }
  } catch (e) {
    showToast('导入失败: ' + e.message, 'error');
  }
  input.value = '';
}

// Import projects from Excel
async function importAdminProjects(input) {
  if (!input.files.length) return;
  const file = input.files[0];
  const formData = new FormData();
  formData.append('file', file);
  try {
    showToast('导入中...', 'info');
    const res = await fetch('/api/admin/projects/import', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token },
      body: formData
    });
    const result = await res.json();
    if (result.error) {
      showToast('导入失败: ' + result.error, 'error');
    } else {
      showToast(`导入完成：新增 ${result.added || 0}，更新 ${result.updated || 0}`, 'success');
      loadProjects();
    }
  } catch (e) {
    showToast('导入失败: ' + e.message, 'error');
  }
  input.value = '';
}

// Import updates from Excel
async function importAdminUpdates(input) {
  if (!input.files.length) return;
  const file = input.files[0];
  const formData = new FormData();
  formData.append('file', file);
  try {
    showToast('导入中...', 'info');
    const res = await fetch('/api/admin/updates/import', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token },
      body: formData
    });
    const result = await res.json();
    if (result.error) {
      showToast('导入失败: ' + result.error, 'error');
    } else {
      showToast(`导入完成：新增 ${result.added || 0}，更新 ${result.updated || 0}`, 'success');
      loadUpdates();
    }
  } catch (e) {
    showToast('导入失败: ' + e.message, 'error');
  }
  input.value = '';
}

function openWorkModal(work = null, returnToCircleId = null) {
  const isEdit = !!work;
  const hasPendingRevision = !!work?.pendingRevision;
  // Show the author's pending revision so an admin edit does not silently discard it.
  if (hasPendingRevision) work = { ...work, ...work.pendingRevision };
  document.getElementById('modalTitle').textContent = isEdit ? '编辑作品' : '新增作品';
  document.getElementById('modalBody').innerHTML = `
    ${hasPendingRevision ? `<div style="margin-bottom:1rem;padding:0.65rem 0.8rem;border-radius:8px;background:rgba(142,68,173,0.09);border:1px solid rgba(142,68,173,0.25);color:#6c3483;font-size:0.8rem;line-height:1.6;">此作品有作者提交的待审核新版本。当前表单显示的是<strong>待审内容</strong>；保存后将直接发布这版内容，并清除待审状态。</div>` : ''}
    <div class="form-row">
      <div class="form-group">
        <label>标题 <span style="color:var(--accent)">*</span></label>
        <input class="form-input" id="wTitle" value="${escAttr(work?.title || '')}" required>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>分类 <span style="color:var(--accent)">*</span></label>
        <select class="form-input" id="wCategory">
          ${Object.entries(CATEGORIES).map(([k, v]) =>
            `<option value="${k}" ${work?.category === k ? 'selected' : ''}>${v}</option>`
          ).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>状态</label>
        <select class="form-input" id="wStatus">
          ${Object.entries(STATUS_LABELS).map(([k, v]) =>
            `<option value="${k}" ${work?.status === k ? 'selected' : ''}>${v}</option>`
          ).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>价格</label>
        <input class="form-input" id="wPrice" value="${escAttr(work?.price || '')}" placeholder="¥0">
      </div>
      <div class="form-group">
        <label>发售日</label>
        <input type="date" class="form-input" id="wReleaseDate" value="${escAttr(work?.releaseDate || '')}">
      </div>
      <div class="form-group">
        <label>截止日</label>
        <input type="date" class="form-input" id="wEndDate" value="${escAttr(work?.endDate || '')}">
      </div>
    </div>
    ${isEdit ? `<div class="form-row">
      <div class="form-group">
        <label>点赞数</label>
        <input type="number" class="form-input" id="wLikes" value="${work?.likes || 0}" min="0">
      </div>
      <div class="form-group">
        <label>想要数</label>
        <input type="number" class="form-input" id="wWants" value="${work?.wants || 0}" min="0">
      </div>
    </div>` : ''}
    <div class="form-group">
      <label>作者</label>
      <div id="wCirclesTags" style="display:flex;flex-wrap:wrap;gap:0.3rem;margin-bottom:0.5rem;">
        ${(work?.circles || []).map((cid, i) => `<span class="circle-tag" data-cid="${cid}" style="display:inline-flex;align-items:center;gap:0.2rem;padding:0.2rem 0.6rem;background:rgba(233,69,96,0.08);border-radius:100px;font-size:0.85rem;">${escapeHtml(adminCirclesMap[cid] || cid)}<span class="rm-circle-tag" data-rm="${i}" style="cursor:pointer;color:var(--accent);font-weight:bold;">&times;</span></span>`).join('')}
      </div>
      <div style="display:flex;gap:0.4rem;">
        <input list="wCircleList" class="form-input" id="wCircleInput" placeholder="输入作者名添加..." style="flex:1;padding:0.35rem 0.6rem;font-size:0.85rem;">
        <datalist id="wCircleList">${adminCirclesData.map(c => `<option value="${escText(c.name)}">`).join('')}</datalist>
        <button type="button" class="btn-sm btn-edit" id="addCircleBtn">添加</button>
      </div>
    </div>
    <div class="form-group">
      <label>标签</label>
      <div class="tag-chip-box" id="wTagsBox" data-for="wTags"></div>
      <input type="hidden" id="wTags" value="${escapeHtml((work?.tags || []).join(', '))}">
      <div class="tag-chip-hint">输入后回车或逗号添加，退格删除上一个；中英文逗号、顿号均可</div>
    </div>
    <div class="form-group">
      <label>描述</label>
      <textarea class="form-input" id="wDesc">${escText(work?.description || '')}</textarea>
    </div>
    <div class="form-group">
      <label>联系方式类型</label>
      <select class="form-input" id="wContactType">
        ${adminContactOptions(work?.socialLinks)}
      </select>
    </div>
    <div class="form-group">
      <label>联系方式</label>
      <input class="form-input" id="wContactValue" value="${escAttr(adminContactValue(work?.socialLinks))}" placeholder="账号、群号或链接">
    </div>
    <div class="form-group">
      <label>显示名称（前台显示的中文）</label>
      <input class="form-input" id="wContactLabel" value="${escAttr(work?.socialLinks?.contactLabel || '')}" placeholder="如：QQ联系、加入QQ群">
    </div>
    <div class="form-group">
      <label>网站链接</label>
      <input class="form-input" id="wWebsite" value="${escAttr(work?.socialLinks?.website || '')}" placeholder="https://...">
    </div>
    <div class="form-group">
      <label>网站显示名称</label>
      <input class="form-input" id="wWebsiteLabel" value="${escAttr(work?.socialLinks?.websiteLabel || '')}" placeholder="如：访问官网、购买链接">
    </div>
    <div class="form-group">
      <label>展示图片</label>
      <div id="wImagePreview" style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.5rem;">
        ${(work?.images || []).map((img, i) => `
          <div style="position:relative;">
            <img src="${safeImgUrl(img)}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;">
            ${removeImageButton()}
          </div>
        `).join('')}
      </div>
      <input type="file" id="wImage" accept="image/*" multiple style="font-size:0.85rem;">
      <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
        <button type="button" class="btn-sm btn-edit" onclick="uploadWorkImages()">上传图片</button>
        <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageFromLibrary('work-images')">从图片库选择</button>
      </div>
    </div>
    <div class="form-group">
      <label>更多图片</label>
      <div id="wMoreImagePreview" style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.5rem;">
        ${(work?.moreImages || []).map((img, i) => `
          <div style="position:relative;">
            <img src="${safeImgUrl(img)}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;">
            ${removeImageButton()}
          </div>
        `).join('')}
      </div>
      <input type="file" id="wMoreImage" accept="image/*" multiple style="font-size:0.85rem;">
      <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
        <button type="button" class="btn-sm btn-edit" onclick="uploadWorkMoreImages()">上传图片</button>
        <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageFromLibrary('work-more-images')">从图片库选择</button>
      </div>
    </div>
    <div class="form-group">
      <label>关联企划</label>
      <input type="text" class="form-input" id="wProjectSearch" placeholder="搜索企划名称..." style="margin-bottom:0.5rem;padding:0.4rem 0.6rem;font-size:0.85rem;" oninput="filterWorkProjectsList(this.value)">
      <div id="wProjectsList" style="max-height:150px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);padding:0.5rem;">
        ${adminProjectsData.map(p => `
          <label class="work-project-item" data-title="${(p.title || '').toLowerCase()}" style="display:flex;align-items:center;gap:0.5rem;padding:0.3rem;cursor:pointer;font-size:0.85rem;">
            <input type="checkbox" class="w-project-cb" value="${p.id}" ${(work?.relatedProjects || []).includes(p.id) || false ? 'checked' : ''} style="width:14px;height:14px;accent-color:var(--accent);">
            ${escapeHtml(p.title)}
          </label>
        `).join('') || '<p style="color:var(--haze);font-size:0.85rem;">暂无企划</p>'}
      </div>
    </div>
  `;

  document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
    const data = {
      title: document.getElementById('wTitle').value,
      category: document.getElementById('wCategory').value,
      status: document.getElementById('wStatus').value,
      price: document.getElementById('wPrice').value,
      releaseDate: document.getElementById('wReleaseDate').value,
      endDate: document.getElementById('wEndDate').value,
      circles: [...document.querySelectorAll('#wCirclesTags .circle-tag')].map(el => el.dataset.cid),
      tags: getTagChipValues('wTags'),
      description: document.getElementById('wDesc').value,
      images: [...document.querySelectorAll('#wImagePreview img')].map(img => img.src),
      moreImages: [...document.querySelectorAll('#wMoreImagePreview img')].map(img => img.src),
      socialLinks: adminCollectSocialLinks('w', work?.socialLinks)
    };
    if (isEdit) {
      const likesInput = document.getElementById('wLikes');
      if (likesInput) data.likes = parseInt(likesInput.value) || 0;
      const wantsInput = document.getElementById('wWants');
      if (wantsInput) data.wants = parseInt(wantsInput.value) || 0;
    }

    if (!data.title) { showToast('请填写标题', 'error'); return; }

    // Handle project association
    const selectedProjectIds = [...document.querySelectorAll('.w-project-cb:checked')].map(cb => cb.value);

    if (isEdit) {
      await adminAPI('PUT', `/api/admin/works/${work.id}`, data);
      // Update project associations
      const allProjects = await adminAPI('GET', '/api/admin/projects');
      for (const proj of allProjects) {
        const hasWork = (proj.works || []).includes(work.id);
        const shouldHave = selectedProjectIds.includes(proj.id);
        if (hasWork && !shouldHave) {
          proj.works = proj.works.filter(id => id !== work.id);
          await adminAPI('PUT', `/api/admin/projects/${proj.id}`, proj);
        } else if (!hasWork && shouldHave) {
          if (!proj.works) proj.works = [];
          proj.works.push(work.id);
          await adminAPI('PUT', `/api/admin/projects/${proj.id}`, proj);
        }
      }
    } else {
      if (returnToCircleId && !data.circles.includes(returnToCircleId)) data.circles.push(returnToCircleId);
      const createdWork = await adminAPI('POST', '/api/admin/works', data);
      if (createdWork?.id && selectedProjectIds.length) {
        const allProjects = await adminAPI('GET', '/api/admin/projects');
        for (const proj of allProjects) {
          if (selectedProjectIds.includes(proj.id) && !(proj.works || []).includes(createdWork.id)) {
            proj.works = [...(proj.works || []), createdWork.id];
            await adminAPI('PUT', `/api/admin/projects/${proj.id}`, proj);
          }
        }
      }
    }
    closeModal();
    loadWorks();
    if (returnToCircleId) {
      setTimeout(() => manageCircleWorks(returnToCircleId), 100);
    }
  });

  openModal();
  initTagChipBoxes(document.getElementById('modalBody'));

  // Circle tag management
  function addCircleTag() {
    const input = document.getElementById('wCircleInput');
    const name = input.value.trim();
    if (!name) return;
    const matched = adminCirclesData.find(c => c.name === name);
    const cid = matched ? matched.id : name;
    const existing = [...document.querySelectorAll('#wCirclesTags .circle-tag')].map(el => el.dataset.cid);
    if (existing.includes(cid)) { input.value = ''; return; }
    const tagsDiv = document.getElementById('wCirclesTags');
    const span = document.createElement('span');
    span.className = 'circle-tag';
    span.dataset.cid = cid;
    span.style.cssText = 'display:inline-flex;align-items:center;gap:0.2rem;padding:0.2rem 0.6rem;background:rgba(233,69,96,0.08);border-radius:100px;font-size:0.85rem;';
    span.innerHTML = `${escapeHtml(name)}<span class="rm-circle-tag" style="cursor:pointer;color:var(--accent);font-weight:bold;">&times;</span>`;
    span.querySelector('.rm-circle-tag').addEventListener('click', () => span.remove());
    tagsDiv.appendChild(span);
    input.value = '';
  }
  document.getElementById('addCircleBtn').addEventListener('click', addCircleTag);
  document.getElementById('wCircleInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addCircleTag(); } });
  document.querySelectorAll('#wCirclesTags .rm-circle-tag').forEach(btn => {
    btn.addEventListener('click', () => btn.closest('.circle-tag').remove());
  });
}

async function uploadWorkImages() {
  await uploadImagesToField('wImage', 'wImagePreview');
}

async function uploadWorkMoreImages() {
  await uploadImagesToField('wMoreImage', 'wMoreImagePreview');
}

function filterWorkProjectsList(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.work-project-item').forEach(item => {
    const title = item.dataset.title || '';
    item.style.display = title.includes(q) ? 'flex' : 'none';
  });
}

async function editWork(id) {
  const [works, projects] = await Promise.all([
    adminAPI('GET', '/api/admin/works'),
    adminAPI('GET', '/api/admin/projects')
  ]);
  const work = works.find(w => w.id === id);
  if (work) {
    // Compute related projects
    adminProjectsData = projects || [];
    work.relatedProjects = (projects || []).filter(p => (p.works || []).includes(id)).map(p => p.id);
    openWorkModal(work);
  }
}

async function deleteWork(id) {
  if (!await showConfirm('确定要删除这个作品吗？', { danger: true })) return;
  await adminAPI('DELETE', `/api/admin/works/${id}`);
  loadWorks();
}

// ===== Batch Edit =====
function updateBatchBtn() {
  const checked = document.querySelectorAll('.work-checkbox:checked');
  const editBtn = document.getElementById('batchEditBtn');
  const deleteBtn = document.getElementById('batchDeleteBtn');
  if (editBtn) editBtn.style.display = checked.length > 1 ? 'inline-flex' : 'none';
  if (deleteBtn) deleteBtn.style.display = checked.length > 0 ? 'inline-flex' : 'none';
}

function toggleSelectAllWorks() {
  const selectAll = document.getElementById('worksSelectAll');
  document.querySelectorAll('.work-checkbox').forEach(cb => {
    cb.checked = selectAll.checked;
  });
  updateBatchBtn();
}

function addBatchCircleTag() {
  const input = document.getElementById('batchCircleInput');
  const name = input.value.trim();
  if (!name) return;
  const matched = adminCirclesData.find(c => c.name === name);
  const cid = matched ? matched.id : name;
  const existing = [...document.querySelectorAll('#batchCirclesTags .circle-tag')].map(el => el.dataset.cid);
  if (existing.includes(cid)) { input.value = ''; return; }
  const tagsDiv = document.getElementById('batchCirclesTags');
  const span = document.createElement('span');
  span.className = 'circle-tag';
  span.dataset.cid = cid;
  span.style.cssText = 'display:inline-flex;align-items:center;gap:0.2rem;padding:0.2rem 0.6rem;background:rgba(233,69,96,0.08);border-radius:100px;font-size:0.85rem;';
  span.innerHTML = `${escapeHtml(name)}<span class="rm-circle-tag" style="cursor:pointer;color:var(--accent);font-weight:bold;">&times;</span>`;
  span.querySelector('.rm-circle-tag').addEventListener('click', () => span.remove());
  tagsDiv.appendChild(span);
  input.value = '';
}
function clearBatchCircles() {
  const tagsDiv = document.getElementById('batchCirclesTags');
  if (tagsDiv) tagsDiv.innerHTML = '';
}

async function openBatchEditModal() {
  const checkedIds = [...document.querySelectorAll('.work-checkbox:checked')].map(cb => cb.value);
  if (checkedIds.length < 2) { showToast('请至少选择2个作品', 'error'); return; }
  const works = await adminAPI('GET', '/api/admin/works');
  const selectedWorks = works.filter(w => checkedIds.includes(w.id));
  renderBatchEditForm(selectedWorks);
}

async function openCircleBatchEdit(circleId) {
  const checkedIds = [...document.querySelectorAll('.circle-work-checkbox:checked')].map(cb => cb.value);
  if (checkedIds.length < 2) { showToast('请至少选择2个作品', 'error'); return; }
  const works = await adminAPI('GET', '/api/admin/works');
  const selectedWorks = works.filter(w => checkedIds.includes(w.id));
  renderBatchEditForm(selectedWorks, circleId);
}

function getFieldValue(works, field, transform) {
  const values = [...new Set(works.map(w => transform ? transform(w[field]) : w[field]).filter(v => v !== undefined && v !== null && v !== ''))];
  return values.length === 1 ? values[0] : null;
}

function renderBatchEditForm(selectedWorks, returnToCircleId = null) {
  const mixed = '（多个不同值）';

  const catVal = getFieldValue(selectedWorks, 'category');
  const statusVal = getFieldValue(selectedWorks, 'status');
  const priceVal = getFieldValue(selectedWorks, 'price');
  const circleVal = getFieldValue(selectedWorks, 'circles');
  const releaseDateVal = getFieldValue(selectedWorks, 'releaseDate');
  const endDateVal = getFieldValue(selectedWorks, 'endDate');
  const descVal = getFieldValue(selectedWorks, 'description');
  const tagsVal = getFieldValue(selectedWorks, 'tags', t => (t || []).join(', '));

  document.getElementById('modalTitle').textContent = `批量编辑 (${selectedWorks.length} 个作品)`;
  document.getElementById('modalBody').innerHTML = `
    <div style="margin-bottom:1rem;padding:0.6rem 0.8rem;background:rgba(233,69,96,0.04);border-radius:var(--radius-sm);font-size:0.8rem;color:var(--haze);">
      已选：${selectedWorks.map(w => escText(w.title || '')).join('、')}
    </div>

    <div class="form-row">
      <div class="form-group">
        <label>分类</label>
        <select class="form-input" id="batch_category">
          <option value="">— 不修改 —</option>
          ${Object.entries(CATEGORIES).map(([k, v]) =>
            `<option value="${k}" ${catVal === k ? 'selected' : ''}>${v}</option>`
          ).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>状态</label>
        <select class="form-input" id="batch_status">
          <option value="">— 不修改 —</option>
          ${Object.entries(STATUS_LABELS).map(([k, v]) =>
            `<option value="${k}" ${statusVal === k ? 'selected' : ''}>${v}</option>`
          ).join('')}
        </select>
      </div>
    </div>

    <div class="form-row">
      <div class="form-group">
        <label>价格</label>
        <input class="form-input" id="batch_price" value="${priceVal || ''}" placeholder="${priceVal === null ? mixed : '¥0'}">
      </div>
      <div class="form-group">
        <label>发售日</label>
        <input type="date" class="form-input" id="batch_releaseDate" value="${releaseDateVal || ''}" placeholder="${releaseDateVal === null ? mixed : ''}">
      </div>
      <div class="form-group">
        <label>截止日</label>
        <input type="date" class="form-input" id="batch_endDate" value="${endDateVal || ''}" placeholder="${endDateVal === null ? mixed : ''}">
      </div>
    </div>

    <div class="form-row">
      <div class="form-group">
        <label>作者</label>
        <div id="batchCirclesTags" style="display:flex;flex-wrap:wrap;gap:0.3rem;margin-bottom:0.5rem;"></div>
        <div style="display:flex;gap:0.4rem;">
          <input list="batchCircleList" class="form-input" id="batchCircleInput" placeholder="输入作者名添加..." style="flex:1;padding:0.35rem 0.6rem;font-size:0.85rem;">
          <datalist id="batchCircleList">${adminCirclesData.map(c => `<option value="${escText(c.name)}">`).join('')}</datalist>
          <button type="button" class="btn-sm btn-edit" onclick="addBatchCircleTag()">添加</button>
        </div>
        <button type="button" class="btn-sm" style="background:var(--border);color:var(--ink);margin-top:0.3rem;font-size:0.75rem;" onclick="clearBatchCircles()">清除所有作者</button>
      </div>
    </div>

    <div class="form-group">
      <label>标签（留空不修改）</label>
      <div class="tag-chip-box" id="batch_tagsBox" data-for="batch_tags"></div>
      <input type="hidden" id="batch_tags" value="${escapeHtml(tagsVal || '')}">
      <div class="tag-chip-hint">输入后回车或逗号添加，退格删除上一个；中英文逗号、顿号均可${tagsVal === null ? ' · 选中作品标签不一致，留空则不修改' : ''}</div>
    </div>

    <div class="form-group">
      <label>描述（留空不修改）</label>
      <textarea class="form-input" id="batch_desc" placeholder="${descVal === null ? mixed : ''}" style="min-height:60px;">${descVal || ''}</textarea>
    </div>

    <p style="color:var(--haze);font-size:0.75rem;margin-top:0.5rem;">提示：留空的字段不会被修改。选中作品共有的值会自动填充，不同值显示"${mixed}"。</p>
  `;

  document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
    const updates = {};
    const cat = document.getElementById('batch_category').value;
    const status = document.getElementById('batch_status').value;
    const price = document.getElementById('batch_price').value;
    const batchCircles = [...document.querySelectorAll('#batchCirclesTags .circle-tag')].map(el => el.dataset.cid);
    const releaseDate = document.getElementById('batch_releaseDate').value;
    const endDate = document.getElementById('batch_endDate').value;
    const tags = document.getElementById('batch_tags').value;
    const desc = document.getElementById('batch_desc').value;

    if (cat) updates.category = cat;
    if (status) updates.status = status;
    if (price) updates.price = price;
    if (batchCircles.length > 0) updates.circles = batchCircles;
    if (releaseDate) updates.releaseDate = releaseDate;
    if (endDate) updates.endDate = endDate;
    if (tags) updates.tags = parseTagString(tags);
    if (desc) updates.description = desc;

    if (Object.keys(updates).length === 0) { showToast('未修改任何内容', 'error'); return; }

    for (const work of selectedWorks) {
      await adminAPI('PUT', `/api/admin/works/${work.id}`, { ...work, ...updates });
    }

    closeModal();
    document.getElementById('worksSelectAll') && (document.getElementById('worksSelectAll').checked = false);
    if (returnToCircleId) {
      manageCircleWorks(returnToCircleId);
    } else {
      loadWorks();
    }
  });

  openModal();
  initTagChipBoxes(document.getElementById('modalBody'));
}

// ===== Events =====
async function loadEvents(page = 1) {
  const [eventsResp, allWorks, allCircles] = await Promise.all([
    adminAPI('GET', `/api/admin/events?page=${page}&limit=${PAGE_LIMIT}`),
    adminAPI('GET', '/api/admin/works'),
    adminAPI('GET', '/api/admin/circles')
  ]);

  // Handle paginated response
  if (eventsResp && eventsResp.items) {
    adminEventsData = eventsResp.items;
    pagination.events = { page: eventsResp.page, total: eventsResp.total, totalPages: eventsResp.totalPages };
  } else {
    adminEventsData = eventsResp || [];
    pagination.events = { page: 1, total: adminEventsData.length, totalPages: 1 };
  }

  (allCircles || []).forEach(c => adminCirclesMap[c.id] = c.name);
  renderEventsTable(adminEventsData);
  // Render pagination
  const paginationEl = document.getElementById('eventsPagination');
  if (paginationEl) paginationEl.innerHTML = renderPagination('events', 'loadEvents');
}

function renderEventsTable(events) {
  const tbody = document.getElementById('eventsTableBody');
  if (!events || events.length === 0) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;color:var(--haze);padding:2rem;">暂无活动</td></tr>';
    return;
  }
  tbody.innerHTML = events.map((e, i) => {
    const worksCount = (e.relatedWorks || []).length;
    const projectsCount = (e.relatedProjects || []).length;
    const approvalBadge = e.approvalStatus === 'approved' ? '<span style="background:#2ecc71;color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">已批准</span>'
      : e.approvalStatus === 'rejected' ? '<span style="background:var(--accent);color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">已拒绝</span>'
      : e.approvalStatus === 'pending' ? '<span style="background:#f39c12;color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">待审核</span>'
      : '<span style="background:var(--haze);color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">-</span>';
    const approveBtn = e.approvalStatus === 'pending' ? `<button class="btn-sm" style="background:#2ecc71;color:white;" onclick="approveEvent('${e.id}')">批准</button><button class="btn-sm" style="background:var(--accent);color:white;" onclick="rejectEvent('${e.id}')">拒绝</button>` : '';
    const editableAuthors = (e.editableBy || []).map(cid => {
      const circle = adminCirclesMap[cid];
      return circle ? `<span style="background:var(--paper);padding:0.1rem 0.3rem;border-radius:3px;font-size:0.7rem;margin-right:0.2rem;">${escapeHtml(circle)}</span>` : '';
    }).join('') || '<span style="color:var(--haze);font-size:0.75rem;">-</span>';
    return `
    <tr>
      <td>${renderOrderControls('events', e.id, i, events.length)}</td>
      <td><input type="checkbox" class="event-checkbox" value="${e.id}" onchange="updateEventBatchBtn()" style="width:16px;height:16px;accent-color:var(--accent);"></td>
      <td class="editable-cell" data-value="${escAttr(e.title)}" onclick="makeEventEditable(this, '${escAttr(e.id)}', 'title', this.dataset.value)">${escText(e.title)}</td>
      <td>${approvalBadge}</td>
      <td><span class="card-tag ${escAttr(String(e.status || '').replace(/[^A-Za-z0-9_-]/g, ''))}">${escText(EVENT_STATUS_LABELS[e.status] || e.status || '-')}</span></td>
      <td class="editable-cell" data-value="${escAttr(e.date || '')}" onclick="makeEventEditable(this, '${escAttr(e.id)}', 'date', this.dataset.value)">${escText(e.date || '-')}</td>
      <td class="editable-cell truncate" data-value="${escAttr(e.location || '')}" onclick="makeEventEditable(this, '${escAttr(e.id)}', 'location', this.dataset.value)">${escText(e.location || '-')}</td>
      <td>作品${worksCount} / 企划${projectsCount}</td>
      <td>${editableAuthors} <button class="btn-sm" style="font-size:0.7rem;padding:0.1rem 0.3rem;" onclick="manageEditableAuthors('events','${e.id}')">管理</button></td>
      <td>
        <div class="table-actions">
          ${approveBtn}
          <button class="btn-sm btn-edit" onclick="manageEventWorks('${e.id}')">关联</button>
          <button class="btn-sm btn-edit" onclick="editEvent('${e.id}')">编辑</button>
          <button class="btn-sm btn-delete" onclick="deleteEvent('${e.id}')">删除</button>
        </div>
      </td>
    </tr>
  `}).join('');
}

async function approveEvent(id) {
  const result = await adminAPI('POST', `/api/admin/events/${id}/approve`);
  if (result && result.success) { showToast('已批准', 'success'); loadEvents(); }
}

// Batch approve/reject events
async function batchApproveEvents() {
  await runAdminBatchApproval('events', 'approve', approvalPending('events'), '活动', loadApprovalPage);
}

async function batchRejectEvents() {
  await runAdminBatchApproval('events', 'reject', approvalPending('events'), '活动', loadApprovalPage);
}

// Batch delete events
function updateEventBatchBtn() {
  const checked = document.querySelectorAll('.event-checkbox:checked');
  const btn = document.getElementById('eventsBatchDeleteBtn');
  if (btn) btn.style.display = checked.length > 0 ? 'inline-block' : 'none';
}

function toggleSelectAllEvents() {
  const selectAll = document.getElementById('eventsSelectAll');
  document.querySelectorAll('.event-checkbox').forEach(cb => cb.checked = selectAll.checked);
  updateEventBatchBtn();
}

async function batchDeleteEvents() {
  const checked = document.querySelectorAll('.event-checkbox:checked');
  if (checked.length === 0) { showToast('请先选择要删除的活动', 'error'); return; }
  if (!await showConfirm(`确定删除选中的 ${checked.length} 个活动？此操作不可撤销。`, { danger: true })) return;

  let success = 0;
  for (const cb of checked) {
    const result = await adminAPI('DELETE', `/api/admin/events/${cb.value}`);
    if (result && result.success) success++;
  }
  showToast(`已删除 ${success} 个活动`, 'success');
  loadEvents();
}

// Batch delete updates
function updateUpdateBatchBtn() {
  const checked = document.querySelectorAll('.update-checkbox:checked');
  const btn = document.getElementById('updatesBatchDeleteBtn');
  if (btn) btn.style.display = checked.length > 0 ? 'inline-block' : 'none';
}

function toggleSelectAllUpdates() {
  const selectAll = document.getElementById('updatesSelectAll');
  document.querySelectorAll('.update-checkbox').forEach(cb => cb.checked = selectAll.checked);
  updateUpdateBatchBtn();
}

async function batchDeleteUpdates() {
  const checked = document.querySelectorAll('.update-checkbox:checked');
  if (checked.length === 0) { showToast('请先选择要删除的动态', 'error'); return; }
  if (!await showConfirm(`确定删除选中的 ${checked.length} 个动态？此操作不可撤销。`, { danger: true })) return;

  let success = 0;
  for (const cb of checked) {
    const result = await adminAPI('DELETE', `/api/admin/updates/${cb.value}`);
    if (result && result.success) success++;
  }
  showToast(`已删除 ${success} 个动态`, 'success');
  loadUpdates();
}

async function batchDeleteWorks() {
  const checked = document.querySelectorAll('.work-checkbox:checked');
  if (checked.length === 0) { showToast('请先选择要删除的作品', 'error'); return; }
  if (!await showConfirm(`确定删除选中的 ${checked.length} 个作品？此操作不可撤销。`, { danger: true })) return;

  let success = 0;
  for (const cb of checked) {
    const result = await adminAPI('DELETE', `/api/admin/works/${cb.value}`);
    if (result && result.success) success++;
  }
  showToast(`已删除 ${success} 个作品`, 'success');
  loadWorks();
}

// Manage editable authors for events/projects/updates
async function manageEditableAuthors(type, id) {
  const apiMap = { events: '/api/admin/events', projects: '/api/admin/projects', updates: '/api/admin/updates' };
  const items = await adminAPI('GET', apiMap[type]);
  const item = items?.find(i => i.id === id);
  if (!item) return;

  const circles = await adminAPI('GET', '/api/admin/circles');
  const approvedAuthors = (circles || []).filter(c => c.authorStatus === 'approved' || c.authorStatus === 'active');

  const overlay = document.createElement('div');
  overlay.id = 'editableAuthorsOverlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:1000;display:flex;align-items:center;justify-content:center;padding:1rem;';
  overlay.innerHTML = `<div style="background:var(--card-bg);border-radius:var(--radius);padding:1.5rem;max-width:400px;width:100%;max-height:80vh;overflow-y:auto;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
      <h3 style="margin:0;">管理可编辑作者</h3>
      <button onclick="document.getElementById('editableAuthorsOverlay').remove()" style="background:none;border:none;font-size:1.5rem;cursor:pointer;color:var(--haze);">&times;</button>
    </div>
    <p style="font-size:0.85rem;color:var(--haze);margin-bottom:0.5rem;">选择可以编辑「${escapeHtml(item.title)}」的作者：</p>
    <input type="text" id="editableAuthorSearch" placeholder="搜索作者名称..." style="width:100%;margin-bottom:0.5rem;padding:0.4rem 0.6rem;font-size:0.85rem;border:1px solid var(--border);border-radius:var(--radius);background:var(--bg);color:var(--text);box-sizing:border-box;" oninput="filterEditableAuthorsList(this.value)">
    <div id="editableAuthorsList">
      ${approvedAuthors.map(c => `<label class="editable-author-item" data-name="${escapeHtml(c.name).toLowerCase()}" style="display:flex;align-items:center;gap:0.5rem;padding:0.5rem;cursor:pointer;border-bottom:1px solid var(--border);">
        <input type="checkbox" class="editable-author-cb" value="${c.id}" ${(item.editableBy || []).includes(c.id) ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--accent);">
        ${escapeHtml(c.name)}
      </label>`).join('')}
    </div>
    <button class="btn btn-primary" style="width:100%;margin-top:1rem;" onclick="saveEditableAuthors('${type}','${id}')">保存</button>
  </div>`;
  document.body.appendChild(overlay);
}

async function saveEditableAuthors(type, id) {
  const checked = [...document.querySelectorAll('.editable-author-cb:checked')].map(cb => cb.value);
  const apiMap = { events: '/api/admin/events', projects: '/api/admin/projects', updates: '/api/admin/updates' };
  const items = await adminAPI('GET', apiMap[type]);
  const item = items?.find(i => i.id === id);
  if (!item) return;

  item.editableBy = checked;
  await adminAPI('PUT', `${apiMap[type]}/${id}`, item);
  showToast('已保存', 'success');
  document.getElementById('editableAuthorsOverlay')?.remove();
  if (type === 'events') loadEvents();
  else if (type === 'projects') loadProjects();
  else if (type === 'updates') loadUpdates();
}

function filterEditableAuthorsList(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.editable-author-item').forEach(item => {
    const name = item.dataset.name || '';
    item.style.display = name.includes(q) ? 'flex' : 'none';
  });
}

async function rejectEvent(id) {
  const reason = await showReasonDialog();
  const result = await adminAPI('POST', `/api/admin/events/${id}/reject`, { reason });
  if (result && result.success) { showToast('已拒绝', 'success'); loadEvents(); }
}

async function inlineUpdateEvent(eventId, field, value) {
  await adminAPI('PUT', `/api/admin/events/${eventId}`, { [field]: value, preserveApproval: true });
  showToast('已保存', 'success');
}

function makeEventEditable(cell, eventId, field, currentValue) {
  if (cell.querySelector('input')) return;
  const original = cell.innerHTML;
  const inputType = field === 'date' ? 'date' : 'text';
  cell.innerHTML = `<input type="${inputType}" class="form-input" value="${escapeHtml(currentValue)}" style="padding:0.3rem 0.5rem;font-size:0.85rem;width:100%;">`;
  const input = cell.querySelector('input');
  input.focus();
  input.select();
  const save = async () => {
    const newValue = input.value;
    if (newValue !== currentValue) {
      await inlineUpdateEvent(eventId, field, newValue);
    }
    loadEvents();
  };
  input.addEventListener('blur', save);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); if (e.key === 'Escape') { cell.innerHTML = original; } });
}

function filterEvents() {
  const search = document.getElementById('eventsSearch').value.toLowerCase();
  if (!search) { renderEventsTable(adminEventsData); return; }
  const filtered = adminEventsData.filter(e =>
    e.title.toLowerCase().includes(search) ||
    (e.location || '').toLowerCase().includes(search) ||
    (e.description || '').toLowerCase().includes(search)
  );
  renderEventsTable(filtered);
}

function toggleOnlyBoothsUI() {
  const t = document.getElementById('eType')?.value;
  const wrap = document.getElementById('eOnlyBoothsWrap');
  if (wrap) wrap.style.display = t === 'only' ? 'block' : 'none';
}

// ===== Admin: unified project + series order =====
let unifiedOrderEntries = [];

async function openUnifiedProjectOrder() {
  const panel = document.getElementById('unifiedOrderPanel');
  if (!panel) return;
  panel.style.display = 'block';
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  try {
    const [projects, series] = await Promise.all([
      adminAPI('GET', '/api/admin/projects'),
      adminAPI('GET', '/api/admin/series')
    ]);
    unifiedOrderEntries = [
      ...(Array.isArray(projects) ? projects : []).map(p => ({ type: 'project', id: p.id, title: p.title, pinned: !!p.pinned, order: Number.isFinite(Number(p.order)) ? Number(p.order) : 9999 })),
      ...(Array.isArray(series) ? series : []).map(s => ({ type: 'series', id: s.id, title: s.name, pinned: false, order: Number.isFinite(Number(s.order)) ? Number(s.order) : 9999 }))
    ].sort((a, b) => (b.pinned - a.pinned) || (a.order - b.order) || String(a.title || '').localeCompare(String(b.title || ''), 'zh'));
    renderUnifiedProjectOrder();
  } catch (e) {
    document.getElementById('unifiedOrderList').innerHTML = '<p style="color:var(--accent);">排序加载失败</p>';
  }
}

function closeUnifiedProjectOrder() {
  const panel = document.getElementById('unifiedOrderPanel');
  if (panel) panel.style.display = 'none';
}

function renderUnifiedProjectOrder() {
  const list = document.getElementById('unifiedOrderList');
  if (!list) return;
  list.innerHTML = unifiedOrderEntries.map((item, i) => {
    const prev = unifiedOrderEntries[i - 1];
    const next = unifiedOrderEntries[i + 1];
    const canUp = i > 0 && !(item.pinned === false && prev.pinned === true);
    const canDown = i < unifiedOrderEntries.length - 1 && !(item.pinned === true && next.pinned === false);
    return `<div class="unified-order-row">
      <span class="unified-order-index">${i + 1}</span>
      <span class="status-badge ${item.type === 'series' ? 'is-info' : 'is-warning'}">${item.type === 'series' ? '系列周边' : '企划'}</span>
      <b>${escapeHtml(item.title || '未命名')}${item.pinned ? ' <span class="status-badge is-danger">置顶</span>' : ''}</b>
      <div class="table-actions">
        <button class="btn-sm" onclick="moveUnifiedProjectOrder(${i}, -1)" ${canUp ? '' : 'disabled style="opacity:.3"'}>↑</button>
        <button class="btn-sm" onclick="moveUnifiedProjectOrder(${i}, 1)" ${canDown ? '' : 'disabled style="opacity:.3"'}>↓</button>
      </div>
    </div>`;
  }).join('') || '<p style="color:var(--haze);">暂无企划或系列</p>';
}

async function moveUnifiedProjectOrder(index, direction) {
  const target = index + direction;
  if (target < 0 || target >= unifiedOrderEntries.length) return;
  const current = unifiedOrderEntries[index];
  const other = unifiedOrderEntries[target];
  if ((!current.pinned && other.pinned) || (current.pinned && !other.pinned)) return;
  [unifiedOrderEntries[index], unifiedOrderEntries[target]] = [other, current];
  const items = unifiedOrderEntries.map((item, i) => ({ type: item.type, id: item.id, order: i + 1 }));
  try {
    const result = await adminAPI('POST', '/api/admin/reorder-projects-series', { items });
    if (result?.success) {
      unifiedOrderEntries.forEach((item, i) => { item.order = i + 1; });
      renderUnifiedProjectOrder();
      loadProjects();
      loadAdminSeries();
      showToast('顺序已保存', 'success');
    }
  } catch (e) {
    showToast('排序保存失败', 'error');
    openUnifiedProjectOrder();
  }
}

// ===== Admin: work series =====
let adminSeriesData = [];
let adminSeriesWorks = [];
let adminSeriesCircles = [];

async function loadAdminSeries() {
  const tbody = document.getElementById('adminSeriesTableBody');
  if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--haze);padding:2rem;">加载中…</td></tr>';
  try {
    const [series, works, circles] = await Promise.all([
      adminAPI('GET', '/api/admin/series'),
      adminAPI('GET', '/api/admin/works'),
      adminAPI('GET', '/api/admin/circles')
    ]);
    adminSeriesData = Array.isArray(series) ? series : [];
    adminSeriesWorks = Array.isArray(works) ? works : [];
    adminSeriesCircles = Array.isArray(circles) ? circles : [];
    renderAdminSeries();
  } catch (e) {
    if (tbody) tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--accent);padding:2rem;">加载失败</td></tr>';
  }
}

function renderAdminSeries() {
  const tbody = document.getElementById('adminSeriesTableBody');
  if (!tbody) return;
  if (!adminSeriesData.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--haze);padding:2rem;">暂无作品系列</td></tr>';
    return;
  }
  tbody.innerHTML = adminSeriesData.map(s => {
    const owner = adminSeriesCircles.find(c => c.id === s.circleId);
    const status = (typeof PROJECT_STATUS_LABELS !== 'undefined' && PROJECT_STATUS_LABELS[s.status]) || s.status || '进行中';
    return `<tr>
      <td><div style="display:flex;align-items:center;gap:.5rem;">${s.cover ? `<img src="${safeImgUrl(s.cover)}" style="width:42px;height:32px;object-fit:cover;border-radius:4px;">` : ''}<b>${escapeHtml(s.name || '未命名')}</b></div></td>
      <td>${escapeHtml(owner?.name || '未知作者')}</td>
      <td>${escapeHtml(status)}</td>
      <td>${s.workCount || 0}</td>
      <td>${s.visible === false ? '<span class="status-badge is-warning">隐藏</span>' : '<span class="status-badge is-success">显示</span>'}</td>
      <td><div class="table-actions"><button class="btn-sm btn-edit" onclick="openAdminSeriesModal('${s.id}')">编辑</button><button class="btn-sm btn-delete" onclick="deleteAdminSeries('${s.id}')">删除</button></div></td>
    </tr>`;
  }).join('');
}

function openAdminSeriesModal(id) {
  const s = adminSeriesData.find(x => x.id === id);
  if (!s) return;
  const selected = new Set((s.workIds || []).map(String));
  const statusLabels = Object.keys(PROJECT_STATUS_LABELS || {}).length ? PROJECT_STATUS_LABELS : { zhaomuzhong: '招募中', yiwancheng: '已完成' };
  const defaultStatus = Object.keys(statusLabels)[0] || 'zhaomuzhong';
  document.getElementById('modalTitle').textContent = '编辑作品系列';
  document.getElementById('modalBody').innerHTML = `
    <div class="form-group"><label>系列名称</label><input class="form-input" id="adminSeriesName" value="${escAttr(s.name || '')}"></div>
    <div class="form-row">
      <div class="form-group"><label>封面图片地址</label><input class="form-input" id="adminSeriesCover" value="${escAttr(s.cover || '')}" placeholder="/uploads/..."></div>
      <div class="form-group"><label>系列状态</label><select class="form-input" id="adminSeriesStatus">${Object.entries(statusLabels).map(([k, v]) => `<option value="${k}" ${(s.status || defaultStatus) === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label>分类</label><select class="form-input" id="adminSeriesCategory"><option value="">未分类</option>${Object.entries(PROJECT_CATEGORIES || {}).map(([k, v]) => `<option value="${k}" ${s.category === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="form-group"><label>开始日期</label><input type="date" class="form-input" id="adminSeriesStart" value="${escAttr(s.startDate || '')}"></div>
      <div class="form-group"><label>结束日期</label><input type="date" class="form-input" id="adminSeriesEnd" value="${escAttr(s.endDate || '')}"></div>
    </div>
    <div class="tag-chip-hint" style="margin:-2px 0 10px;">系列标签由包含作品的标签自动汇总，无需手动填写。</div>
    <div class="form-group"><label>系列简介</label><textarea class="form-input" id="adminSeriesDesc" style="min-height:90px;">${escText(s.description || '')}</textarea></div>
    <div class="form-group"><label>参与方式 / 联系方式</label><textarea class="form-input" id="adminSeriesContact" style="min-height:70px;">${escText(s.contactInfo || '')}</textarea></div>
    <label class="feature-switch"><input type="checkbox" id="adminSeriesVisible" ${s.visible === false ? '' : 'checked'}><span><b>在作者主页显示</b><small>关闭后作者主页和企划系列周边不显示</small></span></label>
    <div class="form-group">
      <label>包含作品</label>
      <input type="search" class="form-input" id="adminSeriesWorkSearch" placeholder="搜索作品..." oninput="filterAdminSeriesWorks()" style="margin-bottom:.4rem;font-size:.8rem;">
      <div class="author-series-works" style="max-height:220px;">
        ${adminSeriesWorks.map(w => `<label data-admin-series-title="${escAttr(String(w.title || '').toLowerCase())}"><input type="checkbox" class="admin-series-work" value="${w.id}" ${selected.has(String(w.id)) ? 'checked' : ''}> <span>${escapeHtml(w.title || '未命名')}</span>${(!w.approvalStatus || w.approvalStatus === 'approved') ? '' : '<small>待审核</small>'}</label>`).join('')}
      </div>
    </div>`;
  document.getElementById('modalSave').textContent = '保存系列';
  document.getElementById('modalSave').onclick = async () => {
    const name = document.getElementById('adminSeriesName').value.trim();
    if (!name) { showToast('请填写系列名称', 'error'); return; }
    const workIds = [...document.querySelectorAll('.admin-series-work:checked')].map(el => el.value);
    const result = await adminAPI('PUT', `/api/admin/series/${id}`, {
      name,
      cover: document.getElementById('adminSeriesCover').value,
      status: document.getElementById('adminSeriesStatus').value,
      category: document.getElementById('adminSeriesCategory').value,
      startDate: document.getElementById('adminSeriesStart').value,
      endDate: document.getElementById('adminSeriesEnd').value,
      description: document.getElementById('adminSeriesDesc').value,
      contactInfo: document.getElementById('adminSeriesContact').value,
      visible: document.getElementById('adminSeriesVisible').checked,
      workIds
    });
    if (result) {
      closeModal(true);
      showToast('系列已保存', 'success');
      loadAdminSeries();
    }
  };
  openModal();
}

function filterAdminSeriesWorks() {
  const q = (document.getElementById('adminSeriesWorkSearch')?.value || '').trim().toLowerCase();
  document.querySelectorAll('#modalBody [data-admin-series-title]').forEach(label => {
    label.style.display = !q || label.dataset.adminSeriesTitle.includes(q) ? '' : 'none';
  });
}

async function deleteAdminSeries(id) {
  if (!await showConfirm('删除这个作品系列？作品本身不会被删除。', { danger: true })) return;
  const result = await adminAPI('DELETE', `/api/admin/series/${encodeURIComponent(id)}`);
  if (result?.success) { showToast('已删除', 'success'); loadAdminSeries(); }
}

// ===== Homepage carousel manager =====
let carouselAdminEvents = [];
let carouselAdminProjects = [];

async function loadCarouselAdmin() {
  const list = document.getElementById('carouselAdminList');
  if (!list) return;
  list.innerHTML = '<div class="carousel-admin-empty">加载中…</div>';
  try {
    const [events, projects] = await Promise.all([
      adminAPI('GET', '/api/admin/events'),
      adminAPI('GET', '/api/admin/projects')
    ]);
    carouselAdminEvents = Array.isArray(events) ? events : [];
    carouselAdminProjects = Array.isArray(projects) ? projects : [];
    renderCarouselAdmin();
  } catch (e) {
    list.innerHTML = '<div class="carousel-admin-empty">加载失败，请刷新重试</div>';
  }
}

function carouselItemMode(item) {
  return item.carouselMode === 'show' || item.carouselMode === 'hide' ? item.carouselMode : 'auto';
}

function carouselSortValue(item) {
  const n = item.carouselOrder === null || item.carouselOrder === undefined || item.carouselOrder === '' ? NaN : Number(item.carouselOrder);
  return Number.isFinite(n) ? n : Infinity;
}

function renderCarouselAdmin() {
  const list = document.getElementById('carouselAdminList');
  const countEl = document.getElementById('carouselAdminCount');
  if (!list) return;
  const q = (document.getElementById('carouselAdminSearch')?.value || '').trim().toLowerCase();
  const filter = document.getElementById('carouselAdminFilter')?.value || 'all';

  const rowHtml = (kind, item) => {
    const mode = carouselItemMode(item);
    const title = kind === 'event' ? '活动' : '企划';
    const date = item.date || item.startDate || '';
    const cover = item.coverImage || (item.images && item.images[0]) || '';
    const meta = [title, date, item.status || ''].filter(Boolean).join(' · ');
    const hidden = mode === 'hide';
    return `
      <div class="carousel-admin-row${hidden ? ' carousel-admin-hidden' : ''}">
        <div class="carousel-admin-thumb">${cover ? `<img src="${safeImgUrl(cover)}" alt="">` : escapeHtml(title)}</div>
        <div class="carousel-admin-main"><b>${escapeHtml(item.title || '未命名')}</b><small>${escapeHtml(meta)}</small></div>
        <select class="form-input" onchange="updateCarouselSetting('${kind}','${encodeURIComponent(item.id)}','carouselMode',this.value)">
          <option value="auto" ${mode === 'auto' ? 'selected' : ''}>自动</option>
          <option value="show" ${mode === 'show' ? 'selected' : ''}>强制显示</option>
          <option value="hide" ${mode === 'hide' ? 'selected' : ''}>关闭</option>
        </select>
        <input class="form-input carousel-admin-order" type="number" value="${item.carouselOrder ?? ''}" placeholder="顺序" title="轮播顺序，数字越小越靠前" onchange="updateCarouselSetting('${kind}','${encodeURIComponent(item.id)}','carouselOrder',this.value === '' ? null : Number(this.value))">
        <button type="button" class="btn-sm btn-edit carousel-admin-edit" onclick="openCarouselItemEditor('${kind}','${encodeURIComponent(item.id)}')">编辑</button>
      </div>`;
  };

  const blocks = [
    { kind: 'event', label: '活动', items: carouselAdminEvents },
    { kind: 'project', label: '企划', items: carouselAdminProjects }
  ].map(block => {
    const items = block.items
      .filter(item => {
        const mode = carouselItemMode(item);
        if (filter === 'visible' && mode === 'hide') return false;
        if (filter === 'hidden' && mode !== 'hide') return false;
        if (!q) return true;
        return String(item.title || '').toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const av = carouselSortValue(a);
        const bv = carouselSortValue(b);
        if (av !== bv) return av - bv;
        return String(a.title || '').localeCompare(String(b.title || ''), 'zh');
      });
    return { ...block, items };
  });

  const total = blocks.reduce((s, b) => s + b.items.length, 0);
  const hidden = [...carouselAdminEvents, ...carouselAdminProjects].filter(i => carouselItemMode(i) === 'hide').length;
  if (countEl) countEl.textContent = `显示 ${total} 项 · 已关闭 ${hidden} 项`;
  list.innerHTML = blocks.map(block => block.items.length ? `
    <div class="carousel-admin-group-title">${block.label} · ${block.items.length}</div>
    ${block.items.map(item => rowHtml(block.kind, item)).join('')}
  ` : '').join('') || '<div class="carousel-admin-empty">没有匹配的内容</div>';
}

function openCarouselItemEditor(kind, encodedId) {
  const id = decodeURIComponent(encodedId);
  const item = kind === 'event'
    ? carouselAdminEvents.find(e => e.id === id)
    : carouselAdminProjects.find(p => p.id === id);
  if (!item) return;
  if (kind === 'event') openEventModal(item);
  else openProjectModal(item);
}

async function updateCarouselSetting(kind, encodedId, field, value) {
  const id = decodeURIComponent(encodedId);
  const endpoint = kind === 'event' ? `/api/admin/events/${encodeURIComponent(id)}` : `/api/admin/projects/${encodeURIComponent(id)}`;
  try {
    const result = await adminAPI('PUT', endpoint, { [field]: value });
    if (!result) return;
    const list = kind === 'event' ? carouselAdminEvents : carouselAdminProjects;
    const item = list.find(x => x.id === id);
    if (item) item[field] = value;
    showToast('轮播设置已保存', 'success');
    renderCarouselAdmin();
  } catch (e) {
    showToast('保存失败，请重试', 'error');
  }
}

function openEventModal(event = null) {
  const isEdit = !!event;
  document.getElementById('modalTitle').textContent = isEdit ? '编辑活动' : '新增活动';
  document.getElementById('modalBody').innerHTML = `
    <div class="form-group">
      <label>活动名称 <span style="color:var(--accent)">*</span></label>
      <input class="form-input" id="eTitle" value="${escAttr(event?.title || '')}" required>
    </div>
    <div class="form-group">
      <label>状态</label>
      <select class="form-input" id="eStatus">
        ${(EVENT_STATUS_ORDERED.length > 0 ? EVENT_STATUS_ORDERED : [{id:'jijiangkaiqi',name:'即将开启'},{id:'jinxingzhong',name:'进行中'},{id:'yijiesu',name:'已结束'}]).map(s =>
          `<option value="${escAttr(s.id)}" ${event?.status === s.id ? 'selected' : ''}>${escText(s.name)}</option>`
        ).join('')}
      </select>
    </div>
    <div class="form-group">
      <label>活动类型</label>
      <select class="form-input" id="eType" onchange="toggleOnlyBoothsUI()">
        <option value="normal" ${(event?.type || 'normal') === 'normal' ? 'selected' : ''}>普通活动</option>
        <option value="only" ${event?.type === 'only' ? 'selected' : ''}>ONLY 专场</option>
      </select>
    </div>
    <div class="form-group" id="eOnlyBoothsWrap" style="display:${event?.type === 'only' ? 'block' : 'none'};">
      <label>ONLY 摊位</label>
      <p style="font-size:0.8rem;color:var(--haze);margin:0 0 0.4rem;">
        摊位与满额赠品请在左侧「<b>摊位管理</b>」中配置。
        ${event?.type === 'only' && event?.id ? `<a href="#" onclick="closeModal();navigateTo('booths');document.getElementById('boothEventSelect').value='${event.id}';loadBoothsPage();return false;">去摊位管理 →</a>` : ''}
      </p>
      <div id="eBoothListPreview" style="font-size:0.8rem;color:var(--muted);"></div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>开始日期</label>
        <input type="date" class="form-input" id="eDate" value="${escAttr(event?.date || '')}">
      </div>
      <div class="form-group">
        <label>结束日期</label>
        <input type="date" class="form-input" id="eEndDate" value="${escAttr(event?.endDate || '')}">
      </div>
    </div>
    <div class="form-group">
      <label>地点</label>
      <input class="form-input" id="eLocation" value="${escAttr(event?.location || '')}">
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>首页轮播</label>
        <select class="form-input" id="eCarouselMode">
          <option value="auto" ${!event?.carouselMode || event.carouselMode === 'auto' ? 'selected' : ''}>自动（按时间/状态）</option>
          <option value="show" ${event?.carouselMode === 'show' ? 'selected' : ''}>强制加入轮播</option>
          <option value="hide" ${event?.carouselMode === 'hide' ? 'selected' : ''}>关闭轮播显示</option>
        </select>
      </div>
      <div class="form-group">
        <label>轮播顺序</label>
        <input type="number" class="form-input" id="eCarouselOrder" value="${event?.carouselOrder ?? ''}" placeholder="数字越小越靠前">
      </div>
    </div>
    <p style="font-size:0.75rem;color:var(--haze);margin:-0.4rem 0 0.8rem;">
      自动：继续按活动时间自动显示；强制加入：即使不在自动范围也显示；关闭：以后台设置为准，自动规则仍保留。
    </p>
    <div class="form-group">
      <label>展位</label>
      <input class="form-input" id="eBooth" value="${escAttr(event?.booth || '')}">
    </div>
    <div class="form-group">
      <label>描述</label>
      <textarea class="form-input" id="eDesc">${escText(event?.description || '')}</textarea>
    </div>
    <div class="form-group">
      <label>联系方式类型</label>
      <select class="form-input" id="eContactType">
        ${adminContactOptions(event?.socialLinks)}
      </select>
    </div>
    <div class="form-group">
      <label>联系方式</label>
      <input class="form-input" id="eContactValue" value="${escAttr(adminContactValue(event?.socialLinks))}" placeholder="账号、群号或链接">
    </div>
    <div class="form-group">
      <label>显示名称（前台显示的中文）</label>
      <input class="form-input" id="eContactLabel" value="${escAttr(event?.socialLinks?.contactLabel || '')}" placeholder="如：QQ联系、加入QQ群">
    </div>
    <div class="form-group">
      <label>网站链接</label>
      <input class="form-input" id="eWebsite" value="${escAttr(event?.socialLinks?.website || '')}" placeholder="https://...">
    </div>
    <div class="form-group">
      <label>网站显示名称</label>
      <input class="form-input" id="eWebsiteLabel" value="${escAttr(event?.socialLinks?.websiteLabel || '')}" placeholder="如：访问官网、活动主页">
    </div>
    <div class="form-group">
      <label>首图（时间轴和多格视图的封面图，仅限1张）</label>
      <div id="eCoverPreview" style="margin-bottom:0.5rem;">
        ${event?.coverImage ? `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(event.coverImage)}" style="width:120px;height:80px;object-fit:cover;border-radius:6px;">${removeImageButton()}</div>` : ''}
      </div>
      <input type="file" id="eCoverInput" accept="image/*" style="font-size:0.85rem;">
      <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
        <button type="button" class="btn-sm btn-edit" onclick="uploadEventCover()">上传首图</button>
        <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageFromLibrary('event-cover')">从图片库选择</button>
      </div>
    </div>
    <div class="form-group">
      <label>详情图片（活动详情页展示，可多张）</label>
      <div id="eImagesPreview" style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.5rem;">
        ${(event?.images || []).map((img, i) => `
          <div style="position:relative;">
            <img src="${safeImgUrl(img)}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;">
            ${removeImageButton()}
          </div>
        `).join('')}
      </div>
      <input type="file" id="eImageInput" accept="image/*" multiple style="font-size:0.85rem;">
      <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
        <button type="button" class="btn-sm btn-edit" onclick="uploadEventImages()">上传图片</button>
        <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageFromLibrary('event-images')">从图片库选择</button>
      </div>
    </div>
  `;

  document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
    const data = {
      title: document.getElementById('eTitle').value,
      status: document.getElementById('eStatus').value,
      date: document.getElementById('eDate').value,
      endDate: document.getElementById('eEndDate').value,
      location: document.getElementById('eLocation').value,
      booth: document.getElementById('eBooth').value,
      carouselMode: document.getElementById('eCarouselMode').value,
      carouselOrder: document.getElementById('eCarouselOrder').value === '' ? null : Number(document.getElementById('eCarouselOrder').value),
      description: document.getElementById('eDesc').value,
      coverImage: document.querySelector('#eCoverPreview img')?.src || '',
      images: [...document.querySelectorAll('#eImagesPreview img')].map(img => img.src),
      socialLinks: adminCollectSocialLinks('e', event?.socialLinks),
      relatedWorks: event?.relatedWorks || [],
      relatedCircles: event?.relatedCircles || [],
      relatedProjects: event?.relatedProjects || [],
      type: document.getElementById('eType').value || 'normal',
      booths: event?.booths || []
    };

    if (!data.title) { showToast('请填写活动名称', 'error'); return; }

    if (isEdit) {
      const result = await adminAPI('PUT', `/api/admin/events/${event.id}`, data);
      if (!result || result.error) {
        showToast(result?.error || '保存失败', 'error');
        return;
      }
      showToast('已保存', 'success');
    } else {
      const result = await adminAPI('POST', '/api/admin/events', data);
      if (!result || result.error) {
        showToast(result?.error || '创建失败', 'error');
        return;
      }
      showToast('活动已创建', 'success');
    }
    closeModal();
    loadEvents();
  });

  openModal();
  // show booth preview for only events
  if (event?.type === 'only') {
    const prev = document.getElementById('eBoothListPreview');
    if (prev) {
      const booths = event.booths || [];
      prev.innerHTML = booths.length
        ? booths.map(b => `${escapeHtml(b.code || b.name || '')}${b.title ? ' · ' + escapeHtml(b.title) : ''}（${(b.circleIds||[]).length} 摊主）`).join('<br>')
        : '尚未配置摊位';
    }
  }
}

async function editEvent(id) {
  const events = await adminAPI('GET', '/api/admin/events');
  const event = events.find(e => e.id === id);
  if (event) {
    openEventModal(event);
  }
}

async function deleteEvent(id) {
  if (!await showConfirm('确定要删除这个活动吗？', { danger: true })) return;
  await adminAPI('DELETE', `/api/admin/events/${id}`);
  loadEvents();
}

async function manageEventWorks(eventId) {
  const [events, allWorks, allCircles, allProjects] = await Promise.all([
    adminAPI('GET', '/api/admin/events'),
    adminAPI('GET', '/api/admin/works'),
    adminAPI('GET', '/api/admin/circles'),
    adminAPI('GET', '/api/admin/projects')
  ]);
  const event = events.find(e => e.id === eventId);
  if (!event) return;

  const relatedWorkIds = event.relatedWorks || [];
  const relatedWorks = allWorks.filter(w => relatedWorkIds.includes(w.id));
  const otherWorks = allWorks.filter(w => !relatedWorkIds.includes(w.id));

  const relatedCircleIds = event.relatedCircles || [];
  const relatedCircles = allCircles.filter(c => relatedCircleIds.includes(c.id));
  const otherCircles = allCircles.filter(c => !relatedCircleIds.includes(c.id));

  const relatedProjectIds = event.relatedProjects || [];
  const relatedProjects = allProjects.filter(p => relatedProjectIds.includes(p.id));
  const otherProjects = allProjects.filter(p => !relatedProjectIds.includes(p.id));

  document.getElementById('modalTitle').textContent = `管理关联 — ${event.title}`;
  document.getElementById('modalBody').innerHTML = `
    <!-- 关联作品 -->
    <div style="margin-bottom:1.5rem;">
      <h4 style="font-size:0.95rem;margin-bottom:0.8rem;color:var(--accent);">已关联作品 (${relatedWorks.length})</h4>
      ${relatedWorks.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.8rem;">
          ${relatedWorks.map(w => {
            const circleName = (w.circles || []).map(cid => allCircles.find(c => c.id === cid)?.name || cid).join(', ') || '-';
            return `<span style="display:inline-flex;align-items:center;gap:0.4rem;padding:0.3rem 0.7rem;background:rgba(233,69,96,0.06);border-radius:100px;font-size:0.8rem;">
              ${circleName}
              <button onclick="removeEventWork('${eventId}', '${w.id}')" style="background:none;border:none;color:var(--accent);cursor:pointer;font-size:0.9rem;padding:0 0.2rem;" title="移除">&times;</button>
            </span>`;
          }).join('')}
        </div>
      ` : '<p style="color:var(--haze);font-size:0.85rem;margin-bottom:0.8rem;">暂无关联作品</p>'}
      ${otherWorks.length > 0 ? `
        <div>
          <p style="font-size:0.8rem;color:var(--haze);margin-bottom:0.4rem;">勾选添加：</p>
          <input type="text" class="form-input" placeholder="搜索作品名称..." style="margin-bottom:0.5rem;padding:0.4rem 0.6rem;font-size:0.8rem;" oninput="filterEventWorksList(this.value)">
          <div id="eventWorksList" style="max-height:180px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);">
            ${otherWorks.map(w => {
              const circleName = (w.circles || []).map(cid => allCircles.find(c => c.id === cid)?.name || cid).join(', ') || '';
              return `<label class="event-work-item" data-title="${escAttr((w.title || '').toLowerCase())}" data-circle="${escAttr((circleName || '').toLowerCase())}" style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0.6rem;border-bottom:1px solid var(--border);cursor:pointer;font-size:0.8rem;"
                     onmouseover="this.style.background='rgba(233,69,96,0.03)'" onmouseout="this.style.background='transparent'">
                <input type="checkbox" class="event-work-checkbox" value="${w.id}" style="width:14px;height:14px;accent-color:var(--accent);">
                <span style="flex:1;">${escText(w.title)}</span>
                <span style="color:var(--haze);">${circleName}</span>
              </label>`;
            }).join('')}
          </div>
        </div>
      ` : ''}
    </div>

    <!-- 关联作者 -->
    <div style="margin-bottom:1.5rem;">
      <h4 style="font-size:0.95rem;margin-bottom:0.8rem;color:var(--accent-alt);">已关联作者 (${relatedCircles.length})</h4>
      ${relatedCircles.length > 0 ? `
        <table class="admin-table" style="margin-bottom:0;">
          <thead><tr><th>作者名称</th><th>操作</th></tr></thead>
          <tbody>
            ${relatedCircles.map(c => `
              <tr>
                <td>${escText(c.name)}</td>
                <td><button class="btn-sm btn-delete" onclick="removeEventCircle('${eventId}', '${c.id}')">移除</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<p style="color:var(--haze);font-size:0.85rem;">暂无关联作者</p>'}
      ${otherCircles.length > 0 ? `
        <div style="margin-top:0.8rem;">
          <p style="font-size:0.8rem;color:var(--haze);margin-bottom:0.4rem;">勾选添加：</p>
          <input type="text" class="form-input" placeholder="搜索作者名称..." style="margin-bottom:0.5rem;padding:0.4rem 0.6rem;font-size:0.8rem;" oninput="filterEventCirclesList(this.value)">
          <div id="eventCirclesList" style="max-height:180px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);">
            ${otherCircles.map(c => `
              <label class="event-circle-item" data-name="${(c.name || '').toLowerCase()}" style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0.6rem;border-bottom:1px solid var(--border);cursor:pointer;font-size:0.8rem;"
                     onmouseover="this.style.background='rgba(233,69,96,0.03)'" onmouseout="this.style.background='transparent'">
                <input type="checkbox" class="event-circle-checkbox" value="${c.id}" style="width:14px;height:14px;accent-color:var(--accent);">
                <span style="flex:1;">${escText(c.name)}</span>
              </label>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>

    <!-- 关联企划 -->
    <div style="margin-bottom:1rem;">
      <h4 style="font-size:0.95rem;margin-bottom:0.8rem;color:#f39c12;">已关联企划 (${relatedProjects.length})</h4>
      ${relatedProjects.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.8rem;">
          ${relatedProjects.map(p => `
            <span style="display:inline-flex;align-items:center;gap:0.4rem;padding:0.3rem 0.7rem;background:rgba(243,156,18,0.06);border-radius:100px;font-size:0.8rem;">
              ${escText(p.title)}
              <button onclick="removeEventProject('${eventId}', '${p.id}')" style="background:none;border:none;color:var(--accent);cursor:pointer;font-size:0.9rem;padding:0 0.2rem;" title="移除">&times;</button>
            </span>
          `).join('')}
        </div>
      ` : '<p style="color:var(--haze);font-size:0.85rem;margin-bottom:0.8rem;">暂无关联企划</p>'}
      ${otherProjects.length > 0 ? `
        <div>
          <p style="font-size:0.8rem;color:var(--haze);margin-bottom:0.4rem;">勾选添加：</p>
          <input type="text" class="form-input" placeholder="搜索企划名称..." style="margin-bottom:0.5rem;padding:0.4rem 0.6rem;font-size:0.8rem;" oninput="filterEventProjectsList(this.value)">
          <div id="eventProjectsList" style="max-height:180px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);">
            ${otherProjects.map(p => `
              <label class="event-project-item" data-title="${(p.title || '').toLowerCase()}" style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0.6rem;border-bottom:1px solid var(--border);cursor:pointer;font-size:0.8rem;"
                     onmouseover="this.style.background='rgba(233,69,96,0.03)'" onmouseout="this.style.background='transparent'">
                <input type="checkbox" class="event-project-checkbox" value="${p.id}" style="width:14px;height:14px;accent-color:var(--accent);">
                <span style="flex:1;">${escText(p.title)}</span>
                <span style="color:var(--haze);">${PROJECT_STATUS_LABELS[p.status] || p.status || ''}</span>
              </label>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;

  document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
    const checkedWorkIds = [...document.querySelectorAll('.event-work-checkbox:checked')].map(cb => cb.value);
    const checkedCircleIds = [...document.querySelectorAll('.event-circle-checkbox:checked')].map(cb => cb.value);
    const checkedProjectIds = [...document.querySelectorAll('.event-project-checkbox:checked')].map(cb => cb.value);
    const updatedRelatedWorks = [...new Set([...relatedWorkIds, ...checkedWorkIds])];
    const updatedRelatedCircles = [...new Set([...relatedCircleIds, ...checkedCircleIds])];
    const updatedRelatedProjects = [...new Set([...relatedProjectIds, ...checkedProjectIds])];
    await adminAPI('PUT', `/api/admin/events/${eventId}`, { ...event, relatedWorks: updatedRelatedWorks, relatedCircles: updatedRelatedCircles, relatedProjects: updatedRelatedProjects });
    closeModal();
    loadEvents();
  });

  openModal();
}

async function removeEventWork(eventId, workId) {
  try {
    const events = await adminAPI('GET', '/api/admin/events');
    const event = events.find(e => e.id === eventId);
    if (!event) { showToast('活动未找到', 'error'); return; }
    const updatedRelatedWorks = (event.relatedWorks || []).filter(id => id !== workId);
    const result = await adminAPI('PUT', `/api/admin/events/${eventId}`, { ...event, relatedWorks: updatedRelatedWorks });
    if (result && !result.error) {
      manageEventWorks(eventId);
    } else {
      showToast('移除失败: ' + (result.error || '未知错误'), 'error');
    }
  } catch (e) {
    showToast('移除失败: ' + e.message, 'error');
  }
}

function filterEventWorksList(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.event-work-item').forEach(item => {
    const title = item.dataset.title || '';
    const circle = item.dataset.circle || '';
    item.style.display = (title.includes(q) || circle.includes(q)) ? 'flex' : 'none';
  });
}

function filterEventCirclesList(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.event-circle-item').forEach(item => {
    const name = item.dataset.name || '';
    item.style.display = name.includes(q) ? 'flex' : 'none';
  });
}

function filterEventProjectsList(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.event-project-item').forEach(item => {
    const title = item.dataset.title || '';
    item.style.display = title.includes(q) ? 'flex' : 'none';
  });
}

async function removeEventProject(eventId, projectId) {
  try {
    const events = await adminAPI('GET', '/api/admin/events');
    const event = events.find(e => e.id === eventId);
    if (!event) { showToast('活动未找到', 'error'); return; }
    const updatedRelatedProjects = (event.relatedProjects || []).filter(id => id !== projectId);
    const result = await adminAPI('PUT', `/api/admin/events/${eventId}`, { ...event, relatedProjects: updatedRelatedProjects });
    if (result && !result.error) {
      manageEventWorks(eventId);
    } else {
      showToast('移除失败: ' + (result.error || '未知错误'), 'error');
    }
  } catch (e) {
    showToast('移除失败: ' + e.message, 'error');
  }
}

function filterCircleEventsList(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.circle-event-item').forEach(item => {
    const title = item.dataset.title || '';
    item.style.display = title.includes(q) ? 'flex' : 'none';
  });
}

function filterCircleProjectsList(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.circle-project-item').forEach(item => {
    const title = item.dataset.title || '';
    item.style.display = title.includes(q) ? 'flex' : 'none';
  });
}

async function removeCircleProject(circleId, projectId) {
  try {
    const projects = await adminAPI('GET', '/api/admin/projects');
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    const updatedCircles = (project.circles || []).filter(id => id !== circleId);
    const result = await adminAPI('PUT', `/api/admin/projects/${projectId}`, { ...project, circles: updatedCircles });
    if (result && !result.error) {
      manageCircleWorks(circleId);
    }
  } catch (e) {
    showToast('移除失败: ' + e.message, 'error');
  }
}

async function manageWorkRelations(workId, returnToCircleId) {
  // Always fetch fresh data to avoid stale state
  const [works, allEvents, allProjects] = await Promise.all([
    adminAPI('GET', '/api/admin/works'),
    adminAPI('GET', '/api/admin/events'),
    adminAPI('GET', '/api/admin/projects')
  ]);
  const work = works.find(w => w.id === workId);
  if (!work) { showToast('作品未找到', 'error'); return; }

  const relatedEvents = allEvents.filter(e => (e.relatedWorks || []).includes(workId));
  const otherEvents = allEvents.filter(e => !relatedEvents.find(re => re.id === e.id));
  const relatedProjects = allProjects.filter(p => (p.works || []).includes(workId));
  const otherProjects = allProjects.filter(p => !relatedProjects.find(rp => rp.id === p.id));

  document.getElementById('modalTitle').textContent = `管理关联 — ${work.title} (${workId})`;
  document.getElementById('modalBody').innerHTML = `
    <!-- 关联活动 -->
    <div style="margin-bottom:1.5rem;">
      <h4 style="font-size:0.95rem;margin-bottom:0.8rem;color:var(--accent-alt);">已关联活动 (${relatedEvents.length})</h4>
      ${relatedEvents.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.8rem;">
          ${relatedEvents.map(e => `
            <span style="display:inline-flex;align-items:center;gap:0.4rem;padding:0.3rem 0.7rem;background:rgba(15,52,96,0.06);border-radius:100px;font-size:0.8rem;">
              ${escText(e.title)}
              <button onclick="removeWorkEvent('${workId}', '${e.id}', '${returnToCircleId}')" style="background:none;border:none;color:var(--accent);cursor:pointer;font-size:0.9rem;padding:0 0.2rem;" title="移除">&times;</button>
            </span>
          `).join('')}
        </div>
      ` : '<p style="color:var(--haze);font-size:0.85rem;margin-bottom:0.8rem;">暂无关联活动</p>'}
      ${otherEvents.length > 0 ? `
        <div>
          <p style="font-size:0.8rem;color:var(--haze);margin-bottom:0.4rem;">勾选添加：</p>
          <input type="text" class="form-input" placeholder="搜索活动名称..." style="margin-bottom:0.5rem;padding:0.4rem 0.6rem;font-size:0.8rem;" oninput="filterWorkEventsList(this.value)">
          <div id="workEventsList" style="max-height:180px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);">
            ${otherEvents.map(e => `
              <label class="work-event-item" data-title="${(e.title || '').toLowerCase()}" style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0.6rem;border-bottom:1px solid var(--border);cursor:pointer;font-size:0.8rem;"
                     onmouseover="this.style.background='rgba(233,69,96,0.03)'" onmouseout="this.style.background='transparent'">
                <input type="checkbox" class="work-event-checkbox" value="${e.id}" style="width:14px;height:14px;accent-color:var(--accent);">
                <span style="flex:1;">${escText(e.title)}</span>
                <span style="color:var(--haze);">${e.date || ''}</span>
              </label>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>

    <!-- 关联企划 -->
    <div style="margin-bottom:1rem;">
      <h4 style="font-size:0.95rem;margin-bottom:0.8rem;color:#f39c12;">已关联企划 (${relatedProjects.length})</h4>
      ${relatedProjects.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.8rem;">
          ${relatedProjects.map(p => `
            <span style="display:inline-flex;align-items:center;gap:0.4rem;padding:0.3rem 0.7rem;background:rgba(243,156,18,0.06);border-radius:100px;font-size:0.8rem;">
              ${escText(p.title)}
              <button onclick="removeWorkProject('${workId}', '${p.id}', '${returnToCircleId}')" style="background:none;border:none;color:var(--accent);cursor:pointer;font-size:0.9rem;padding:0 0.2rem;" title="移除">&times;</button>
            </span>
          `).join('')}
        </div>
      ` : '<p style="color:var(--haze);font-size:0.85rem;margin-bottom:0.8rem;">暂无关联企划</p>'}
      ${otherProjects.length > 0 ? `
        <div>
          <p style="font-size:0.8rem;color:var(--haze);margin-bottom:0.4rem;">勾选添加：</p>
          <input type="text" class="form-input" placeholder="搜索企划名称..." style="margin-bottom:0.5rem;padding:0.4rem 0.6rem;font-size:0.8rem;" oninput="filterWorkProjectsList(this.value)">
          <div id="workProjectsList" style="max-height:180px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);">
            ${otherProjects.map(p => `
              <label class="work-project-item" data-title="${(p.title || '').toLowerCase()}" style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0.6rem;border-bottom:1px solid var(--border);cursor:pointer;font-size:0.8rem;"
                     onmouseover="this.style.background='rgba(233,69,96,0.03)'" onmouseout="this.style.background='transparent'">
                <input type="checkbox" class="work-project-checkbox" value="${p.id}" style="width:14px;height:14px;accent-color:var(--accent);">
                <span style="flex:1;">${escText(p.title)}</span>
                <span style="color:var(--haze);">${PROJECT_STATUS_LABELS[p.status] || p.status || ''}</span>
              </label>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;

  document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
    // Add events to work
    const addEventIds = [...document.querySelectorAll('.work-event-checkbox:checked')].map(cb => cb.value);
    for (const eventId of addEventIds) {
      const event = allEvents.find(e => e.id === eventId);
      if (event) {
        const updatedWorks = [...new Set([...(event.relatedWorks || []), workId])];
        await adminAPI('PUT', `/api/admin/events/${eventId}`, { ...event, relatedWorks: updatedWorks });
      }
    }
    // Add projects to work
    const addProjectIds = [...document.querySelectorAll('.work-project-checkbox:checked')].map(cb => cb.value);
    for (const projectId of addProjectIds) {
      const project = allProjects.find(p => p.id === projectId);
      if (project) {
        const updatedWorks = [...new Set([...(project.works || []), workId])];
        await adminAPI('PUT', `/api/admin/projects/${projectId}`, { ...project, works: updatedWorks });
      }
    }
    closeModal();
    if (returnToCircleId) manageCircleWorks(returnToCircleId);
  });

  openModal();
}

function filterWorkEventsList(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.work-event-item').forEach(item => {
    const title = item.dataset.title || '';
    item.style.display = title.includes(q) ? 'flex' : 'none';
  });
}

function filterWorkProjectsList(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.work-project-item').forEach(item => {
    const title = item.dataset.title || '';
    item.style.display = title.includes(q) ? 'flex' : 'none';
  });
}

async function removeWorkEvent(workId, eventId, returnToCircleId) {
  try {
    const events = await adminAPI('GET', '/api/admin/events');
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    const updatedWorks = (event.relatedWorks || []).filter(id => id !== workId);
    const result = await adminAPI('PUT', `/api/admin/events/${eventId}`, { ...event, relatedWorks: updatedWorks });
    if (result && !result.error) {
      manageWorkRelations(workId, returnToCircleId);
    }
  } catch (e) {
    showToast('移除失败: ' + e.message, 'error');
  }
}

async function removeWorkProject(workId, projectId, returnToCircleId) {
  try {
    const projects = await adminAPI('GET', '/api/admin/projects');
    const project = projects.find(p => p.id === projectId);
    if (!project) return;
    const updatedWorks = (project.works || []).filter(id => id !== workId);
    const result = await adminAPI('PUT', `/api/admin/projects/${projectId}`, { ...project, works: updatedWorks });
    if (result && !result.error) {
      manageWorkRelations(workId, returnToCircleId);
    }
  } catch (e) {
    showToast('移除失败: ' + e.message, 'error');
  }
}

function filterProjectCirclesList(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.project-circle-item').forEach(item => {
    const name = item.dataset.name || '';
    item.style.display = name.includes(q) ? 'flex' : 'none';
  });
}

async function removeEventCircle(eventId, circleId) {
  try {
    const events = await adminAPI('GET', '/api/admin/events');
    const event = events.find(e => e.id === eventId);
    if (!event) { showToast('活动未找到', 'error'); return; }
    const updatedRelatedCircles = (event.relatedCircles || []).filter(id => id !== circleId);
    const result = await adminAPI('PUT', `/api/admin/events/${eventId}`, { ...event, relatedCircles: updatedRelatedCircles });
    if (result && !result.error) {
      manageEventWorks(eventId);
    } else {
      showToast('移除失败: ' + (result.error || '未知错误'), 'error');
    }
  } catch (e) {
    showToast('移除失败: ' + e.message, 'error');
  }
}

async function uploadEventCover() {
  const input = document.getElementById('eCoverInput');
  const preview = document.getElementById('eCoverPreview');
  if (!input.files.length) { showToast('请选择首图', 'error'); return; }
  const res = await uploadImage(input.files[0]);
  if (res.url) {
    preview.innerHTML = `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(res.url)}" style="width:120px;height:80px;object-fit:cover;border-radius:6px;">${removeImageButton()}</div>`;
  }
  input.value = '';
}

async function uploadEventImages() {
  await uploadImagesToField('eImageInput', 'eImagesPreview');
}

// ===== Circles =====
async function loadCircles(page = 1) {
  const [circlesResp, allWorks, allCircles] = await Promise.all([
    adminAPI('GET', `/api/admin/circles?page=${page}&limit=${PAGE_LIMIT}`),
    adminAPI('GET', '/api/admin/works'),
    adminAPI('GET', '/api/admin/circles')
  ]);

  // Handle paginated response
  if (circlesResp && circlesResp.items) {
    adminCirclesData = circlesResp.items;
    pagination.circles = { page: circlesResp.page, total: circlesResp.total, totalPages: circlesResp.totalPages };
  } else {
    adminCirclesData = circlesResp || [];
    pagination.circles = { page: 1, total: adminCirclesData.length, totalPages: 1 };
  }

  const worksByCircle = {};
  (allWorks || []).forEach(w => {
    (w.circles || []).forEach(cid => {
      if (!worksByCircle[cid]) worksByCircle[cid] = [];
      worksByCircle[cid].push(w);
    });
  });
  const attachWorks = c => ({
    ...c,
    _works: worksByCircle[c.id] || [],
    _worksCount: (worksByCircle[c.id] || []).length
  });
  adminCirclesData = adminCirclesData.map(attachWorks);
  adminCirclesSearchData = (allCircles || []).map(attachWorks);
  renderCirclesTable(adminCirclesData);
  // Render pagination
  const paginationEl = document.getElementById('circlesPagination');
  if (paginationEl) paginationEl.innerHTML = renderPagination('circles', 'loadCircles');
}

function formatAuthorLastLogin(value) {
  if (!value) return '暂无登录记录';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '暂无登录记录';
  return d.toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  });
}

function renderCirclesTable(circles) {
  const tbody = document.getElementById('circlesTableBody');
  if (!circles || circles.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--haze);padding:2rem;">暂无作者</td></tr>';
    return;
  }
  tbody.innerHTML = circles.map((c, i) => {
    let accountHtml = '<span style="color:var(--haze);font-size:0.8rem;">未注册</span>';
    if (c.username) {
      if (c.authorStatus === 'active' || c.authorStatus === 'approved') {
        accountHtml = '<span style="color:#2ecc71;font-weight:600;font-size:0.8rem;">✓ 活跃</span><br><span style="font-size:0.7rem;color:var(--haze);">' + escapeHtml(c.username) + '</span>';
      } else if (c.authorStatus === 'disabled') {
        accountHtml = '<span style="color:var(--accent);font-weight:600;font-size:0.8rem;">已禁用</span><br><span style="font-size:0.7rem;color:var(--haze);">' + escapeHtml(c.username) + '</span>';
      }
    }
    if (c.username) {
      accountHtml += `<br><span style="font-size:0.68rem;color:var(--haze);line-height:1.4;">上次登录：${escapeHtml(formatAuthorLastLogin(c.lastLoginAt))}</span>`;
    }
    const visibleState = c.visible === true ? 'show' : c.visible === false ? 'hide' : 'auto';
    const visibleLabel = visibleState === 'show' ? '👁 显示' : visibleState === 'hide' ? '👁 隐藏' : '👁 自动';
    const visibleColor = visibleState === 'show' ? '#2ecc71' : visibleState === 'hide' ? 'var(--accent)' : 'var(--haze)';
    let actionBtns = `
      <button class="btn-sm" style="background:${visibleColor}22;color:${visibleColor};font-size:0.75rem;" onclick="toggleCircleVisible('${c.id}')" title="切换：显示 → 隐藏 → 自动（有作品才显示）">${visibleLabel}</button>
      <button class="btn-sm btn-edit" onclick="manageCircleWorks('${c.id}')">关联</button>
      ${(c.username && (c.authorStatus === 'active' || c.authorStatus === 'approved')) ? `<button class="btn-sm btn-edit" onclick="manageCircleEditors('${c.id}')">编辑者</button>` : ''}
      <button class="btn-sm btn-edit" onclick="exportCircleExcel('${c.id}')" title="导出Excel">📥导出</button>
      <button class="btn-sm btn-edit" onclick="importCircleExcel('${c.id}')" title="导入Excel">📤导入</button>
      <button class="btn-sm btn-edit" onclick="editCircle('${c.id}')">编辑</button>
      <button class="btn-sm btn-delete" onclick="deleteCircle('${c.id}')">删除</button>`;
    if (c.username && (c.authorStatus === 'active' || c.authorStatus === 'approved')) {
      // 与服务端一致：requireApproval === false → 真正免审核；true/缺省 → 仍需审核
      const needsApproval = c.requireApproval !== false;
      const approvalLabel = needsApproval ? '需审核' : '免审核';
      const approvalColor = needsApproval
        ? 'background:rgba(230,126,34,0.15);color:#e67e22;'
        : 'background:rgba(46,204,113,0.15);color:#2ecc71;';
      actionBtns = `<button class="btn-sm btn-edit" onclick="resetAuthorPassword('${c.id}')">重置密码</button>
        <button class="btn-sm" style="${approvalColor}" onclick="toggleAuthorApproval('${c.id}')" title="当前：${approvalLabel}。点击切换（与服务端一致）">${approvalLabel}</button>
        <button class="btn-sm btn-delete" onclick="disableAuthor('${c.id}')">禁用</button>` + actionBtns;
    } else if (c.username && c.authorStatus === 'disabled') {
      actionBtns = `<button class="btn-sm" style="background:rgba(46,204,113,0.15);color:#2ecc71;" onclick="approveAuthor('${c.id}')">启用</button>
        <button class="btn-sm btn-edit" onclick="resetAuthorPassword('${c.id}')">重置密码</button>` + actionBtns;
    }
    return `
    <tr>
      <td>${renderOrderControls('circles', c.id, i, circles.length)}</td>
      <td><input type="checkbox" class="circle-checkbox" value="${c.id}" onchange="updateCircleBatchBtn()" style="width:16px;height:16px;accent-color:var(--accent);"></td>
      <td class="editable-cell" data-value="${escAttr(c.name)}" onclick="makeCircleEditable(this, '${escAttr(c.id)}', 'name', this.dataset.value)">${escText(c.name)}</td>
      <td>${escText(CIRCLE_CATEGORIES[c.category] || c.category || '-')}</td>
      <td>${c._worksCount || 0}</td>
      <td>${c.follows || 0}</td>
      <td>${accountHtml}</td>
      <td>
        <div class="table-actions">
          ${actionBtns}
        </div>
      </td>
    </tr>`;
  }).join('');
}

async function approveAuthor(circleId) {
  if (!await showConfirm('确定启用该作者账号？')) return;
  await adminAPI('POST', `/api/admin/circles/${circleId}/approve-author`);
  showToast('已启用', 'success');
  loadCircles();
}

async function rejectAuthor(circleId) {
  if (!await showConfirm('确定删除该作者账号？\n删除后作者需重新申请。', { danger: true })) return;
  await adminAPI('POST', `/api/admin/circles/${circleId}/reject-author`);
  showToast('账号已删除', 'success');
  loadCircles();
}

async function removeAuthorAccount(circleId) {
  if (!await showConfirm('确定删除该作者的登录账号？\n删除后作者需重新申请才能登录。', { danger: true })) return;
  await adminAPI('POST', `/api/admin/circles/${circleId}/remove-author`);
  showToast('作者账号已删除', 'success');
  loadCircles();
}

async function disableAuthor(circleId) {
  if (!await showConfirm('确定禁用该作者账号？\n禁用后作者将无法登录。')) return;
  await adminAPI('POST', `/api/admin/circles/${circleId}/disable-author`);
  showToast('已禁用', 'success');
  loadCircles();
}

async function toggleAuthorApproval(circleId) {
  const result = await adminAPI('POST', `/api/admin/circles/${circleId}/toggle-approval`);
  if (result && result.success) {
    const exempt = result.exempt === true || result.requireApproval === false;
    showToast(exempt ? '已设为免审核（作品将直接上架）' : '已设为需审核（作品需管理员通过）', 'success');
    loadCircles();
  }
}

async function toggleCircleVisible(circleId) {
  const result = await adminAPI('POST', `/api/admin/circles/${circleId}/toggle-visible`);
  if (result && result.success) {
    const msg = result.mode === 'show' ? '已设为显示'
      : result.mode === 'hide' ? '已设为隐藏'
      : '已设为自动（上传作品后才显示）';
    showToast(msg, 'success');
    loadCircles();
  }
}

// Batch disable authors
async function batchDisableAuthors() {
  const activeAuthors = adminCirclesData.filter(c => c.username && (c.authorStatus === 'active' || c.authorStatus === 'approved'));
  if (activeAuthors.length === 0) { showToast('没有已激活的作者', 'error'); return; }
  if (!await showConfirm(`确定禁用全部 ${activeAuthors.length} 个已激活作者？`, { danger: true })) return;

  let success = 0;
  for (const c of activeAuthors) {
    const result = await adminAPI('POST', `/api/admin/circles/${c.id}/disable-author`);
    if (result && result.success) success++;
  }
  showToast(`已禁用 ${success} 个作者`, 'success');
  loadCircles();
}

async function manageCircleEditors(circleId) {
  const circles = await adminAPI('GET', '/api/admin/circles');
  const circle = circles.find(c => c.id === circleId);
  if (!circle) return;

  const approvedAuthors = circles.filter(c => (c.authorStatus === 'approved' || c.authorStatus === 'active') && c.id !== circleId);

  const overlay = document.createElement('div');
  overlay.id = 'circleEditorsOverlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:1000;display:flex;align-items:center;justify-content:center;padding:1rem;';
  overlay.innerHTML = `<div style="background:var(--card-bg);border-radius:var(--radius);padding:1.5rem;max-width:400px;width:100%;max-height:80vh;overflow-y:auto;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
      <h3 style="margin:0;">管理编辑者</h3>
      <button onclick="document.getElementById('circleEditorsOverlay').remove()" style="background:none;border:none;font-size:1.5rem;cursor:pointer;color:var(--haze);">&times;</button>
    </div>
    <p style="font-size:0.85rem;color:var(--haze);margin-bottom:0.5rem;">选择可以编辑「${escapeHtml(circle.name)}」后台的其他作者：</p>
    <input type="text" id="circleEditorSearch" placeholder="搜索作者名称..." style="width:100%;margin-bottom:0.5rem;padding:0.4rem 0.6rem;font-size:0.85rem;border:1px solid var(--border);border-radius:var(--radius);background:var(--bg);color:var(--text);box-sizing:border-box;" oninput="filterCircleEditorsList(this.value)">
    <div id="circleEditorsList">
      ${approvedAuthors.length > 0 ? approvedAuthors.map(c => `<label class="circle-editor-item" data-name="${escapeHtml(c.name).toLowerCase()}" style="display:flex;align-items:center;gap:0.5rem;padding:0.5rem;cursor:pointer;border-bottom:1px solid var(--border);">
        <input type="checkbox" class="circle-editor-cb" value="${c.id}" ${(circle.editableBy || []).includes(c.id) ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--accent);">
        ${escapeHtml(c.name)}
      </label>`).join('') : '<p style="color:var(--haze);">暂无其他已批准的作者</p>'}
    </div>
    <button class="btn btn-primary" style="width:100%;margin-top:1rem;" onclick="saveCircleEditors('${circleId}')">保存</button>
  </div>`;
  document.body.appendChild(overlay);
}

async function saveCircleEditors(circleId) {
  const checked = [...document.querySelectorAll('.circle-editor-cb:checked')].map(cb => cb.value);
  await adminAPI('POST', `/api/admin/circles/${circleId}/set-editors`, { editorIds: checked });
  showToast('编辑者已保存', 'success');
  document.getElementById('circleEditorsOverlay')?.remove();
  loadCircles();
}

function filterCircleEditorsList(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.circle-editor-item').forEach(item => {
    const name = item.dataset.name || '';
    item.style.display = name.includes(q) ? 'flex' : 'none';
  });
}

async function resetAuthorPassword(circleId) {
  const newPw = await showPasswordResetDialog();
  if (!newPw || newPw.length < 8) { if (newPw !== null) showToast('密码至少8位', 'error'); return; }
  try {
    await adminAPI('POST', `/api/admin/circles/${circleId}/reset-password`, { newPassword: newPw });
    showToast('密码已重置，该作者需要重新登录', 'success');
  } catch (e) {
    showToast(e.message || '密码重置失败', 'error');
  }
}

// ===== Operations health / recycle bin =====
async function loadHealthPage() {
  const todoEl = document.getElementById('healthTodo');
  const imagesEl = document.getElementById('healthImages');
  const relationsEl = document.getElementById('healthRelations');
  const trashEl = document.getElementById('healthTrash');
  if (todoEl) todoEl.innerHTML = '<div class="health-body">正在检查…</div>';
  try {
    const [health, trash, settings] = await Promise.all([
      adminAPI('GET', '/api/admin/health'),
      adminAPI('GET', '/api/admin/trash'),
      adminAPI('GET', '/api/settings')
    ]);

    if (todoEl) {
      todoEl.innerHTML = health.todo?.length
        ? health.todo.map(item => `
          <button type="button" class="health-todo-item" onclick="navigateTo('${item.page}')">
            <b>${item.count}</b><span>${escapeHtml(item.label)}</span><small>${escapeHtml(item.hint || '')}</small>
          </button>`).join('')
        : '<div class="admin-card health-empty" style="grid-column:1/-1;">没有需要立即处理的事项。</div>';
    }

    if (imagesEl) {
      const img = health.images || {};
      const size = (img.unusedBytes || 0) > 0 ? formatBackupSize(img.unusedBytes) : '0 B';
      imagesEl.innerHTML = `
        <div class="health-row"><span>上传文件总数</span><b>${img.total || 0}</b></div>
        <div class="health-row"><span>未使用图片</span><b>${img.unused || 0}</b></div>
        <div class="health-row"><span>未使用占用</span><b>${size}</b></div>
        <div class="health-row"><span>缺失引用</span><b style="color:${(img.missing || []).length ? 'var(--accent)' : 'var(--success)'}">${(img.missing || []).length}</b></div>
        ${(img.missing || []).length ? `<div style="margin-top:.4rem;color:var(--accent);font-size:.72rem;">${img.missing.slice(0, 5).map(escapeHtml).join('<br>')}</div>` : ''}
      `;
    }

    if (relationsEl) {
      const issues = health.relations || [];
      const countEl = document.getElementById('healthRelationCount');
      if (countEl) countEl.textContent = issues.length ? `${issues.length} 项异常` : '正常';
      relationsEl.innerHTML = issues.length
        ? issues.slice(0, 12).map(issue => `<div class="health-issue"><b>${escapeHtml(issue.type)} · ${escapeHtml(issue.title || '未命名')}</b><small>${escapeHtml(issue.detail || '')}</small></div>`).join('')
        : '<div class="health-empty">关联数据正常。</div>';
    }

    const countEl = document.getElementById('healthTrashCount');
    if (countEl) countEl.textContent = trash?.length ? `(${trash.length})` : '';
    if (trashEl) {
      if (!trash || !trash.length) {
        trashEl.innerHTML = '<div class="health-empty">回收站是空的。</div>';
      } else {
        trashEl.innerHTML = `<table class="admin-table"><thead><tr><th>类型</th><th>标题</th><th>删除时间</th><th>操作</th></tr></thead><tbody>
          ${trash.map(item => `<tr>
            <td>${escapeHtml(item.typeLabel || '')}</td>
            <td>${escapeHtml(item.title || '')}</td>
            <td>${item.deletedAt ? formatDateAdmin(item.deletedAt) : '-'}</td>
            <td><div class="table-actions">
              <button class="btn-sm btn-edit" onclick="restoreTrashItem('${item.id}')">恢复</button>
              <button class="btn-sm btn-delete" onclick="purgeTrashItem('${item.id}')">彻底删除</button>
            </div></td>
          </tr>`).join('')}
        </tbody></table>`;
      }
    }
    const featuresEl = document.getElementById('healthFeatures');
    if (featuresEl) {
      const f = settings?.features || {};
      featuresEl.innerHTML = `
        <label class="feature-switch">
          <input type="checkbox" id="health_feature_maintenanceMode" ${f.maintenanceMode ? 'checked' : ''}>
          <span><b>维护模式</b><small>前台显示维护页，后台和 API 保持可用</small></span>
        </label>
        <label class="feature-switch">
          <input type="checkbox" id="health_feature_contactForm" ${f.contactForm === false ? '' : 'checked'}>
          <span><b>联系表单</b><small>关闭后访客无法提交新的联系消息</small></span>
        </label>
        <label class="feature-switch">
          <input type="checkbox" id="health_feature_announcementPopup" ${f.announcementPopup === false ? '' : 'checked'}>
          <span><b>公告弹窗</b><small>关闭后不再自动弹出公告</small></span>
        </label>`;
    }
  } catch (e) {
    if (todoEl) todoEl.innerHTML = '<div class="health-body" style="color:var(--accent);">检查失败，请刷新重试。</div>';
  }
}

async function saveHealthFeatures() {
  const features = {
    maintenanceMode: !!document.getElementById('health_feature_maintenanceMode')?.checked,
    contactForm: !!document.getElementById('health_feature_contactForm')?.checked,
    announcementPopup: !!document.getElementById('health_feature_announcementPopup')?.checked
  };
  try {
    const result = await adminAPI('PUT', '/api/admin/settings', { features });
    if (result?.success) showToast('功能开关已保存', 'success');
  } catch (e) {
    showToast('保存失败，请重试', 'error');
  }
}

async function restoreTrashItem(id) {
  const result = await adminAPI('POST', `/api/admin/trash/${encodeURIComponent(id)}/restore`);
  if (result?.success) {
    showToast('已恢复', 'success');
    loadHealthPage();
  }
}

async function purgeTrashItem(id) {
  if (!await showConfirm('彻底删除后无法恢复，确定吗？', { danger: true })) return;
  const result = await adminAPI('DELETE', `/api/admin/trash/${encodeURIComponent(id)}`);
  if (result?.success) {
    showToast('已彻底删除', 'success');
    loadHealthPage();
  }
}

// ===== Admin backups =====
function formatBackupSize(bytes) {
  if (!bytes && bytes !== 0) return '-';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1024 / 1024).toFixed(2) + ' MB';
}

async function loadAdminBackups() {
  const container = document.getElementById('adminBackupList');
  if (!container) return;
  try {
    const data = await adminAPI('GET', '/api/admin/backups');
    const list = data?.backups || [];
    const health = document.getElementById('backupHealth');
    if (health) {
      const latest = list[0];
      const totalSize = list.reduce((s, b) => s + (b.size || 0), 0);
      health.innerHTML = [
        ['最近备份', latest ? new Date(latest.mtime).toLocaleString('zh-CN') : '暂无'],
        ['自动备份', '每日 03:17（服务器 cron）'],
        ['备份数量', list.length + ' 个'],
        ['占用空间', formatBackupSize(totalSize)]
      ].map(([label, value]) => `<div style="padding:0.7rem;border:1px solid var(--border);border-radius:8px;background:var(--paper);"><div style="font-size:0.7rem;color:var(--haze);">${label}</div><div style="font-weight:600;margin-top:0.2rem;font-size:0.85rem;">${escapeHtml(value)}</div></div>`).join('');
    }
    if (!list.length) {
      container.innerHTML = '<p style="color:var(--haze);margin:0;font-size:0.9rem;">暂无备份，点击「一键备份」创建。</p>';
      return;
    }
    container.innerHTML = `<table class="admin-table"><thead><tr><th>备份名称</th><th>时间</th><th>体积</th><th>内容</th><th>操作</th></tr></thead><tbody>${list.map((b) => {
      const name = escapeHtml(b.name);
      const time = b.mtime ? new Date(b.mtime).toLocaleString('zh-CN') : '-';
      return `<tr>
        <td><code style="font-size:0.8rem;">${name}</code></td>
        <td style="font-size:0.85rem;">${time}</td>
        <td style="font-size:0.85rem;">${formatBackupSize(b.size)}</td>
        <td style="font-size:0.8rem;color:var(--haze);">${b.includesUploads ? '数据 + 图片' : '仅数据'}</td>
        <td style="white-space:nowrap;">
          <button class="btn-sm btn-edit" onclick="downloadAdminBackup('${name}')">下载</button>
          <button class="btn-sm" style="background:#C48A2A;color:white;" onclick="restoreAdminBackup('${name}', true)">恢复并重启</button>
          <button class="btn-sm" style="background:var(--accent);color:white;" onclick="deleteAdminBackup('${name}')">删除</button>
        </td>
      </tr>`;
    }).join('')}</tbody></table>`;
  } catch (e) {
    container.innerHTML = '<p style="color:var(--accent);margin:0;">备份列表加载失败</p>';
  }
}

async function createAdminBackup(skipConfirm = false) {
  if (!skipConfirm && !await showConfirm('立即备份当前 data/ 和 uploads/ 目录？')) return;
  const btn = document.getElementById('backupCreateBtn');
  const oldText = btn ? btn.textContent : '';
  if (btn) { btn.disabled = true; btn.textContent = '备份中...'; }
  showToast('正在备份，请稍候...', 'info');
  try {
    const result = await adminAPI('POST', '/api/admin/backups');
    if (result && result.success) {
      showToast('备份完成: ' + result.backup.name, 'success');
      loadAdminBackups();
    } else {
      showToast(result?.error || '备份失败', 'error');
    }
  } catch (e) {
    showToast('备份失败: ' + (e.message || '网络错误'), 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = oldText; }
  }
}

async function downloadAdminBackup(name) {
  const token = localStorage.getItem('f7admin_token');
  try {
    // Get a short-lived URL token, then let the browser download natively.
    // (Holding a 100MB response in a blob can fail or be blocked by browsers.)
    const res = await fetch(`/api/admin/backups/${encodeURIComponent(name)}/download-token`, {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.token) throw new Error(data.error || '获取下载链接失败');
    const a = document.createElement('a');
    a.href = `/api/admin/backups/${encodeURIComponent(name)}/download?token=${encodeURIComponent(data.token)}`;
    a.download = `${name}.tar.gz`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('已开始下载，请查看浏览器下载列表', 'success');
  } catch (e) {
    showToast(e.message || '下载失败', 'error');
  }
}

async function restoreAdminBackup(name, restart) {
  const msg = restart
    ? `确定从「${name}」恢复数据吗？\n将覆盖当前 data/；若备份包含图片，也会覆盖 uploads/。恢复前会自动备份当前数据。完成后重启服务。`
    : `确定从「${name}」恢复数据吗？\n将覆盖当前 data/；若备份包含图片，也会覆盖 uploads/。恢复前会自动备份当前数据。`;
  if (!await showConfirm(msg, { danger: true, title: '恢复数据备份' })) return;
  showToast('恢复中...', 'info');
  const result = await adminAPI('POST', `/api/admin/backups/${encodeURIComponent(name)}/restore`, { restart: !!restart });
  if (result && result.success) {
    showToast(result.message || '已恢复', 'success');
    loadAdminBackups();
  } else {
    showToast(result?.error || '恢复失败', 'error');
  }
}

async function deleteAdminBackup(name) {
  if (!await showConfirm(`确定删除备份「${name}」吗？此操作不可撤销。`, { danger: true, title: '删除备份' })) return;
  const result = await adminAPI('DELETE', `/api/admin/backups/${encodeURIComponent(name)}`);
  if (result && result.success) {
    showToast('备份已删除', 'success');
    loadAdminBackups();
  } else {
    showToast(result?.error || '删除失败', 'error');
  }
}

async function inlineUpdateCircle(circleId, field, value) {
  await adminAPI('PUT', `/api/admin/circles/${circleId}`, { [field]: value });
  showToast('已保存', 'success');
}

function makeCircleEditable(cell, circleId, field, currentValue) {
  if (cell.querySelector('input')) return;
  const original = cell.innerHTML;
  cell.innerHTML = `<input type="text" class="form-input" value="${escapeHtml(currentValue)}" style="padding:0.3rem 0.5rem;font-size:0.85rem;width:100%;">`;
  const input = cell.querySelector('input');
  input.focus();
  input.select();
  const save = async () => {
    const newValue = input.value;
    if (newValue !== currentValue) {
      await inlineUpdateCircle(circleId, field, newValue);
    }
    loadCircles();
  };
  input.addEventListener('blur', save);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); if (e.key === 'Escape') { cell.innerHTML = original; } });
}

function filterCircles() {
  const search = document.getElementById('circlesSearch').value.trim().toLowerCase();
  const paginationEl = document.getElementById('circlesPagination');
  if (!search) {
    renderCirclesTable(adminCirclesData);
    if (paginationEl) paginationEl.style.display = '';
    return;
  }
  const source = adminCirclesSearchData.length ? adminCirclesSearchData : adminCirclesData;
  const filtered = source.filter(c => {
    const hay = [
      c.name,
      c.description,
      c.username,
      ...(c._works || []).flatMap(w => [w.title, ...(Array.isArray(w.tags) ? w.tags : [])])
    ].filter(Boolean).join(' ').toLowerCase();
    return hay.includes(search);
  });
  renderCirclesTable(filtered);
  if (paginationEl) paginationEl.style.display = 'none';
}

async function manageCircleWorks(circleId) {
  const [circles, allWorks, allEvents, allProjects] = await Promise.all([
    adminAPI('GET', '/api/admin/circles'),
    adminAPI('GET', '/api/admin/works'),
    adminAPI('GET', '/api/admin/events'),
    adminAPI('GET', '/api/admin/projects')
  ]);
  const circle = circles.find(c => c.id === circleId);
  if (!circle) return;

  const circleWorks = allWorks.filter(w => (w.circles || []).includes(circleId));
  const otherWorks = allWorks.filter(w => !(w.circles || []).includes(circleId));

  // Find events related to this circle's works
  const circleWorkIds = circleWorks.map(w => w.id);
  const relatedEvents = allEvents.filter(e =>
    (e.relatedCircles || []).includes(circleId) ||
    (e.relatedWorks || []).some(wid => circleWorkIds.includes(wid))
  );
  const otherEvents = allEvents.filter(e => !relatedEvents.find(re => re.id === e.id));

  // Find projects related to this circle
  const relatedProjects = allProjects.filter(p => (p.circles || []).includes(circleId));
  const otherProjects = allProjects.filter(p => !relatedProjects.find(rp => rp.id === p.id));

  document.getElementById('modalTitle').textContent = `管理关联 — ${circle.name}`;
  document.getElementById('modalBody').innerHTML = `
    <!-- 关联作品 -->
    <div style="margin-bottom:1.5rem;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.8rem;">
        <h4 style="font-size:0.95rem;color:var(--accent);">已关联作品 (${circleWorks.length})</h4>
        <div style="display:flex;gap:0.5rem;">
          <button class="btn-sm btn-edit" id="circleBatchEditBtn" style="display:none;background:var(--accent-alt);" onclick="openCircleBatchEdit('${circleId}')">批量编辑</button>
          <button class="btn-sm btn-edit" onclick="addWorkToCircle('${circleId}')">+ 新增作品</button>
        </div>
      </div>
      ${circleWorks.length > 0 ? `
        <table class="admin-table" style="margin-bottom:0;">
          <thead>
            <tr>
              <th><input type="checkbox" id="circleSelectAll" onchange="toggleSelectAllCircleWorks()" style="width:16px;height:16px;accent-color:var(--accent);"></th>
              <th>标题</th>
              <th>分类</th>
              <th>价格</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${circleWorks.map(w => `
              <tr>
                <td><input type="checkbox" class="circle-work-checkbox" value="${w.id}" onchange="updateCircleBatchBtn()" style="width:16px;height:16px;accent-color:var(--accent);"></td>
                <td class="truncate">${escText(w.title)}<span style="color:var(--haze);font-size:0.7rem;margin-left:0.3rem;">活${allEvents.filter(e => (e.relatedWorks || []).includes(w.id)).length} / 企${allProjects.filter(p => (p.works || []).includes(w.id)).length}</span></td>
                <td>${workCategoryLabel(w)}</td>
                <td>${escText(w.price)}</td>
                <td><span class="card-tag ${escText(w.status)}">${STATUS_LABELS[w.status] || w.status}</span></td>
                <td>
                  <div class="table-actions">
                    <button class="btn-sm btn-edit" onclick="manageWorkRelations('${w.id}', '${circleId}')">关联</button>
                    <button class="btn-sm btn-edit" onclick="editWorkFromCircle('${w.id}', '${circleId}')">编辑</button>
                    <button class="btn-sm btn-delete" onclick="toggleCircleWork('${w.id}', '${circleId}', '${circleId}', this)">移除</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<p style="color:var(--haze);font-size:0.85rem;">暂无关联作品</p>'}
      ${otherWorks.length > 0 ? `
        <div style="margin-top:0.8rem;">
          <p style="font-size:0.8rem;color:var(--haze);margin-bottom:0.4rem;">勾选添加作品：</p>
          <div style="max-height:150px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);">
            ${otherWorks.map(w => `
              <label style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0.6rem;border-bottom:1px solid var(--border);cursor:pointer;font-size:0.8rem;"
                     onmouseover="this.style.background='rgba(233,69,96,0.03)'" onmouseout="this.style.background='transparent'">
                <input type="checkbox" class="add-work-checkbox" value="${w.id}" style="width:14px;height:14px;accent-color:var(--accent);">
                <span style="flex:1;">${escText(w.title)}</span>
                <span style="color:var(--haze);">${workCategoryLabel(w)}</span>
              </label>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>

    <!-- 关联活动 -->
    <div style="margin-bottom:1rem;">
      <h4 style="font-size:0.95rem;margin-bottom:0.8rem;color:var(--accent-alt);">已关联活动 (${relatedEvents.length})</h4>
      ${relatedEvents.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.8rem;">
          ${relatedEvents.map(e => `
            <span style="display:inline-flex;align-items:center;gap:0.4rem;padding:0.3rem 0.7rem;background:rgba(15,52,96,0.06);border-radius:100px;font-size:0.8rem;">
              ${escText(e.title)}
              <button onclick="removeCircleEvent('${circleId}', '${e.id}')" style="background:none;border:none;color:var(--accent);cursor:pointer;font-size:0.9rem;padding:0 0.2rem;" title="移除">&times;</button>
            </span>
          `).join('')}
        </div>
      ` : '<p style="color:var(--haze);font-size:0.85rem;margin-bottom:0.8rem;">暂无关联活动</p>'}
      ${otherEvents.length > 0 ? `
        <div>
          <p style="font-size:0.8rem;color:var(--haze);margin-bottom:0.4rem;">勾选添加活动：</p>
          <input type="text" class="form-input" placeholder="搜索活动名称..." style="margin-bottom:0.5rem;padding:0.4rem 0.6rem;font-size:0.8rem;" oninput="filterCircleEventsList(this.value)">
          <div id="circleEventsList" style="max-height:180px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);">
            ${otherEvents.map(e => `
              <label class="circle-event-item" data-title="${(e.title || '').toLowerCase()}" style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0.6rem;border-bottom:1px solid var(--border);cursor:pointer;font-size:0.8rem;"
                     onmouseover="this.style.background='rgba(233,69,96,0.03)'" onmouseout="this.style.background='transparent'">
                <input type="checkbox" class="add-event-checkbox" value="${e.id}" style="width:14px;height:14px;accent-color:var(--accent);">
                <span style="flex:1;">${escText(e.title)}</span>
                <span style="color:var(--haze);">${e.date || ''}</span>
              </label>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>

    <!-- 关联企划 -->
    <div style="margin-bottom:1rem;">
      <h4 style="font-size:0.95rem;margin-bottom:0.8rem;color:#f39c12;">已关联企划 (${relatedProjects.length})</h4>
      ${relatedProjects.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.8rem;">
          ${relatedProjects.map(p => `
            <span style="display:inline-flex;align-items:center;gap:0.4rem;padding:0.3rem 0.7rem;background:rgba(243,156,18,0.06);border-radius:100px;font-size:0.8rem;">
              ${escText(p.title)}
              <button onclick="removeCircleProject('${circleId}', '${p.id}')" style="background:none;border:none;color:var(--accent);cursor:pointer;font-size:0.9rem;padding:0 0.2rem;" title="移除">&times;</button>
            </span>
          `).join('')}
        </div>
      ` : '<p style="color:var(--haze);font-size:0.85rem;margin-bottom:0.8rem;">暂无关联企划</p>'}
      ${otherProjects.length > 0 ? `
        <div>
          <p style="font-size:0.8rem;color:var(--haze);margin-bottom:0.4rem;">勾选添加企划：</p>
          <input type="text" class="form-input" placeholder="搜索企划名称..." style="margin-bottom:0.5rem;padding:0.4rem 0.6rem;font-size:0.8rem;" oninput="filterCircleProjectsList(this.value)">
          <div id="circleProjectsList" style="max-height:180px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);">
            ${otherProjects.map(p => `
              <label class="circle-project-item" data-title="${(p.title || '').toLowerCase()}" style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0.6rem;border-bottom:1px solid var(--border);cursor:pointer;font-size:0.8rem;"
                     onmouseover="this.style.background='rgba(233,69,96,0.03)'" onmouseout="this.style.background='transparent'">
                <input type="checkbox" class="add-project-checkbox" value="${p.id}" style="width:14px;height:14px;accent-color:var(--accent);">
                <span style="flex:1;">${escText(p.title)}</span>
                <span style="color:var(--haze);">${PROJECT_STATUS_LABELS[p.status] || p.status || ''}</span>
              </label>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;

  document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
    // Add works to circle
    const addWorkIds = [...document.querySelectorAll('.add-work-checkbox:checked')].map(cb => cb.value);
    for (const workId of addWorkIds) {
      const work = allWorks.find(w => w.id === workId);
      if (work) {
        const newCircles = [...new Set([...(work.circles || []), circleId])];
        await adminAPI('PUT', `/api/admin/works/${work.id}`, { ...work, circles: newCircles });
      }
    }
    // Add events to circle
    const addEventIds = [...document.querySelectorAll('.add-event-checkbox:checked')].map(cb => cb.value);
    for (const eventId of addEventIds) {
      const event = allEvents.find(e => e.id === eventId);
      if (event) {
        const updatedCircles = [...new Set([...(event.relatedCircles || []), circleId])];
        await adminAPI('PUT', `/api/admin/events/${eventId}`, { ...event, relatedCircles: updatedCircles });
      }
    }
    // Add projects to circle
    const addProjectIds = [...document.querySelectorAll('.add-project-checkbox:checked')].map(cb => cb.value);
    for (const projectId of addProjectIds) {
      const project = allProjects.find(p => p.id === projectId);
      if (project) {
        const updatedCircles = [...new Set([...(project.circles || []), circleId])];
        await adminAPI('PUT', `/api/admin/projects/${projectId}`, { ...project, circles: updatedCircles });
      }
    }
    closeModal();
    loadCircles();
  });

  openModal();
}

async function removeCircleEvent(circleId, eventId) {
  try {
    const events = await adminAPI('GET', '/api/admin/events');
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    const updatedCircles = (event.relatedCircles || []).filter(id => id !== circleId);
    const result = await adminAPI('PUT', `/api/admin/events/${eventId}`, { ...event, relatedCircles: updatedCircles });
    if (result && !result.error) {
      manageCircleWorks(circleId);
    }
  } catch (e) {
    showToast('移除失败: ' + e.message, 'error');
  }
}

async function toggleCircleWork(workId, circleIdToRemove, circleId, btn) {
  try {
    const works = await adminAPI('GET', '/api/admin/works');
    const work = works.find(w => w.id === workId);
    if (!work) return;
    const newCircles = (work.circles || []).filter(cid => cid !== circleIdToRemove);
    const result = await adminAPI('PUT', `/api/admin/works/${work.id}`, { ...work, circles: newCircles });
    if (result && !result.error) {
      manageCircleWorks(circleId);
    } else {
      showToast('移除失败: ' + (result.error || '未知错误'), 'error');
    }
  } catch (e) {
    showToast('移除失败: ' + e.message, 'error');
  }
}

async function editWorkFromCircle(workId, circleId) {
  const works = await adminAPI('GET', '/api/admin/works');
  const work = works.find(w => w.id === workId);
  if (!work) return;
  openWorkModal(work, circleId);
}

function exportCircleExcel(circleId) {
  const a = document.createElement('a');
  a.href = `/api/admin/circles/${circleId}/export`;
  a.download = '';
  // Add auth header by fetching
  fetch(`/api/admin/circles/${circleId}/export`, {
    headers: { 'Authorization': `Bearer ${token}` }
  }).then(res => res.blob()).then(blob => {
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.click();
    URL.revokeObjectURL(url);
  });
}

function importCircleExcel(circleId) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.xlsx,.xls';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch(`/api/admin/circles/${circleId}/import`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      const result = await res.json();
      if (result.error) {
        showToast('导入失败: ' + result.error, 'error');
        return;
      }
      // Show result modal
      document.getElementById('modalTitle').textContent = '导入结果';
      document.getElementById('modalBody').innerHTML = `
        <div style="margin-bottom:1rem;">
          <div style="display:flex;gap:1.5rem;margin-bottom:1rem;">
            <div style="text-align:center;flex:1;padding:1rem;background:rgba(46,204,113,0.08);border-radius:var(--radius-sm);">
              <div style="font-size:1.5rem;font-weight:700;color:#2ecc71;">${result.added}</div>
              <div style="font-size:0.8rem;color:var(--haze);">新增</div>
            </div>
            <div style="text-align:center;flex:1;padding:1rem;background:rgba(243,156,18,0.08);border-radius:var(--radius-sm);">
              <div style="font-size:1.5rem;font-weight:700;color:#f39c12;">${result.updated}</div>
              <div style="font-size:0.8rem;color:var(--haze);">更新</div>
            </div>
            <div style="text-align:center;flex:1;padding:1rem;background:rgba(233,69,96,0.08);border-radius:var(--radius-sm);">
              <div style="font-size:1.5rem;font-weight:700;color:var(--accent);">${result.deleted}</div>
              <div style="font-size:0.8rem;color:var(--haze);">删除</div>
            </div>
            <div style="text-align:center;flex:1;padding:1rem;background:rgba(15,52,96,0.08);border-radius:var(--radius-sm);">
              <div style="font-size:1.5rem;font-weight:700;color:var(--accent-alt);">${result.eventLinks || 0}</div>
              <div style="font-size:0.8rem;color:var(--haze);">关联活动</div>
            </div>
          </div>
          ${result.details.length > 0 ? `
            <div style="max-height:200px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);padding:0.5rem;">
              ${result.details.map(d => `<div style="padding:0.3rem 0;font-size:0.85rem;border-bottom:1px solid var(--border);">${d}</div>`).join('')}
            </div>
          ` : ''}
        </div>
      `;
      document.getElementById('modalSave').textContent = '确定';
      document.getElementById('modalSave').onclick = () => {
        closeModal();
        document.getElementById('modalSave').textContent = '保存';
        loadCircles();
      };
      openModal();
    } catch (e) {
      showToast('导入失败: ' + e.message, 'error');
    }
  };
  input.click();
}

function addWorkToCircle(circleId) {
  openWorkModal(null, circleId);
}

function toggleSelectAllCircleWorks() {
  const selectAll = document.getElementById('circleSelectAll');
  document.querySelectorAll('.circle-work-checkbox').forEach(cb => {
    cb.checked = selectAll.checked;
  });
  updateCircleBatchBtn();
}

function updateCircleBatchBtn() {
  const checked = document.querySelectorAll('.circle-work-checkbox:checked');
  const btn = document.getElementById('circleBatchEditBtn');
  if (btn) btn.style.display = checked.length > 1 ? 'inline-flex' : 'none';
}

function openCircleModal(circle = null) {
  const isEdit = !!circle;
  document.getElementById('modalTitle').textContent = isEdit ? '编辑作者' : '新增作者';
  document.getElementById('modalBody').innerHTML = `
    <div class="form-group">
      <label>作者名称 <span style="color:var(--accent)">*</span></label>
      <input class="form-input" id="cName" value="${escAttr(circle?.name || '')}" required>
    </div>
    <div class="form-group">
      <label>分类</label>
      <select class="form-input" id="cCategory">
        <option value="">未分类</option>
        ${Object.entries(CIRCLE_CATEGORIES).map(([k, v]) =>
          `<option value="${k}" ${circle?.category === k ? 'selected' : ''}>${v}</option>`
        ).join('')}
      </select>
    </div>
    <div class="form-group">
      <label>简介</label>
      <textarea class="form-input" id="cDesc">${escText(circle?.description || '')}</textarea>
    </div>
    <div class="form-group">
      <label>联系方式类型</label>
      <select class="form-input" id="cContactType">
        <option value="qq" ${circle?.socialLinks?.qq ? 'selected' : ''}>QQ</option>
        <option value="qqGroup" ${circle?.socialLinks?.qqGroup ? 'selected' : ''}>QQ群</option>
      </select>
    </div>
    <div class="form-group">
      <label>联系方式</label>
      <input class="form-input" id="cContactValue" value="${escAttr(circle?.socialLinks?.qq || circle?.socialLinks?.qqGroup || '')}" placeholder="QQ号或QQ群号">
    </div>
    <div class="form-group">
      <label>显示名称（前台显示的中文）</label>
      <input class="form-input" id="cContactLabel" value="${escAttr(circle?.socialLinks?.contactLabel || '')}" placeholder="如：QQ联系、加入QQ群">
    </div>
    <div class="form-group">
      <label>网站链接</label>
      <input class="form-input" id="cWebsite" value="${escAttr(circle?.socialLinks?.website || '')}" placeholder="https://...">
    </div>
    <div class="form-group">
      <label>网站显示名称</label>
      <input class="form-input" id="cWebsiteLabel" value="${escAttr(circle?.socialLinks?.websiteLabel || '')}" placeholder="如：访问官网、查看作品集">
    </div>
    <div class="form-group">
      <label>作者头像</label>
      <div id="cLogoPreview" style="margin-bottom:0.5rem;">
        ${circle?.logo ? `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(circle.logo)}" style="width:80px;height:80px;object-fit:cover;border-radius:50%;">${removeImageButton("document.getElementById('cLogoInput').dataset.cleared='1'")}</div>` : ''}
      </div>
      <input type="file" id="cLogoInput" accept="image/*" style="font-size:0.85rem;">
      <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
        <button type="button" class="btn-sm btn-edit" onclick="uploadCircleLogo()">上传新头像</button>
        <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageFromLibrary('circle-logo')">从图片库选择</button>
      </div>
    </div>
    <div class="form-group">
      <label>作者图片</label>
      <div id="cImagesPreview" style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.5rem;">
        ${(circle?.images || []).map((img, i) => `
          <div style="position:relative;">
            <img src="${safeImgUrl(img)}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;">
            ${removeImageButton()}
          </div>
        `).join('')}
      </div>
      <input type="file" id="cImageInput" accept="image/*" multiple style="font-size:0.85rem;">
      <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
        <button type="button" class="btn-sm btn-edit" onclick="uploadCircleImages()">上传新图片</button>
        <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageFromLibrary('circle-images')">从图片库选择</button>
      </div>
    </div>
  `;

  document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
    const data = {
      name: document.getElementById('cName').value,
      category: document.getElementById('cCategory').value,
      description: document.getElementById('cDesc').value,
      socialLinks: {
        [document.getElementById('cContactType').value]: document.getElementById('cContactValue').value,
        contactLabel: document.getElementById('cContactLabel').value,
        website: document.getElementById('cWebsite').value,
        websiteLabel: document.getElementById('cWebsiteLabel').value
      },
      logo: document.getElementById('cLogoPreview').querySelector('img')?.src || '',
      images: [...document.querySelectorAll('#cImagesPreview img')].map(img => img.src)
    };

    if (!data.name) { showToast('请填写作者名称', 'error'); return; }

    if (isEdit) {
      await adminAPI('PUT', `/api/admin/circles/${circle.id}`, data);
    } else {
      await adminAPI('POST', '/api/admin/circles', data);
    }
    closeModal();
    loadCircles();
  });

  openModal();
}

async function editCircle(id) {
  const circles = await adminAPI('GET', '/api/admin/circles');
  const circle = circles.find(c => c.id === id);
  if (circle) {
    openCircleModal(circle);
  }
}

async function deleteCircle(id) {
  if (!await showConfirm('确定要删除这个作者吗？', { danger: true })) return;
  try {
    await adminAPI('DELETE', `/api/admin/circles/${id}`);
    showToast('作者已移入回收站', 'success');
    loadCircles();
  } catch (e) {
    showToast(e.message || '删除失败，请先处理关联内容', 'error');
  }
}

function updateCircleBatchBtn() {
  const checked = document.querySelectorAll('.circle-checkbox:checked');
  const btn = document.getElementById('circlesBatchDeleteBtn');
  if (btn) btn.style.display = checked.length > 0 ? 'inline-block' : 'none';
}

function toggleSelectAllCircles() {
  const selectAll = document.getElementById('circlesSelectAll');
  document.querySelectorAll('.circle-checkbox').forEach(cb => { cb.checked = selectAll.checked; });
  updateCircleBatchBtn();
}

async function batchDeleteCircles() {
  const checked = document.querySelectorAll('.circle-checkbox:checked');
  if (checked.length === 0) { showToast('请先选择要删除的作者', 'error'); return; }
  if (!await showConfirm(`确定删除选中的 ${checked.length} 个作者？有关联作品的作者会被保留。`, { danger: true })) return;
  let success = 0;
  const failed = [];
  for (const cb of checked) {
    try {
      const result = await adminAPI('DELETE', `/api/admin/circles/${cb.value}`);
      if (result && result.success) success++;
      else failed.push(cb.value);
    } catch (e) {
      failed.push(cb.value);
    }
  }
  showToast(failed.length ? `已删除 ${success} 个，${failed.length} 个因关联内容保留` : `已删除 ${success} 个作者`, failed.length ? 'error' : 'success');
  loadCircles();
}

async function uploadCircleLogo() {
  const input = document.getElementById('cLogoInput');
  const preview = document.getElementById('cLogoPreview');
  if (!input.files.length) { showToast('请选择头像图片', 'error'); return; }
  const res = await uploadImage(input.files[0]);
  if (res.url) {
    preview.innerHTML = `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(res.url)}" style="width:80px;height:80px;object-fit:cover;border-radius:50%;">${removeImageButton()}</div>`;
  }
  input.value = '';
}

async function uploadCircleImages() {
  await uploadImagesToField('cImageInput', 'cImagesPreview');
}

function appendImagePreview(container, url) {
  const div = document.createElement('div');
  div.style.cssText = 'position:relative;';
  div.innerHTML = `<img src="${safeImgUrl(url)}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;">` + removeImageButton();
  container.appendChild(div);
}

function filterImageLibrary(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('#imageLibGrid .image-pick-item').forEach(item => {
    const name = item.dataset.name || '';
    item.style.display = name.includes(q) ? '' : 'none';
  });
}

async function pickImageFromLibrary(type) {
  const images = await adminAPI('GET', '/api/admin/images');
  if (!images || images.length === 0) {
    showToast('图片库为空，请先在图片管理中上传图片', 'error');
    return;
  }
  const savedBody = document.getElementById('modalBody').innerHTML;
  const savedTitleHtml = document.getElementById('modalTitle').innerHTML;
  const savedSaveText = document.getElementById('modalSave').textContent;
  const savedSaveOnclick = document.getElementById('modalSave').onclick;
  document.getElementById('modalTitle').textContent = '选择图片';
  document.getElementById('modalBody').innerHTML = `
    <input type="text" class="form-input" id="imageLibSearch" placeholder="搜索图片名称..." style="margin-bottom:0.8rem;padding:0.4rem 0.8rem;font-size:0.85rem;" oninput="filterImageLibrary(this.value)">
    <p style="color:var(--haze);font-size:0.85rem;margin-bottom:0.8rem;">点击图片选中，然后点击"确定选择"添加。</p>
    <div id="imageLibGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:0.5rem;max-height:350px;overflow-y:auto;">
      ${images.map(img => `
        <div class="image-pick-item" data-url="${escAttr(img.url)}" data-name="${escAttr((img.name || '').toLowerCase())}" onclick="this.classList.toggle('selected');this.style.outline=this.classList.contains('selected')?'3px solid var(--accent)':'none';" style="border-radius:6px;overflow:hidden;border:1px solid var(--border);cursor:pointer;transition:var(--transition);">
          <img src="${safeImgUrl(img.url)}" alt="${escAttr(img.name)}" style="width:100%;height:80px;object-fit:cover;display:block;">
          <div style="padding:0.2rem;font-size:0.6rem;color:var(--haze);text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${img.name}">${img.name}</div>
        </div>
      `).join('')}
    </div>
  `;
  document.getElementById('modalSave').textContent = '确定选择';
  document.getElementById('modalSave').onclick = () => {
    const selected = [...document.querySelectorAll('.image-pick-item.selected')].map(el => el.dataset.url);
    if (selected.length === 0) { showToast('请至少选择一张图片', 'error'); return; }

    document.getElementById('modalBody').innerHTML = savedBody;
    document.getElementById('modalTitle').innerHTML = savedTitleHtml;
    document.getElementById('modalSave').textContent = savedSaveText;
    document.getElementById('modalSave').onclick = savedSaveOnclick;
    if (document.getElementById('wTagsBox')) {
      initTagChipBoxes(document.getElementById('modalBody'));
      if (typeof initAdminWorkEditorInteractions === 'function') initAdminWorkEditorInteractions();
    }

    if (type === 'circle-logo') {
      const preview = document.getElementById('cLogoPreview');
      if (preview) preview.innerHTML = `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(selected[0])}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;">${removeImageButton()}</div>`;
    } else if (type === 'circle-images') {
      const preview = document.getElementById('cImagesPreview');
      if (preview) selected.forEach(url => appendImagePreview(preview, url));
    } else if (type === 'event-cover') {
      const preview = document.getElementById('eCoverPreview');
      if (preview) preview.innerHTML = `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(selected[0])}" style="width:120px;height:80px;object-fit:cover;border-radius:6px;">${removeImageButton()}</div>`;
    } else if (type === 'event-images') {
      const preview = document.getElementById('eImagesPreview');
      if (preview) selected.forEach(url => appendImagePreview(preview, url));
    } else if (type === 'project-cover') {
      const preview = document.getElementById('pCoverPreview');
      if (preview) preview.innerHTML = `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(selected[0])}" style="width:120px;height:80px;object-fit:cover;border-radius:6px;">${removeImageButton()}</div>`;
    } else if (type === 'project-images') {
      const preview = document.getElementById('pImagesPreview');
      if (preview) selected.forEach(url => appendImagePreview(preview, url));
    } else if (type === 'work-images') {
      const preview = document.getElementById('wImagePreview');
      if (preview) selected.forEach(url => appendImagePreview(preview, url));
    } else if (type === 'work-more-images') {
      const preview = document.getElementById('wMoreImagePreview');
      if (preview) selected.forEach(url => appendImagePreview(preview, url));
    } else if (type === 'update-cover') {
      const preview = document.getElementById('updCoverPreview');
      if (preview) preview.innerHTML = `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(selected[0])}" style="width:120px;height:80px;object-fit:cover;border-radius:6px;">${removeImageButton()}</div>`;
    } else if (type === 'update-images') {
      const preview = document.getElementById('updImagesPreview');
      if (preview) selected.forEach(url => appendImagePreview(preview, url));
    } else if (type === 'ann-images') {
      const preview = document.getElementById('annImagesPreview');
      if (preview) selected.forEach(url => appendImagePreview(preview, url));
    } else if (type === 'booth-logo') {
      const preview = document.getElementById('boothLogoPreview');
      if (preview) preview.innerHTML = `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(selected[0])}" style="width:48px;height:48px;object-fit:cover;border-radius:10px;"></div>`;
    } else if (type === 'booth-images') {
      const preview = document.getElementById('boothImagesPreview');
      if (preview) selected.forEach(url => appendImagePreview(preview, url));
    }
  };
  openModal();
}

// ===== Projects =====
async function loadProjects(page = 1) {
  const [projectsResp, circles, events] = await Promise.all([
    adminAPI('GET', `/api/admin/projects?page=${page}&limit=${PAGE_LIMIT}`),
    adminAPI('GET', '/api/admin/circles'),
    adminAPI('GET', '/api/admin/events')
  ]);

  // Handle paginated response
  if (projectsResp && projectsResp.items) {
    adminProjectsData = projectsResp.items;
    pagination.projects = { page: projectsResp.page, total: projectsResp.total, totalPages: projectsResp.totalPages };
  } else {
    adminProjectsData = projectsResp || [];
    pagination.projects = { page: 1, total: adminProjectsData.length, totalPages: 1 };
  }

  (circles || []).forEach(c => adminCirclesMap[c.id] = c.name);
  renderProjectsTable(adminProjectsData);
  // Render pagination
  const paginationEl = document.getElementById('projectsPagination');
  if (paginationEl) paginationEl.innerHTML = renderPagination('projects', 'loadProjects');
}

function renderProjectsTable(projects) {
  const tbody = document.getElementById('projectsTableBody');
  if (!projects || projects.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;color:var(--haze);padding:2rem;">暂无企划</td></tr>';
    return;
  }
  tbody.innerHTML = projects.map((p, i) => {
    const circlesCount = (p.circles || []).length;
    const eventsCount = (p.events || []).length;
    const approvalBadge = p.approvalStatus === 'approved' ? '<span style="background:#2ecc71;color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">已批准</span>'
      : p.approvalStatus === 'rejected' ? '<span style="background:var(--accent);color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">已拒绝</span>'
      : p.approvalStatus === 'pending' ? '<span style="background:#f39c12;color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">待审核</span>'
      : '<span style="background:var(--haze);color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">-</span>';
    const approveBtn = p.approvalStatus === 'pending' ? `<button class="btn-sm" style="background:#2ecc71;color:white;" onclick="approveProject('${p.id}')">批准</button><button class="btn-sm" style="background:var(--accent);color:white;" onclick="rejectProject('${p.id}')">拒绝</button>` : '';
    const editableAuthors = (p.editableBy || []).map(cid => {
      const circle = adminCirclesMap[cid];
      return circle ? `<span style="background:var(--paper);padding:0.1rem 0.3rem;border-radius:3px;font-size:0.7rem;margin-right:0.2rem;">${escapeHtml(circle)}</span>` : '';
    }).join('') || '<span style="color:var(--haze);font-size:0.75rem;">-</span>';
    const pinnedBadge = p.pinned ? '<span style="background:var(--accent);color:#fff;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.68rem;margin-right:0.35rem;">置顶</span>' : '';
    return `
    <tr>
      <td>${renderOrderControls('projects', p.id, i, projects.length)}</td>
      <td><input type="checkbox" class="project-checkbox" value="${p.id}" onchange="updateProjectBatchBtn()" style="width:16px;height:16px;accent-color:var(--accent);"></td>
      <td class="editable-cell" data-value="${escAttr(p.title)}" onclick="makeProjectEditable(this, '${escAttr(p.id)}', 'title', this.dataset.value)">${pinnedBadge}${escText(p.title)}</td>
      <td>${approvalBadge}</td>
      <td class="editable-cell" onclick="makeSelectProjectCategory(this, '${escAttr(p.id)}', '${escAttr(p.category)}')">${escText(PROJECT_CATEGORIES[p.category] || p.category || '')}</td>
      <td class="editable-cell" onclick="makeSelectProjectStatus(this, '${escAttr(p.id)}', '${escAttr(p.status)}')"><span class="card-tag ${escAttr(String(p.status || '').replace(/[^A-Za-z0-9_-]/g, ''))}">${escText(PROJECT_STATUS_LABELS[p.status] || p.status || '')}</span></td>
      <td>作者${circlesCount} / 活动${eventsCount}</td>
      <td>${editableAuthors} <button class="btn-sm" style="font-size:0.7rem;padding:0.1rem 0.3rem;" onclick="manageEditableAuthors('projects','${p.id}')">管理</button></td>
      <td>
        <div class="table-actions">
          ${approveBtn}
          <button class="btn-sm btn-edit" onclick="manageProjectRelations('${p.id}')">关联</button>
          <button class="btn-sm btn-edit" onclick="editProject('${p.id}')">编辑</button>
          <button class="btn-sm btn-delete" onclick="deleteProject('${p.id}')">删除</button>
        </div>
      </td>
    </tr>
  `}).join('');
}

async function approveProject(id) {
  const result = await adminAPI('POST', `/api/admin/projects/${id}/approve`);
  if (result && result.success) { showToast('已批准', 'success'); loadProjects(); }
}

async function rejectProject(id) {
  const reason = await showReasonDialog();
  const result = await adminAPI('POST', `/api/admin/projects/${id}/reject`, { reason });
  if (result && result.success) { showToast('已拒绝', 'success'); loadProjects(); }
}

// Batch approve/reject projects
async function batchApproveProjects() {
  await runAdminBatchApproval('projects', 'approve', approvalPending('projects'), '企划', loadApprovalPage);
}

async function batchRejectProjects() {
  await runAdminBatchApproval('projects', 'reject', approvalPending('projects'), '企划', loadApprovalPage);
}

// Batch delete projects
function updateProjectBatchBtn() {
  const checked = document.querySelectorAll('.project-checkbox:checked');
  const btn = document.getElementById('projectsBatchDeleteBtn');
  if (btn) btn.style.display = checked.length > 0 ? 'inline-block' : 'none';
}

function toggleSelectAllProjects() {
  const selectAll = document.getElementById('projectsSelectAll');
  document.querySelectorAll('.project-checkbox').forEach(cb => cb.checked = selectAll.checked);
  updateProjectBatchBtn();
}

async function batchDeleteProjects() {
  const checked = document.querySelectorAll('.project-checkbox:checked');
  if (checked.length === 0) { showToast('请先选择要删除的企划', 'error'); return; }
  if (!await showConfirm(`确定删除选中的 ${checked.length} 个企划？此操作不可撤销。`, { danger: true })) return;

  let success = 0;
  for (const cb of checked) {
    const result = await adminAPI('DELETE', `/api/admin/projects/${cb.value}`);
    if (result && result.success) success++;
  }
  showToast(`已删除 ${success} 个企划`, 'success');
  loadProjects();
}

async function inlineUpdateProject(projectId, field, value) {
  await adminAPI('PUT', `/api/admin/projects/${projectId}`, { [field]: value, preserveApproval: true });
  showToast('已保存', 'success');
}

function makeProjectEditable(cell, projectId, field, currentValue) {
  if (cell.querySelector('input')) return;
  const original = cell.innerHTML;
  cell.innerHTML = `<input type="text" class="form-input" value="${escapeHtml(currentValue)}" style="padding:0.3rem 0.5rem;font-size:0.85rem;width:100%;">`;
  const input = cell.querySelector('input');
  input.focus();
  input.select();
  const save = async () => {
    const newValue = input.value;
    if (newValue !== currentValue) {
      await inlineUpdateProject(projectId, field, newValue);
    }
    loadProjects();
  };
  input.addEventListener('blur', save);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); if (e.key === 'Escape') { cell.innerHTML = original; } });
}

function makeSelectProjectCategory(cell, projectId, currentValue) {
  if (cell.querySelector('select')) return;
  const original = cell.innerHTML;
  const options = Object.entries(PROJECT_CATEGORIES).map(([k, v]) => `<option value="${k}" ${k === currentValue ? 'selected' : ''}>${v}</option>`).join('');
  cell.innerHTML = `<select class="form-input" style="padding:0.3rem 0.5rem;font-size:0.85rem;">${options}</select>`;
  const select = cell.querySelector('select');
  select.focus();
  const save = async () => {
    const newValue = select.value;
    if (newValue !== currentValue) {
      await inlineUpdateProject(projectId, 'category', newValue);
    }
    cell.innerHTML = original;
    loadProjects();
  };
  select.addEventListener('blur', save);
  select.addEventListener('change', () => select.blur());
}

function makeSelectProjectStatus(cell, projectId, currentValue) {
  if (cell.querySelector('select')) return;
  const original = cell.innerHTML;
  const options = Object.entries(PROJECT_STATUS_LABELS).map(([k, v]) => `<option value="${k}" ${k === currentValue ? 'selected' : ''}>${v}</option>`).join('');
  cell.innerHTML = `<select class="form-input" style="padding:0.3rem 0.5rem;font-size:0.85rem;">${options}</select>`;
  const select = cell.querySelector('select');
  select.focus();
  const save = async () => {
    const newValue = select.value;
    if (newValue !== currentValue) {
      await inlineUpdateProject(projectId, 'status', newValue);
    }
    cell.innerHTML = original;
    loadProjects();
  };
  select.addEventListener('blur', save);
  select.addEventListener('change', () => select.blur());
}

function filterProjects() {
  const search = document.getElementById('projectsSearch').value.toLowerCase();
  if (!search) { renderProjectsTable(adminProjectsData); return; }
  const filtered = adminProjectsData.filter(p =>
    p.title.toLowerCase().includes(search) ||
    (PROJECT_CATEGORIES[p.category] || '').includes(search) ||
    (p.description || '').toLowerCase().includes(search)
  );
  renderProjectsTable(filtered);
}

function renderAdminProjectJobRow(job) {
  const j = job || { title: '', count: 1 };
  return `<div class="admin-recruit-job" style="display:flex;gap:0.4rem;align-items:center;margin-bottom:0.35rem;">
    <input class="form-input admin-job-title" style="flex:1;min-width:0;" placeholder="职位名称" value="${escapeHtml(j.title || '')}">
    <input class="form-input admin-job-count" type="number" min="1" style="width:72px;" placeholder="人数" value="${j.count || 1}">
    <button type="button" class="btn-sm btn-delete" onclick="this.closest('.admin-recruit-job').remove()">删</button>
  </div>`;
}

function addAdminProjectJobRow() {
  const list = document.getElementById('pRecruitJobs');
  if (!list) return;
  list.insertAdjacentHTML('beforeend', renderAdminProjectJobRow({ title: '', count: 1 }));
}

function collectAdminProjectRecruitJobs() {
  return [...document.querySelectorAll('#pRecruitJobs .admin-recruit-job')].map(row => {
    const title = row.querySelector('.admin-job-title')?.value.trim() || '';
    const count = Math.max(1, parseInt(row.querySelector('.admin-job-count')?.value, 10) || 1);
    if (!title) return null;
    return { title, count };
  }).filter(Boolean);
}

function openProjectModal(project = null) {
  const isEdit = !!project;
  document.getElementById('modalTitle').textContent = isEdit ? '编辑企划' : '新增企划';
  document.getElementById('modalBody').innerHTML = `
    <div class="form-row">
      <div class="form-group">
        <label>企划名称 <span style="color:var(--accent)">*</span></label>
        <input class="form-input" id="pTitle" value="${escAttr(project?.title || '')}" required>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>分类</label>
        <select class="form-input" id="pCategory">
          ${Object.entries(PROJECT_CATEGORIES).map(([k, v]) =>
            `<option value="${k}" ${project?.category === k ? 'selected' : ''}>${v}</option>`
          ).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>状态</label>
        <select class="form-input" id="pStatus">
          ${Object.entries(PROJECT_STATUS_LABELS).map(([k, v]) =>
            `<option value="${k}" ${project?.status === k ? 'selected' : ''}>${v}</option>`
          ).join('')}
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>开始日期</label>
        <input type="date" class="form-input" id="pStartDate" value="${escAttr(project?.startDate || '')}">
      </div>
      <div class="form-group">
        <label>结束日期</label>
        <input type="date" class="form-input" id="pEndDate" value="${escAttr(project?.endDate || '')}">
      </div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>首页轮播</label>
        <select class="form-input" id="pCarouselMode">
          <option value="auto" ${!project?.carouselMode || project.carouselMode === 'auto' ? 'selected' : ''}>自动（按时间/状态）</option>
          <option value="show" ${project?.carouselMode === 'show' ? 'selected' : ''}>强制加入轮播</option>
          <option value="hide" ${project?.carouselMode === 'hide' ? 'selected' : ''}>关闭轮播显示</option>
        </select>
      </div>
      <div class="form-group">
        <label>轮播顺序</label>
        <input type="number" class="form-input" id="pCarouselOrder" value="${project?.carouselOrder ?? ''}" placeholder="数字越小越靠前">
      </div>
    </div>
    <p style="font-size:0.75rem;color:var(--haze);margin:-0.4rem 0 0.8rem;">
      自动：继续按企划时间自动显示；强制加入：即使不在自动范围也显示；关闭：以后台设置为准，自动规则仍保留。
    </p>
    <div class="form-group">
      <label>标签（逗号分隔）</label>
      <input class="form-input" id="pTags" value="${escAttr((project?.tags || []).join(', '))}" placeholder="游戏, 东方">
    </div>
    <div class="form-group">
      <label>描述</label>
      <textarea class="form-input" id="pDesc">${escText(project?.description || '')}</textarea>
    </div>
    <div class="form-group">
      <label>参与方式/联系方式</label>
      <textarea class="form-input" id="pContact">${escText(project?.contactInfo || '')}</textarea>
    </div>
    <div class="form-group">
      <label>联系方式类型</label>
      <select class="form-input" id="pContactType">
        ${adminContactOptions(project?.socialLinks)}
      </select>
    </div>
    <div class="form-group">
      <label>联系方式</label>
      <input class="form-input" id="pContactValue" value="${escAttr(adminContactValue(project?.socialLinks))}" placeholder="账号、群号或链接">
    </div>
    <div class="form-group">
      <label>显示名称（前台显示的中文）</label>
      <input class="form-input" id="pContactLabel" value="${escAttr(project?.socialLinks?.contactLabel || '')}" placeholder="如：QQ联系、加入QQ群">
    </div>
    <div class="form-group">
      <label>网站链接</label>
      <input class="form-input" id="pWebsite" value="${escAttr(project?.socialLinks?.website || '')}" placeholder="https://...">
    </div>
    <div class="form-group">
      <label>网站显示名称</label>
      <input class="form-input" id="pWebsiteLabel" value="${escAttr(project?.socialLinks?.websiteLabel || '')}" placeholder="如：访问官网、企划主页">
    </div>
    <div class="form-group">
      <label style="display:flex;align-items:center;gap:0.5rem;cursor:pointer;">
        <input type="checkbox" id="pPinned" style="width:16px;height:16px;accent-color:var(--accent);" ${project?.pinned ? 'checked' : ''}>
        置顶企划（前台列表置顶展示）
      </label>
    </div>
    <div class="form-group">
      <label style="display:flex;align-items:center;gap:0.5rem;cursor:pointer;">
        <input type="checkbox" id="pRecruitOn" style="width:16px;height:16px;accent-color:var(--accent);" ${project?.recruiting ? 'checked' : ''} onchange="document.getElementById('pRecruitFields').style.display=this.checked?'block':'none'">
        本企划正在招人
      </label>
      <div id="pRecruitFields" style="display:${project?.recruiting ? 'block' : 'none'};margin-top:0.6rem;">
        <div class="form-group" style="margin-bottom:0.5rem;">
          <label>招人说明（可选）</label>
          <textarea class="form-input" id="pRecruitNote" rows="2" placeholder="例如：长期招募，线上协作，按节点交付">${escapeHtml(project?.recruitNote || '')}</textarea>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label>招人职位</label>
          <div id="pRecruitJobs">
            ${(project?.recruitJobs || []).map(j => renderAdminProjectJobRow(j)).join('')}
          </div>
          <button type="button" class="btn-sm" style="background:var(--card);color:var(--ink);margin-top:0.4rem;" onclick="addAdminProjectJobRow()">+ 添加职位</button>
        </div>
      </div>
    </div>
    <div class="form-group">
      <label>首图（列表页封面图，仅限1张）</label>
      <div id="pCoverPreview" style="margin-bottom:0.5rem;">
        ${project?.coverImage ? `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(project.coverImage)}" style="width:120px;height:80px;object-fit:cover;border-radius:6px;">${removeImageButton()}</div>` : ''}
      </div>
      <input type="file" id="pCoverInput" accept="image/*" style="font-size:0.85rem;">
      <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
        <button type="button" class="btn-sm btn-edit" onclick="uploadProjectCover()">上传首图</button>
        <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageFromLibrary('project-cover')">从图片库选择</button>
      </div>
    </div>
    <div class="form-group">
      <label>详情图片（企划详情页展示，可多张）</label>
      <div id="pImagesPreview" style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.5rem;">
        ${(project?.images || []).map((img, i) => `
          <div style="position:relative;">
            <img src="${safeImgUrl(img)}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;">
            ${removeImageButton()}
          </div>
        `).join('')}
      </div>
      <input type="file" id="pImageInput" accept="image/*" multiple style="font-size:0.85rem;">
      <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
        <button type="button" class="btn-sm btn-edit" onclick="uploadProjectImages()">上传图片</button>
        <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageFromLibrary('project-images')">从图片库选择</button>
      </div>
    </div>
  `;

  document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
    const data = {
      title: document.getElementById('pTitle').value,
      category: document.getElementById('pCategory').value,
      status: document.getElementById('pStatus').value,
      startDate: document.getElementById('pStartDate').value,
      endDate: document.getElementById('pEndDate').value,
      carouselMode: document.getElementById('pCarouselMode').value,
      carouselOrder: document.getElementById('pCarouselOrder').value === '' ? null : Number(document.getElementById('pCarouselOrder').value),
      tags: document.getElementById('pTags').value.split(',').map(t => t.trim()).filter(Boolean),
      description: document.getElementById('pDesc').value,
      contactInfo: document.getElementById('pContact').value,
      socialLinks: adminCollectSocialLinks('p', project?.socialLinks),
      coverImage: document.querySelector('#pCoverPreview img')?.src || '',
      images: [...document.querySelectorAll('#pImagesPreview img')].map(img => img.src),
      pinned: !!document.getElementById('pPinned')?.checked,
      recruiting: !!document.getElementById('pRecruitOn')?.checked,
      recruitNote: (document.getElementById('pRecruitOn')?.checked ? (document.getElementById('pRecruitNote')?.value.trim() || '') : ''),
      recruitJobs: document.getElementById('pRecruitOn')?.checked ? collectAdminProjectRecruitJobs() : []
    };

    if (!data.title) { showToast('请填写企划名称', 'error'); return; }

    if (isEdit) {
      await adminAPI('PUT', `/api/admin/projects/${project.id}`, data);
    } else {
      await adminAPI('POST', '/api/admin/projects', data);
    }
    closeModal();
    loadProjects();
  });

  openModal();
}

async function editProject(id) {
  const projects = await adminAPI('GET', '/api/admin/projects');
  const project = projects.find(p => p.id === id);
  if (project) {
    openProjectModal(project);
  }
}

async function deleteProject(id) {
  if (!await showConfirm('确定要删除这个企划吗？', { danger: true })) return;
  await adminAPI('DELETE', `/api/admin/projects/${id}`);
  loadProjects();
}

async function manageProjectRelations(projectId) {
  const [projects, allCircles, allEvents] = await Promise.all([
    adminAPI('GET', '/api/admin/projects'),
    adminAPI('GET', '/api/admin/circles'),
    adminAPI('GET', '/api/admin/events')
  ]);
  const project = projects.find(p => p.id === projectId);
  if (!project) return;

  const relatedCircleIds = project.circles || [];
  const relatedEventIds = project.events || [];
  const relatedCircles = allCircles.filter(c => relatedCircleIds.includes(c.id));
  const otherCircles = allCircles.filter(c => !relatedCircleIds.includes(c.id));
  const relatedEvents = allEvents.filter(e => relatedEventIds.includes(e.id));
  const otherEvents = allEvents.filter(e => !relatedEventIds.includes(e.id));

  document.getElementById('modalTitle').textContent = `管理关联 — ${project.title}`;
  document.getElementById('modalBody').innerHTML = `
    <!-- 关联作者 -->
    <div style="margin-bottom:1.5rem;">
      <h4 style="font-size:0.95rem;margin-bottom:0.8rem;color:var(--accent);">已关联作者 (${relatedCircles.length})</h4>
      ${relatedCircles.length > 0 ? `
        <div style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.8rem;">
          ${relatedCircles.map(c => `
            <span style="display:inline-flex;align-items:center;gap:0.4rem;padding:0.3rem 0.7rem;background:rgba(233,69,96,0.06);border-radius:100px;font-size:0.8rem;">
              ${escText(c.name)}
              <button onclick="removeProjectCircle('${projectId}', '${c.id}')" style="background:none;border:none;color:var(--accent);cursor:pointer;font-size:0.9rem;padding:0 0.2rem;" title="移除">&times;</button>
            </span>
          `).join('')}
        </div>
      ` : '<p style="color:var(--haze);font-size:0.85rem;margin-bottom:0.8rem;">暂无关联作者</p>'}
      ${otherCircles.length > 0 ? `
        <div>
          <p style="font-size:0.8rem;color:var(--haze);margin-bottom:0.4rem;">勾选添加：</p>
          <input type="text" class="form-input" placeholder="搜索作者名称..." style="margin-bottom:0.5rem;padding:0.4rem 0.6rem;font-size:0.8rem;" oninput="filterProjectCirclesList(this.value)">
          <div id="projectCirclesList" style="max-height:180px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);">
            ${otherCircles.map(c => `
              <label class="project-circle-item" data-name="${(c.name || '').toLowerCase()}" style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0.6rem;border-bottom:1px solid var(--border);cursor:pointer;font-size:0.8rem;"
                     onmouseover="this.style.background='rgba(233,69,96,0.03)'" onmouseout="this.style.background='transparent'">
                <input type="checkbox" class="project-circle-checkbox" value="${c.id}" style="width:14px;height:14px;accent-color:var(--accent);">
                <span style="flex:1;">${escText(c.name)}</span>
              </label>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>

    <!-- 关联活动 -->
    <div style="margin-bottom:1rem;">
      <h4 style="font-size:0.95rem;margin-bottom:0.8rem;color:var(--accent-alt);">已关联活动 (${relatedEvents.length})</h4>
      ${relatedEvents.length > 0 ? `
        <table class="admin-table" style="margin-bottom:0;">
          <thead><tr><th>活动名称</th><th>日期</th><th>地点</th><th>操作</th></tr></thead>
          <tbody>
            ${relatedEvents.map(e => `
              <tr>
                <td>${escText(e.title)}</td>
                <td>${e.date || '-'}</td>
                <td>${e.location || '-'}</td>
                <td><button class="btn-sm btn-delete" onclick="removeProjectEvent('${projectId}', '${e.id}')">移除</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<p style="color:var(--haze);font-size:0.85rem;">暂无关联活动</p>'}
      ${otherEvents.length > 0 ? `
        <div style="margin-top:0.8rem;">
          <p style="font-size:0.8rem;color:var(--haze);margin-bottom:0.4rem;">勾选添加：</p>
          <div style="max-height:150px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);">
            ${otherEvents.map(e => `
              <label style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0.6rem;border-bottom:1px solid var(--border);cursor:pointer;font-size:0.8rem;"
                     onmouseover="this.style.background='rgba(233,69,96,0.03)'" onmouseout="this.style.background='transparent'">
                <input type="checkbox" class="project-event-checkbox" value="${e.id}" style="width:14px;height:14px;accent-color:var(--accent);">
                <span style="flex:1;">${escText(e.title)}</span>
                <span style="color:var(--haze);">${e.date || ''}</span>
              </label>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;

  document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
    const checkedCircleIds = [...document.querySelectorAll('.project-circle-checkbox:checked')].map(cb => cb.value);
    const checkedEventIds = [...document.querySelectorAll('.project-event-checkbox:checked')].map(cb => cb.value);
    const updatedCircles = [...new Set([...relatedCircleIds, ...checkedCircleIds])];
    const updatedEvents = [...new Set([...relatedEventIds, ...checkedEventIds])];
    await adminAPI('PUT', `/api/admin/projects/${projectId}`, { ...project, circles: updatedCircles, events: updatedEvents });
    closeModal();
    loadProjects();
  });

  openModal();
}

async function removeProjectCircle(projectId, circleId) {
  try {
    const projects = await adminAPI('GET', '/api/admin/projects');
    const project = projects.find(p => p.id === projectId);
    if (!project) { showToast('企划未找到', 'error'); return; }
    const updatedCircles = (project.circles || []).filter(id => id !== circleId);
    const result = await adminAPI('PUT', `/api/admin/projects/${projectId}`, { ...project, circles: updatedCircles });
    if (result && !result.error) {
      manageProjectRelations(projectId);
    } else {
      showToast('移除失败: ' + (result.error || '未知错误'), 'error');
    }
  } catch (e) {
    showToast('移除失败: ' + e.message, 'error');
  }
}

async function removeProjectEvent(projectId, eventId) {
  try {
    const projects = await adminAPI('GET', '/api/admin/projects');
    const project = projects.find(p => p.id === projectId);
    if (!project) { showToast('企划未找到', 'error'); return; }
    const updatedEvents = (project.events || []).filter(id => id !== eventId);
    const result = await adminAPI('PUT', `/api/admin/projects/${projectId}`, { ...project, events: updatedEvents });
    if (result && !result.error) {
      manageProjectRelations(projectId);
    } else {
      showToast('移除失败: ' + (result.error || '未知错误'), 'error');
    }
  } catch (e) {
    showToast('移除失败: ' + e.message, 'error');
  }
}

async function uploadProjectCover() {
  const input = document.getElementById('pCoverInput');
  const preview = document.getElementById('pCoverPreview');
  if (!input.files.length) { showToast('请选择首图', 'error'); return; }
  const res = await uploadImage(input.files[0]);
  if (res.url) {
    preview.innerHTML = `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(res.url)}" style="width:120px;height:80px;object-fit:cover;border-radius:6px;">${removeImageButton()}</div>`;
  }
  input.value = '';
}

async function uploadProjectImages() {
  await uploadImagesToField('pImageInput', 'pImagesPreview');
}

// ===== Categories =====
let currentCategories = null;

async function loadCategories() {
  try {
    currentCategories = await adminAPI('GET', '/api/admin/categories');
    renderCategories();
  } catch (e) {
    document.getElementById('categoriesContent').innerHTML =
      '<div class="empty-state"><div class="icon">!</div><p>加载失败</p></div>';
  }
}

let currentCatTab = 'works';

function saveCurrentTabEdits() {
  if (!currentCategories) return;
  const types = currentCatTab === 'works'
    ? ['works', 'workStatus']
    : currentCatTab === 'circles'
    ? ['circleCategories']
    : currentCatTab === 'events'
    ? ['eventStatus']
    : currentCatTab === 'updates'
    ? ['updateCategories', 'updateStatus']
    : ['projects', 'projectStatus'];
  types.forEach(type => {
    const container = document.querySelector(`[id$="${type}List"], [id$="${type}StatusList"]`) || document.getElementById('categoriesContent');
    const groups = container ? container.querySelectorAll(':scope > div[data-parent], :scope > div > div[data-parent], :scope > div') : [];
    const oldItems = currentCategories[type] || [];
    const items = [];
    // Read by grouping inputs per category item
    const allInputs = document.querySelectorAll(`[data-type="${type}"]`);
    const fieldsPerItem = 5; // id, name, nameEn, nameJa, nameKo
    for (let i = 0; i < allInputs.length; i += fieldsPerItem) {
      const id = allInputs[i].value.trim();
      const name = allInputs[i + 1].value.trim();
      if (id && name) {
        const nameEn = (allInputs[i + 2]?.value || '').trim();
        const nameJa = (allInputs[i + 3]?.value || '').trim();
        const nameKo = (allInputs[i + 4]?.value || '').trim();
        const existing = oldItems.find(o => o.id === id) || {};
        items.push({ ...existing, id, name, nameEn, nameJa, nameKo, order: i / fieldsPerItem });
      }
    }
    currentCategories[type] = items;
  });
}

function switchCatTab(tab) {
  // Save current tab's edits before switching
  saveCurrentTabEdits();
  currentCatTab = tab;
  document.querySelectorAll('[data-cattab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cattab === tab);
  });
  renderCategories();
}

function renderCategories() {
  if (!currentCategories) return;
  const container = document.getElementById('categoriesContent');

  function renderCategoryItems(items, type) {
    return items.map((cat, i) => `
      <div style="border:1px solid var(--border);border-radius:var(--radius-sm);padding:0.5rem;margin-bottom:0.5rem;">
        <div style="display:flex;gap:0.5rem;align-items:center;margin-bottom:0.3rem;">
          <div style="display:flex;gap:2px;">
            <button class="btn-sm" onclick="reorderCategory('${type}', ${i}, -1)" ${i === 0 ? 'disabled style="opacity:0.3"' : ''}>↑</button>
            <button class="btn-sm" onclick="reorderCategory('${type}', ${i}, 1)" ${i === items.length - 1 ? 'disabled style="opacity:0.3"' : ''}>↓</button>
          </div>
          <input class="form-input" value="${cat.id}" data-field="id" data-index="${i}" data-type="${type}" style="flex:1;" placeholder="ID">
          <input class="form-input" value="${escapeHtml(cat.name || '')}" data-field="name" data-index="${i}" data-type="${type}" style="flex:2;" placeholder="中文名称">
          <button class="btn-sm btn-delete" onclick="removeCategory('${type}', ${i})">删除</button>
        </div>
        <div style="display:flex;gap:0.5rem;padding-left:3.5rem;">
          <input class="form-input" value="${escapeHtml(cat.nameEn || '')}" data-field="nameEn" data-index="${i}" data-type="${type}" style="flex:1;font-size:0.8rem;padding:0.25rem 0.4rem;" placeholder="English">
          <input class="form-input" value="${escapeHtml(cat.nameJa || '')}" data-field="nameJa" data-index="${i}" data-type="${type}" style="flex:1;font-size:0.8rem;padding:0.25rem 0.4rem;" placeholder="日本語">
          <input class="form-input" value="${escapeHtml(cat.nameKo || '')}" data-field="nameKo" data-index="${i}" data-type="${type}" style="flex:1;font-size:0.8rem;padding:0.25rem 0.4rem;" placeholder="한국어">
        </div>
      </div>
    `).join('');
  }

  if (currentCatTab === 'works') {
    container.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;">
        <div class="admin-card">
          <h3 style="margin-bottom:1rem;color:var(--accent);">作品分类</h3>
          <p style="color:var(--haze);font-size:0.8rem;margin-bottom:0.8rem;">用于周边概览页面的作品分类筛选</p>
          <div id="worksCategoriesList">
            ${renderCategoryItems(currentCategories.works, 'works')}
          </div>
          <button class="btn-sm btn-edit" onclick="addCategory('works')" style="margin-top:0.5rem;">+ 添加分类</button>
        </div>
        <div class="admin-card">
          <h3 style="margin-bottom:1rem;color:#2ecc71;">作品状态</h3>
          <p style="color:var(--haze);font-size:0.8rem;margin-bottom:0.8rem;">用于周边概览页面的状态筛选</p>
          <div id="workStatusList">
            ${renderCategoryItems(currentCategories.workStatus, 'workStatus')}
          </div>
          <button class="btn-sm btn-edit" onclick="addCategory('workStatus')" style="margin-top:0.5rem;">+ 添加状态</button>
        </div>
      </div>
    `;
  } else if (currentCatTab === 'circles') {
    container.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr;gap:1.5rem;">
        <div class="admin-card">
          <h3 style="margin-bottom:1rem;color:#9b59b6;">作者分类</h3>
          <p style="color:var(--haze);font-size:0.8rem;margin-bottom:0.8rem;">用于同人作者页面的分类筛选</p>
          <div id="circleCategoriesList">
            ${renderCategoryItems(currentCategories.circleCategories || [], 'circleCategories')}
          </div>
          <button class="btn-sm btn-edit" onclick="addCategory('circleCategories')" style="margin-top:0.5rem;">+ 添加分类</button>
        </div>
      </div>
    `;
  } else if (currentCatTab === 'events') {
    container.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr;gap:1.5rem;">
        <div class="admin-card">
          <h3 style="margin-bottom:1rem;color:#3498db;">活动状态</h3>
          <p style="color:var(--haze);font-size:0.8rem;margin-bottom:0.8rem;">用于近期活动页面的状态筛选和显示</p>
          <div id="eventStatusList">
            ${renderCategoryItems(currentCategories.eventStatus || [], 'eventStatus')}
          </div>
          <button class="btn-sm btn-edit" onclick="addCategory('eventStatus')" style="margin-top:0.5rem;">+ 添加状态</button>
        </div>
      </div>
    `;
  } else if (currentCatTab === 'projects') {
    container.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;">
        <div class="admin-card">
          <h3 style="margin-bottom:1rem;color:var(--accent-alt);">企划分类</h3>
          <p style="color:var(--haze);font-size:0.8rem;margin-bottom:0.8rem;">用于同人企划页面的分类筛选</p>
          <div id="projectsCategoriesList">
            ${renderCategoryItems(currentCategories.projects, 'projects')}
          </div>
          <button class="btn-sm btn-edit" onclick="addCategory('projects')" style="margin-top:0.5rem;">+ 添加分类</button>
        </div>
        <div class="admin-card">
          <h3 style="margin-bottom:1rem;color:#f39c12;">企划状态</h3>
          <p style="color:var(--haze);font-size:0.8rem;margin-bottom:0.8rem;">用于同人企划页面的状态筛选</p>
          <div id="projectStatusList">
            ${renderCategoryItems(currentCategories.projectStatus, 'projectStatus')}
          </div>
          <button class="btn-sm btn-edit" onclick="addCategory('projectStatus')" style="margin-top:0.5rem;">+ 添加状态</button>
        </div>
      </div>
    `;
  } else if (currentCatTab === 'updates') {
    container.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;">
        <div class="admin-card">
          <h3 style="margin-bottom:1rem;color:#e67e22;">动态分类</h3>
          <p style="color:var(--haze);font-size:0.8rem;margin-bottom:0.8rem;">用于同人动态页面的分类筛选</p>
          <div id="updateCategoriesList">
            ${renderCategoryItems(currentCategories.updateCategories || [], 'updateCategories')}
          </div>
          <button class="btn-sm btn-edit" onclick="addCategory('updateCategories')" style="margin-top:0.5rem;">+ 添加分类</button>
        </div>
        <div class="admin-card">
          <h3 style="margin-bottom:1rem;color:#3498db;">动态状态</h3>
          <p style="color:var(--haze);font-size:0.8rem;margin-bottom:0.8rem;">用于同人动态页面的状态筛选</p>
          <div id="updateStatusList">
            ${renderCategoryItems(currentCategories.updateStatus || [], 'updateStatus')}
          </div>
          <button class="btn-sm btn-edit" onclick="addCategory('updateStatus')" style="margin-top:0.5rem;">+ 添加状态</button>
        </div>
      </div>
    `;
  }
  container.innerHTML += '<p style="color:var(--haze);font-size:0.8rem;margin-top:1rem;">提示：ID 用于系统内部标识（英文小写），名称用于前台显示。使用上下箭头调整排序。修改后请点击右上角"保存更改"。</p>';
}

function reorderCategory(type, index, direction) {
  saveCurrentTabEdits();
  const items = currentCategories[type];
  const newIndex = index + direction;
  if (newIndex < 0 || newIndex >= items.length) return;
  [items[index], items[newIndex]] = [items[newIndex], items[index]];
  // Update order values
  items.forEach((item, i) => item.order = i);
  renderCategories();
}

function addCategory(type) {
  saveCurrentTabEdits();
  currentCategories[type].push({ id: '', name: '' });
  renderCategories();
}

function removeCategory(type, index) {
  saveCurrentTabEdits();
  currentCategories[type].splice(index, 1);
  renderCategories();
}

async function saveCategories() {
  // Save current tab's edits first
  saveCurrentTabEdits();

  try {
    const result = await adminAPI('PUT', '/api/admin/categories', currentCategories);
    if (result && result.success) {
      showToast('分类保存成功', 'success');
      // Reload categories from server to update admin variables
      await loadCategoriesFromAPI();
      // Re-render current page to reflect new categories
      if (currentPage === 'works') renderWorksTable(adminWorksData);
      else if (currentPage === 'projects') renderProjectsTable(adminProjectsData);
    } else {
      showToast('保存失败: ' + (result.error || '未知错误'), 'error');
    }
  } catch (e) {
    showToast('保存失败: ' + e.message, 'error');
  }
}

function showToast(message, type = 'info') {
  let toast = document.getElementById('adminToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'adminToast';
    toast.style.cssText = 'position:fixed;bottom:2rem;right:2rem;padding:1rem 1.5rem;border-radius:8px;font-size:0.9rem;z-index:9999;transition:all 0.3s;transform:translateY(100px);opacity:0;';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.background = type === 'success' ? '#2ecc71' : '#e94560';
  toast.style.color = 'white';
  requestAnimationFrame(() => {
    toast.style.transform = 'translateY(0)';
    toast.style.opacity = '1';
    setTimeout(() => {
      toast.style.transform = 'translateY(100px)';
      toast.style.opacity = '0';
    }, 3000);
  });
}

// ===== Image Manager =====
let adminGlobalSearchTimer = null;
async function searchAdminGlobal(query) {
  const box = document.getElementById('adminGlobalSearchResults');
  if (!box) return;
  const q = String(query || '').trim();
  if (!q) { box.style.display = 'none'; box.innerHTML = ''; return; }
  try {
    const data = await adminAPI('GET', '/api/admin/search?q=' + encodeURIComponent(q));
    const groups = [
      ['works', '作品'], ['events', '活动'], ['circles', '作者'],
      ['projects', '企划'], ['updates', '动态']
    ];
    const rows = groups.flatMap(([key, label]) => (data?.[key] || []).map(item => ({ ...item, label })));
    if (!rows.length) {
      box.innerHTML = '<div style="padding:0.7rem;color:var(--haze);font-size:0.8rem;">没有找到匹配内容</div>';
    } else {
      box.innerHTML = rows.map(item => `<button type="button" onclick="adminGlobalGo('${escAttr(item.type)}','${escAttr(item.id)}')" style="display:flex;width:100%;align-items:center;gap:0.6rem;padding:0.55rem 0.6rem;border:0;border-radius:7px;background:transparent;text-align:left;cursor:pointer;" onmouseover="this.style.background='var(--paper)'" onmouseout="this.style.background='transparent'">
        <span style="font-size:0.68rem;color:var(--haze);min-width:2.2rem;">${item.label}</span>
        <b style="font-size:0.8rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escText(item.title)}</b>
        ${item.subtitle ? `<small style="color:var(--haze);font-size:0.7rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escText(item.subtitle)}</small>` : ''}
      </button>`).join('');
    }
    box.style.display = 'block';
  } catch (e) {
    box.innerHTML = '<div style="padding:0.7rem;color:var(--accent);font-size:0.8rem;">搜索失败，请稍后重试</div>';
    box.style.display = 'block';
  }
}
function adminGlobalGo(type, id) {
  const box = document.getElementById('adminGlobalSearchResults');
  if (box) box.style.display = 'none';
  const pageMap = { works: 'works', events: 'events', circles: 'circles', projects: 'projects', updates: 'updates' };
  const fnMap = { works: 'editWork', events: 'editEvent', circles: 'editCircle', projects: 'editProject', updates: 'editUpdate' };
  navigateTo(pageMap[type] || 'dashboard');
  const fn = window[fnMap[type]];
  if (typeof fn === 'function') setTimeout(() => fn(id), 120);
}
document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('adminGlobalSearch');
  if (!input) return;
  input.addEventListener('input', () => {
    clearTimeout(adminGlobalSearchTimer);
    adminGlobalSearchTimer = setTimeout(() => searchAdminGlobal(input.value), 250);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const box = document.getElementById('adminGlobalSearchResults');
      if (box) box.style.display = 'none';
    }
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.header-search')) {
      const box = document.getElementById('adminGlobalSearchResults');
      if (box) box.style.display = 'none';
    }
  });
});

// ===== Image Manager =====
function batchUploadImages() {
  document.getElementById('batchUploadInput').click();
}

async function handleBatchUpload(input) {
  if (!input.files.length) return;
  const files = Array.from(input.files);
  let uploaded = 0;
  for (const file of files) {
    const res = await uploadImage(file);
    if (res.url) uploaded++;
  }
  input.value = '';
  showToast(`成功上传 ${uploaded} 张图片`, 'success');
  loadImages();
}

async function loadImages() {
  try {
    let images = await adminAPI('GET', '/api/admin/images');
    const gallery = document.getElementById('imageGallery');
    if (!images || images.length === 0) {
      gallery.innerHTML = '<p style="color:var(--haze);grid-column:1/-1;text-align:center;padding:2rem;">暂无已上传的图片</p>';
      document.getElementById('batchDeleteImagesBtn').style.display = 'none';
      return;
    }
    // Apply search filter (name or uploader)
    const search = (document.getElementById('imageSearchInput')?.value || '').toLowerCase().trim();
    if (search) {
      images = images.filter(img => img.name.toLowerCase().includes(search) || (img.uploader || '').toLowerCase().includes(search));
    }
    if (images.length === 0) {
      gallery.innerHTML = '<p style="color:var(--haze);grid-column:1/-1;text-align:center;padding:2rem;">未找到匹配的图片</p>';
      document.getElementById('batchDeleteImagesBtn').style.display = 'none';
      return;
    }
    // Apply sorting
    const sortVal = document.getElementById('imageSortSelect')?.value || 'time-desc';
    if (sortVal === 'time-asc') {
      images.sort((a, b) => new Date(a.time) - new Date(b.time));
    } else if (sortVal === 'size-desc') {
      images.sort((a, b) => (b.size || 0) - (a.size || 0));
    } else if (sortVal === 'size-asc') {
      images.sort((a, b) => (a.size || 0) - (b.size || 0));
    } else if (sortVal === 'name-asc') {
      images.sort((a, b) => a.name.localeCompare(b.name));
    }
    // else 'time-desc' is default from API
    gallery.innerHTML = images.map(img => {
      const sizeMB = img.size ? (img.size / 1024 / 1024).toFixed(2) : '?';
      const uploadDate = img.uploadedAt ? new Date(img.uploadedAt).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }) : '';
      const uploader = img.uploader || '';
      return `
      <div style="position:relative;border-radius:8px;overflow:hidden;border:1px solid var(--border);background:var(--paper);">
        <input type="checkbox" class="image-checkbox" value="${img.name}" style="position:absolute;top:6px;left:6px;z-index:2;width:16px;height:16px;accent-color:var(--accent);cursor:pointer;" onchange="updateImageBatchBtn()">
        <img src="${safeImgUrl(img.url)}" alt="${escAttr(img.name)}" style="width:100%;height:120px;object-fit:cover;display:block;cursor:pointer;" data-url="${safeImgUrl(img.url)}" onclick="copyImageUrl(this.dataset.url)" title="点击复制链接">
        <div style="padding:0.4rem 0.5rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:0.65rem;color:var(--haze);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;">${escText(img.name)}</span>
            <button onclick="deleteImage(${jsArg(img.name)})" style="background:none;border:none;color:var(--accent);cursor:pointer;font-size:0.8rem;padding:0 0.3rem;" title="删除">&times;</button>
          </div>
          <div style="font-size:0.6rem;color:var(--haze);margin-top:0.15rem;">${sizeMB} MB</div>
          ${(img.usedBy && img.usedBy.length)
            ? `<div title="${escAttr(img.usedBy.join('、'))}" style="font-size:0.6rem;color:#2e7d32;margin-top:0.1rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">使用中 · ${img.usedBy.length} 处</div>`
            : '<div style="font-size:0.6rem;color:var(--haze);margin-top:0.1rem;">未使用</div>'}
          ${uploader ? '<div style="font-size:0.6rem;color:var(--accent-alt);margin-top:0.1rem;">' + escapeHtml(uploader) + (uploadDate ? ' · ' + uploadDate : '') + '</div>' : ''}
        </div>
      </div>`;
    }).join('');
  } catch (e) {
    document.getElementById('imageGallery').innerHTML = '<p style="color:var(--haze);grid-column:1/-1;text-align:center;padding:2rem;">加载失败</p>';
  }
}

function updateImageBatchBtn() {
  const checked = document.querySelectorAll('.image-checkbox:checked');
  const btn = document.getElementById('batchDeleteImagesBtn');
  btn.style.display = checked.length > 0 ? 'inline-flex' : 'none';
  btn.textContent = checked.length > 0 ? `删除 ${checked.length} 张` : '批量删除';
}

async function batchDeleteImages() {
  const checked = document.querySelectorAll('.image-checkbox:checked');
  if (checked.length === 0) return;
  const count = checked.length;
  if (!await showConfirm(`确定要删除选中的 ${count} 张图片吗？此操作不可撤销。`, { danger: true })) return;

  let deleted = 0;
  for (const cb of checked) {
    const result = await adminAPI('DELETE', `/api/admin/images/${cb.value}`);
    if (result && result.success) deleted++;
  }
  showToast(`已删除 ${deleted} 张图片`, 'success');
  loadImages();
}

function copyImageUrl(url) {
  const fullUrl = location.origin + url;
  navigator.clipboard.writeText(fullUrl).then(() => {
    showToast('链接已复制', 'success');
  }).catch(() => {
    prompt('复制此链接:', fullUrl);
  });
}

async function deleteImage(filename) {
  if (!await showConfirm(`确定要删除图片 ${filename} 吗？`, { danger: true })) return;
  const result = await adminAPI('DELETE', `/api/admin/images/${filename}`);
  if (result && result.success) {
    showToast('图片已移入回收站', 'success');
    loadImages();
  } else {
    showToast(result?.error || '删除失败', 'error');
  }
}

async function cleanupUnusedImages() {
  try {
    // First, get preview of unused images
    const preview = await adminAPI('GET', '/api/admin/images/unused');
    if (!preview || preview.error) {
      showToast('查询失败: ' + (preview.error || '未知错误'), 'error');
      return;
    }

    if (preview.count === 0) {
      showToast('没有未使用的图片', 'success');
      return;
    }

    // Show preview modal
    document.getElementById('modalTitle').textContent = '清理未使用图片';
    document.getElementById('modalBody').innerHTML = `
      <p style="margin-bottom:1rem;">共 ${preview.total} 张图片，其中 <strong style="color:var(--accent);">${preview.count} 张</strong> 未在任何作品、活动、公告、页面设置或摊位中引用：</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:0.6rem;max-height:300px;overflow-y:auto;padding:0.5rem;border:1px solid var(--border);border-radius:var(--radius-sm);">
        ${preview.unused.map(img => `
          <div style="border-radius:6px;overflow:hidden;border:1px solid var(--border);background:var(--paper);">
            <img src="${safeImgUrl(img.url)}" alt="${escAttr(img.name)}" style="width:100%;height:80px;object-fit:cover;display:block;">
            <div style="padding:0.2rem 0.3rem;font-size:0.6rem;color:var(--haze);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escAttr(img.name)}">${escText(img.name)}</div>
          </div>
        `).join('')}
      </div>
      <p style="margin-top:1rem;color:var(--accent);font-size:0.85rem;">图片会移动到回收站，可在「回收站」中恢复；不会直接删除原图。</p>
    `;
    document.getElementById('modalSave').textContent = `移到回收站 (${preview.count})`;
    document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
      const result = await adminAPI('POST', '/api/admin/images/cleanup');
      if (result && result.success) {
        showToast(`已移动 ${result.trashed} 张图片到回收站`, 'success');
        closeModal();
        document.getElementById('modalSave').textContent = '保存';
        loadImages();
      } else {
        showToast('清理失败: ' + (result.error || '未知错误'), 'error');
      }
    });
    openModal();
  } catch (e) {
    showToast('查询失败: ' + e.message, 'error');
  }
}

async function showImageTrash() {
  try {
    const data = await adminAPI('GET', '/api/admin/images/trash');
    const items = (data && data.items) || [];
    document.getElementById('modalTitle').textContent = '图片回收站';
    document.getElementById('modalBody').innerHTML = items.length === 0
      ? '<p style="color:var(--haze);padding:1rem 0;">回收站是空的。</p>'
      : `<p style="margin-bottom:0.8rem;color:var(--haze);font-size:0.85rem;">共 ${items.length} 张。恢复后会回到 /uploads/，彻底删除不可撤销。</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:0.6rem;max-height:360px;overflow-y:auto;padding:0.5rem;border:1px solid var(--border);border-radius:var(--radius-sm);">
          ${items.map(it => `
            <div style="border:1px solid var(--border);border-radius:6px;overflow:hidden;background:var(--paper);">
              <div style="height:80px;display:flex;align-items:center;justify-content:center;color:var(--haze);font-size:0.7rem;padding:0.3rem;text-align:center;word-break:break-all;">${escText(it.original)}</div>
              <div style="display:flex;gap:0.2rem;padding:0.3rem;">
                <button class="btn-sm btn-edit" style="flex:1;" onclick="restoreTrashImage(${jsArg(it.stored)})">恢复</button>
                <button class="btn-sm btn-delete" onclick="purgeTrashImage(${jsArg(it.stored)})">彻底删</button>
              </div>
            </div>
          `).join('')}
        </div>`;
    document.getElementById('modalSave').textContent = '关闭';
    document.getElementById('modalSave').onclick = () => { closeModal(); document.getElementById('modalSave').textContent = '保存'; };
    openModal();
  } catch (e) {
    showToast('读取回收站失败: ' + e.message, 'error');
  }
}

async function restoreTrashImage(stored) {
  const result = await adminAPI('POST', `/api/admin/images/trash/${encodeURIComponent(stored)}/restore`);
  if (result && result.success) {
    showToast('已恢复 ' + result.name, 'success');
    showImageTrash();
    loadImages();
  } else {
    showToast(result?.error || '恢复失败', 'error');
  }
}

async function purgeTrashImage(stored) {
  if (!await showConfirm('彻底删除后无法恢复，确定吗？', { danger: true, title: '彻底删除图片' })) return;
  const result = await adminAPI('DELETE', `/api/admin/images/trash/${encodeURIComponent(stored)}`);
  if (result && result.success) {
    showToast('已彻底删除', 'success');
    showImageTrash();
  } else {
    showToast(result?.error || '删除失败', 'error');
  }
}

// ===== Settings =====
let currentSettings = null;

async function loadSettings() {
  try {
    currentSettings = await fetch('/api/settings').then(r => r.json());
    if (!currentSettings.pages) currentSettings.pages = {};
    renderSettings();
  } catch (e) {
    document.getElementById('settingsContent').innerHTML =
      '<div class="empty-state"><div class="icon">!</div><p>加载失败</p></div>';
  }
}

function settingLangFields(key, fields) {
  const langs = [['En', 'English'], ['Ja', '日本語'], ['Ko', '한국어']];
  return `<details style="margin-top:1rem;border:1px solid var(--border);border-radius:8px;padding:0.6rem 0.8rem;">
    <summary style="cursor:pointer;font-size:0.85rem;color:var(--accent-alt);">多语言版本（${langs.map(x => x[1]).join(' / ')}）</summary>
    ${fields.map(([field, label]) => langs.map(([suffix, langName]) => `
      <div class="form-group" style="margin-top:0.6rem;">
        <label>${label} · ${langName}</label>
        <input class="form-input" id="setting_${key}_${field}${suffix}" value="${escAttr(currentSettings.pages?.[key]?.[field + suffix] || '')}">
      </div>`).join('')).join('')}
  </details>`;
}

function renderSettings() {
  if (!currentSettings) return;
  const container = document.getElementById('settingsContent');
  const pages = currentSettings.pages;
  const site = currentSettings.site || {};

  const tabs = [
    { key: 'site', name: '网站设置' },
    { key: 'works', name: '周边概览' },
    { key: 'events', name: '近期活动' },
    { key: 'circles', name: '同人作者' },
    { key: 'projects', name: '同人企划' },
    { key: 'updates', name: '同人动态' },
    { key: 'about', name: '关于我们' },
    { key: 'author', name: '作者设置' }
  ];

  container.innerHTML = `
    <div class="view-toggle" style="margin-bottom:1rem;">
      ${tabs.map((t, i) => `
        <button class="view-btn ${i === 0 ? 'active' : ''}" data-settingpage="${t.key}" onclick="switchSettingsTab('${t.key}')">${t.name}</button>
      `).join('')}
    </div>

    <!-- Site Settings -->
    <div id="settings-site" class="settings-tab" style="display:block;">
      <div class="admin-card">
        <h3 style="margin-bottom:1rem;">网站基本设置</h3>
        <div class="form-row">
          <div class="form-group">
            <label>Logo图标文字</label>
            <input class="form-input" id="setting_site_logoText" value="${escAttr(site.logoText || 'F7')}" placeholder="F7">
            <p style="color:var(--haze);font-size:0.75rem;margin-top:0.3rem;">显示在左上角图标内的文字（1-2个字符）</p>
          </div>
          <div class="form-group">
            <label>品牌名称</label>
            <input class="form-input" id="setting_site_brandName" value="${escAttr(site.brandName || 'f7goods')}" placeholder="f7goods">
            <p style="color:var(--haze);font-size:0.75rem;margin-top:0.3rem;">显示在Logo图标右边的文字</p>
          </div>
        </div>
        <div class="form-group">
          <label>网站图标 (Favicon)</label>
          <div id="faviconPreview" style="margin-bottom:0.5rem;">
            ${site.favicon ? `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(site.favicon)}" style="width:48px;height:48px;object-fit:cover;border-radius:8px;border:1px solid var(--border);"><button onclick="removeFavicon()" style="position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;background:var(--accent);color:white;border:none;font-size:9px;cursor:pointer;line-height:1;">&times;</button></div>` : '<span style="color:var(--haze);font-size:0.85rem;">未设置</span>'}
          </div>
          <input type="file" id="faviconInput" accept="image/*" style="font-size:0.85rem;">
          <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
            <button type="button" class="btn-sm btn-edit" onclick="uploadFavicon()">上传图标</button>
            <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickFaviconFromLibrary()">从图片库选择</button>
          </div>
          <p style="color:var(--haze);font-size:0.75rem;margin-top:0.3rem;">建议使用 32x32 或 64x64 的 PNG 图片</p>
        </div>
      </div>

      <!-- Footer Settings -->
      <div class="admin-card" style="margin-top:1.5rem;">
        <h3 style="margin-bottom:1rem;">底栏设置</h3>
        <div class="form-group">
          <label>底栏描述</label>
          <textarea class="form-input" id="setting_footer_description" style="min-height:80px;">${escText(currentSettings.footer?.description || '')}</textarea>
        </div>
        <div class="form-row">
          <div class="form-group"><label>底栏描述 · English</label><input class="form-input" id="setting_footer_descriptionEn" value="${escAttr(currentSettings.footer?.descriptionEn || '')}"></div>
          <div class="form-group"><label>底栏描述 · 日本語</label><input class="form-input" id="setting_footer_descriptionJa" value="${escAttr(currentSettings.footer?.descriptionJa || '')}"></div>
          <div class="form-group"><label>底栏描述 · 한국어</label><input class="form-input" id="setting_footer_descriptionKo" value="${escAttr(currentSettings.footer?.descriptionKo || '')}"></div>
        </div>
        <div class="form-group">
          <label>社交链接</label>
          <div id="socialLinksContainer">
            ${(currentSettings.footer?.socialLinks || []).map((link, i) => `
              <div style="display:flex;gap:0.5rem;margin-bottom:0.5rem;align-items:center;" class="social-link-row">
                <input class="form-input social-icon" value="${escAttr(link.icon || '')}" style="width:50px;text-align:center;" placeholder="图标">
                <input class="form-input social-name" value="${escAttr(link.name || '')}" style="flex:1;" placeholder="名称">
                <input class="form-input social-url" value="${escAttr(link.url || '')}" style="flex:2;" placeholder="链接">
                <button class="btn-sm btn-delete" onclick="this.parentElement.remove()">删除</button>
              </div>
            `).join('')}
          </div>
          <button class="btn-sm btn-edit" onclick="addSocialLink()" style="margin-top:0.5rem;">+ 添加链接</button>
        </div>
      </div>
    </div>

    ${Object.entries({works:'周边概览', events:'近期活动', circles:'同人作者', projects:'同人企划', updates:'同人动态', about:'关于我们'}).map(([key, name]) => `
      <div id="settings-${key}" class="settings-tab" style="display:none;">
        <div class="admin-card">
          <h3 style="margin-bottom:1rem;">${name}页面设置</h3>
          ${key === 'about' ? `
            <div class="form-group">
              <label>顶部标题</label>
              <input class="form-input" id="setting_${key}_heroTitle" value="${escAttr(pages[key]?.heroTitle || '')}">
            </div>
            <div class="form-group">
              <label>顶部副标题</label>
              <input class="form-input" id="setting_${key}_heroSubtitle" value="${escAttr(pages[key]?.heroSubtitle || '')}">
            </div>
            <div class="form-group">
              <label>顶部背景图</label>
              <div id="setting_${key}_heroBgPreview" style="margin-bottom:0.5rem;">
                ${pages[key]?.heroBg ? `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(pages[key].heroBg)}" style="width:160px;height:90px;object-fit:cover;border-radius:8px;border:1px solid var(--border);"><button onclick="removeHeroBg('${key}')" style="position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;background:var(--accent);color:white;border:none;font-size:9px;cursor:pointer;line-height:1;">&times;</button></div>` : '<span style="color:var(--haze);font-size:0.85rem;">未设置（使用默认渐变背景）</span>'}
              </div>
              <input type="file" id="setting_${key}_heroBgInput" accept="image/*" style="font-size:0.85rem;">
              <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
                <button type="button" class="btn-sm btn-edit" onclick="uploadHeroBg('${key}')">上传背景图</button>
                <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageForHeroBg('${key}')">从图片库选择</button>
              </div>
              <input type="hidden" id="setting_${key}_heroBg" value="${escAttr(pages[key]?.heroBg || '')}">
            </div>
            <div class="form-group">
              <label>故事标题</label>
              <input class="form-input" id="setting_${key}_storyTitle" value="${escAttr(pages[key]?.storyTitle || '')}">
            </div>
            <div class="form-group">
              <label>故事内容</label>
              <textarea class="form-input" id="setting_${key}_storyContent" style="min-height:120px;">${escText(pages[key]?.storyContent || '')}</textarea>
            </div>
            <div class="form-group">
              <label>联系标题</label>
              <input class="form-input" id="setting_${key}_contactTitle" value="${escAttr(pages[key]?.contactTitle || '')}">
            </div>
            <div class="form-group">
              <label>联系标题英文小标（显示在「联系我们」右侧）</label>
              <input class="form-input" id="setting_${key}_contactLabel" value="${escAttr(pages[key]?.contactLabel || '')}" placeholder="如 REACH US">
            </div>
            <div class="form-group">
              <label>联系区说明小字（显示在「联系我们」下方）</label>
              <textarea class="form-input" id="setting_${key}_contactContent">${escText(pages[key]?.contactContent || '')}</textarea>
            </div>
            <div class="form-group">
              <label>联系方式列表（卡片英文标签与底部小字可分别命名）</label>
              <div id="aboutContactLinksContainer">
                ${(pages[key]?.contactLinks || []).map((link, i) => `
                  <div style="display:flex;flex-direction:column;gap:0.4rem;margin-bottom:0.65rem;padding:0.55rem 0.65rem;border:1px solid var(--border);border-radius:8px;" class="about-link-row">
                    <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap;">
                      <input class="form-input about-link-icon" value="${escAttr(link.icon || '')}" style="width:50px;text-align:center;" placeholder="图标">
                      <input class="form-input about-link-text" value="${escapeHtml(link.text || '')}" style="flex:1;min-width:120px;" placeholder="显示文字">
                      <input class="form-input about-link-url" value="${escapeHtml(link.url || '')}" style="flex:1.5;min-width:140px;" placeholder="链接">
                      <button class="btn-sm btn-delete" onclick="this.closest('.about-link-row').remove()">删除</button>
                    </div>
                    <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap;">
                      <input class="form-input about-link-tag" value="${escapeHtml(link.tag || '')}" style="width:110px;" placeholder="英文标签">
                      <input class="form-input about-link-hint" value="${escapeHtml(link.hint || '')}" style="flex:1;min-width:140px;" placeholder="底部小字">
                    </div>
                  </div>
                `).join('')}
              </div>
              <button class="btn-sm btn-edit" onclick="addAboutContactLink()" style="margin-top:0.5rem;">+ 添加联系方式</button>
              <div style="font-size:0.75rem;color:var(--haze);margin-top:0.35rem;">英文标签 = 卡片顶部小字（如 SOCIAL / EMAIL）；底部小字 = 卡片下方说明（如 动态与公告）。留空则使用默认值。</div>
            </div>
            ${settingLangFields(key, [['heroTitle','顶部标题'],['heroSubtitle','顶部副标题'],['storyTitle','故事标题'],['contactTitle','联系标题'],['contactContent','联系说明'],['contactLabel','联系英文小标']])}
          ` : `
            <div class="form-group">
              <label>顶部标题</label>
              <input class="form-input" id="setting_${key}_heroTitle" value="${escAttr(pages[key]?.heroTitle || '')}">
            </div>
            <div class="form-group">
              <label>顶部副标题</label>
              <input class="form-input" id="setting_${key}_heroSubtitle" value="${escAttr(pages[key]?.heroSubtitle || '')}">
            </div>
            <div class="form-group">
              <label>顶部背景图</label>
              <div id="setting_${key}_heroBgPreview" style="margin-bottom:0.5rem;">
                ${pages[key]?.heroBg ? `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(pages[key].heroBg)}" style="width:160px;height:90px;object-fit:cover;border-radius:8px;border:1px solid var(--border);"><button onclick="removeHeroBg('${key}')" style="position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;background:var(--accent);color:white;border:none;font-size:9px;cursor:pointer;line-height:1;">&times;</button></div>` : '<span style="color:var(--haze);font-size:0.85rem;">未设置（使用默认渐变背景）</span>'}
              </div>
              <input type="file" id="setting_${key}_heroBgInput" accept="image/*" style="font-size:0.85rem;">
              <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
                <button type="button" class="btn-sm btn-edit" onclick="uploadHeroBg('${key}')">上传背景图</button>
                <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageForHeroBg('${key}')">从图片库选择</button>
              </div>
              <input type="hidden" id="setting_${key}_heroBg" value="${escAttr(pages[key]?.heroBg || '')}">
            </div>
            <div class="form-group">
              <label>页面标题</label>
              <input class="form-input" id="setting_${key}_pageTitle" value="${escAttr(pages[key]?.pageTitle || '')}">
            </div>
            <div class="form-group">
              <label>页面副标题</label>
              <input class="form-input" id="setting_${key}_pageSubtitle" value="${escAttr(pages[key]?.pageSubtitle || '')}">
            </div>
            ${settingLangFields(key, [['heroTitle','顶部标题'],['heroSubtitle','顶部副标题'],['pageTitle','页面标题'],['pageSubtitle','页面副标题']])}
          `}
        </div>
      </div>
    `).join('')}

    <!-- Author Settings -->
    <div id="settings-author" class="settings-tab" style="display:none;">
      <div class="admin-card">
        <h3 style="margin-bottom:1rem;">作者注册须知</h3>
        <div class="form-group">
          <label>注册须知内容</label>
          <textarea class="form-input" id="setting_author_registrationNotice" style="min-height:200px;" placeholder="请输入注册须知内容...">${escText(currentSettings.authorRegistrationNotice || '')}</textarea>
          <p style="color:var(--haze);font-size:0.75rem;margin-top:0.3rem;">此内容将显示在作者登录页面的"注册须知"弹窗中</p>
        </div>
      </div>
    </div>
  `;
}

function switchSettingsTab(page) {
  document.querySelectorAll('[data-settingpage]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.settingpage === page);
  });
  document.querySelectorAll('.settings-tab').forEach(tab => {
    tab.style.display = tab.id === `settings-${page}` ? 'block' : 'none';
  });
}

async function saveSettings() {
  const pages = {};
  const pageKeys = ['works', 'events', 'circles', 'projects', 'updates', 'about'];

  pageKeys.forEach(key => {
    pages[key] = {};
    const inputs = document.querySelectorAll(`[id^="setting_${key}_"]`);
    inputs.forEach(input => {
      if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(input.tagName)) return;
      if (input.type === 'file') return;
      const field = input.id.replace(`setting_${key}_`, '');
      pages[key][field] = input.value;
    });
  });

  // Collect about page contact links
  const aboutContactLinks = [];
  document.querySelectorAll('.about-link-row').forEach(row => {
    const icon = row.querySelector('.about-link-icon')?.value || '';
    const text = row.querySelector('.about-link-text')?.value || '';
    const url = row.querySelector('.about-link-url')?.value || '';
    const tag = row.querySelector('.about-link-tag')?.value || '';
    const hint = row.querySelector('.about-link-hint')?.value || '';
    if (text) aboutContactLinks.push({ icon, text, url, tag, hint });
  });
  pages.about.contactLinks = aboutContactLinks;

  let latestSite = currentSettings?.site || {};
  try {
    const latest = await adminAPI('GET', '/api/settings');
    if (latest?.site) latestSite = latest.site;
  } catch (e) {}
  const site = {
    ...latestSite,
    logoText: document.getElementById('setting_site_logoText')?.value || 'F7',
    brandName: document.getElementById('setting_site_brandName')?.value || 'f7goods',
    favicon: latestSite.favicon || currentSettings.site?.favicon || ''
  };

  // Collect footer social links
  const socialLinks = [];
  document.querySelectorAll('.social-link-row').forEach(row => {
    const icon = row.querySelector('.social-icon')?.value || '';
    const name = row.querySelector('.social-name')?.value || '';
    const url = row.querySelector('.social-url')?.value || '';
    if (name) socialLinks.push({ icon, name, url });
  });

  const footer = {
    description: document.getElementById('setting_footer_description')?.value || '',
    descriptionEn: document.getElementById('setting_footer_descriptionEn')?.value || '',
    descriptionJa: document.getElementById('setting_footer_descriptionJa')?.value || '',
    descriptionKo: document.getElementById('setting_footer_descriptionKo')?.value || '',
    socialLinks
  };

  const authorRegistrationNotice = document.getElementById('setting_author_registrationNotice')?.value || '';

  try {
    const result = await adminAPI('PUT', '/api/admin/settings', { site, footer, pages, authorRegistrationNotice });
    if (result && result.success) {
      currentSettings.site = site;
      currentSettings.footer = footer;
      currentSettings.pages = pages;
      currentSettings.authorRegistrationNotice = authorRegistrationNotice;
      adminDirty = false;
      try {
        if ('BroadcastChannel' in window) {
          const ch = new BroadcastChannel('f7settings');
          ch.postMessage({ type: 'settings-updated', at: Date.now() });
          ch.close();
        }
      } catch {}
      showToast('设置保存成功，已通知已打开的前台页面', 'success');
    } else {
      showToast('保存失败', 'error');
    }
  } catch (e) {
    showToast('保存失败: ' + e.message, 'error');
  }
}

function addSocialLink() {
  const container = document.getElementById('socialLinksContainer');
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:0.5rem;margin-bottom:0.5rem;align-items:center;';
  row.className = 'social-link-row';
  row.innerHTML = `
    <input class="form-input social-icon" value="" style="width:50px;text-align:center;" placeholder="图标">
    <input class="form-input social-name" value="" style="flex:1;" placeholder="名称">
    <input class="form-input social-url" value="" style="flex:2;" placeholder="链接">
    <button class="btn-sm btn-delete" onclick="this.parentElement.remove()">删除</button>
  `;
  container.appendChild(row);
}

function addAboutContactLink() {
  const container = document.getElementById('aboutContactLinksContainer');
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-direction:column;gap:0.4rem;margin-bottom:0.65rem;padding:0.55rem 0.65rem;border:1px solid var(--border);border-radius:8px;';
  row.className = 'about-link-row';
  row.innerHTML = `
    <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap;">
      <input class="form-input about-link-icon" value="" style="width:50px;text-align:center;" placeholder="图标">
      <input class="form-input about-link-text" value="" style="flex:1;min-width:120px;" placeholder="显示文字">
      <input class="form-input about-link-url" value="" style="flex:1.5;min-width:140px;" placeholder="链接">
      <button class="btn-sm btn-delete" onclick="this.closest('.about-link-row').remove()">删除</button>
    </div>
    <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap;">
      <input class="form-input about-link-tag" value="" style="width:110px;" placeholder="英文标签">
      <input class="form-input about-link-hint" value="" style="flex:1;min-width:140px;" placeholder="底部小字">
    </div>
  `;
  container.appendChild(row);
}

async function uploadFavicon() {
  const input = document.getElementById('faviconInput');
  if (!input.files.length) { showToast('请选择图标文件', 'error'); return; }
  const res = await uploadImage(input.files[0]);
  if (res.url) {
    currentSettings.site = currentSettings.site || {};
    currentSettings.site.favicon = res.url;
    document.getElementById('faviconPreview').innerHTML = `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(res.url)}" style="width:48px;height:48px;object-fit:cover;border-radius:8px;border:1px solid var(--border);"><button onclick="removeFavicon()" style="position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;background:var(--accent);color:white;border:none;font-size:9px;cursor:pointer;line-height:1;">&times;</button></div>`;
    showToast('图标已上传，请点击保存设置', 'success');
  }
  input.value = '';
}

function removeFavicon() {
  currentSettings.site = currentSettings.site || {};
  currentSettings.site.favicon = '';
  document.getElementById('faviconPreview').innerHTML = '<span style="color:var(--haze);font-size:0.85rem;">未设置</span>';
  showToast('图标已移除，请点击保存设置', 'success');
}

function pickFaviconFromLibrary() {
  document.getElementById('modalTitle').textContent = '从图片库选择图标';
  document.getElementById('modalBody').innerHTML = '<div class="loading"><div class="spinner"></div><p>加载图片...</p></div>';
  openModal();

  fetch('/api/admin/images', {
    headers: { 'Authorization': `Bearer ${token}` }
  }).then(res => res.json()).then(images => {
    if (!images || images.length === 0) {
      document.getElementById('modalBody').innerHTML = '<div class="empty-state"><p>暂无图片，请先上传</p></div>';
      return;
    }
    document.getElementById('modalBody').innerHTML = `
      <input type="text" class="form-input" id="imageLibSearch" placeholder="搜索图片名称..." style="margin-bottom:0.8rem;padding:0.4rem 0.8rem;font-size:0.85rem;" oninput="filterImageLibrary(this.value)">
      <div id="imageLibGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:0.8rem;max-height:400px;overflow-y:auto;">
        ${images.map(img => `
          <div style="position:relative;cursor:pointer;border:2px solid transparent;border-radius:8px;overflow:hidden;transition:var(--transition);" class="image-pick-item" data-url="${escAttr(img.url)}" data-name="${escAttr((img.name || '').toLowerCase())}" onclick="selectFaviconFromLibrary(this.dataset.url)">
            <img src="${safeImgUrl(img.url)}" style="width:100%;height:80px;object-fit:cover;display:block;">
            <div style="font-size:0.65rem;padding:0.2rem;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${img.name}</div>
          </div>
        `).join('')}
      </div>
    `;
    document.getElementById('modalSave').onclick = () => { closeModal(); };
    document.getElementById('modalSave').textContent = '关闭';
  });
}

function selectFaviconFromLibrary(url) {
  currentSettings.site = currentSettings.site || {};
  currentSettings.site.favicon = url;
  document.getElementById('faviconPreview').innerHTML = `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(url)}" style="width:48px;height:48px;object-fit:cover;border-radius:8px;border:1px solid var(--border);"><button onclick="removeFavicon()" style="position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;background:var(--accent);color:white;border:none;font-size:9px;cursor:pointer;line-height:1;">&times;</button></div>`;
  closeModal();
  showToast('图标已选择，请点击保存设置', 'success');
}

async function uploadHeroBg(pageKey) {
  const input = document.getElementById(`setting_${pageKey}_heroBgInput`);
  const preview = document.getElementById(`setting_${pageKey}_heroBgPreview`);
  if (!input.files.length) { showToast('请选择背景图', 'error'); return; }
  const res = await uploadImage(input.files[0]);
  if (res.url) {
    document.getElementById(`setting_${pageKey}_heroBg`).value = res.url;
    preview.innerHTML = `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(res.url)}" style="width:160px;height:90px;object-fit:cover;border-radius:8px;border:1px solid var(--border);"><button onclick="removeHeroBg('${pageKey}')" style="position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;background:var(--accent);color:white;border:none;font-size:9px;cursor:pointer;line-height:1;">&times;</button></div>`;
    showToast('背景图已上传，请点击保存设置', 'success');
  }
  input.value = '';
}

function removeHeroBg(pageKey) {
  document.getElementById(`setting_${pageKey}_heroBg`).value = '';
  document.getElementById(`setting_${pageKey}_heroBgPreview`).innerHTML = '<span style="color:var(--haze);font-size:0.85rem;">未设置（使用默认渐变背景）</span>';
  showToast('背景图已移除，请点击保存设置', 'success');
}

function pickImageForHeroBg(pageKey) {
  // Open image library picker
  const originalSave = document.getElementById('modalSave').onclick;
  const originalTitle = document.getElementById('modalTitle').textContent;
  const originalBody = document.getElementById('modalBody').innerHTML;

  document.getElementById('modalTitle').textContent = '从图片库选择背景图';
  document.getElementById('modalBody').innerHTML = '<div class="loading"><div class="spinner"></div><p>加载图片...</p></div>';
  openModal();

  fetch('/api/admin/images', {
    headers: { 'Authorization': `Bearer ${token}` }
  }).then(res => res.json()).then(images => {
    if (!images || images.length === 0) {
      document.getElementById('modalBody').innerHTML = '<div class="empty-state"><p>暂无图片，请先上传</p></div>';
      return;
    }
    document.getElementById('modalBody').innerHTML = `
      <input type="text" class="form-input" id="imageLibSearch" placeholder="搜索图片名称..." style="margin-bottom:0.8rem;padding:0.4rem 0.8rem;font-size:0.85rem;" oninput="filterImageLibrary(this.value)">
      <div id="imageLibGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:0.8rem;max-height:400px;overflow-y:auto;">
        ${images.map(img => `
          <div style="position:relative;cursor:pointer;border:2px solid transparent;border-radius:8px;overflow:hidden;transition:var(--transition);" class="image-pick-item" data-url="${escAttr(img.url)}" data-name="${escAttr((img.name || '').toLowerCase())}" onclick="selectHeroBgFromLibrary(this, '${pageKey}')">
            <img src="${safeImgUrl(img.url)}" style="width:100%;height:90px;object-fit:cover;display:block;">
            <div style="font-size:0.7rem;padding:0.3rem;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${img.name}</div>
          </div>
        `).join('')}
      </div>
    `;
    document.getElementById('modalSave').onclick = () => { closeModal(); };
    document.getElementById('modalSave').textContent = '关闭';
  });
}

function selectHeroBgFromLibrary(el, pageKey) {
  const url = el.dataset.url;
  document.getElementById(`setting_${pageKey}_heroBg`).value = url;
  document.getElementById(`setting_${pageKey}_heroBgPreview`).innerHTML = `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(url)}" style="width:160px;height:90px;object-fit:cover;border-radius:8px;border:1px solid var(--border);"><button onclick="removeHeroBg('${pageKey}')" style="position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;background:var(--accent);color:white;border:none;font-size:9px;cursor:pointer;line-height:1;">&times;</button></div>`;
  closeModal();
  showToast('背景图已选择，请点击保存设置', 'success');
}

// ===== Announcements =====
let adminAnnouncementsData = [];

async function uploadAnnImages() {
  await uploadImagesToField('annImageInput', 'annImagesPreview');
}

async function loadAnnouncements() {
  try {
    const announcements = await adminAPI('GET', '/api/admin/announcements');
    adminAnnouncementsData = announcements || [];
    renderAnnouncementsTable(adminAnnouncementsData);
  } catch (e) {
    document.getElementById('announcementsTableBody').innerHTML =
      '<tr><td colspan="6" style="text-align:center;color:var(--haze);padding:2rem;">加载失败</td></tr>';
  }
}

function renderAnnouncementsTable(announcements) {
  const tbody = document.getElementById('announcementsTableBody');
  if (!announcements || announcements.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--haze);padding:2rem;">暂无公告</td></tr>';
    return;
  }
  tbody.innerHTML = announcements
    .sort((a, b) => new Date(b.publishDate) - new Date(a.publishDate))
    .map(a => `
      <tr>
        <td>${a.pinned ? '<span style="color:var(--accent);margin-right:0.3rem;">📌</span>' : ''}${escapeHtml(a.title)}</td>
        <td>${formatDateAdmin(a.publishDate)}</td>
        <td style="text-align:center;">${a.pinned ? '<span style="color:var(--accent);font-weight:600;">✓</span>' : '<span style="color:var(--haze);">-</span>'}</td>
        <td style="text-align:center;">${a.popup ? '<span style="color:#2ecc71;font-weight:600;">✓</span>' : '<span style="color:var(--haze);">-</span>'}</td>
        <td class="truncate" style="max-width:300px;">${escapeHtml(a.content)}</td>
        <td>
          <div class="table-actions">
            <button class="btn-sm btn-edit" onclick="editAnnouncement('${a.id}')">编辑</button>
            <button class="btn-sm btn-delete" onclick="deleteAnnouncement('${a.id}')">删除</button>
          </div>
        </td>
      </tr>
    `).join('');
}

function filterAnnouncements() {
  const search = (document.getElementById('announcementsSearch')?.value || '').toLowerCase();
  if (!search) {
    renderAnnouncementsTable(adminAnnouncementsData);
    return;
  }
  const filtered = adminAnnouncementsData.filter(a =>
    (a.title && a.title.toLowerCase().includes(search)) ||
    (a.content && a.content.toLowerCase().includes(search))
  );
  renderAnnouncementsTable(filtered);
}

function formatDateAdmin(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
}

function openAnnouncementModal(announcement = null) {
  const isEdit = !!announcement;
  document.getElementById('modalTitle').textContent = isEdit ? '编辑公告' : '新增公告';
  document.getElementById('modalBody').innerHTML = `
    <div class="form-group">
      <label>公告标题 <span style="color:var(--accent)">*</span></label>
      <input class="form-input" id="annTitle" value="${escAttr(announcement?.title || '')}" required>
    </div>
    <div class="form-group">
      <label>发布日期 <span style="color:var(--accent)">*</span></label>
      <input type="date" class="form-input" id="annPublishDate" value="${announcement?.publishDate || new Date().toISOString().split('T')[0]}">
      <p style="color:var(--haze);font-size:0.75rem;margin-top:0.3rem;">设置为未来的日期可以延迟发布</p>
    </div>
    <div class="form-group">
      <label>公告内容 <span style="color:var(--accent)">*</span></label>
      <textarea class="form-input" id="annContent" style="min-height:150px;">${escText(announcement?.content || '')}</textarea>
    </div>
    <div class="form-group">
      <label>公告图片</label>
      <div id="annImagesPreview" style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.5rem;">
        ${(announcement?.images || []).map(img => `
          <div style="position:relative;">
            <img src="${safeImgUrl(img)}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;">
            ${removeImageButton()}
          </div>
        `).join('')}
      </div>
      <input type="file" id="annImageInput" accept="image/*" multiple style="font-size:0.85rem;">
      <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
        <button type="button" class="btn-sm btn-edit" onclick="uploadAnnImages()">上传图片</button>
        <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageFromLibrary('ann-images')">从图片库选择</button>
      </div>
    </div>
    <div class="form-group" style="display:flex;align-items:center;gap:0.6rem;">
      <input type="checkbox" id="annPinned" style="width:16px;height:16px;accent-color:var(--accent);" ${announcement?.pinned ? 'checked' : ''}>
      <label for="annPinned" style="font-size:0.9rem;cursor:pointer;">置顶公告</label>
    </div>
    <div class="form-group" style="display:flex;align-items:center;gap:0.6rem;">
      <input type="checkbox" id="annPopup" style="width:16px;height:16px;accent-color:var(--accent);" ${announcement?.popup ? 'checked' : ''}>
      <label for="annPopup" style="font-size:0.9rem;cursor:pointer;">首次访问时弹窗显示</label>
    </div>
  `;

  document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
    const images = [...document.querySelectorAll('#annImagesPreview img')].map(img => img.src);
    const data = {
      title: document.getElementById('annTitle').value,
      publishDate: document.getElementById('annPublishDate').value,
      content: document.getElementById('annContent').value,
      images,
      pinned: document.getElementById('annPinned').checked,
      popup: document.getElementById('annPopup').checked
    };

    if (!data.title) { showToast('请填写标题', 'error'); return; }
    if (!data.publishDate) { showToast('请选择发布日期', 'error'); return; }
    if (!data.content) { showToast('请填写内容', 'error'); return; }

    if (isEdit) {
      await adminAPI('PUT', `/api/admin/announcements/${announcement.id}`, data);
    } else {
      await adminAPI('POST', '/api/admin/announcements', data);
    }
    closeModal();
    loadAnnouncements();
  });

  openModal();
}

async function editAnnouncement(id) {
  const announcements = await adminAPI('GET', '/api/admin/announcements');
  const announcement = announcements.find(a => a.id === id);
  if (announcement) openAnnouncementModal(announcement);
}

async function deleteAnnouncement(id) {
  if (!await showConfirm('确定要删除这条公告吗？', { danger: true })) return;
  await adminAPI('DELETE', `/api/admin/announcements/${id}`);
  loadAnnouncements();
}

// ===== Updates (同人动态) =====
async function loadUpdates(page = 1) {
  try {
    const [updatesResp, allEvents, allProjects, allCircles] = await Promise.all([
      adminAPI('GET', `/api/admin/updates?page=${page}&limit=${PAGE_LIMIT}`),
      adminAPI('GET', '/api/admin/events'),
      adminAPI('GET', '/api/admin/projects'),
      adminAPI('GET', '/api/admin/circles')
    ]);

    // Handle paginated response
    let updates;
    if (updatesResp && updatesResp.items) {
      updates = updatesResp.items;
      pagination.updates = { page: updatesResp.page, total: updatesResp.total, totalPages: updatesResp.totalPages };
    } else {
      updates = updatesResp || [];
      pagination.updates = { page: 1, total: updates.length, totalPages: 1 };
    }

    adminUpdatesData = updates;
    const eventsMap = {};
    (allEvents || []).forEach(e => eventsMap[e.id] = e.title);
    const projectsMap = {};
    (allProjects || []).forEach(p => projectsMap[p.id] = p.title);
    const circlesMap = {};
    (allCircles || []).forEach(c => circlesMap[c.id] = c.name);

    const tbody = document.getElementById('updatesTableBody');
    if (!updates || updates.length === 0) {
      tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;color:var(--haze);padding:2rem;">暂无动态</td></tr>';
      return;
    }
    tbody.innerHTML = updates
      .sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return new Date(b.publishDate) - new Date(a.publishDate);
      })
      .map(u => {
        const related = [];
        (u.relatedCircles || []).forEach(cid => { if (circlesMap[cid]) related.push('🏠' + circlesMap[cid]); });
        (u.relatedEvents || []).forEach(eid => { if (eventsMap[eid]) related.push('📅' + eventsMap[eid]); });
        (u.relatedProjects || []).forEach(pid => { if (projectsMap[pid]) related.push('📋' + projectsMap[pid]); });
        const approvalBadge = u.approvalStatus === 'approved' ? '<span style="background:#2ecc71;color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">已批准</span>'
          : u.approvalStatus === 'rejected' ? '<span style="background:var(--accent);color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">已拒绝</span>'
          : u.approvalStatus === 'pending' ? '<span style="background:#f39c12;color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">待审核</span>'
          : '<span style="background:var(--haze);color:white;padding:0.1rem 0.4rem;border-radius:4px;font-size:0.7rem;">-</span>';
        const approveBtn = u.approvalStatus === 'pending' ? `<button class="btn-sm" style="background:#2ecc71;color:white;" onclick="approveUpdate('${u.id}')">批准</button><button class="btn-sm" style="background:var(--accent);color:white;" onclick="rejectUpdate('${u.id}')">拒绝</button>` : '';
        const editableAuthors = (u.editableBy || []).map(cid => {
          const circle = circlesMap[cid];
          return circle ? `<span style="background:var(--paper);padding:0.1rem 0.3rem;border-radius:3px;font-size:0.7rem;margin-right:0.2rem;">${escapeHtml(circle)}</span>` : '';
        }).join('') || '<span style="color:var(--haze);font-size:0.75rem;">-</span>';
        // Build category display
        const updCats = currentCategories?.updateCategories || [];
        const updStatus = currentCategories?.updateStatus || [];
        const catName = updCats.find(c => c.id === u.category)?.name;
        const statusName = updStatus.find(c => c.id === u.status)?.name;
        const catDisplay = catName
          ? `<span style="font-size:0.75rem;">${escapeHtml(catName)}${statusName ? ' / ' + escapeHtml(statusName) : ''}</span>`
          : '<span style="color:var(--haze);font-size:0.75rem;">-</span>';

        return `
        <tr>
          <td><input type="checkbox" class="update-checkbox" value="${u.id}" onchange="updateUpdateBatchBtn()" style="width:16px;height:16px;accent-color:var(--accent);"></td>
          <td>${u.pinned ? '<span style="color:var(--accent);margin-right:0.3rem;">📌</span>' : ''}${escText(u.title)}</td>
          <td>${catDisplay}</td>
          <td>${approvalBadge}</td>
          <td>${formatDateAdmin(u.publishDate)}</td>
          <td style="text-align:center;">${u.pinned ? '<span style="color:var(--accent);font-weight:600;">✓</span>' : '<span style="color:var(--haze);">-</span>'}</td>
          <td style="font-size:0.8rem;">${related.length > 0 ? related.join(' ') : '<span style="color:var(--haze);">-</span>'}</td>
          <td>${editableAuthors} <button class="btn-sm" style="font-size:0.7rem;padding:0.1rem 0.3rem;" onclick="manageEditableAuthors('updates','${u.id}')">管理</button></td>
          <td class="truncate" style="max-width:250px;">${escapeHtml(u.content)}</td>
          <td>
            <div class="table-actions">
              ${approveBtn}
              <button class="btn-sm btn-edit" onclick="editUpdate('${u.id}')">编辑</button>
              <button class="btn-sm btn-delete" onclick="deleteUpdate('${u.id}')">删除</button>
            </div>
          </td>
        </tr>`;
      }).join('');

    // Render pagination
    const paginationEl = document.getElementById('updatesPagination');
    if (paginationEl) paginationEl.innerHTML = renderPagination('updates', 'loadUpdates');
  } catch (e) {
    document.getElementById('updatesTableBody').innerHTML =
      '<tr><td colspan="10" style="text-align:center;color:var(--haze);padding:2rem;">加载失败</td></tr>';
  }
}

// View approval detail
async function viewApprovalDetail(type, id) {
  let item = null;
  let html = '';

  if (type === 'author') {
    const circles = await adminAPI('GET', '/api/admin/circles');
    item = circles?.find(c => c.id === id);
    if (!item) return;
    html = `
      <div style="margin-bottom:1rem;"><strong>作者名称：</strong>${escapeHtml(item.name)}</div>
      <div style="margin-bottom:1rem;"><strong>用户名：</strong>${escapeHtml(item.username || '无')}</div>
      <div style="margin-bottom:1rem;"><strong>分类：</strong>${CIRCLE_CATEGORIES[item.category] || item.category || '未分类'}</div>
      <div style="margin-bottom:1rem;"><strong>描述：</strong>${escapeHtml(item.description || '无')}</div>
      <div style="margin-bottom:1rem;"><strong>联系方式：</strong>${item.socialLinks?.qq || item.socialLinks?.qqGroup || '无'}</div>
      ${item.logo ? `<div style="margin-bottom:1rem;"><strong>头像：</strong><br><img src="${safeImgUrl(item.logo)}" style="width:80px;height:80px;object-fit:cover;border-radius:50%;margin-top:0.5rem;"></div>` : ''}
    `;
  } else if (type === 'work') {
    const works = await adminAPI('GET', '/api/admin/works');
    item = works?.find(w => w.id === id);
    if (!item) return;
    const circles = await adminAPI('GET', '/api/admin/circles');
    const author = circles?.find(c => (item.circles || []).includes(c.id));
    const allImages = [...(item.images || []), ...(item.moreImages || [])];
    html = `
      <div style="margin-bottom:1rem;"><strong>作品名称：</strong>${escapeHtml(item.title)}</div>
      ${item.titleEn ? `<div style="margin-bottom:1rem;"><strong>英文名：</strong>${escapeHtml(item.titleEn)}</div>` : ''}
      <div style="margin-bottom:1rem;"><strong>作者：</strong>${author ? escapeHtml(author.name) : '未知'}</div>
      <div style="margin-bottom:1rem;"><strong>分类：</strong>${CATEGORIES[item.category] || item.category || '未分类'}</div>
      <div style="margin-bottom:1rem;"><strong>价格：</strong>${escapeHtml(item.price || '未设置')}</div>
      <div style="margin-bottom:1rem;"><strong>状态：</strong>${STATUS_LABELS[item.status] || item.status || '未设置'}</div>
      <div style="margin-bottom:1rem;"><strong>发售日期：</strong>${item.releaseDate || '未设置'}</div>
      <div style="margin-bottom:1rem;"><strong>截止日期：</strong>${item.endDate || '未设置'}</div>
      ${item.tags && item.tags.length ? `<div style="margin-bottom:1rem;"><strong>标签：</strong>${item.tags.map(t => `<span style="background:var(--paper);padding:2px 8px;border-radius:4px;font-size:0.8rem;margin-right:4px;">${escapeHtml(t)}</span>`).join('')}</div>` : ''}
      ${item.description ? `<div style="margin-bottom:1rem;"><strong>描述：</strong><div style="background:var(--paper);padding:1rem;border-radius:8px;margin-top:0.5rem;white-space:pre-wrap;max-height:200px;overflow-y:auto;">${escapeHtml(item.description)}</div></div>` : ''}
      ${allImages.length ? `<div style="margin-bottom:1rem;"><strong>图片：</strong><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:0.5rem;">${allImages.map(img => `<img src="${safeImgUrl(img)}" style="max-width:150px;max-height:150px;object-fit:contain;border-radius:6px;cursor:pointer;" onclick="window.open('${img}','_blank')">`).join('')}</div></div>` : ''}
    `;
  } else if (type === 'event') {
    const events = await adminAPI('GET', '/api/admin/events');
    item = events?.find(e => e.id === id);
    if (!item) return;
    html = `
      <div style="margin-bottom:1rem;"><strong>活动名称：</strong>${escapeHtml(item.title)}</div>
      <div style="margin-bottom:1rem;"><strong>开始日期：</strong>${item.date || '未设置'}</div>
      <div style="margin-bottom:1rem;"><strong>结束日期：</strong>${item.endDate || '未设置'}</div>
      <div style="margin-bottom:1rem;"><strong>地点：</strong>${escapeHtml(item.location || '未设置')}</div>
      <div style="margin-bottom:1rem;"><strong>状态：</strong>${EVENT_STATUS_LABELS[item.status] || item.status || '未设置'}</div>
      <div style="margin-bottom:1rem;"><strong>描述：</strong>${escapeHtml(item.description || '无')}</div>
      ${item.coverImage ? `<div style="margin-bottom:1rem;"><strong>封面图：</strong><br><img src="${safeImgUrl(item.coverImage)}" style="max-width:100%;max-height:200px;object-fit:contain;margin-top:0.5rem;border-radius:8px;"></div>` : ''}
    `;
  } else if (type === 'project') {
    const projects = await adminAPI('GET', '/api/admin/projects');
    item = projects?.find(p => p.id === id);
    if (!item) return;
    html = `
      <div style="margin-bottom:1rem;"><strong>企划名称：</strong>${escapeHtml(item.title)}</div>
      <div style="margin-bottom:1rem;"><strong>分类：</strong>${PROJECT_CATEGORIES[item.category] || item.category || '未分类'}</div>
      <div style="margin-bottom:1rem;"><strong>状态：</strong>${PROJECT_STATUS_LABELS[item.status] || item.status || '未设置'}</div>
      <div style="margin-bottom:1rem;"><strong>标签：</strong>${(item.tags || []).join(', ') || '无'}</div>
      <div style="margin-bottom:1rem;"><strong>描述：</strong>${escapeHtml(item.description || '无')}</div>
      ${item.coverImage ? `<div style="margin-bottom:1rem;"><strong>封面图：</strong><br><img src="${safeImgUrl(item.coverImage)}" style="max-width:100%;max-height:200px;object-fit:contain;margin-top:0.5rem;border-radius:8px;"></div>` : ''}
    `;
  } else if (type === 'update') {
    const updates = await adminAPI('GET', '/api/admin/updates');
    item = updates?.find(u => u.id === id);
    if (!item) return;
    html = `
      <div style="margin-bottom:1rem;"><strong>标题：</strong>${escapeHtml(item.title)}</div>
      <div style="margin-bottom:1rem;"><strong>发布日期：</strong>${item.publishDate || '未设置'}</div>
      <div style="margin-bottom:1rem;"><strong>内容：</strong><div style="background:var(--paper);padding:1rem;border-radius:8px;margin-top:0.5rem;white-space:pre-wrap;max-height:300px;overflow-y:auto;">${escapeHtml(item.content || '无')}</div></div>
      ${item.coverImage ? `<div style="margin-bottom:1rem;"><strong>封面图：</strong><br><img src="${safeImgUrl(item.coverImage)}" style="max-width:100%;max-height:200px;object-fit:contain;margin-top:0.5rem;border-radius:8px;"></div>` : ''}
    `;
  }

  if (!item) return;

  const overlay = document.createElement('div');
  overlay.id = 'approvalDetailOverlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.5);z-index:1000;display:flex;align-items:center;justify-content:center;padding:1rem;';
  overlay.innerHTML = `<div style="background:var(--card-bg);border-radius:var(--radius);padding:1.5rem;max-width:500px;width:100%;max-height:80vh;overflow-y:auto;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
      <h3 style="margin:0;">查看详情</h3>
      <button onclick="document.getElementById('approvalDetailOverlay').remove()" style="background:none;border:none;font-size:1.5rem;cursor:pointer;color:var(--haze);">&times;</button>
    </div>
    ${html}
    <button class="btn btn-primary" style="width:100%;margin-top:1rem;" onclick="document.getElementById('approvalDetailOverlay').remove()">关闭</button>
  </div>`;
  document.body.appendChild(overlay);
}

async function approveUpdate(id) {
  const result = await adminAPI('POST', `/api/admin/updates/${id}/approve`);
  if (result && result.success) { showToast('已批准', 'success'); loadUpdates(); }
}

async function rejectUpdate(id) {
  const reason = await showReasonDialog();
  const result = await adminAPI('POST', `/api/admin/updates/${id}/reject`, { reason });
  if (result && result.success) { showToast('已拒绝', 'success'); loadUpdates(); }
}

// Batch approve/reject updates
async function batchApproveUpdates() {
  await runAdminBatchApproval('updates', 'approve', approvalPending('updates'), '动态', loadApprovalPage);
}

async function batchRejectUpdates() {
  await runAdminBatchApproval('updates', 'reject', approvalPending('updates'), '动态', loadApprovalPage);
}

function openUpdateModal(update = null) {
  const isEdit = !!update;
  document.getElementById('modalTitle').textContent = isEdit ? '编辑动态' : '新增动态';

  // Load events, projects and circles for association
  Promise.all([
    adminAPI('GET', '/api/admin/events'),
    adminAPI('GET', '/api/admin/projects'),
    adminAPI('GET', '/api/admin/circles'),
    adminAPI('GET', '/api/admin/categories').catch(() => null)
  ]).then(([allEvents, allProjects, allCircles, categories]) => {
    if (categories) currentCategories = categories;
    const eventsMap = {};
    (allEvents || []).forEach(e => eventsMap[e.id] = e.title);
    const projectsMap = {};
    (allProjects || []).forEach(p => projectsMap[p.id] = p.title);

    const relatedEventIds = update?.relatedEvents || [];
    const relatedProjectIds = update?.relatedProjects || [];
    const relatedCircleIds = update?.relatedCircles || [];

    document.getElementById('modalBody').innerHTML = `
      <div class="form-group">
        <label>动态标题 <span style="color:var(--accent)">*</span></label>
        <input class="form-input" id="updTitle" value="${escAttr(update?.title || '')}" required>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>分类 <span style="color:var(--accent)">*</span></label>
          <select class="form-input" id="updCategory">
            <option value="">请选择</option>
            ${(currentCategories?.updateCategories || []).map(c => `<option value="${c.id}" ${update?.category === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>状态</label>
          <select class="form-input" id="updStatus">
            <option value="">不填</option>
            ${(currentCategories?.updateStatus || []).map(c => `<option value="${c.id}" ${update?.status === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>发布日期 <span style="color:var(--accent)">*</span></label>
          <input type="date" class="form-input" id="updPublishDate" value="${update?.publishDate || new Date().toISOString().split('T')[0]}">
        </div>
        <div class="form-group" style="display:flex;align-items:flex-end;gap:0.6rem;padding-bottom:0.3rem;">
          <input type="checkbox" id="updPinned" style="width:16px;height:16px;accent-color:var(--accent);" ${update?.pinned ? 'checked' : ''}>
          <label for="updPinned" style="font-size:0.9rem;cursor:pointer;">置顶</label>
        </div>
      </div>
      <div class="form-group">
        <label>动态内容 <span style="color:var(--accent)">*</span></label>
        <textarea class="form-input" id="updContent" style="min-height:150px;">${escText(update?.content || '')}</textarea>
      </div>
      <div class="form-group">
        <label>首图</label>
        <div id="updCoverPreview" style="margin-bottom:0.5rem;">
          ${update?.coverImage ? `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(update.coverImage)}" style="width:120px;height:80px;object-fit:cover;border-radius:6px;">${removeImageButton()}</div>` : ''}
        </div>
        <input type="file" id="updCoverInput" accept="image/*" style="font-size:0.85rem;">
        <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
          <button type="button" class="btn-sm btn-edit" onclick="uploadUpdateCover()">上传首图</button>
          <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageFromLibrary('update-cover')">从图片库选择</button>
        </div>
        <div class="tag-chip-hint">封面只用于动态列表卡片，不会显示在详情页顶部；不填时自动使用正文配图第一张。</div>
      </div>
      <div class="form-group">
        <label>更多图片</label>
        <div id="updImagesPreview" style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.5rem;">
          ${(update?.images || []).map((img, i) => `
            <div style="position:relative;">
              <img src="${safeImgUrl(img)}" style="width:80px;height:80px;object-fit:cover;border-radius:6px;">
              ${removeImageButton()}
            </div>
          `).join('')}
        </div>
        <input type="file" id="updImagesInput" accept="image/*" multiple style="font-size:0.85rem;">
        <div style="display:flex;gap:0.4rem;margin-top:0.4rem;">
          <button type="button" class="btn-sm btn-edit" onclick="uploadUpdateImages()">上传图片</button>
          <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageFromLibrary('update-images')">从图片库选择</button>
        </div>
      </div>
      <div class="form-group">
        <label>关联作者</label>
        <input type="text" class="form-input" id="updCircleSearch" placeholder="搜索作者名称..." style="margin-bottom:0.5rem;padding:0.4rem 0.6rem;font-size:0.85rem;" oninput="filterUpdateCirclesList(this.value)">
        <div id="updCirclesList" style="max-height:150px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);padding:0.5rem;">
          ${(allCircles || []).map(c => `
            <label class="upd-circle-item" data-name="${(c.name || '').toLowerCase()}" style="display:flex;align-items:center;gap:0.5rem;padding:0.3rem;cursor:pointer;font-size:0.85rem;">
              <input type="checkbox" class="upd-circle-cb" value="${c.id}" ${relatedCircleIds.includes(c.id) ? 'checked' : ''} style="width:14px;height:14px;accent-color:var(--accent);">
              ${escapeHtml(c.name)}
            </label>
          `).join('') || '<p style="color:var(--haze);font-size:0.85rem;">暂无作者</p>'}
        </div>
      </div>
      <div class="form-group">
        <label>关联活动</label>
        <div style="max-height:150px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);padding:0.5rem;">
          ${(allEvents || []).map(e => `
            <label style="display:flex;align-items:center;gap:0.5rem;padding:0.3rem;cursor:pointer;font-size:0.85rem;">
              <input type="checkbox" class="upd-event-cb" value="${e.id}" ${relatedEventIds.includes(e.id) ? 'checked' : ''} style="width:14px;height:14px;accent-color:var(--accent);">
              ${escapeHtml(e.title)}
            </label>
          `).join('') || '<p style="color:var(--haze);font-size:0.85rem;">暂无活动</p>'}
        </div>
      </div>
      <div class="form-group">
        <label>关联企划</label>
        <div style="max-height:150px;overflow-y:auto;border:1px solid var(--border);border-radius:var(--radius-sm);padding:0.5rem;">
          ${(allProjects || []).map(p => `
            <label style="display:flex;align-items:center;gap:0.5rem;padding:0.3rem;cursor:pointer;font-size:0.85rem;">
              <input type="checkbox" class="upd-project-cb" value="${p.id}" ${relatedProjectIds.includes(p.id) ? 'checked' : ''} style="width:14px;height:14px;accent-color:var(--accent);">
              ${escapeHtml(p.title)}
            </label>
          `).join('') || '<p style="color:var(--haze);font-size:0.85rem;">暂无企划</p>'}
        </div>
      </div>
    `;

    document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
      const statusEl = document.getElementById('updStatus');
      const data = {
        title: document.getElementById('updTitle').value,
        category: document.getElementById('updCategory').value,
        status: statusEl ? statusEl.value : '',
        publishDate: document.getElementById('updPublishDate').value,
        content: document.getElementById('updContent').value,
        pinned: document.getElementById('updPinned').checked,
        coverImage: document.querySelector('#updCoverPreview img')?.src || '',
        images: [...document.querySelectorAll('#updImagesPreview img')].map(img => img.src),
        relatedCircles: [...document.querySelectorAll('.upd-circle-cb:checked')].map(cb => cb.value),
        relatedEvents: [...document.querySelectorAll('.upd-event-cb:checked')].map(cb => cb.value),
        relatedProjects: [...document.querySelectorAll('.upd-project-cb:checked')].map(cb => cb.value)
      };
      if (!data.title) { showToast('请填写标题', 'error'); return; }
      if (!data.category) { showToast('请选择分类', 'error'); return; }
      if (!data.content) { showToast('请填写内容', 'error'); return; }

      if (isEdit) {
        await adminAPI('PUT', `/api/admin/updates/${update.id}`, data);
      } else {
        await adminAPI('POST', '/api/admin/updates', data);
      }
      closeModal();
      loadUpdates();
    });

    openModal();
  });
}

async function editUpdate(id) {
  const updates = await adminAPI('GET', '/api/admin/updates');
  const update = updates.find(u => u.id === id);
  if (update) openUpdateModal(update);
}

async function deleteUpdate(id) {
  if (!await showConfirm('确定要删除这条动态吗？', { danger: true })) return;
  await adminAPI('DELETE', `/api/admin/updates/${id}`);
  loadUpdates();
}

function filterUpdateCirclesList(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.upd-circle-item').forEach(item => {
    const name = item.dataset.name || '';
    item.style.display = name.includes(q) ? 'flex' : 'none';
  });
}

async function uploadUpdateCover() {
  const input = document.getElementById('updCoverInput');
  const preview = document.getElementById('updCoverPreview');
  if (!input.files.length) { showToast('请选择首图', 'error'); return; }
  const res = await uploadImage(input.files[0]);
  if (res.url) {
    preview.innerHTML = `<div style="position:relative;display:inline-block;"><img src="${safeImgUrl(res.url)}" style="width:120px;height:80px;object-fit:cover;border-radius:6px;">${removeImageButton()}</div>`;
  }
  input.value = '';
}

async function uploadUpdateImages() {
  await uploadImagesToField('updImagesInput', 'updImagesPreview');
}

// ===== Change Password =====
function openChangePasswordModal() {
  document.getElementById('modalTitle').textContent = '修改密码';
  document.getElementById('modalBody').innerHTML = `
    <div class="form-group">
      <label>当前密码 <span style="color:var(--accent)">*</span></label>
      <input type="password" class="form-input" id="pwOld" required>
    </div>
    <div class="form-group">
      <label>新密码 <span style="color:var(--accent)">*</span></label>
      <input type="password" class="form-input" id="pwNew" required placeholder="至少6个字符">
    </div>
    <div class="form-group">
      <label>确认新密码 <span style="color:var(--accent)">*</span></label>
      <input type="password" class="form-input" id="pwConfirm" required>
    </div>
  `;
  document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
    const oldPassword = document.getElementById('pwOld').value;
    const newPassword = document.getElementById('pwNew').value;
    const confirm = document.getElementById('pwConfirm').value;
    if (!oldPassword || !newPassword) { showToast('请填写所有字段', 'error'); return; }
    if (newPassword.length < 6) { showToast('新密码至少6个字符', 'error'); return; }
    if (newPassword !== confirm) { showToast('两次输入的新密码不一致', 'error'); return; }
    const result = await adminAPI('POST', '/api/admin/change-password', { oldPassword, newPassword });
    if (result && result.success) {
      showToast('密码修改成功', 'success');
      closeModal();
    } else {
      showToast('修改失败: ' + (result.error || '未知错误'), 'error');
    }
  });
  openModal();
}

// Updates search filter
function filterUpdates() {
  const query = document.getElementById('updatesSearch')?.value.toLowerCase().trim() || '';
  const rows = document.querySelectorAll('#updatesTableBody tr');
  rows.forEach(row => {
    const title = row.querySelector('td:first-child')?.textContent.toLowerCase() || '';
    const content = row.querySelector('td:nth-child(7)')?.textContent.toLowerCase() || '';
    row.style.display = (!query || title.includes(query) || content.includes(query)) ? '' : 'none';
  });
}

// ===== Edit History =====
async function searchEditLogByDate(page = 1) {
  const dateFrom = document.getElementById('editLogDateFrom')?.value || '';
  const dateTo = document.getElementById('editLogDateTo')?.value || '';
  if (!dateFrom && !dateTo) { showToast('请选择日期范围', 'error'); return; }

  let url = `/api/admin/edit-log?page=${page}&limit=50`;
  if (dateFrom) url += `&dateFrom=${dateFrom}`;
  if (dateTo) url += `&dateTo=${dateTo}`;

  try {
    const result = await adminAPI('GET', url);
    const container = document.getElementById('editLogContainer');

    let log, total, totalPages;
    if (result && result.items) {
      log = result.items;
      total = result.total;
      totalPages = result.totalPages;
      pagination.editlog = { page: result.page, total, totalPages };
    } else {
      log = result || [];
      total = log.length;
      totalPages = 1;
      pagination.editlog = { page: 1, total, totalPages };
    }

    if (!log || log.length === 0) {
      container.innerHTML = '<p style="color:var(--haze);text-align:center;padding:2rem;">该日期范围内暂无编辑记录</p>';
      document.getElementById('editLogPagination').innerHTML = '';
      return;
    }

    container.innerHTML = log.map(entry => {
      const time = new Date(entry.time).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      let actionColor = 'var(--ink)';
      if (entry.action.includes('上传')) actionColor = '#2ecc71';
      else if (entry.action.includes('删除')) actionColor = 'var(--accent)';
      else if (entry.action.includes('创建')) actionColor = '#3498db';
      else if (entry.action.includes('编辑')) actionColor = '#f39c12';
      const imgThumb = entry.imageUrl ? `<img src="${safeImgUrl(entry.imageUrl)}" style="width:40px;height:40px;object-fit:cover;border-radius:4px;border:1px solid var(--border);flex-shrink:0;">` : '';
      return `<div style="display:flex;gap:0.8rem;padding:0.7rem 0;border-bottom:1px solid var(--border);font-size:0.85rem;align-items:center;">
        <span style="color:var(--haze);white-space:nowrap;min-width:130px;">${time}</span>
        <span style="color:var(--accent-alt);font-weight:600;min-width:70px;">${escapeHtml(entry.user)}</span>
        <span style="color:${actionColor};font-weight:500;min-width:70px;">${escapeHtml(entry.action)}</span>
        ${imgThumb}
        <span style="flex:1;color:var(--ink);min-width:0;"><a href="/search.html?q=${encodeURIComponent(entry.target)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline dotted;" title="在内容中搜索">${escapeHtml(entry.target)}</a>${entry.details ? ' <span style="color:var(--haze);">(' + escapeHtml(entry.details) + ')</span>' : ''}${entry.changes ? `<details style="margin-top:0.35rem;"><summary style="cursor:pointer;font-size:0.75rem;color:var(--accent-alt);">查看前后值</summary><pre style="max-height:180px;overflow:auto;background:var(--paper);border:1px solid var(--border);padding:0.5rem;font-size:0.7rem;white-space:pre-wrap;">${escapeHtml(JSON.stringify(entry.changes, null, 2))}</pre></details>` : ''}${entry.changes?.before && /编辑|更新/.test(entry.action || '') ? `<button type="button" class="btn-sm btn-edit" style="margin-top:0.35rem;" onclick="restoreEditLogEntry('${entry.id}')">恢复此版本</button>` : ''}</span>
      </div>`;
    }).join('');

    const paginationEl = document.getElementById('editLogPagination');
    if (paginationEl) paginationEl.innerHTML = renderPagination('editlog', 'searchEditLogByDate');
  } catch (e) {
    document.getElementById('editLogContainer').innerHTML = '<p style="color:var(--accent);text-align:center;padding:2rem;">加载失败</p>';
  }
}

async function restoreEditLogEntry(id) {
  if (!await showConfirm('恢复到这个历史版本？当前内容会先记录到编辑历史。', { danger: true })) return;
  try {
    const result = await adminAPI('POST', `/api/admin/edit-log/${encodeURIComponent(id)}/restore`);
    if (result?.success) {
      showToast('已恢复历史版本', 'success');
      loadEditLog();
    }
  } catch (e) {
    showToast('恢复失败，该记录可能不支持回滚', 'error');
  }
}

async function loadEditLog(page = 1) {
  try {
    const result = await adminAPI('GET', `/api/admin/edit-log?page=${page}&limit=50`);
    const container = document.getElementById('editLogContainer');

    // Handle paginated response
    let log, total, totalPages;
    if (result && result.items) {
      log = result.items;
      total = result.total;
      totalPages = result.totalPages;
      pagination.editlog = { page: result.page, total, totalPages };
    } else {
      // Fallback for old format
      log = result || [];
      total = log.length;
      totalPages = 1;
      pagination.editlog = { page: 1, total, totalPages };
    }

    if (!log || log.length === 0) {
      container.innerHTML = '<p style="color:var(--haze);text-align:center;padding:2rem;">暂无编辑记录</p>';
      document.getElementById('editLogPagination').innerHTML = '';
      return;
    }
    container.innerHTML = log.map(entry => {
      const time = new Date(entry.time).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
      let actionColor = 'var(--ink)';
      if (entry.action.includes('上传')) actionColor = '#2ecc71';
      else if (entry.action.includes('删除')) actionColor = 'var(--accent)';
      else if (entry.action.includes('创建')) actionColor = '#3498db';
      else if (entry.action.includes('编辑')) actionColor = '#f39c12';
      const imgThumb = entry.imageUrl ? `<img src="${safeImgUrl(entry.imageUrl)}" style="width:40px;height:40px;object-fit:cover;border-radius:4px;border:1px solid var(--border);flex-shrink:0;">` : '';
      return `<div style="display:flex;gap:0.8rem;padding:0.7rem 0;border-bottom:1px solid var(--border);font-size:0.85rem;align-items:center;">
        <span style="color:var(--haze);white-space:nowrap;min-width:130px;">${time}</span>
        <span style="color:var(--accent-alt);font-weight:600;min-width:70px;">${escapeHtml(entry.user)}</span>
        <span style="color:${actionColor};font-weight:500;min-width:70px;">${escapeHtml(entry.action)}</span>
        ${imgThumb}
        <span style="flex:1;color:var(--ink);min-width:0;"><a href="/search.html?q=${encodeURIComponent(entry.target)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline dotted;" title="在内容中搜索">${escapeHtml(entry.target)}</a>${entry.details ? ' <span style="color:var(--haze);">(' + escapeHtml(entry.details) + ')</span>' : ''}${entry.changes ? `<details style="margin-top:0.35rem;"><summary style="cursor:pointer;font-size:0.75rem;color:var(--accent-alt);">查看前后值</summary><pre style="max-height:180px;overflow:auto;background:var(--paper);border:1px solid var(--border);padding:0.5rem;font-size:0.7rem;white-space:pre-wrap;">${escapeHtml(JSON.stringify(entry.changes, null, 2))}</pre></details>` : ''}${entry.changes?.before && /编辑|更新/.test(entry.action || '') ? `<button type="button" class="btn-sm btn-edit" style="margin-top:0.35rem;" onclick="restoreEditLogEntry('${entry.id}')">恢复此版本</button>` : ''}</span>
      </div>`;
    }).join('');

    // Render pagination
    const paginationEl = document.getElementById('editLogPagination');
    if (paginationEl) paginationEl.innerHTML = renderPagination('editlog', 'loadEditLog');

    // Apply existing search filter if any
    filterEditLog();
  } catch (e) {
    document.getElementById('editLogContainer').innerHTML = '<p style="color:var(--accent);text-align:center;padding:2rem;">加载失败</p>';
  }
}

function filterEditLog() {
  const query = document.getElementById('editLogSearch')?.value.toLowerCase().trim() || '';
  const actionFilter = document.getElementById('editLogActionFilter')?.value || '';
  const dateFrom = document.getElementById('editLogDateFrom')?.value || '';
  const dateTo = document.getElementById('editLogDateTo')?.value || '';
  const rows = document.querySelectorAll('#editLogContainer > div');
  rows.forEach(row => {
    const user = row.querySelector('span:nth-child(2)')?.textContent.toLowerCase() || '';
    const action = row.querySelector('span:nth-child(3)')?.textContent || '';
    const timeStr = row.querySelector('span:nth-child(1)')?.textContent || '';
    const target = row.querySelector('span:nth-child(5)')?.textContent.toLowerCase() || '';
    // 搜索所有字段：编辑人、操作、目标、详情
    const matchQuery = !query || user.includes(query) || action.includes(query) || target.includes(query);
    const matchAction = !actionFilter || action.includes(actionFilter);
    let matchDate = true;
    if (dateFrom || dateTo) {
      const dateParts = timeStr.split(' ')[0]?.replace(/\//g, '-') || '';
      if (dateFrom && dateParts < dateFrom) matchDate = false;
      if (dateTo && dateParts > dateTo) matchDate = false;
    }
    row.style.display = (matchQuery && matchAction && matchDate) ? '' : 'none';
  });
}

// Export edit log
function exportEditLog() {
  const rows = document.querySelectorAll('#editLogContainer > div');
  const visibleRows = [...rows].filter(r => r.style.display !== 'none');
  if (visibleRows.length === 0) { showToast('没有可导出的记录', 'error'); return; }

  const headers = ['时间', '编辑人', '操作', '目标', '详情'];
  const data = visibleRows.map(row => {
    const spans = row.querySelectorAll('span');
    return [
      spans[0]?.textContent || '',
      spans[1]?.textContent || '',
      spans[2]?.textContent || '',
      spans[3]?.textContent || '',
      spans[4]?.textContent || ''
    ];
  });

  let csv = '\uFEFF' + headers.join(',') + '\n';
  data.forEach(row => {
    csv += row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',') + '\n';
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `编辑历史_${new Date().toISOString().slice(0,10)}.csv`;
  link.click();
  showToast('导出成功', 'success');
}

// ===== Author Statistics =====
let authorStatsData = [];
let authorStatsSortBy = 'totalLikes';
let authorStatsSortDir = 'desc';
let _authorStatsRange = 0; // 0 = all, 1 = today, 7/30/365 = days

function switchAuthorStatsRange(days) {
  _authorStatsRange = days;
  document.querySelectorAll('[data-author-range]').forEach(btn => {
    btn.classList.toggle('active', parseInt(btn.dataset.authorRange) === days);
  });
  loadAuthorStats();
}

async function loadAuthorStats() {
  try {
    const [circles, works] = await Promise.all([
      adminAPI('GET', '/api/admin/circles'),
      adminAPI('GET', '/api/admin/works')
    ]);

    if (!circles || circles.length === 0) {
      document.getElementById('authorStatsBody').innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--haze);padding:2rem;">暂无作者</td></tr>';
      return;
    }

    // Filter works by time range
    let filteredWorks = works || [];
    if (_authorStatsRange > 0) {
      const startStr = getChinaDateDaysAgo(_authorStatsRange - 1);
      filteredWorks = filteredWorks.filter(w => (w.createdAt || '').slice(0, 10) >= startStr);
    }

    // Update table headers
    const rangeLabel = _authorStatsRange === 0 ? '' : _authorStatsRange === 1 ? '今日' : `近${_authorStatsRange}天`;
    document.getElementById('thWorkCount').textContent = rangeLabel + '作品数';
    document.getElementById('thTotalLikes').textContent = rangeLabel + '喜爱数';
    document.getElementById('thTotalWants').textContent = rangeLabel + '想要数';
    document.getElementById('thAvgLikes').textContent = '平均喜爱';
    document.getElementById('thAvgWants').textContent = '平均想要';

    authorStatsData = circles.map(c => {
      const circleWorks = filteredWorks.filter(w => (w.circles || []).includes(c.id));
      const totalLikes = circleWorks.reduce((sum, w) => sum + (w.likes || 0), 0);
      const totalWants = circleWorks.reduce((sum, w) => sum + (w.wants || 0), 0);
      const workCount = circleWorks.length;
      return {
        name: c.name,
        category: CIRCLE_CATEGORIES[c.category] || c.category || '-',
        workCount,
        follows: c.follows || 0,
        totalLikes,
        totalWants,
        avgLikes: workCount > 0 ? Math.round(totalLikes / workCount) : 0,
        avgWants: workCount > 0 ? Math.round(totalWants / workCount) : 0
      };
    });

    renderAuthorStatsTable();
  } catch (e) {
    document.getElementById('authorStatsBody').innerHTML =
      '<tr><td colspan="7" style="text-align:center;color:var(--accent);padding:2rem;">加载失败</td></tr>';
  }
}

function sortAuthorStats(field) {
  if (authorStatsSortBy === field) {
    authorStatsSortDir = authorStatsSortDir === 'desc' ? 'asc' : 'desc';
  } else {
    authorStatsSortBy = field;
    authorStatsSortDir = 'desc';
  }
  renderAuthorStatsTable();
}

function renderAuthorStatsTable() {
  const sorted = [...authorStatsData].sort((a, b) => {
    const aVal = a[authorStatsSortBy] || 0;
    const bVal = b[authorStatsSortBy] || 0;
    return authorStatsSortDir === 'desc' ? bVal - aVal : aVal - bVal;
  });

  const getArrow = (field) => {
    if (authorStatsSortBy !== field) return '↕';
    return authorStatsSortDir === 'desc' ? '↓' : '↑';
  };

  const rangeLabel = _authorStatsRange === 0 ? '' : _authorStatsRange === 1 ? '今日' : `近${_authorStatsRange}天`;
  const thead = document.querySelector('#authorStatsTable thead tr');
  if (thead) {
    thead.innerHTML = `
      <th>作者名称</th>
      <th>分类</th>
      <th id="thWorkCount" style="cursor:pointer;" onclick="sortAuthorStats('workCount')">${rangeLabel}作品数 ${getArrow('workCount')}</th>
      <th style="cursor:pointer;" onclick="sortAuthorStats('follows')">关注量 ${getArrow('follows')}</th>
      <th id="thTotalLikes" style="cursor:pointer;" onclick="sortAuthorStats('totalLikes')">${rangeLabel}喜爱数 ${getArrow('totalLikes')}</th>
      <th id="thTotalWants" style="cursor:pointer;" onclick="sortAuthorStats('totalWants')">${rangeLabel}想要数 ${getArrow('totalWants')}</th>
      <th id="thAvgLikes" style="cursor:pointer;" onclick="sortAuthorStats('avgLikes')">平均喜爱 ${getArrow('avgLikes')}</th>
      <th id="thAvgWants" style="cursor:pointer;" onclick="sortAuthorStats('avgWants')">平均想要 ${getArrow('avgWants')}</th>
    `;
  }

  const tbody = document.getElementById('authorStatsBody');
  tbody.innerHTML = sorted.map(s => `
    <tr>
      <td style="font-weight:600;">${escapeHtml(s.name)}</td>
      <td>${s.category}</td>
      <td>${s.workCount}</td>
      <td>${s.follows || 0}</td>
      <td>${s.totalLikes}</td>
      <td>${s.totalWants}</td>
      <td>${s.avgLikes}</td>
      <td>${s.avgWants}</td>
    </tr>
  `).join('');
}

function filterAuthorStats() {
  const query = document.getElementById('authorStatsSearch')?.value.toLowerCase().trim() || '';
  const rows = document.querySelectorAll('#authorStatsBody tr');
  rows.forEach(row => {
    const name = row.querySelector('td:first-child')?.textContent.toLowerCase() || '';
    row.style.display = (!query || name.includes(query)) ? '' : 'none';
  });
}

function exportAuthorStats() {
  const rows = document.querySelectorAll('#authorStatsBody tr');
  if (rows.length === 0) { showToast('没有数据可导出', 'error'); return; }

  const headers = ['作者名称', '分类', '作品数', '关注量', '总喜爱数', '总想要数', '平均喜爱', '平均想要'];
  const data = [...rows].map(row => {
    const cells = row.querySelectorAll('td');
    return [...cells].map(cell => cell.textContent);
  });

  let csv = '\uFEFF' + headers.join(',') + '\n';
  data.forEach(row => {
    csv += row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',') + '\n';
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `作者统计_${new Date().toISOString().slice(0,10)}.csv`;
  link.click();
  showToast('导出成功', 'success');
}

// ===== Approval Page =====
async function loadApprovalPage() {
  try {
    const [works, circles, events, projects, updates] = await Promise.all([
      adminAPI('GET', '/api/admin/works'),
      adminAPI('GET', '/api/admin/circles'),
      adminAPI('GET', '/api/admin/events'),
      adminAPI('GET', '/api/admin/projects'),
      adminAPI('GET', '/api/admin/updates')
    ]);

    // Load author announcement sections
    loadAuthorAnnouncementAuthors();
    loadAuthorAnnouncements();

    // Pending works
    const pendingWorks = (works || []).filter(w => w.approvalStatus === 'pending');
    const worksDiv = document.getElementById('approvalWorks');
    if (pendingWorks.length === 0) {
      worksDiv.innerHTML = '<p style="color:var(--haze);">无待审核作品</p>';
    } else {
      worksDiv.innerHTML = pendingWorks.map(w => {
        const author = circles?.find(c => (w.circles || []).includes(c.id));
        const display = w.pendingRevision ? { ...w, ...w.pendingRevision } : w;
        return `<div style="display:flex;align-items:center;gap:1rem;padding:0.6rem 0;border-bottom:1px solid var(--border);">
          <input type="checkbox" class="approval-cb" data-type="works" data-id="${w.id}" style="width:15px;height:15px;accent-color:var(--accent);flex-shrink:0;"><span style="font-weight:600;flex:1;">${escapeHtml(display.title)}</span>
          <span style="font-size:0.8rem;color:var(--haze);">作者: ${author ? escapeHtml(author.name) : '未知'}</span>
          <span style="font-size:0.8rem;color:var(--haze);">${w.category || ''}</span>
          <button class="btn-sm btn-edit" onclick="viewApprovalDetail('work','${w.id}')">查看</button>
          <button class="btn-sm" style="background:#2ecc71;color:white;" onclick="approveWork('${w.id}')">批准</button>
          <button class="btn-sm btn-delete" onclick="rejectWork('${w.id}')">拒绝</button>
        </div>`;
      }).join('');
    }

    // Pending events
    const pendingEvents = (events || []).filter(e => e.approvalStatus === 'pending');
    const eventsDiv = document.getElementById('approvalEvents');
    if (pendingEvents.length === 0) {
      eventsDiv.innerHTML = '<p style="color:var(--haze);">无待审核活动</p>';
    } else {
      eventsDiv.innerHTML = pendingEvents.map(e => {
        const author = circles?.find(c => c.id === e.submittedBy);
        return `
        <div style="display:flex;align-items:center;gap:1rem;padding:0.6rem 0;border-bottom:1px solid var(--border);">
          <input type="checkbox" class="approval-cb" data-type="events" data-id="${e.id}" style="width:15px;height:15px;accent-color:var(--accent);flex-shrink:0;"><span style="font-weight:600;flex:1;">${escapeHtml(e.title)}</span>
          <span style="font-size:0.8rem;color:var(--haze);">提交者: ${author ? escapeHtml(author.name) : '未知'}</span>
          <span style="font-size:0.8rem;color:var(--haze);">${e.date || ''}</span>
          <button class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="viewApprovalDetail('event','${e.id}')">查看</button>
          <button class="btn-sm" style="background:#2ecc71;color:white;" onclick="approveEvent('${e.id}')">批准</button>
          <button class="btn-sm btn-delete" onclick="rejectEvent('${e.id}')">拒绝</button>
        </div>`;
      }).join('');
    }

    // Pending projects
    const pendingProjects = (projects || []).filter(p => p.approvalStatus === 'pending');
    const projectsDiv = document.getElementById('approvalProjects');
    if (pendingProjects.length === 0) {
      projectsDiv.innerHTML = '<p style="color:var(--haze);">无待审核企划</p>';
    } else {
      projectsDiv.innerHTML = pendingProjects.map(p => {
        const author = circles?.find(c => c.id === p.submittedBy);
        return `
        <div style="display:flex;align-items:center;gap:1rem;padding:0.6rem 0;border-bottom:1px solid var(--border);">
          <input type="checkbox" class="approval-cb" data-type="projects" data-id="${p.id}" style="width:15px;height:15px;accent-color:var(--accent);flex-shrink:0;"><span style="font-weight:600;flex:1;">${escapeHtml(p.title)}</span>
          <span style="font-size:0.8rem;color:var(--haze);">提交者: ${author ? escapeHtml(author.name) : '未知'}</span>
          <button class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="viewApprovalDetail('project','${p.id}')">查看</button>
          <button class="btn-sm" style="background:#2ecc71;color:white;" onclick="approveProject('${p.id}')">批准</button>
          <button class="btn-sm btn-delete" onclick="rejectProject('${p.id}')">拒绝</button>
        </div>`;
      }).join('');
    }

    // Pending updates
    const pendingUpdates = (updates || []).filter(u => u.approvalStatus === 'pending');
    window._approvalPending = {
      works: pendingWorks,
      events: pendingEvents,
      projects: pendingProjects,
      updates: pendingUpdates
    };
    const updatesDiv = document.getElementById('approvalUpdates');
    if (pendingUpdates.length === 0) {
      updatesDiv.innerHTML = '<p style="color:var(--haze);">无待审核动态</p>';
    } else {
      updatesDiv.innerHTML = pendingUpdates.map(u => {
        const author = circles?.find(c => c.id === u.submittedBy);
        return `
        <div style="display:flex;align-items:center;gap:1rem;padding:0.6rem 0;border-bottom:1px solid var(--border);">
          <input type="checkbox" class="approval-cb" data-type="updates" data-id="${u.id}" style="width:15px;height:15px;accent-color:var(--accent);flex-shrink:0;"><span style="font-weight:600;flex:1;">${escapeHtml(u.title)}</span>
          <span style="font-size:0.8rem;color:var(--haze);">提交者: ${author ? escapeHtml(author.name) : '未知'}</span>
          <span style="font-size:0.8rem;color:var(--haze);">${u.publishDate || ''}</span>
          <button class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="viewApprovalDetail('update','${u.id}')">查看</button>
          <button class="btn-sm" style="background:#2ecc71;color:white;" onclick="approveUpdate('${u.id}')">批准</button>
          <button class="btn-sm btn-delete" onclick="rejectUpdate('${u.id}')">拒绝</button>
        </div>`;
      }).join('');
    }

  } catch (e) {
    console.error('Load approval page failed:', e);
  }
}

// ===== Author Announcements =====
let aaAllCircles = [];

async function loadAuthorAnnouncementAuthors() {
  try {
    const circles = await adminAPI('GET', '/api/admin/circles');
    aaAllCircles = (circles || []).filter(c => c.authorStatus === 'approved' || c.authorStatus === 'active');
    const listDiv = document.getElementById('aaAuthorList');
    if (aaAllCircles.length === 0) {
      listDiv.innerHTML = '<span style="color:var(--haze);">暂无已注册的作者</span>';
      return;
    }
    listDiv.innerHTML = aaAllCircles.map(c => `
      <label style="font-size:0.85rem;cursor:pointer;display:flex;align-items:center;gap:0.3rem;padding:0.3rem 0.6rem;border:1px solid var(--border);border-radius:6px;">
        <input type="checkbox" class="aa-author-cb" value="${c.id}"> ${escapeHtml(c.name)}
      </label>
    `).join('');
  } catch (e) {
    document.getElementById('aaAuthorList').innerHTML = '<span style="color:var(--accent);">加载失败</span>';
  }
}

function toggleAaForm() {
  const section = document.getElementById('aaFormSection');
  section.style.display = section.style.display === 'none' ? 'block' : 'none';
}

function toggleAaAuthors() {
  const checked = document.getElementById('aaSelectAll').checked;
  document.querySelectorAll('.aa-author-cb').forEach(cb => cb.checked = checked);
}

async function sendAuthorAnnouncement() {
  const title = document.getElementById('aaTitle').value.trim();
  const content = document.getElementById('aaContent').value.trim();
  if (!title || !content) return showToast('请填写标题和内容', 'error');

  const selectedIds = [...document.querySelectorAll('.aa-author-cb:checked')].map(cb => cb.value);
  const pinned = document.getElementById('aaPinned').checked;
  const popup = document.getElementById('aaPopup').checked;

  try {
    const result = await adminAPI('POST', '/api/admin/author-announcements', {
      title, content, circleIds: selectedIds, pinned, popup
    });
    if (result.success) {
      showToast(`公告已发送给 ${result.sentTo} 位作者`, 'success');
      document.getElementById('aaTitle').value = '';
      document.getElementById('aaContent').value = '';
      document.getElementById('aaPinned').checked = false;
      document.getElementById('aaPopup').checked = false;
      document.getElementById('aaSelectAll').checked = false;
      document.querySelectorAll('.aa-author-cb').forEach(cb => cb.checked = false);
      loadAuthorAnnouncements();
    }
  } catch (e) {
    showToast('发送失败: ' + e.message, 'error');
  }
}

async function loadAuthorAnnouncements() {
  try {
    const announcements = await adminAPI('GET', '/api/admin/author-announcements');
    const listDiv = document.getElementById('aaHistoryList');
    if (!announcements || announcements.length === 0) {
      listDiv.innerHTML = '<p style="color:var(--haze);">暂无已发送的公告</p>';
      return;
    }

    listDiv.innerHTML = announcements.map(a => {
      const date = new Date(a.sentAt).toLocaleString('zh-CN');
      return `
        <div style="padding:0.8rem 0;border-bottom:1px solid var(--border);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div style="flex:1;">
              <span style="font-weight:600;cursor:pointer;color:var(--accent-alt);" onclick="viewAuthorAnnouncement('${a.id}')">${escapeHtml(a.title)}</span>
              ${a.pinned ? '<span style="font-size:0.75rem;background:var(--accent);color:white;padding:0.1rem 0.4rem;border-radius:4px;margin-left:0.5rem;">置顶</span>' : ''}
              ${a.popup ? '<span style="font-size:0.75rem;background:var(--accent-alt);color:white;padding:0.1rem 0.4rem;border-radius:4px;margin-left:0.3rem;">弹窗</span>' : ''}
              <span style="font-size:0.8rem;color:var(--haze);margin-left:0.5rem;">发送给 ${a.sentTo.length} 位作者</span>
            </div>
            <span style="font-size:0.8rem;color:var(--haze);">${date}</span>
            <button class="btn-sm" style="margin-left:0.5rem;" onclick="viewAaReadStatus('${a.id}')">查看已读</button>
            <button class="btn-sm btn-delete" style="margin-left:0.3rem;" onclick="deleteAuthorAnnouncement('${a.id}')">删除</button>
          </div>
          <div style="font-size:0.85rem;color:var(--haze);margin-top:0.3rem;white-space:pre-wrap;">${escapeHtml(a.content).substring(0, 100)}${a.content.length > 100 ? '...' : ''}</div>
        </div>
      `;
    }).join('');
  } catch (e) {
    document.getElementById('aaHistoryList').innerHTML = '<p style="color:var(--accent);">加载失败</p>';
  }
}

async function viewAaReadStatus(id) {
  try {
    const status = await adminAPI('GET', `/api/admin/author-announcements/${id}/read-status`);
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
      <h3 style="margin-bottom:1rem;">已读状态</h3>
      <p style="margin-bottom:1rem;">已读 ${status.read.length}/${status.total} 人</p>
      <div style="margin-bottom:1rem;">
        <h4 style="font-size:0.9rem;color:#2ecc71;margin-bottom:0.5rem;">已读</h4>
        ${status.read.length > 0 ? status.read.map(a => `<div style="padding:0.3rem 0;font-size:0.85rem;">${escapeHtml(a.name)}</div>`).join('') : '<p style="color:var(--haze);font-size:0.85rem;">暂无</p>'}
      </div>
      <div>
        <h4 style="font-size:0.9rem;color:var(--accent);margin-bottom:0.5rem;">未读</h4>
        ${status.unread.length > 0 ? status.unread.map(a => `<div style="padding:0.3rem 0;font-size:0.85rem;">${escapeHtml(a.name)}</div>`).join('') : '<p style="color:var(--haze);font-size:0.85rem;">全部已读</p>'}
      </div>
    `;
    document.getElementById('modalSave').style.display = 'none';
    openModal();
    document.getElementById('modalSave').style.display = '';
  } catch (e) {
    showToast('加载失败', 'error');
  }
}

async function deleteAuthorAnnouncement(id) {
  if (!await showConfirm('确定要删除这条公告吗？', { danger: true })) return;
  try {
    await adminAPI('DELETE', `/api/admin/author-announcements/${id}`);
    showToast('公告已删除', 'success');
    loadAuthorAnnouncements();
  } catch (e) {
    showToast('删除失败', 'error');
  }
}

async function viewAuthorAnnouncement(id) {
  try {
    const announcements = await adminAPI('GET', '/api/admin/author-announcements');
    const a = announcements.find(x => x.id === id);
    if (!a) return showToast('公告不存在', 'error');

    const readStatus = await adminAPI('GET', `/api/admin/author-announcements/${id}/read-status`);
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
      <h3 style="margin-bottom:1rem;">编辑公告</h3>
      <div style="display:flex;flex-direction:column;gap:0.8rem;">
        <div>
          <label style="font-size:0.85rem;color:var(--haze);">标题</label>
          <input type="text" class="form-input" id="editAaTitle" value="${escapeHtml(a.title)}" style="width:100%;">
        </div>
        <div>
          <label style="font-size:0.85rem;color:var(--haze);">内容</label>
          <textarea class="form-input" id="editAaContent" rows="6" style="width:100%;resize:vertical;">${escapeHtml(a.content)}</textarea>
        </div>
        <div style="display:flex;gap:1rem;align-items:center;">
          <label style="font-size:0.85rem;cursor:pointer;">
            <input type="checkbox" id="editAaPinned" ${a.pinned ? 'checked' : ''}> 置顶
          </label>
          <label style="font-size:0.85rem;cursor:pointer;">
            <input type="checkbox" id="editAaPopup" ${a.popup ? 'checked' : ''}> 首次弹窗
          </label>
        </div>
        <div style="font-size:0.8rem;color:var(--haze);">
          发送时间：${new Date(a.sentAt).toLocaleString('zh-CN')} ｜ 已读 ${readStatus.read.length}/${readStatus.total} 人
        </div>
      </div>
    `;
    const saveBtn = document.getElementById('modalSave');
    saveBtn.style.display = '';
    saveBtn.textContent = '保存';
    saveBtn.onclick = async () => {
      try {
        await adminAPI('PUT', `/api/admin/author-announcements/${id}`, {
          title: document.getElementById('editAaTitle').value.trim(),
          content: document.getElementById('editAaContent').value.trim(),
          pinned: document.getElementById('editAaPinned').checked,
          popup: document.getElementById('editAaPopup').checked
        });
        showToast('保存成功', 'success');
        closeModal();
        loadAuthorAnnouncements();
      } catch (e) {
        showToast('保存失败', 'error');
      }
    };
    openModal();
  } catch (e) {
    showToast('加载失败', 'error');
  }
}

// ===== Contacts =====
async function loadContacts(search = '') {
  try {
    const url = search ? `/api/admin/contacts?search=${encodeURIComponent(search)}` : '/api/admin/contacts';
    const contacts = await adminAPI('GET', url);
    const tbody = document.getElementById('contactsTableBody');
    if (!contacts || contacts.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--haze);padding:2rem;">暂无联系消息</td></tr>';
      return;
    }
    tbody.innerHTML = contacts
      .map((c, i) => {
        const status = c.status || (c.read ? 'read' : 'new');
        const statusText = status === 'replied' ? '已回复' : status === 'archived' ? '已归档' : status === 'in_progress' ? '处理中' : c.read ? '已读' : '未读';
        return `
        <tr style="${status === 'new' ? 'background:rgba(52,152,219,0.05);' : ''}">
          <td style="text-align:center;"><span class="status-badge ${status === 'new' ? 'is-info' : status === 'replied' ? 'is-success' : 'is-warning'}">${statusText}</span></td>
          <td>${escapeHtml(c.name || '')}</td>
          <td>${escapeHtml(c.email || '')}</td>
          <td>${escapeHtml(c.subject || '-')}</td>
          <td class="truncate" style="max-width:200px;" title="${escapeHtml(c.message || '')}">${escapeHtml(c.message || '')}</td>
          <td>${c.createdAt ? formatDateAdmin(c.createdAt) : '-'}</td>
          <td>
            <div class="table-actions">
              <button class="btn-sm btn-edit" onclick="viewContactMessage(${i})">查看</button>
              <button class="btn-sm btn-delete" onclick="deleteContact('${c.id}')">删除</button>
            </div>
          </td>
        </tr>`;
      }).join('');
    window._contactsData = contacts;
  } catch (e) {
    document.getElementById('contactsTableBody').innerHTML =
      '<tr><td colspan="7" style="text-align:center;color:var(--haze);padding:2rem;">加载失败</td></tr>';
  }
}

function filterContacts() {
  const search = document.getElementById('contactsSearch')?.value || '';
  loadContacts(search);
}

async function deleteContact(id) {
  if (!await showConfirm('确定要删除这条消息吗？', { danger: true })) return;
  await adminAPI('DELETE', `/api/admin/contacts/${id}`);
  loadContacts();
}

async function viewContactMessage(index) {
  const c = (window._contactsData || [])[index];
  if (!c) return;

  // Mark as read
  if (!c.read) {
    await adminAPI('PUT', `/api/admin/contacts/${c.id}/read`);
    c.read = true;
  }

  document.getElementById('modalTitle').textContent = '查看消息';
  document.getElementById('modalBody').innerHTML = `
    <div style="margin-bottom:1rem;">
      <label style="font-size:0.8rem;color:var(--haze);">昵称</label>
      <div style="font-size:0.95rem;margin-top:0.2rem;">${escapeHtml(c.name || '匿名')}</div>
    </div>
    <div style="margin-bottom:1rem;">
      <label style="font-size:0.8rem;color:var(--haze);">联系方式</label>
      <div style="font-size:0.95rem;margin-top:0.2rem;">${escapeHtml(c.email || '未填写')}</div>
    </div>
    <div style="margin-bottom:1rem;">
      <label style="font-size:0.8rem;color:var(--haze);">主题</label>
      <div style="font-size:0.95rem;margin-top:0.2rem;">${escapeHtml(c.subject || '无')}</div>
    </div>
    <div style="margin-bottom:1rem;">
      <label style="font-size:0.8rem;color:var(--haze);">时间</label>
      <div style="font-size:0.95rem;margin-top:0.2rem;">${c.createdAt ? formatDateAdmin(c.createdAt) : '-'}</div>
    </div>
    <div class="form-row">
      <div class="form-group">
        <label>处理状态</label>
        <select class="form-input" id="contactStatus">
          <option value="new" ${(c.status || 'new') === 'new' ? 'selected' : ''}>未处理</option>
          <option value="in_progress" ${c.status === 'in_progress' ? 'selected' : ''}>处理中</option>
          <option value="replied" ${c.status === 'replied' ? 'selected' : ''}>已回复</option>
          <option value="archived" ${c.status === 'archived' ? 'selected' : ''}>已归档</option>
        </select>
      </div>
    </div>
    <div class="form-group">
      <label>内部备注</label>
      <textarea class="form-input" id="contactNote" rows="3" placeholder="仅后台可见">${escapeHtml(c.adminNote || '')}</textarea>
    </div>
    <div>
      <label style="font-size:0.8rem;color:var(--haze);">消息内容</label>
      <div style="font-size:0.95rem;line-height:1.8;margin-top:0.5rem;padding:1rem;background:var(--bg);border-radius:var(--radius);white-space:pre-wrap;word-break:break-all;">${escapeHtml(c.message || '')}</div>
    </div>
  `;
  document.getElementById('modalSave').style.display = '';
  document.getElementById('modalSave').textContent = '保存处理状态';
  document.getElementById('modalSave').onclick = async () => {
    const status = document.getElementById('contactStatus').value;
    const adminNote = document.getElementById('contactNote').value;
    const result = await adminAPI('PUT', `/api/admin/contacts/${c.id}`, {
      status, adminNote, read: status !== 'new'
    });
    if (result?.success) {
      c.status = status; c.adminNote = adminNote; c.read = status !== 'new';
      closeModal(true);
      showToast('已保存', 'success');
      loadContacts();
    }
  };
  openModal();
}

// ===== Modal =====
function openModal() {
  modalDirty = false;
  document.getElementById('modalOverlay').classList.add('open');
}

function closeModal(force = false) {
  if (modalDirty && !force) {
    if (!confirm('当前表单还没有保存，确定关闭吗？')) return;
  }
  modalDirty = false;
  document.getElementById('modalOverlay').classList.remove('open');
  document.getElementById('modal').classList.remove('work-editor-modal');
  document.getElementById('modalSave').textContent = '保存';
  document.getElementById('modalSave').style.display = '';
}

// Close modal on overlay click
document.getElementById('modalOverlay').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeModal();
});

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

// ===== Booth Management (ONLY) =====
async function loadBoothsPage() {
  const sel = document.getElementById('boothEventSelect');
  const list = document.getElementById('boothsList');
  if (!sel || !list) return;
  list.innerHTML = '<div style="color:var(--haze);font-size:0.85rem;">加载中…</div>';
  try {
    const [events, circles, works] = await Promise.all([
      adminAPI('GET', '/api/admin/events'),
      adminAPI('GET', '/api/admin/circles'),
      adminAPI('GET', '/api/admin/works')
    ]);
    window._boothCache = { events: events || [], circles: circles || [], works: works || [] };
    const onlyEvents = (events || []).filter(e => e.type === 'only');
    const prev = sel.value;
    sel.innerHTML = onlyEvents.length
      ? onlyEvents.map(e => `<option value="${e.id}">${escapeHtml(e.title)}</option>`).join('')
      : `<option value="">暂无 ONLY 活动，请先在活动管理将类型设为 ONLY</option>`;
    if (prev && onlyEvents.some(e => e.id === prev)) sel.value = prev;
    renderBoothsList();
  } catch (e) {
    console.error(e);
    list.innerHTML = '<div style="color:var(--accent);font-size:0.85rem;">加载失败</div>';
  }
}

function getSelectedBoothEvent() {
  const id = document.getElementById('boothEventSelect')?.value;
  if (!id) return null;
  return (window._boothCache?.events || []).find(e => e.id === id) || null;
}

function renderBoothsList() {
  const list = document.getElementById('boothsList');
  const event = getSelectedBoothEvent();
  if (!list) return;
  if (!event) {
    list.innerHTML = '<div style="color:var(--haze);font-size:0.85rem;">请选择 ONLY 活动</div>';
    return;
  }
  const circles = window._boothCache?.circles || [];
  const works = window._boothCache?.works || [];
  const relatedIds = new Set(event.relatedWorks || []);
  const relatedWorks = works.filter(w => relatedIds.has(w.id));
  const booths = (event.booths || [])
    .map((b, idx) => {
      const code = b.code || b.name || '';
      const title = b.title || '';
      const owners = (b.circleIds || []).map(cid => circles.find(c => c.id === cid)).filter(Boolean);
      const goods = boothGoodsList(b, relatedWorks, circles);
      const tiers = Array.isArray(b.promoTiers) ? b.promoTiers : [];
      return { ...b, code, title, order: b.order ?? idx, owners, goods, goodsCount: goods.length, tiers };
    })
    .sort((a, z) => (a.order ?? 0) - (z.order ?? 0));

  list.innerHTML = `
    <div style="font-size:0.8rem;color:var(--haze);margin-bottom:0.75rem;">
      当前活动：${escapeHtml(event.title)} · 关联周边 ${relatedWorks.length} 件 · 摊位 ${booths.length} 个（↑↓ 调整顺序；摊位内作品也可 ↑↓ 排序）
    </div>
    ${booths.length ? booths.map((b, bi) => `
      <div class="admin-card" style="padding:0.85rem;margin-bottom:0.6rem;">
        <div style="display:flex;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;align-items:flex-start;">
          <div style="display:flex;gap:0.65rem;align-items:flex-start;">
            <div style="width:40px;height:40px;border-radius:10px;overflow:hidden;flex-shrink:0;background:linear-gradient(145deg,#EDE6DA,#D9D0C2);display:flex;align-items:center;justify-content:center;font-weight:700;">
              ${(b.logo || b.owners.find(o => o.logo)?.logo)
                ? `<img src="${escapeHtml(b.logo || b.owners.find(o => o.logo)?.logo)}" alt="" style="width:100%;height:100%;object-fit:cover;">`
                : escapeHtml((b.code || '?').slice(0,1))}
            </div>
            <div>
              <div style="font-weight:700;font-size:0.95rem;">
                ${escapeHtml(b.code || '摊位')}${b.title ? ` <span style="font-weight:500;color:var(--muted);">· ${escapeHtml(b.title)}</span>` : ''}
              </div>
              <div style="font-size:0.78rem;color:var(--haze);margin-top:0.2rem;">
                摊主：${b.owners.length ? b.owners.map(c => escapeHtml(c.name)).join('、') : '未挂接'} · 关联周边 ${b.goodsCount} 件${Array.isArray(b.workIds) && b.workIds.length ? '（已勾选作品）' : ''}
              </div>
              <div style="font-size:0.78rem;color:var(--haze);margin-top:0.15rem;">
                赠品档：${b.tiers.length ? b.tiers.map(t => {
                  const ids = tierGiftIds(t);
                  const names = ids.map(id => works.find(w => w.id === id)?.title).filter(Boolean);
                  const label = names.length ? names.join('、') : (t.text || '赠品');
                  return `满${t.minAmount||0}→${escapeHtml(label)}`;
              }).join('；') : '无'}
              </div>
            </div>
          </div>
          <div style="display:flex;gap:0.3rem;align-items:center;">
            <button class="btn-sm" title="摊位上移" onclick="moveBooth('${b.id}', -1)" ${bi === 0 ? 'disabled style="opacity:0.4"' : ''}>↑</button>
            <button class="btn-sm" title="摊位下移" onclick="moveBooth('${b.id}', 1)" ${bi === booths.length - 1 ? 'disabled style="opacity:0.4"' : ''}>↓</button>
            <button class="btn-sm btn-edit" onclick="openBoothModal('${b.id}')">编辑</button>
            <button class="btn-sm btn-delete" onclick="deleteBooth('${b.id}')">删除</button>
          </div>
        </div>
        ${b.goods.length ? `
          <div style="margin-top:0.75rem;padding-top:0.65rem;border-top:1px dashed var(--line);">
            <div style="font-size:0.75rem;color:var(--haze);margin-bottom:0.4rem;letter-spacing:0.04em;">摊位作品（↑↓ 排序）</div>
            <div style="display:flex;flex-direction:column;gap:0.3rem;">
              ${b.goods.map((g, gi) => `
                <div style="display:flex;align-items:center;gap:0.45rem;font-size:0.8rem;padding:0.3rem 0.4rem;border-radius:6px;background:var(--paper);">
                  <span style="color:var(--haze);width:1.2rem;text-align:right;">${gi + 1}.</span>
                  ${g.images && g.images[0]
                    ? `<img src="${escapeHtml(g.images[0])}" alt="" style="width:28px;height:28px;border-radius:4px;object-fit:cover;flex-shrink:0;">`
                    : `<div style="width:28px;height:28px;border-radius:4px;background:linear-gradient(145deg,#EDE6DA,#D9D0C2);flex-shrink:0;"></div>`}
                  <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(g.title || '')}</span>
                  ${(b.claimConditions || {})[g.id] ? `<span title="条件领取：${escapeHtml(b.claimConditions[g.id])}" style="flex-shrink:0;font-size:0.68rem;font-weight:600;color:var(--warning);border:1px solid rgba(196,138,42,.4);background:rgba(196,138,42,.12);border-radius:999px;padding:0 6px;">条件领取</span>` : ''}
                  <button class="btn-sm" title="作品上移" onclick="moveBoothGood('${b.id}','${g.id}',-1)" ${gi === 0 ? 'disabled style="opacity:0.35;padding:0.15rem 0.4rem;"' : 'style="padding:0.15rem 0.4rem;"'}>↑</button>
                  <button class="btn-sm" title="作品下移" onclick="moveBoothGood('${b.id}','${g.id}',1)" ${gi === b.goods.length - 1 ? 'disabled style="opacity:0.35;padding:0.15rem 0.4rem;"' : 'style="padding:0.15rem 0.4rem;"'}>↓</button>
                </div>
              `).join('')}
            </div>
          </div>
        ` : `<div style="margin-top:0.6rem;font-size:0.75rem;color:var(--haze);">该摊位暂无关联本活动的作品</div>`}
      </div>
    `).join('') : '<div style="color:var(--haze);font-size:0.85rem;">该活动暂无摊位，点右上角「新增摊位」。</div>'}
  `;
}

function tierGiftIds(t) {
  if (!t) return [];
  if (Array.isArray(t.giftWorkIds)) {
    const ids = t.giftWorkIds.filter(Boolean);
    if (ids.length) return ids;
  }
  return t.giftWorkId ? [t.giftWorkId] : [];
}

function boothGoodsList(booth, relatedWorks, circles) {
  const owners = (booth.circleIds || []).map(cid => circles.find(c => c.id === cid)).filter(Boolean);
  const ownerIds = new Set(owners.map(c => c.id));
  let goods = relatedWorks.filter(w => (w.circles || []).some(cid => ownerIds.has(cid)));
  if (Array.isArray(booth.workIds) && booth.workIds.length) {
    const sel = new Set(booth.workIds);
    goods = relatedWorks.filter(w => sel.has(w.id));
  }
  const order = Array.isArray(booth.goodsOrder) ? booth.goodsOrder : [];
  const rank = new Map(order.map((id, i) => [id, i]));
  return goods.slice().sort((a, z) => {
    const ra = rank.has(a.id) ? rank.get(a.id) : Number.MAX_SAFE_INTEGER;
    const rz = rank.has(z.id) ? rank.get(z.id) : Number.MAX_SAFE_INTEGER;
    if (ra !== rz) return ra - rz;
    return String(a.title || '').localeCompare(String(z.title || ''));
  });
}

function normalizeBooths(booths) {
  return (booths || []).map((b, i) => ({
    id: b.id || ('b' + Date.now() + Math.random().toString(36).slice(2, 6)),
    code: b.code || b.name || '',
    title: b.title || '',
    logo: b.logo || '',
    description: b.description || '',
    images: Array.isArray(b.images) ? b.images.filter(Boolean).map(String) : [],
    order: b.order ?? i,
    circleIds: b.circleIds || [],
    workIds: Array.isArray(b.workIds) ? [...new Set(b.workIds.filter(Boolean).map(String))] : [],
    goodsGroups: Array.isArray(b.goodsGroups)
      ? b.goodsGroups.filter(g => g && typeof g === 'object').map(g => ({
          id: String(g.id || ('c' + Date.now())),
          name: String(g.name || '').trim().slice(0, 40),
          workIds: [...new Set((Array.isArray(g.workIds) ? g.workIds : []).filter(Boolean).map(String))]
        }))
      : [],
    goodsOrder: Array.isArray(b.goodsOrder) ? b.goodsOrder.filter(Boolean) : [],
    claimConditions: (b.claimConditions && typeof b.claimConditions === 'object' && !Array.isArray(b.claimConditions)) ? { ...b.claimConditions } : {},
    promoTiers: Array.isArray(b.promoTiers)
      ? b.promoTiers
          .filter(t => t && (t.minAmount != null || tierGiftIds(t).length || t.text))
          .map(t => {
            const ids = tierGiftIds(t);
            return { minAmount: t.minAmount || 0, giftWorkId: ids[0] || '', giftWorkIds: ids, text: t.text || '' };
          })
      : (b.promo ? [{ minAmount: b.promo.minAmount || 0, giftWorkId: '', giftWorkIds: [], text: b.promo.text || '' }] : [])
  }));
}

async function saveBoothsForEvent(eventId, booths) {
  await adminAPI('PUT', `/api/admin/events/${eventId}`, { booths });
  // refresh local cache event
  const ev = (window._boothCache?.events || []).find(e => e.id === eventId);
  if (ev) ev.booths = booths;
}

function openBoothModal(boothId = null) {
  const event = getSelectedBoothEvent();
  if (!event) { showToast('请先选择 ONLY 活动', 'error'); return; }
  const booths = normalizeBooths(event.booths);
  const booth = boothId ? booths.find(b => b.id === boothId) : null;
  const circles = window._boothCache?.circles || [];
  const works = window._boothCache?.works || [];
  const relatedWorks = works.filter(w => (event.relatedWorks || []).includes(w.id));
  const selectedOwners = new Set(booth?.circleIds || []);
  // 展示作品：仅限本摊已挂接摊主的作品
  const boothOwnerWorks = (booth && (booth.circleIds || []).length)
    ? relatedWorks.filter(w => (w.circles || []).some(cid => selectedOwners.has(cid)))
    : relatedWorks;
  const tiers = booth?.promoTiers?.length ? booth.promoTiers : [{ minAmount: 50, giftWorkId: '', giftWorkIds: [], text: '' }];
  const claimGoods = booth ? boothGoodsList(booth, relatedWorks, circles) : [];
  const claimMap = (booth?.claimConditions && typeof booth.claimConditions === 'object' && !Array.isArray(booth.claimConditions)) ? booth.claimConditions : {};

  document.getElementById('modalTitle').textContent = booth ? '编辑摊位' : '新增摊位';
  document.getElementById('modalBody').innerHTML = `
    <div class="form-row">
      <div class="form-group">
        <label>摊位号 <span style="color:var(--accent)">*</span></label>
        <input class="form-input" id="boothCode" value="${escapeHtml(booth?.code || '')}" placeholder="如 A1">
      </div>
      <div class="form-group">
        <label>显示名（可选）</label>
        <input class="form-input" id="boothTitle" value="${escapeHtml(booth?.title || '')}" placeholder="如 关灯睡大 · 主摊">
      </div>
    </div>
    <div class="form-group">
      <label>摊位头像（可选，不填则用第一位摊主头像）</label>
      <div id="boothLogoPreview" style="margin-bottom:0.4rem;">
        ${booth?.logo ? `<div style="position:relative;display:inline-block;"><img src="${escapeHtml(booth.logo)}" style="width:48px;height:48px;object-fit:cover;border-radius:10px;"></div>` : ''}
      </div>
      <input type="file" id="boothLogoInput" accept="image/*" style="font-size:0.85rem;">
      <div style="display:flex;gap:0.4rem;margin-top:0.4rem;flex-wrap:wrap;">
        <button type="button" class="btn-sm btn-edit" onclick="uploadBoothLogo()">上传头像</button>
        <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageFromLibrary('booth-logo')">从图片库选择</button>
        ${booth?.logo ? `<button type="button" class="btn-sm" onclick="clearBoothLogo()">清除自定义头像</button>` : ''}
      </div>
    </div>
    <div class="form-group">
      <label>摊位简介（前台展开详情展示）</label>
      <textarea class="form-input" id="boothDescription" style="min-height:72px;" placeholder="介绍本摊位特色、现场活动等">${escapeHtml(booth?.description || '')}</textarea>
    </div>
    <div class="form-group">
      <label>宣传图（可多张）</label>
      <div id="boothImagesPreview" style="display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.4rem;">
        ${(booth?.images || []).map(u => `<div style="position:relative;display:inline-block;"><img src="${escapeHtml(u)}" style="width:64px;height:64px;object-fit:cover;border-radius:6px;"><button type="button" onclick="this.parentElement.remove()" style="position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;background:var(--accent);color:white;border:none;font-size:9px;cursor:pointer;line-height:1;">×</button></div>`).join('')}
      </div>
      <input type="file" id="boothImagesInput" accept="image/*" multiple style="font-size:0.85rem;">
      <div style="display:flex;gap:0.4rem;margin-top:0.4rem;flex-wrap:wrap;">
        <button type="button" class="btn-sm btn-edit" onclick="uploadBoothImages()">上传宣传图</button>
        <button type="button" class="btn-sm" style="background:var(--accent-alt);color:white;" onclick="pickImageFromLibrary('booth-images')">从图片库选择</button>
      </div>
    </div>
    <div class="form-group">
      <label>挂接摊主（可多选）</label>
      <input type="text" class="form-input" id="boothOwnerSearch" placeholder="搜索作者名称..." style="margin-bottom:0.45rem;padding:0.4rem 0.8rem;font-size:0.85rem;" oninput="filterBoothOwners(this.value)">
      <div id="boothOwnerList" style="display:flex;flex-wrap:wrap;gap:0.35rem;max-height:160px;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:0.5rem;">
        ${circles.map(c => `
          <label class="booth-owner-item" data-name="${escapeHtml((c.name || '').toLowerCase())}" style="font-size:0.78rem;display:inline-flex;align-items:center;gap:0.25rem;border:1px solid var(--line);border-radius:999px;padding:0.2rem 0.55rem;cursor:pointer;background:var(--card);">
            <input type="checkbox" class="booth-circle" value="${c.id}" ${selectedOwners.has(c.id) ? 'checked' : ''}>
            ${escapeHtml(c.name)}
          </label>
        `).join('') || '<span style="font-size:0.8rem;color:var(--haze);">暂无作者</span>'}
      </div>
      <div id="boothOwnerEmpty" style="display:none;font-size:0.8rem;color:var(--haze);padding:0.4rem;">无匹配作者</div>
    </div>
    <div class="form-group">
      <label>展示作品（可多选 · 不勾选则展示摊主全部关联作品；仅限本摊已挂接摊主的作品）</label>
      <div id="boothWorkList" style="display:flex;flex-wrap:wrap;gap:0.35rem;max-height:160px;overflow:auto;border:1px solid var(--line);border-radius:8px;padding:0.5rem;">
        ${boothOwnerWorks.map(w => `
          <label style="font-size:0.78rem;display:inline-flex;align-items:center;gap:0.25rem;border:1px solid var(--line);border-radius:999px;padding:0.2rem 0.55rem;cursor:pointer;background:var(--card);">
            <input type="checkbox" class="booth-work" value="${escapeHtml(w.id)}" ${(booth?.workIds || []).includes(w.id) ? 'checked' : ''}>
            ${escapeHtml(w.title || '')}
          </label>
        `).join('') || '<span style="font-size:0.8rem;color:var(--haze);">请先挂接摊主，再勾选其作品</span>'}
      </div>
    </div>
    <div class="form-group">
      <label>自定义分类（可选 · 不添加则前台不分类；未归类作品显示在「其他」）</label>
      <div id="boothGroupList" style="display:flex;flex-direction:column;gap:0.5rem;margin-bottom:0.5rem;">
        ${(booth?.goodsGroups || []).map(g => renderBoothGroupRow(g, boothOwnerWorks)).join('')}
      </div>
      <button type="button" class="btn-sm" onclick="addBoothGroupRow()">+ 添加分类</button>
    </div>
    <div class="form-group">
      <label>满额赠品档（可多档 · 一档可送多个作品）· 前提是作品已关联本活动</label>
      <div id="boothTierList" style="display:flex;flex-direction:column;gap:0.5rem;margin-bottom:0.5rem;">
        ${tiers.map((t, i) => renderBoothTierRow(t, relatedWorks, i)).join('')}
      </div>
      <button type="button" class="btn-sm" onclick="addBoothTierRow()">+ 添加一档</button>
      <div style="font-size:0.75rem;color:var(--haze);margin-top:0.35rem;">到额后现场清单会自动加入该档勾选的全部赠品作品（各 ×1，金额 0）。</div>
    </div>
    <div class="form-group">
      <label>条件领取（可选 · 按本摊位作品设置）</label>
      ${claimGoods.length ? `
        <div id="boothClaimList" style="display:flex;flex-direction:column;gap:0.5rem;">
          ${claimGoods.map(g => `
            <div style="display:flex;align-items:flex-start;gap:0.5rem;">
              <span style="flex:0 0 38%;font-size:0.8rem;padding-top:0.45rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(g.title || '')}</span>
              <textarea class="form-input booth-claim" data-work="${g.id}" rows="2" style="flex:1;padding:0.35rem 0.6rem;font-size:0.82rem;line-height:1.55;min-height:44px;resize:vertical;" placeholder="留空为无条件，可换行，如：购满 50 元可领取">${escapeHtml(claimMap[g.id] || '')}</textarea>
            </div>
          `).join('')}
        </div>
        <div style="font-size:0.75rem;color:var(--haze);margin-top:0.35rem;">支持换行。前台在该周边旁显示「条件领取」按钮，点击查看条件；同一作品在不同摊位可分别设置。</div>
      ` : `<div style="font-size:0.8rem;color:var(--haze);">先保存摊位并挂接摊主，可在此按作品设置条件领取。</div>`}
    </div>
  `;
  document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
    const code = document.getElementById('boothCode').value.trim();
    if (!code) { showToast('请填写摊位号', 'error'); return; }
    const title = document.getElementById('boothTitle').value.trim();
    const logo = document.querySelector('#boothLogoPreview img')?.src || '';
    const circleIds = [...document.querySelectorAll('#modalBody .booth-circle:checked')].map(i => i.value);
    const promoTiers = [...document.querySelectorAll('#boothTierList .booth-tier-row')].map(row => {
      const minAmount = Number(row.querySelector('.tier-min')?.value) || 0;
      const giftWorkIds = [...row.querySelectorAll('.tier-gift:checked')].map(i => i.value);
      const giftWorkId = giftWorkIds[0] || '';
      const text = row.querySelector('.tier-text')?.value.trim() || '';
      if (!giftWorkIds.length && !text) return null;
      return { minAmount, giftWorkId, giftWorkIds, text };
    }).filter(Boolean);
    const next = normalizeBooths(booths);
    const workIds = [...document.querySelectorAll('#modalBody .booth-work:checked')].map(i => i.value);
    const goodsGroups = [...document.querySelectorAll('#boothGroupList .booth-group-row')].map(row => {
      const name = row.querySelector('.booth-group-name')?.value.trim() || '';
      const ids = [...row.querySelectorAll('.booth-group-work:checked')].map(i => i.value);
      if (!name && !ids.length) return null;
      return { id: row.dataset.id || ('c' + Date.now()), name, workIds: ids };
    }).filter(Boolean);
    const payload = {
      id: booth?.id || ('b' + Date.now() + Math.random().toString(36).slice(2, 6)),
      code, title, logo, circleIds, promoTiers, workIds, goodsGroups,
      description: document.getElementById('boothDescription')?.value || '',
      images: [...document.querySelectorAll('#boothImagesPreview img')].map(img => img.src),
      goodsOrder: Array.isArray(booth?.goodsOrder) ? booth.goodsOrder.slice() : []
    };
    if (document.getElementById('boothClaimList')) {
      payload.claimConditions = {};
      document.querySelectorAll('#boothClaimList .booth-claim').forEach(inp => {
        payload.claimConditions[inp.dataset.work] = inp.value.trim();
      });
    } else {
      payload.claimConditions = booth?.claimConditions || {};
    }
    if (booth) {
      const idx = next.findIndex(b => b.id === booth.id);
      if (idx >= 0) {
        payload.order = booth.order ?? idx;
        next[idx] = payload;
      } else next.push(payload);
    } else {
      payload.order = next.length;
      next.push(payload);
    }
    await saveBoothsForEvent(event.id, next);
    closeModal();
    renderBoothsList();
    showToast('摊位已保存');
  });
  openModal();
}

function renderBoothGroupRow(group, works) {
  const selected = new Set(Array.isArray(group?.workIds) ? group.workIds : []);
  return `<div class="booth-group-row" data-id="${escapeHtml(group?.id || '')}" style="display:flex;flex-direction:column;gap:0.4rem;border:1px solid var(--line);border-radius:8px;padding:0.55rem 0.65rem;">
    <div style="display:flex;gap:0.4rem;align-items:center;">
      <input class="form-input booth-group-name" style="flex:1;min-width:0;" placeholder="分类名称，如：新品" value="${escapeHtml(group?.name || '')}">
      <button type="button" class="btn-sm btn-delete" onclick="this.closest('.booth-group-row').remove()">删</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:0.3rem;max-height:120px;overflow:auto;">
      ${works.length ? works.map(w => `
        <label style="font-size:0.75rem;display:inline-flex;align-items:center;gap:0.25rem;border:1px solid var(--line);border-radius:999px;padding:0.2rem 0.55rem;cursor:pointer;background:var(--card);">
          <input type="checkbox" class="booth-group-work" value="${escapeHtml(w.id)}" ${selected.has(w.id) ? 'checked' : ''}>
          ${escapeHtml(w.title || '')}
        </label>
      `).join('') : '<span style="font-size:0.78rem;color:var(--haze);">暂无可选作品</span>'}
    </div>
  </div>`;
}

function addBoothGroupRow() {
  const event = getSelectedBoothEvent();
  const works = window._boothCache?.works || [];
  const circles = window._boothCache?.circles || [];
  const relatedWorks = works.filter(w => (event?.relatedWorks || []).includes(w.id));
  // 默认按当前已勾选摊主过滤；未挂接时展示全部关联作品
  const owners = new Set([...document.querySelectorAll('#modalBody .booth-circle:checked')].map(i => i.value));
  const pool = owners.size
    ? relatedWorks.filter(w => (w.circles || []).some(cid => owners.has(cid)))
    : relatedWorks;
  const list = document.getElementById('boothGroupList');
  if (!list) return;
  list.insertAdjacentHTML('beforeend', renderBoothGroupRow({ id: 'c' + Date.now(), name: '', workIds: [] }, pool));
}

function renderBoothTierRow(t, relatedWorks, i) {
  const selected = new Set(tierGiftIds(t));
  return `<div class="booth-tier-row" data-i="${i}" style="display:flex;flex-direction:column;gap:0.4rem;border:1px solid var(--line);border-radius:8px;padding:0.55rem 0.65rem;">
    <div style="display:flex;gap:0.4rem;flex-wrap:wrap;align-items:center;">
      <input class="form-input tier-min" type="number" min="0" style="width:100px;" placeholder="满额" value="${t.minAmount ?? ''}">
      <input class="form-input tier-text" style="flex:1;min-width:120px;" placeholder="备注文案" value="${escapeHtml(t.text || '')}">
      <button type="button" class="btn-sm btn-delete" onclick="this.closest('.booth-tier-row').remove()">删</button>
    </div>
    <div style="font-size:0.75rem;color:var(--haze);">赠品作品（可多选）</div>
    <div style="display:flex;flex-wrap:wrap;gap:0.3rem;max-height:120px;overflow:auto;">
      ${relatedWorks.length ? relatedWorks.map(w => `
        <label style="font-size:0.75rem;display:inline-flex;align-items:center;gap:0.25rem;border:1px solid var(--line);border-radius:999px;padding:0.2rem 0.55rem;cursor:pointer;background:var(--card);">
          <input type="checkbox" class="tier-gift" value="${w.id}" ${selected.has(w.id) ? 'checked' : ''}>
          ${escapeHtml(w.title)}
        </label>
      `).join('') : '<span style="font-size:0.78rem;color:var(--haze);">暂无可选关联作品</span>'}
    </div>
  </div>`;
}

function addBoothTierRow() {
  const event = getSelectedBoothEvent();
  const works = window._boothCache?.works || [];
  const relatedWorks = works.filter(w => (event?.relatedWorks || []).includes(w.id));
  const list = document.getElementById('boothTierList');
  if (!list) return;
  list.insertAdjacentHTML('beforeend', renderBoothTierRow({ minAmount: '', giftWorkId: '', giftWorkIds: [], text: '' }, relatedWorks, Date.now()));
}

async function uploadBoothLogo() {
  const input = document.getElementById('boothLogoInput');
  if (!input || !input.files || !input.files[0]) { showToast('请选择图片', 'error'); return; }
  const fd = new FormData();
  fd.append('image', input.files[0]);
  try {
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: fd
    });
    const data = await res.json();
    if (!res.ok || !data.url) throw new Error(data.error || '上传失败');
    document.getElementById('boothLogoPreview').innerHTML =
      `<div style="position:relative;display:inline-block;"><img src="${escapeHtml(data.url)}" style="width:48px;height:48px;object-fit:cover;border-radius:10px;"></div>`;
    showToast('头像已上传，保存摊位后生效');
  } catch (e) {
    console.error(e);
    showToast(e.message || '上传失败', 'error');
  }
}

async function uploadBoothImages() {
  const input = document.getElementById('boothImagesInput');
  if (!input || !input.files || !input.files.length) { showToast('请选择图片', 'error'); return; }
  const preview = document.getElementById('boothImagesPreview');
  for (const file of input.files) {
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: fd
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || '上传失败');
      if (preview) appendImagePreview(preview, data.url);
    } catch (e) {
      console.error(e);
      showToast(e.message || '上传失败', 'error');
    }
  }
  input.value = '';
  showToast('宣传图已上传，保存摊位后生效');
}

function filterBoothOwners(q) {
  const query = String(q || '').trim().toLowerCase();
  const items = [...document.querySelectorAll('#boothOwnerList .booth-owner-item')];
  let shown = 0;
  items.forEach(el => {
    const name = el.dataset.name || '';
    const ok = !query || name.includes(query);
    el.style.display = ok ? '' : 'none';
    if (ok) shown++;
  });
  const empty = document.getElementById('boothOwnerEmpty');
  if (empty) empty.style.display = shown ? 'none' : 'block';
}

function clearBoothLogo() {
  document.getElementById('boothLogoPreview').innerHTML = '';
}

async function deleteBooth(boothId) {
  const event = getSelectedBoothEvent();
  if (!event) return;
  if (!await showConfirm('确定删除该摊位？', { danger: true })) return;
  const booths = normalizeBooths(event.booths).filter(b => b.id !== boothId);
  booths.forEach((b, i) => { b.order = i; });
  await saveBoothsForEvent(event.id, booths);
  renderBoothsList();
  showToast('已删除');
}

async function moveBooth(boothId, dir) {
  const event = getSelectedBoothEvent();
  if (!event) return;
  const booths = normalizeBooths(event.booths)
    .sort((a, z) => (a.order ?? 0) - (z.order ?? 0));
  const i = booths.findIndex(b => b.id === boothId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= booths.length) return;
  const tmp = booths[i];
  booths[i] = booths[j];
  booths[j] = tmp;
  booths.forEach((b, k) => { b.order = k; });
  await saveBoothsForEvent(event.id, booths);
  renderBoothsList();
}

async function moveBoothGood(boothId, workId, dir) {
  const event = getSelectedBoothEvent();
  if (!event) return;
  const circles = window._boothCache?.circles || [];
  const works = window._boothCache?.works || [];
  const relatedIds = new Set(event.relatedWorks || []);
  const relatedWorks = works.filter(w => relatedIds.has(w.id));
  const booths = normalizeBooths(event.booths)
    .sort((a, z) => (a.order ?? 0) - (z.order ?? 0));
  const booth = booths.find(b => b.id === boothId);
  if (!booth) return;
  const goods = boothGoodsList(booth, relatedWorks, circles);
  const i = goods.findIndex(g => g.id === workId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= goods.length) return;
  const ids = goods.map(g => g.id);
  const tmp = ids[i];
  ids[i] = ids[j];
  ids[j] = tmp;
  booth.goodsOrder = ids;
  await saveBoothsForEvent(event.id, booths);
  renderBoothsList();
}



// Refresh the approval queue while it is open (keeps new submissions visible).
setInterval(() => {
  if (currentPage === 'approval' && !document.hidden && !document.querySelector('.approval-cb:checked')) {
    loadApprovalPage().catch(() => {});
  }
}, 30000);

// Lightweight command palette (Ctrl/Cmd+K).
let adminCmdOverlay = null;
function closeAdminCommandPalette() {
  adminCmdOverlay?.remove();
  adminCmdOverlay = null;
}
function openAdminCommandPalette() {
  if (adminCmdOverlay) return;
  const nav = [
    ['仪表盘', 'dashboard'], ['运维中心', 'health'], ['审核管理', 'approval'], ['作品管理', 'works'],
    ['活动管理', 'events'], ['作者管理', 'circles'], ['企划管理', 'projects'],
    ['动态管理', 'updates'], ['首页轮播', 'carousel'], ['图片管理', 'images'], ['分类管理', 'categories'],
    ['页面设置', 'settings'], ['数据备份', 'backup'], ['公告管理', 'announcements'],
    ['联系消息', 'contacts'], ['编辑历史', 'editlog'], ['浏览统计', 'page-stats'], ['作者统计', 'author-stats']
  ].map(([label, page]) => ({ label, page, type: '页面' }));
  const overlay = document.createElement('div');
  overlay.className = 'cmd-overlay';
  overlay.innerHTML = '<div class="cmd-box"><input id="adminCmdInput" placeholder="搜索页面、作品、作者、活动、企划、动态…" autocomplete="off"><div class="cmd-list" id="adminCmdList"></div></div>';
  document.body.appendChild(overlay);
  adminCmdOverlay = overlay;
  const input = overlay.querySelector('#adminCmdInput');
  const list = overlay.querySelector('#adminCmdList');
  let entries = nav.slice();
  let shown = [];
  const render = () => {
    const q = input.value.trim().toLowerCase();
    shown = entries.filter(x => !q || x.label.toLowerCase().includes(q) || (x.type || '').toLowerCase().includes(q)).slice(0, 30);
    list.innerHTML = '';
    if (!shown.length) {
      list.innerHTML = '<div class="cmd-empty">没有匹配结果</div>';
      return;
    }
    shown.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.className = 'cmd-item' + (idx === 0 ? ' active' : '');
      btn.type = 'button';
      btn.innerHTML = '<span>' + escapeHtml(item.label) + '</span><small>' + escapeHtml(item.type || '') + '</small>';
      btn.onclick = () => choose(item);
      list.appendChild(btn);
    });
  };
  const choose = (item) => {
    closeAdminCommandPalette();
    navigateTo(item.page);
    if (item.query) {
      setTimeout(() => {
        const box = document.getElementById('page-' + item.page);
        const search = box?.querySelector('input[type="search"], input[placeholder*="搜索"]');
        if (search) { search.value = item.query; search.dispatchEvent(new Event('input', { bubbles: true })); }
      }, 500);
    }
  };
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAdminCommandPalette();
    if (e.key === 'Enter' && shown[0]) choose(shown[0]);
  });
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeAdminCommandPalette(); });
  render();
  input.focus();
  Promise.allSettled([
    adminAPI('GET', '/api/admin/works'),
    adminAPI('GET', '/api/admin/circles'),
    adminAPI('GET', '/api/admin/events'),
    adminAPI('GET', '/api/admin/projects'),
    adminAPI('GET', '/api/admin/updates')
  ]).then(([w, c, e, p, u]) => {
    const add = (arr, type, page, field) => (arr || []).forEach(x => entries.push({
      label: x[field] || x.name || x.id, page, type, query: x[field] || x.name || ''
    }));
    add(w.value, '作品', 'works', 'title');
    add(c.value, '作者', 'circles', 'name');
    add(e.value, '活动', 'events', 'title');
    add(p.value, '企划', 'projects', 'title');
    add(u.value, '动态', 'updates', 'title');
    render();
  });
}
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openAdminCommandPalette();
  }
  if (e.key === 'Escape') closeAdminCommandPalette();
});


// Label table cells so mobile CSS can show them as cards.
function decorateAdminTables() {
  document.querySelectorAll('.admin-table').forEach((table) => {
    const headers = [...table.querySelectorAll('thead th')].map(th => th.textContent.trim());
    if (!headers.length) return;
    table.querySelectorAll('tbody tr').forEach((tr) => {
      [...tr.children].forEach((td, i) => {
        if (td.tagName === 'TD') td.dataset.label = headers[i] || '';
      });
    });
  });
}
let __tableRaf = null;
const __tableObserver = new MutationObserver(() => {
  if (__tableRaf) return;
  __tableRaf = requestAnimationFrame(() => { __tableRaf = null; decorateAdminTables(); });
});
const __adminContent = document.getElementById('adminContent');
if (__adminContent) __tableObserver.observe(__adminContent, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', decorateAdminTables);
