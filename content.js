const t = (key, ...subs) => chrome.i18n.getMessage(key, subs.map(String));
const BLOCKED = ["civitai.com", "lexica.art", "cdn.midjourney.com", "openart.ai", "nightcafe.studio"];
const MIN_SIZE = 150; // px on screen; skips avatars, logos, icons
const ON_AI_SITE = isBlocked(location.href);
const stats = { checked: 0, file: 0, site: 0, video: 0, aiSite: ON_AI_SITE };

const ICON = `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="6" fill="#1F4FA8"/><path d="M8.6 9.2a3.4 3.4 0 1 1 5.2 2.9c-1.2.7-1.8 1.4-1.8 2.7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="18.2" r="1.5" fill="#fff"/><circle cx="18.6" cy="5.4" r="2.2" fill="#F2B544"/></svg>`;
const ICON_SM = ICON.replace('width="24" height="24"', 'width="16" height="16"');
const CLOSE = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg>`;
const ARROW = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>`;
const WHY_ICON = {
  site: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4A4F59" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15 15 0 0 1 0 20a15 15 0 0 1 0-20z"/></svg>`,
  video: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4A4F59" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 9l5 3-5 3z"/></svg>`,
  file: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4A4F59" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>`
};

const STYLE = `
  :host { all: initial; }
  .badge { all: unset; box-sizing: border-box; min-width: 44px; min-height: 44px; display: flex;
    align-items: flex-end; justify-content: flex-end; cursor: pointer; }
  .chip { display: inline-flex; align-items: center; gap: 4px; font: 700 12px/1 system-ui, sans-serif;
    letter-spacing: .03em; color: #fff; background: rgba(22,24,29,.78); border: 1px solid rgba(255,255,255,.7);
    border-radius: 999px; padding: 3px 9px 3px 3px; box-shadow: 0 1px 4px rgba(0,0,0,.25); }
  .chip svg { display: block; }
  :host(.inline) .badge { align-items: center; justify-content: center; margin: -12px -2px; }
  .badge:hover .chip, .badge[aria-expanded="true"] .chip { background: #16181D; }
  .badge:focus-visible .chip { outline: 3px solid #4C8DF6; outline-offset: 2px; }
  .pop, .bar { box-sizing: border-box; background: #fff; color: #16181D;
    font: 16px/1.5 system-ui, sans-serif; border-radius: 14px;
    box-shadow: 0 10px 32px rgba(22,24,29,.28); }
  .pop { inset: auto; margin: 0; width: 320px; padding: 18px; border: none; }
  .pop[popover]:popover-open { display: flex; flex-direction: column; gap: 12px; }
  .bar { display: flex; gap: 12px; align-items: flex-start; max-width: 400px; padding: 16px 14px 16px 16px; }
  .head { display: flex; align-items: center; gap: 10px; }
  .title { flex: 1; font-weight: 700; font-size: 18px; }
  .close { all: unset; box-sizing: border-box; flex: none; width: 44px; height: 44px; margin: -10px -10px -10px 0;
    display: flex; align-items: center; justify-content: center; border-radius: 8px; cursor: pointer; color: #4A4F59; }
  .close:hover { background: #F1F3F6; }
  .close:focus-visible, .more:focus-visible { outline: 3px solid #1F4FA8; outline-offset: 2px; }
  p { margin: 0; }
  .why { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; background: #F3F4F6;
    border-radius: 10px; font-size: 14px; line-height: 1.45; color: #2E323A; }
  .why svg { flex: none; margin-top: 2px; }
  .more { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 6px; min-height: 44px;
    font: 700 16px/1 system-ui, sans-serif; color: #1F4FA8; cursor: pointer; border-radius: 6px; }
  .more:hover { color: #163A7D; text-decoration: underline; }
  .sub { color: #4A4F59; font-size: 15px; }
`;

// Builds DOM from markup that ships inside the extension (never from page content).
// DOMParser instead of innerHTML, as Firefox's add-on review asks.
function setMarkup(target, markup) {
  const doc = new DOMParser().parseFromString(markup, "text/html");
  target.replaceChildren(...doc.head.childNodes, ...doc.body.childNodes);
}

function isBlocked(url) {
  try {
    const host = new URL(url, location.href).hostname;
    return BLOCKED.some((d) => host === d || host.endsWith("." + d));
  } catch { return false; }
}

// After the extension is updated or reloaded, scripts still running in open tabs lose their link
// to it, and every chrome.runtime call throws "Extension context invalidated". Stop quietly instead.
let observer = null;
function send(msg) {
  try {
    if (!chrome.runtime?.id) throw new Error("gone");
    return chrome.runtime.sendMessage(msg).catch(() => null);
  } catch {
    observer?.disconnect();
    return Promise.resolve(null);
  }
}

