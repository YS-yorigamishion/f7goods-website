/* Shared tag classification helper. Only work/event/series detail pages use it. */
(function () {
  const categories = {};
  let loadPromise = null;

  function normalize(value) {
    return String(value || '').normalize('NFKC').trim().toLowerCase()
      .replace(/[\s\u3000·・•.．,，、_\-—–]/g, '');
  }

  function categoryFor(tag, overrides) {
    const key = normalize(tag);
    if (!key) return 'type';
    const override = overrides && overrides[key];
    if (override === 'character' || override === 'type') return override;
    return categories[key] === 'character' ? 'character' : 'type';
  }

  function group(tags, overrides) {
    const result = { character: [], type: [] };
    const seen = new Set();
    (Array.isArray(tags) ? tags : []).forEach(raw => {
      const name = String(raw || '').trim();
      const key = normalize(name);
      if (!key || seen.has(key)) return;
      seen.add(key);
      result[categoryFor(name, overrides)].push(name);
    });
    return result;
  }

  async function load(force) {
    if (loadPromise && !force) return loadPromise;
    loadPromise = fetch('/api/tag-categories', { headers: { Accept: 'application/json' } })
      .then(r => r.ok ? r.json() : {})
      .then(map => {
        Object.keys(categories).forEach(k => delete categories[k]);
        Object.entries(map || {}).forEach(([key, value]) => { categories[key] = value; });
        return categories;
      })
      .catch(() => categories);
    return loadPromise;
  }

  window.F7Tags = { normalize, categoryFor, group, load, categories };
})();