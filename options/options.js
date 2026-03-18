const urlInput = document.getElementById("url-input");
const passInput = document.getElementById("pass-input");
const addBtn = document.getElementById("add-btn");
const formError = document.getElementById("form-error");
const sitesList = document.getElementById("sites-list");
const emptyMsg = document.getElementById("empty-msg");

function loadSites() {
  chrome.storage.local.get(["protectedSites"], (result) => {
    const sites = result.protectedSites || [];
    renderSites(sites);
  });
}

function renderSites(sites) {
  // Remove existing site items (keep empty-msg)
  sitesList.querySelectorAll(".site-item").forEach((el) => el.remove());

  if (sites.length === 0) {
    emptyMsg.classList.remove("hidden");
    return;
  }

  emptyMsg.classList.add("hidden");

  sites.forEach((site, index) => {
    const item = document.createElement("div");
    item.className = "site-item";
    item.innerHTML = `
      <div class="site-info">
        <div class="site-url">${escapeHtml(site.url)}</div>
        <div class="site-pass">Password: ${"•".repeat(site.password.length)}</div>
      </div>
      <button class="delete-btn" data-index="${index}">Delete</button>
    `;
    sitesList.appendChild(item);
  });

  sitesList.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", () => deleteSite(parseInt(btn.dataset.index)));
  });
}

function addSite() {
  const url = urlInput.value.trim();
  const password = passInput.value.trim();

  if (!url || !password) {
    showError("Both URL and password are required.");
    return;
  }

  // Basic URL validation
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
  } catch {
    showError("Please enter a valid URL (e.g. https://example.com).");
    return;
  }

  chrome.storage.local.get(["protectedSites"], (result) => {
    const sites = result.protectedSites || [];

    if (sites.some((s) => s.url === url)) {
      showError("This URL is already protected.");
      return;
    }

    sites.push({ url, password });
    chrome.storage.local.set({ protectedSites: sites }, () => {
      urlInput.value = "";
      passInput.value = "";
      hideError();
      renderSites(sites);
    });
  });
}

function deleteSite(index) {
  chrome.storage.local.get(["protectedSites"], (result) => {
    const sites = result.protectedSites || [];
    sites.splice(index, 1);
    chrome.storage.local.set({ protectedSites: sites }, () => renderSites(sites));
  });
}

function showError(msg) {
  formError.textContent = msg;
  formError.classList.remove("hidden");
}

function hideError() {
  formError.classList.add("hidden");
}

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

addBtn.addEventListener("click", addSite);
urlInput.addEventListener("keydown", (e) => { if (e.key === "Enter") addSite(); });
passInput.addEventListener("keydown", (e) => { if (e.key === "Enter") addSite(); });

loadSites();