function report() {
  send({ type: "count", n: stats.file + stats.site + stats.video });
}

function openGuide() {
  send({ type: "openGuide" });
}

const TEXT = { picture: "textPicture", video: "textVideo" };

// Builds the pill and its explanation. Returns the host element; the caller decides where it goes.
function createLabel(reason, kind, what) {
  const host = document.createElement("span");
  const root = host.attachShadow({ mode: "open" });
  setMarkup(root, `<style>${STYLE}</style>
    <button class="badge" aria-expanded="false" aria-label="${t("labelAria")}">
      <span class="chip" aria-hidden="true">${ICON_SM}AI</span>
    </button>
    <div class="pop" popover="manual" role="dialog" aria-label="${t("madeWithAI")}">
      <div class="head">${ICON}<span class="title">${t("madeWithAI")}</span>
        <button class="close" aria-label="${t("close")}">${CLOSE}</button></div>
      <p>${t(TEXT[what])}</p>
      <div class="why">${WHY_ICON[kind]}<span><b>${t("howWeKnow")}</b> ${reason}.</span></div>
      <button class="more">${t("guideLink")} ${ARROW}</button>
    </div>`);

  const badge = root.querySelector(".badge");
  const chip = root.querySelector(".chip");
  const pop = root.querySelector(".pop");
  const closeBtn = root.querySelector(".close");
  const moreBtn = root.querySelector(".more");

  const onOutside = (e) => { if (!e.composedPath().includes(host)) hide(); };
  const onKey = (e) => { if (e.key === "Escape") { hide(); badge.focus(); } };

  function show() {
    pop.showPopover(); // top layer: never clipped by the site's boxes
    const r = chip.getBoundingClientRect(); // the visible pill, not the 44px tap area
    const w = pop.offsetWidth, h = pop.offsetHeight;
    let top = r.top - h - 6; // open above the pill when there is room
    if (top < 8) top = Math.min(r.bottom + 6, innerHeight - h - 8);
    pop.style.top = top + "px";
    pop.style.left = Math.min(Math.max(8, r.right - w), innerWidth - w - 8) + "px";
    badge.setAttribute("aria-expanded", "true");
    document.addEventListener("pointerdown", onOutside, true);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", hide, { capture: true, once: true });
  }

  function hide() {
    if (!pop.matches(":popover-open")) return;
    pop.hidePopover();
    badge.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", onOutside, true);
    document.removeEventListener("keydown", onKey, true);
    window.removeEventListener("scroll", hide, true);
  }

  // One listener for the whole label: never let a click reach a link or the site's handlers.
  root.addEventListener("click", (e) => {
    e.preventDefault(); e.stopPropagation();
    const btn = e.target.closest("button");
    if (btn === badge) pop.matches(":popover-open") ? hide() : show();
    else if (btn === closeBtn) { hide(); badge.focus(); }
    else if (btn === moreBtn) { hide(); openGuide(); }
  });

  return host;
}

// Pictures: the pill sits in the bottom-right corner of the picture.
function addLabel(img, reason, kind) {
  if (!img.offsetParent) return;
  img.dataset.aiLabelled = "1";
  stats[kind]++;
  report();

  const host = createLabel(reason, kind, "picture");
  host.style.cssText = "position:absolute; z-index:2147483646;";
  img.offsetParent.appendChild(host);

  const place = () => { // bottom-right corner of the visible part of the picture, 4px inside
    const box = img.offsetParent;
    let bottom = img.offsetTop + img.offsetHeight;
    let right = img.offsetLeft + img.offsetWidth;
    if (box && getComputedStyle(box).overflow !== "visible") { // the box crops the picture
      bottom = Math.min(bottom, box.scrollTop + box.clientHeight);
      right = Math.min(right, box.scrollLeft + box.clientWidth);
    }
    host.style.top = bottom - host.offsetHeight - 4 + "px";
    host.style.left = right - host.offsetWidth - 4 + "px";
  };
  place();
  new ResizeObserver(place).observe(img);
}

// YouTube: its own AI label is a badge or button whose aria-label starts with "AI:"
// (English "AI: Content was made with AI", Greek "AI: Το περιεχόμενο δημιουργήθηκε με AI").
// Our pill goes in the bottom-right corner of the video, above the player controls.
const ON_YOUTUBE = /(^|\.)youtube\.com$/.test(location.hostname);
const YT_LABEL = 'badge-shape[aria-label^="AI:"], button[aria-label^="AI:"]';
const ytPills = new Map(); // video player -> our pill

