// Work editor: a wider, sectioned form that keeps the existing admin field IDs.
function setWorkEditorCategory(value) {
  const select = document.getElementById('wCategory');
  if (!select) return;
  select.value = value;
  document.querySelectorAll('#wCategoryChips .aw-chip').forEach(btn => {
    btn.classList.toggle('on', btn.dataset.value === value);
  });
  syncWorkEditorCustomCategory();
  updateWorkMiniPreview();
}

function setWorkEditorStatus(value) {
  const select = document.getElementById('wStatus');
  if (!select) return;
  select.value = value;
  document.querySelectorAll('#wStatusChips .aw-chip').forEach(btn => {
    btn.classList.toggle('on', btn.dataset.value === value);
  });
}

function syncWorkEditorCustomCategory() {
  const field = document.getElementById('wCustomCategoryField');
  const select = document.getElementById('wCategory');
  if (field && select) field.classList.toggle('show', select.value === 'qita');
  updateWorkMiniPreview();
}

function updateWorkMiniPreview() {
  const title = document.getElementById('wTitle');
  const price = document.getElementById('wPrice');
  const miniTitle = document.getElementById('awMiniTitle');
  const miniPrice = document.getElementById('awMiniPrice');
  const miniTag = document.getElementById('awMiniTag');
  const category = document.getElementById('wCategory');
  const custom = document.getElementById('wCustomCategory');
  if (miniTitle && title) miniTitle.textContent = title.value.trim() || '未命名作品';
  if (miniPrice && price) miniPrice.textContent = price.value.trim() || '价格待定';
  if (miniTag && category) {
    const label = category.value === 'qita'
      ? ((custom?.value || '').trim() || '其它')
      : (CATEGORIES[category.value] || category.value);
    miniTag.textContent = label;
  }
}

function addAdminWorkCircle() {
  const input = document.getElementById('wCircleInput');
  const tagsDiv = document.getElementById('wCirclesTags');
  if (!input || !tagsDiv) return;
  const name = input.value.trim();
  if (!name) return;
  const matched = adminCirclesData.find(c => c.name === name);
  const cid = matched ? matched.id : name;
  if ([...tagsDiv.querySelectorAll('.circle-tag')].some(el => el.dataset.cid === cid)) {
    input.value = '';
    return;
  }
  const span = document.createElement('span');
  span.className = 'circle-tag';
  span.dataset.cid = cid;
  span.innerHTML = `${escText(matched?.name || name)}<span class="rm-circle-tag" style="cursor:pointer;color:var(--accent);font-weight:bold;">&times;</span>`;
  span.querySelector('.rm-circle-tag').addEventListener('click', () => span.remove());
  tagsDiv.appendChild(span);
  input.value = '';
}

function initAdminWorkEditorInteractions() {
  initTagChipBoxes(document.getElementById('modalBody'));
  const add = document.getElementById('addCircleBtn');
  const input = document.getElementById('wCircleInput');
  if (add && !add.dataset.bound) {
    add.dataset.bound = '1';
    add.addEventListener('click', addAdminWorkCircle);
  }
  if (input && !input.dataset.bound) {
    input.dataset.bound = '1';
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); addAdminWorkCircle(); }
    });
  }
  document.querySelectorAll('#wCirclesTags .rm-circle-tag').forEach(btn => {
    if (btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', () => btn.closest('.circle-tag')?.remove());
  });
}

