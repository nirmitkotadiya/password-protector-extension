chrome.runtime.sendMessage(
  { type: "CHECK_LOCK", url: location.href },
  (response) => {
    if (response && response.locked) {
      showLockScreen();
    }
  }
);

function showLockScreen() {
  // Stop the page from loading further
  window.stop();

  // Inject styles
  const style = document.createElement("style");
  style.textContent = `
    html, body {
      margin: 0; padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #0f172a;
      color: #e2e8f0;
      height: 100%;
    }
    #pp-overlay {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 100vh;
      background: #0f172a;
    }
    #pp-card {
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 16px;
      padding: 48px 40px;
      text-align: center;
      max-width: 380px;
      width: 90%;
      box-shadow: 0 25px 50px rgba(0,0,0,0.5);
    }
    #pp-icon { font-size: 52px; margin-bottom: 12px; }
    #pp-card h1 { font-size: 20px; font-weight: 700; margin-bottom: 6px; }
    #pp-hint { color: #64748b; font-size: 13px; margin-bottom: 24px; }
    #pp-input {
      width: 100%;
      padding: 11px 14px;
      background: #0f172a;
      border: 1px solid #334155;
      border-radius: 8px;
      color: #e2e8f0;
      font-size: 15px;
      outline: none;
      margin-bottom: 10px;
      text-align: center;
    }
    #pp-input:focus { border-color: #60a5fa; }
    #pp-btn {
      width: 100%;
      padding: 11px;
      background: #3b82f6;
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s;
    }
    #pp-btn:hover { background: #2563eb; }
    #pp-error {
      color: #f87171;
      font-size: 13px;
      margin-top: 10px;
      min-height: 18px;
    }
  `;

  // Build DOM
  document.head.innerHTML = "";
  document.body.innerHTML = "";
  document.head.appendChild(style);

  const overlay = document.createElement("div");
  overlay.id = "pp-overlay";
  overlay.innerHTML = `
    <div id="pp-card">
      <div id="pp-icon">🔒</div>
      <h1>This page is locked</h1>
      <p id="pp-hint">Enter the password to continue</p>
      <input type="password" id="pp-input" placeholder="Password" />
      <button id="pp-btn">Unlock</button>
      <p id="pp-error"></p>
    </div>
  `;
  document.body.appendChild(overlay);

  // Focus input
  setTimeout(() => document.getElementById("pp-input").focus(), 50);

  // Unlock logic runs in content script context — chrome.runtime works here
  function tryUnlock() {
    const password = document.getElementById("pp-input").value;
    const errorEl = document.getElementById("pp-error");
    if (!password) return;

    chrome.runtime.sendMessage(
      { type: "UNLOCK", url: location.href, password },
      (response) => {
        if (response && response.success) {
          location.reload();
        } else {
          errorEl.textContent = "Wrong password. Try again.";
          document.getElementById("pp-input").value = "";
          document.getElementById("pp-input").focus();
        }
      }
    );
  }

  document.getElementById("pp-btn").addEventListener("click", tryUnlock);
  document.getElementById("pp-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") tryUnlock();
  });
}
