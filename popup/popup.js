const notProtected = document.getElementById("not-protected");
const alreadyUnlocked = document.getElementById("already-unlocked");
const unlockForm = document.getElementById("unlock-form");
const siteUrl = document.getElementById("site-url");
const passwordInput = document.getElementById("password-input");
const unlockBtn = document.getElementById("unlock-btn");
const errorMsg = document.getElementById("error-msg");
const goToOptions = document.getElementById("go-to-options");

let currentTabId = null;
let currentUrl = null;

// Load status on popup open
chrome.runtime.sendMessage({ type: "GET_CURRENT_TAB_STATUS" }, (response) => {
  if (!response) return;
  currentTabId = response.tabId;
  currentUrl = response.url;

  if (!response.locked && !response.url) {
    show(notProtected);
    return;
  }

  if (!response.locked) {
    // Either not protected or already unlocked
    chrome.storage.local.get(["protectedSites"], (result) => {
      const sites = result.protectedSites || [];
      const isProtected = sites.some((s) => currentUrl.startsWith(s.url));
      if (!isProtected) {
        show(notProtected);
      } else {
        show(alreadyUnlocked);
      }
    });
    return;
  }

  // Locked — show unlock form
  siteUrl.textContent = currentUrl;
  show(unlockForm);
});

unlockBtn.addEventListener("click", tryUnlock);
passwordInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") tryUnlock();
});

function tryUnlock() {
  const password = passwordInput.value.trim();
  if (!password) return;

  chrome.runtime.sendMessage(
    { type: "UNLOCK", tabId: currentTabId, url: currentUrl, password },
    (response) => {
      if (response && response.success) {
        errorMsg.classList.add("hidden");
        // Reload the tab then close popup
        chrome.tabs.reload(currentTabId, () => window.close());
      } else {
        errorMsg.classList.remove("hidden");
        passwordInput.value = "";
        passwordInput.focus();
      }
    }
  );
}

goToOptions.addEventListener("click", (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
  window.close();
});

function show(el) {
  [notProtected, alreadyUnlocked, unlockForm].forEach((e) =>
    e.classList.add("hidden")
  );
  el.classList.remove("hidden");
}