function openWorkModal(work = null, returnToCircleId = null) {
  const isEdit = !!work;
  const hasPendingRevision = !!work?.pendingRevision;
  if (hasPendingRevision) work = { ...work, ...work.pendingRevision };

  const modal = document.getElementById('modal');
  modal.classList.add('work-editor-modal');
  const titleEl = document.getElementById('modalTitle');
  titleEl.innerHTML = `${isEdit ? '编辑作品' : '新增作品'}<small>${escText(work?.title || '')}${work?.id ? ` · ${escText(work.id)}` : ' · 创建新的作品条目'}</small>`;
  document.getElementById('modalSave').textContent = isEdit ? '保存作品' : '创建作品';

  const catEntries = Object.entries(CATEGORIES);
  const statusEntries = Object.entries(STATUS_LABELS);
  const selectedCategory = catEntries.some(([k]) => k === work?.category) ? work.category : (catEntries[0]?.[0] || '');
  const selectedStatus = statusEntries.some(([k]) => k === work?.status) ? work.status : (statusEntries[0]?.[0] || '');
  const images = Array.isArray(work?.images) ? work.images : [];
  const moreImages = Array.isArray(work?.moreImages) ? work.moreImages : [];
  const selectedCircleIds = Array.isArray(work?.circles) ? work.circles : [];
  const selectedProjectIds = Array.isArray(work?.relatedProjects) ? work.relatedProjects : [];
  const imageCard = (src) => `<div class="aw-image-card"><img src="${safeImgUrl(src)}" alt=""><button type="button" aria-label="移除图片" onclick="this.parentElement.remove()">&times;</button></div>`;
  const categoryChips = catEntries.map(([k, v]) =>
    `<button type="button" class="aw-chip${k === selectedCategory ? ' on' : ''}" data-value="${escAttr(k)}" onclick="setWorkEditorCategory('${escAttr(k)}')">${escText(v)}</button>`
  ).join('');
  const statusChips = statusEntries.map(([k, v]) =>
    `<button type="button" class="aw-chip${k === selectedStatus ? ' on' : ''}" data-value="${escAttr(k)}" onclick="setWorkEditorStatus('${escAttr(k)}')">${escText(v)}</button>`
  ).join('');
  const circleTags = selectedCircleIds.map(cid =>
    `<span class="circle-tag" data-cid="${escAttr(cid)}">${escText(adminCirclesMap[cid] || cid)}<span class="rm-circle-tag" data-rm="1">&times;</span></span>`
  ).join('');
  const projectItems = (adminProjectsData || []).map(p => `
    <label class="work-project-item" data-title="${escAttr((p.title || '').toLowerCase())}">
      <input type="checkbox" class="w-project-cb" value="${escAttr(p.id)}" ${selectedProjectIds.includes(p.id) ? 'checked' : ''}>
      <span>${escText(p.title)}</span>
    </label>`).join('') || '<p class="aw-empty-note">暂无企划</p>';
  const cover = images[0] || '';
  const contactOptions = adminContactOptions(work?.socialLinks);
  const contactValue = adminContactValue(work?.socialLinks);

  document.getElementById('modalBody').innerHTML = `
    <input type="hidden" id="awOldCategory" value="${escAttr(work?.category || '')}">
    <input type="hidden" id="awOldCustomCategory" value="${escAttr(work?.customCategory || '')}">
    <div class="aw-shell">
      <aside class="aw-media">
        <div class="aw-pane-label">封面 / COVER <em>必填</em></div>
        <div class="aw-image-list" id="wImagePreview">${images.map(imageCard).join('') || '<div class="aw-empty-cover">暂无封面<br><small>首张图为前台封面</small></div>'}</div>
        <div class="aw-media-actions">
          <label class="aw-upload">上传<input type="file" id="wImage" accept="image/*" multiple onchange="uploadWorkImages()"></label>
          <button type="button" onclick="pickImageFromLibrary('work-images')">从图片库选择</button>
        </div>
        <div class="aw-pane-label">更多图片 <em>选填</em></div>
        <div class="aw-image-list aw-more-list" id="wMoreImagePreview">${moreImages.map(imageCard).join('')}</div>
        <div class="aw-media-actions">
          <label class="aw-upload">上传<input type="file" id="wMoreImage" accept="image/*" multiple onchange="uploadWorkMoreImages()"></label>
          <button type="button" onclick="pickImageFromLibrary('work-more-images')">从图片库选择</button>
        </div>
        <div class="aw-pane-label">前台预览</div>
        <div class="aw-mini">
          <div class="aw-mini-cover">${cover ? `<img src="${safeImgUrl(cover)}" alt="">` : '<span>封面预览</span>'}</div>
          <div class="aw-mini-body"><div class="aw-mini-kind">${escText(CATEGORIES[selectedCategory] || '')}</div><b id="awMiniTitle">${escText(work?.title || '未命名作品')}</b><div class="aw-mini-price" id="awMiniPrice">${escText(work?.price || '价格待定')}</div><span id="awMiniTag" class="aw-mini-tag">${escText(selectedCategory === 'qita' ? (work?.customCategory || '其它') : (CATEGORIES[selectedCategory] || ''))}</span></div>
        </div>
      </aside>
      <div class="aw-form">
        ${hasPendingRevision ? '<div class="aw-notice">此作品有作者提交的待审核版本。当前显示的是<strong>待审内容</strong>；保存后会直接发布并清除待审状态。</div>' : ''}
        <section class="aw-section">
          <div class="aw-section-head"><span>01</span><h3>作品信息</h3><small>前台展示的核心内容</small></div>
          <div class="aw-field"><label>标题 <b>*</b><small id="awTitleCount">${(work?.title || '').length} / 40</small></label><input class="form-input aw-title-input" id="wTitle" maxlength="40" value="${escAttr(work?.title || '')}" oninput="updateWorkMiniPreview();document.getElementById('awTitleCount').textContent=this.value.length+' / 40'"></div>
          <div class="aw-field"><label>分类 <b>*</b></label><div class="aw-chips" id="wCategoryChips">${categoryChips}</div><select class="aw-hidden" id="wCategory">${catEntries.map(([k, v]) => `<option value="${escAttr(k)}"${k === selectedCategory ? ' selected' : ''}>${escText(v)}</option>`).join('')}</select>
            <div class="aw-custom-category${selectedCategory === 'qita' ? ' show' : ''}" id="wCustomCategoryField"><label>自定义分类 <small>会加入作品标签，可留空</small></label><input class="form-input" id="wCustomCategory" maxlength="30" value="${escAttr(work?.customCategory || '')}" placeholder="例如：亚克力摆件" oninput="updateWorkMiniPreview()"><div class="aw-helper">留空默认使用「其它」标签</div></div>
          </div>
          <div class="aw-field"><label>状态</label><div class="aw-chips aw-status-chips" id="wStatusChips">${statusChips}</div><select class="aw-hidden" id="wStatus">${statusEntries.map(([k, v]) => `<option value="${escAttr(k)}"${k === selectedStatus ? ' selected' : ''}>${escText(v)}</option>`).join('')}</select></div>
          <div class="aw-field"><label>标签 <small>分类会自动加入标签</small></label><div class="tag-chip-box" id="wTagsBox" data-for="wTags"></div><input type="hidden" id="wTags" value="${escAttr((work?.tags || []).join(', '))}"><div class="aw-helper">回车或逗号添加；同名标签不会重复</div></div>
          <div class="aw-field"><label>描述</label><textarea class="form-input aw-textarea" id="wDesc" placeholder="填写作品描述、材质、尺寸等信息…">${escText(work?.description || '')}</textarea></div>
        </section>

        <section class="aw-section">
          <div class="aw-section-head"><span>02</span><h3>发售信息</h3><small>价格与时间</small></div>
          <div class="aw-row-3"><div class="aw-field"><label>价格</label><input class="form-input" id="wPrice" value="${escAttr(work?.price || '')}" placeholder="¥0" oninput="updateWorkMiniPreview()"></div><div class="aw-field"><label>发售日</label><input type="date" class="form-input" id="wReleaseDate" value="${escAttr(work?.releaseDate || '')}"></div><div class="aw-field"><label>截止日</label><input type="date" class="form-input" id="wEndDate" value="${escAttr(work?.endDate || '')}"></div></div>
          ${isEdit ? `<div class="aw-row-2"><div class="aw-field"><label>点赞数 <small>运营数据</small></label><input type="number" class="form-input" id="wLikes" value="${work?.likes || 0}" min="0"></div><div class="aw-field"><label>想要数 <small>运营数据</small></label><input type="number" class="form-input" id="wWants" value="${work?.wants || 0}" min="0"></div></div>` : ''}
        </section>

        <section class="aw-section">
          <div class="aw-section-head"><span>03</span><h3>作者与关联</h3><small>作品归属</small></div>
          <div class="aw-field"><label>作者</label><div class="aw-author-line" id="wCirclesTags">${circleTags}</div><div class="aw-add-row"><input list="wCircleList" class="form-input" id="wCircleInput" placeholder="输入作者名添加…"><datalist id="wCircleList">${(adminCirclesData || []).map(c => `<option value="${escAttr(c.name)}">`).join('')}</datalist><button type="button" class="btn-sm btn-edit" id="addCircleBtn">添加</button></div></div>
          <div class="aw-field"><label>关联企划 <small>选填</small></label><input class="form-input aw-search" id="wProjectSearch" placeholder="搜索企划名称…" oninput="filterWorkProjectsList(this.value)"><div class="aw-project-list" id="wProjectsList">${projectItems}</div></div>
        </section>

        <section class="aw-section">
          <div class="aw-section-head"><span>04</span><h3>联系方式</h3><small>前台可点击入口</small></div>
          <div class="aw-contact-grid">
            <div class="aw-field"><label>联系方式类型</label><select class="form-input" id="wContactType">${contactOptions}</select></div>
            <div class="aw-field"><label>联系方式</label><input class="form-input" id="wContactValue" value="${escAttr(contactValue)}" placeholder="账号、群号或链接"></div>
            <div class="aw-field aw-full"><label>联系显示名 <small>没有联系方式时的备用名称</small></label><input class="form-input" id="wContactLabel" value="${escAttr(work?.socialLinks?.contactLabel || '')}" placeholder="如：QQ联系、加入QQ群"></div>
            <div class="aw-field"><label>网站链接</label><input class="form-input" id="wWebsite" value="${escAttr(work?.socialLinks?.website || '')}" placeholder="https://..."></div>
            <div class="aw-field"><label>网站显示名</label><input class="form-input" id="wWebsiteLabel" value="${escAttr(work?.socialLinks?.websiteLabel || '')}" placeholder="如：访问官网"></div>
          </div>
          <div class="aw-tip"><b>提示</b><span>只有真实 URL 会显示为可点击胶囊；普通 QQ 号等信息保持纯文本。</span></div>
        </section>
      </div>
    </div>`;

  document.getElementById('modalSave').onclick = () => wrapSaveButton(async () => {
    const category = document.getElementById('wCategory').value;
    const customCategory = category === 'qita' ? (document.getElementById('wCustomCategory').value || '').trim() : '';
    let tags = getTagChipValues('wTags');
    const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
    const categoryLabel = (value) => value === 'qita' ? '' : (CATEGORIES[value] || value || '');
    const oldCategory = document.getElementById('awOldCategory')?.value || '';
    const oldCustomCategory = (document.getElementById('awOldCustomCategory')?.value || '').trim();
    const oldAutoTag = oldCategory === 'qita' ? (oldCustomCategory || '其它') : categoryLabel(oldCategory);
    const newAutoTag = category === 'qita' ? (customCategory || '其它') : categoryLabel(category);
    if (oldAutoTag && !same(oldAutoTag, newAutoTag)) tags = tags.filter(t => !same(t, oldAutoTag));
    if (newAutoTag && !tags.some(t => same(t, newAutoTag))) tags.push(newAutoTag);

    const data = {
      title: document.getElementById('wTitle').value,
      category,
      customCategory,
      status: document.getElementById('wStatus').value,
      price: document.getElementById('wPrice').value,
      releaseDate: document.getElementById('wReleaseDate').value,
      endDate: document.getElementById('wEndDate').value,
      circles: [...document.querySelectorAll('#wCirclesTags .circle-tag')].map(el => el.dataset.cid),
      tags,
      description: document.getElementById('wDesc').value,
      images: [...document.querySelectorAll('#wImagePreview img')].map(img => img.src),
      moreImages: [...document.querySelectorAll('#wMoreImagePreview img')].map(img => img.src),
      socialLinks: adminCollectSocialLinks('w', work?.socialLinks)
    };
    if (isEdit) {
      const likesInput = document.getElementById('wLikes');
      const wantsInput = document.getElementById('wWants');
      if (likesInput) data.likes = parseInt(likesInput.value) || 0;
      if (wantsInput) data.wants = parseInt(wantsInput.value) || 0;
    }
    if (!data.title) { showToast('请填写标题', 'error'); return; }
    const selectedProjectIds = [...document.querySelectorAll('.w-project-cb:checked')].map(cb => cb.value);
    if (isEdit) {
      await adminAPI('PUT', `/api/admin/works/${work.id}`, data);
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
    if (returnToCircleId) setTimeout(() => manageCircleWorks(returnToCircleId), 100);
  });

  initAdminWorkEditorInteractions();
  syncWorkEditorCustomCategory();
  updateWorkMiniPreview();
  openModal();
}
