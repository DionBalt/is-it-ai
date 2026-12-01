// Fills every element marked data-i18n (plain text) or data-i18n-html (text with markup)
// from _locales/<language>/messages.json. Shared by the popup and the guide.
const t = (key, ...subs) => chrome.i18n.getMessage(key, subs.map(String));
const CHIP = '<span class="chip"><img src="icons/icon16.png" width="14" height="14" alt="">AI</span>';

document.documentElement.lang = chrome.i18n.getMessage("@@ui_locale").split("_")[0];
for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
for (const el of document.querySelectorAll("[data-i18n-html]")) el.innerHTML = t(el.dataset.i18nHtml).replace("%CHIP%", CHIP);
