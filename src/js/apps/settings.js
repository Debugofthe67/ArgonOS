import { emulatorBridge } from "../emulator-bridge.js";
import { wm } from "../wm.js";

export function renderSettingsApp(container) {
  let tab = "appearance";

  function render() {
    const cfg = emulatorBridge.getConfig();
    const caps = emulatorBridge.getCapabilities();

    let panelHtml = "";
    if (tab === "appearance") {
      panelHtml = `
        <h3 style="font-size:15px;">Appearance</h3>
        <div class="setting-row">
          <div>
            <strong style="font-size:13px;">Desktop Wallpaper</strong>
            <p style="font-size:11.5px;color:var(--text-secondary);">./assets/wallpaper/lakeglacial.png</p>
          </div>
          <span class="badge-subtle">Glacial Lake</span>
        </div>
        <div class="setting-row">
          <div>
            <strong style="font-size:13px;">Frosted Dark Glassmorphism</strong>
            <p style="font-size:11.5px;color:var(--text-secondary);">rgba(18, 24, 34, 0.58) • backdrop-filter: blur(22px)</p>
          </div>
          <span class="badge-subtle">Active</span>
        </div>
      `;
    } else if (tab === "runtime") {
      panelHtml = `
        <h3 style="font-size:15px;">Runtime &amp; Storage</h3>
        <div class="setting-row">
          <div>
            <strong style="font-size:13px;">SharedArrayBuffer Multi-Core</strong>
            <p style="font-size:11.5px;color:var(--text-secondary);">Browser Support: ${caps.sharedArrayBuffer ? "Available" : "Unavailable"}</p>
          </div>
          <input id="set-sab-chk" type="checkbox" ${cfg.useSharedArrayBuffer ? "checked" : ""} />
        </div>
        <div class="setting-row">
          <div>
            <strong style="font-size:13px;">OPFS Persistent VM Storage</strong>
            <p style="font-size:11.5px;color:var(--text-secondary);">Browser Support: ${caps.opfs ? "Available" : "Unavailable"}</p>
          </div>
          <input id="set-opfs-chk" type="checkbox" ${cfg.useOPFS ? "checked" : ""} />
        </div>
        <div class="setting-row">
          <div>
            <strong style="font-size:13px;">First-Boot Setup Wizard</strong>
            <p style="font-size:11.5px;color:var(--text-secondary);">Reconfigure VM RAM, kernel paths, and hostname</p>
          </div>
          <button id="set-reopen-setup" class="primary-glow-btn" style="padding:6px 12px;font-size:12px;">Open Setup Wizard</button>
        </div>
      `;
    } else if (tab === "network") {
      panelHtml = `
        <h3 style="font-size:15px;">Network &amp; Cross-Origin Isolation</h3>
        <div class="setting-row">
          <div>
            <strong style="font-size:13px;">crossOriginIsolated</strong>
            <p style="font-size:11.5px;color:var(--text-secondary);">Required by v64 SharedArrayBuffer worker threads</p>
          </div>
          <span class="badge-subtle">${window.crossOriginIsolated ? "true" : "false"}</span>
        </div>
      `;
    } else {
      panelHtml = `
        <h3 style="font-size:15px;">About ArgonOS</h3>
        <div class="setting-row">
          <div>
            <strong style="font-size:13px;">ArgonOS (argdo) — Glacial Moraine</strong>
            <p style="font-size:11.5px;color:var(--text-secondary);">Version 1.0.0b1 • 64-bit Debian Hybrid Web Desktop</p>
          </div>
          <button id="set-open-about" class="glass-mini-btn">System Info</button>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="settings-layout">
        <aside class="settings-sidebar">
          <button class="explora-nav-btn ${tab === "appearance" ? "active" : ""}" data-tab="appearance">Appearance</button>
          <button class="explora-nav-btn ${tab === "runtime" ? "active" : ""}" data-tab="runtime">Runtime &amp; Storage</button>
          <button class="explora-nav-btn ${tab === "network" ? "active" : ""}" data-tab="network">Network</button>
          <button class="explora-nav-btn ${tab === "about" ? "active" : ""}" data-tab="about">About</button>
        </aside>
        <div class="settings-content">${panelHtml}</div>
      </div>
    `;

    container.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        tab = btn.dataset.tab;
        render();
      });
    });

    container.querySelector("#set-sab-chk")?.addEventListener("change", (e) => {
      emulatorBridge.saveConfig({ useSharedArrayBuffer: e.target.checked });
    });
    container.querySelector("#set-opfs-chk")?.addEventListener("change", (e) => {
      emulatorBridge.saveConfig({ useOPFS: e.target.checked });
    });
    container.querySelector("#set-reopen-setup")?.addEventListener("click", () => wm.openApp("setup"));
    container.querySelector("#set-open-about")?.addEventListener("click", () => wm.openApp("about"));
  }

  render();
}