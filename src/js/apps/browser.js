import { emulatorBridge } from "../emulator-bridge.js";

export function renderBrowserApp(container, winRecord, payload) {
  let currentUrl = payload?.url || "argon://home";

  container.innerHTML = `
    <div class="browser-bar">
      <button id="br-home-btn" class="glass-mini-btn" title="ArgonOS Home">Home</button>
      <button id="br-vm-btn" class="glass-mini-btn" title="Debian VM Graphical Display">VM Display</button>
      <input id="br-url-input" class="browser-url-input" value="${currentUrl}" />
      <button id="br-go-btn" class="glass-mini-btn">Go</button>
    </div>
    <div id="br-viewport" class="browser-viewport"></div>
  `;

  const urlInput = container.querySelector("#br-url-input");
  const viewport = container.querySelector("#br-viewport");
  const screenContainer = document.getElementById("screen_container");
  const parkedHost = document.getElementById("v64-parked-container");

  function parkVMDisplay() {
    if (screenContainer && parkedHost && screenContainer.parentElement !== parkedHost) {
      parkedHost.appendChild(screenContainer);
    }
  }

  function navigate(url) {
    currentUrl = url.trim() || "argon://home";
    urlInput.value = currentUrl;
    parkVMDisplay();

    if (currentUrl === "argon://display" || currentUrl === "vm://display") {
      viewport.innerHTML = "";
      viewport.appendChild(screenContainer);
      return;
    }

    if (currentUrl.startsWith("vm://")) {
      const cleanPath = currentUrl.replace("vm://", "");
      const idx = cleanPath.lastIndexOf("/");
      const dir = cleanPath.slice(0, idx);
      const name = cleanPath.slice(idx + 1);
      const htmlContent = emulatorBridge.readFile(dir, name);
      viewport.innerHTML = `
        <iframe
          sandbox="allow-scripts"
          style="width:100%;height:100%;border:none;border-radius:12px;background:#0f172a;"
          srcdoc="${htmlContent.replace(/"/g, "&quot;")}"
        ></iframe>`;
      return;
    }

    const cfg = emulatorBridge.getConfig();
    viewport.innerHTML = `
      <div style="max-width:460px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;">
        <img src="./assets/icons/Argon.png" alt="ArgonOS" style="width:64px;height:64px;" />
        <h2 style="font-size:26px;font-weight:700;letter-spacing:-0.5px;">ArgonOS</h2>
        <p style="font-size:12.5px;color:var(--text-secondary);">
          System <strong>${cfg.hostname}</strong> • Codename <strong>Glacial Moraine</strong> • v1.0.0b1
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
          <button class="glass-mini-btn" data-nav="argon://display">Open v64 Debian Canvas</button>
          <button class="glass-mini-btn" data-nav="vm:///home/argon/index.html">Open /home/argon/index.html</button>
        </div>
      </div>
    `;

    viewport.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => navigate(btn.dataset.nav));
    });
  }

  container.querySelector("#br-home-btn").addEventListener("click", () => navigate("argon://home"));
  container.querySelector("#br-vm-btn").addEventListener("click", () => navigate("argon://display"));
  container.querySelector("#br-go-btn").addEventListener("click", () => navigate(urlInput.value));
  urlInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") navigate(urlInput.value);
  });

  winRecord.onPayload = (next) => {
    if (next?.url) navigate(next.url);
  };
  winRecord.onClose = () => parkVMDisplay();

  navigate(currentUrl);
}