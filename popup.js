// t() and CHIP come from i18n.js, which runs first.
const el = (id) => document.getElementById(id);
const count = (n, one, many) => t(n === 1 ? one : many, n);

el("guide").addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("guide.html") });
  window.close();
});

function setStatus(big, text, found) {
  el("big").textContent = big;
  el("text").textContent = text;
  el("status").classList.toggle("found", found);
}

(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let s = null;
  try { s = await chrome.tabs.sendMessage(tab.id, { type: "getStats" }); } catch {}

  if (!s) {
    el("kicker").textContent = t("thisPage");
    setStatus(t("unavailableBig"), t("unavailableText"), false);
    return;
  }

  const host = new URL(tab.url).hostname;
  const pauseBtn = el("pause");
  pauseBtn.textContent = t(s.paused ? "resumeHere" : "pauseHere");
  pauseBtn.setAttribute("aria-label", t(s.paused ? "resumeAria" : "pauseAria", host));
  pauseBtn.addEventListener("click", async () => {
    const { paused = [] } = await chrome.storage.local.get("paused");
    const next = s.paused ? paused.filter((h) => h !== host) : [...paused, host];
    await chrome.storage.local.set({ paused: next });
    chrome.tabs.reload(tab.id); // the page starts again with the new setting
    window.close();
  });
  el("foot").hidden = false;

  if (s.paused) {
    setStatus(t("pausedBig"), t("pausedText", host), false);
    return;
  }

  const pictures = s.file + s.site;
  const videos = s.video || 0;
  if (s.aiSite) {
    setStatus(t("siteTitle"), t("aiSiteText"), true);
  } else if (pictures + videos === 0) {
    setStatus(t("noneBig"), t("noneText"), false);
  } else {
    const parts = [];
    if (videos) parts.push(count(videos, "videosOne", "videosMany"));
    if (pictures) parts.push(count(pictures, "picturesOne", "picturesMany"));
    setStatus(parts.join(t("and")), "", true);
    setMarkup(el("text"), t("eachHasLabel").replace("%CHIP%", CHIP));
    el("site").textContent = s.site;
    el("file").textContent = s.file;
    el("video").textContent = videos;
    el("site").closest("li").hidden = s.site === 0;
    el("file").closest("li").hidden = s.file === 0;
    el("video").closest("li").hidden = videos === 0;
    el("reasons").hidden = false;
  }

  if (!s.aiSite) el("checked").textContent = count(s.checked, "checkedOne", "checkedMany");
})();
