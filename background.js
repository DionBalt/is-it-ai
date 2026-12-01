const MARKER = "trainedalgorithmicmedia"; // also matches compositeWithTrainedAlgorithmicMedia
const cache = new Map();

function check(src) {
  if (!cache.has(src)) {
    cache.set(src, (async () => {
      try {
        const res = await fetch(src);
        if (!res.ok) return false;
        const buf = await res.arrayBuffer();
        const text = new TextDecoder("latin1").decode(buf.slice(0, 2 * 1024 * 1024));
        return text.toLowerCase().includes(MARKER);
      } catch { return false; }
    })());
  }
  return cache.get(src);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === "count" && sender.tab) {
    const tabId = sender.tab.id;
    chrome.action.setBadgeText({ tabId, text: msg.n ? String(msg.n) : "" });
    chrome.action.setBadgeBackgroundColor({ tabId, color: "#1F4FA8" });
    chrome.action.setBadgeTextColor({ tabId, color: "#FFFFFF" });
    return;
  }
  if (msg?.type === "openGuide") {
    chrome.tabs.create({ url: chrome.runtime.getURL("guide.html") });
    return;
  }
  if (msg?.type !== "checkImage") return;
  check(msg.src).then((ai) => sendResponse({ ai }));
  return true;
});

// Show the welcome page once, right after installation (not on updates).
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") chrome.tabs.create({ url: chrome.runtime.getURL("welcome.html") });
});
