(() => {
  const release = document.querySelectorAll("[data-release]");
  const downloads = document.querySelectorAll("[data-download]");
  const notesList = document.getElementById("terminal-notes");
  const releaseDate = new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "long",
    timeZone: "Asia/Shanghai",
  });

  function formatSize(bytes) {
    if (bytes >= 1024 ** 2) return (bytes / 1024 ** 2).toFixed(1) + " MB";
    if (bytes >= 1024) return (bytes / 1024).toFixed(1) + " KB";
    return bytes > 0 ? bytes + " B" : "—";
  }

  async function loadAppRelease() {
    try {
      const response = await fetch("/app/version", { cache: "no-store" });
      if (!response.ok) return;

      const version = await response.json();
      if (!version?.versionName || !version.url) return;

      const apk = new URL(version.url, location.href);
      if (!["https:", "http:"].includes(apk.protocol) || !/\.apk$/i.test(apk.pathname)) return;

      const sdk = Number(version.minSdk) || 24;
      const date = new Date(version.publishedAt || NaN);
      const dateValid = Number.isFinite(date.getTime());
      const values = {
        version: version.versionName,
        code: Number(version.versionCode) || "—",
        size: formatSize(Number(version.size)),
        android: sdk === 24 ? "Android 7.0+" : "Android API " + sdk + "+",
        date: dateValid ? releaseDate.format(date) : "—",
      };

      for (const field of release) {
        field.textContent = values[field.dataset.release];
        if (field instanceof HTMLTimeElement) {
          if (dateValid) field.dateTime = date.toISOString();
          else field.removeAttribute("datetime");
        }
      }
      for (const link of downloads) link.href = apk.href;

      const notes = Array.isArray(version.notes)
        ? version.notes.filter(note => typeof note === "string" && note.trim())
        : [];
      const items = (notes.length ? notes : ["这个版本暂未提供更新说明。"]).map(note => {
        const item = document.createElement("li");
        item.textContent = note;
        return item;
      });
      notesList.replaceChildren(...items);
    } catch {
      // Keep the bundled release details when the version service is unavailable.
    }
  }

  initPage("");
  loadAppRelease();
})();