function onScreen(el) {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < innerHeight && r.width > 0;
}

// The player that shows the video this label belongs to.
function playerFor(ytEl) {
  if (location.pathname.startsWith("/shorts/")) {
    let n = ytEl;
    while (n && !n.querySelector("video")) n = n.parentElement; // nearest box that holds a video
    const video = n && n.querySelector("video");
    return video ? (video.closest(".html5-video-player") || video.parentElement) : null;
  }
  return document.querySelector("#movie_player");
}

function scanYouTube() {
  // Which players show a video that YouTube labelled? Only labels on screen count, because
  // YouTube keeps old videos and Shorts in the page and reuses its elements.
  const wanted = new Set();
  for (const ytEl of document.querySelectorAll(YT_LABEL)) {
    if (!ytEl.offsetParent || !onScreen(ytEl)) continue;
    const player = playerFor(ytEl);
    if (player) wanted.add(player);
  }
  for (const [player, host] of ytPills) {
    if (!wanted.has(player) || !player.isConnected) { host.remove(); ytPills.delete(player); }
  }
  for (const player of wanted) {
    let host = ytPills.get(player);
    if (!host) {
      host = createLabel(t("reasonYouTube"), "video", "video");
      const shorts = location.pathname.startsWith("/shorts/");
      host.style.cssText = `position:absolute; right:12px; bottom:${shorts ? 24 : 64}px; z-index:60;`;
      player.appendChild(host);
      ytPills.set(player, host);
    }
    // The channel's logo (YouTube's ".iv-branding") also sits bottom-right: keep our pill to its left.
    const logo = player.querySelector(".iv-branding");
    let right = 12;
    if (logo && logo.offsetWidth) {
      right = player.getBoundingClientRect().right - logo.getBoundingClientRect().left + 8;
    }
    host.style.right = right + "px";
  }
  if (stats.video !== ytPills.size) { stats.video = ytPills.size; report(); }
}

function showSiteNotice() {
  const host = document.createElement("div");
  host.style.cssText = "position:fixed; left:16px; bottom:16px; z-index:2147483647;";
  const root = host.attachShadow({ mode: "open" });
  setMarkup(root, `<style>${STYLE}</style>
    <div class="bar" role="region" aria-label="${t("noticeAria")}">
      ${ICON}
      <div style="flex:1; display:flex; flex-direction:column; gap:4px">
        <span class="title">${t("siteTitle")}</span>
        <span class="sub">${t("siteText")}</span>
        <button class="more">${t("guideLink")} ${ARROW}</button>
      </div>
      <button class="close" aria-label="${t("closeNotice")}">${CLOSE}</button>
    </div>`);
  root.querySelector(".close").addEventListener("click", () => host.remove());
  root.querySelector(".more").addEventListener("click", openGuide);
  document.documentElement.appendChild(host);
}

function mark(img) {
  if (img.dataset.aiLabelled || img.dataset.aiWaiting) return;
  const src = img.currentSrc || img.src;
  if (!src || img.dataset.aiSrc === src) return;
  if (!img.complete) { // wait until loaded, so the on-screen size is known
    img.dataset.aiWaiting = "1";
    img.addEventListener("load", () => { delete img.dataset.aiWaiting; mark(img); }, { once: true });
    return;
  }
  img.dataset.aiSrc = src;
  if (img.offsetWidth < MIN_SIZE || img.offsetHeight < MIN_SIZE) return;
  stats.checked++;
  if (isBlocked(src)) return addLabel(img, t("reasonSite"), "site");
  send({ type: "checkImage", src })
    .then((r) => { if (r?.ai) addLabel(img, t("reasonFile"), "file"); });
}

// The toolbar popup asks this page for its numbers.
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === "getStats") sendResponse(stats);
});

function start() {
  if (ON_AI_SITE) {
    showSiteNotice(); // a whole AI site: one notice instead of a pill on every picture
    return;
  }
  let queued = false;
  const scan = () => {
    queued = false;
    document.querySelectorAll("img").forEach(mark);
    if (ON_YOUTUBE) scanYouTube();
  };
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(scan); } };
  observer = new MutationObserver(schedule);
  observer.observe(document.documentElement,
    { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "srcset", "aria-label"] });
  if (ON_YOUTUBE) addEventListener("scroll", schedule, { passive: true, capture: true }); // Shorts change on scroll
  scan();
}

// Sites the user paused from the popup stay untouched.
chrome.storage.local.get("paused").then(({ paused = [] }) => {
  stats.paused = paused.includes(location.hostname);
  if (!stats.paused) start();
}).catch(start);
