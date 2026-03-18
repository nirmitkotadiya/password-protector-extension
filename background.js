// unlockedTabs: tabs that are unlocked for their current URL
// pendingUnlock: tabs that were just unlocked and are reloading — survive one load cycle
const unlockedTabs = {};
const pendingUnlock = {};

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "CHECK_LOCK") {
    const url = message.url;
    const tabId = sender.tab && sender.tab.id;

    chrome.storage.local.get(["protectedSites"], (result) => {
      const sites = result.protectedSites || [];
      const match = sites.find((s) => url.startsWith(s.url));
      if (!match) return sendResponse({ locked: false });

      // Pending unlock means tab just reloaded after a successful unlock
      if (pendingUnlock[tabId] === url) {
        unlockedTabs[tabId] = url;
        delete pendingUnlock[tabId];
        return sendResponse({ locked: false });
      }

      const isUnlocked = unlockedTabs[tabId] === url;
      sendResponse({ locked: !isUnlocked });
    });
    return true;
  }

  if (message.type === "UNLOCK") {
    const { url, password } = message;
    // Popup sends tabId explicitly; content script unlock uses sender.tab.id
    const tabId = message.tabId || (sender.tab && sender.tab.id);

    chrome.storage.local.get(["protectedSites"], (result) => {
      const sites = result.protectedSites || [];
      const match = sites.find((s) => url.startsWith(s.url));
      if (!match) return sendResponse({ success: false, error: "Site not found" });
      if (match.password !== password) return sendResponse({ success: false, error: "Wrong password" });
      pendingUnlock[tabId] = url;
      sendResponse({ success: true });
    });
    return true;
  }

  if (message.type === "GET_CURRENT_TAB_STATUS") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs[0]) return sendResponse({ locked: false, url: null });
      const tab = tabs[0];
      const url = tab.url;
      chrome.storage.local.get(["protectedSites"], (result) => {
        const sites = result.protectedSites || [];
        const match = sites.find((s) => url.startsWith(s.url));
        if (!match) return sendResponse({ locked: false, url });
        const isUnlocked = unlockedTabs[tab.id] === url;
        sendResponse({ locked: !isUnlocked, url, tabId: tab.id });
      });
    });
    return true;
  }
});

// Clear unlock state on any navigation or reload
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "loading") {
    delete unlockedTabs[tabId];
    // pendingUnlock is intentionally kept — content script consumes it on next CHECK_LOCK
  }
});

// Clean up when tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
  delete unlockedTabs[tabId];
  delete pendingUnlock[tabId];
});
