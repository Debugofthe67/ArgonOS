import { emulatorBridge } from "../emulator-bridge.js";
import { wm } from "../wm.js";

export function renderSetupApp(container, winRecord) {
  const cfg = emulatorBridge.getConfig();
  const caps = emulatorBridge.getCapabilities();

  container.innerHTML = `
    <div class="setup-container">
      <div class="setup-hero">
        <div class="setup-hero-left">
          <img src="./assets/icons/Argon.png" alt="ArgonOS" />
          <div>
            <h3 style="font-size:15px;">ArgonOS First-Boot Setup</h3>
            <p style="font-size:12px; color:var(--text-secondary);">System: argdo • Codename: Glacial Moraine (1.0.0b1)</p>
          </div>
        </div>
        <span id="setup-saved-badge" class="saved-pill">Saved</span>
      </div>

      <div class="setup-grid-2">
        <div class="form-field">
          <label>Linux Username</label>
          <input id="cfg-username" class="glass-input" value="${cfg.username}" />
        </div>
        <div class="form-field">
          <label>System Hostname</label>
          <input id="cfg-hostname" class="glass-input" value="${cfg.hostname}" />
        </div>
      </div>

      <div class="setup-grid-2">
        <div class="form-field">
          <label>VM Memory Allocation (RAM)</label>
          <select id="cfg-ram" class="glass-select">
            <option value="512" ${Number(cfg.ramMB) === 512 ? "selected" : ""}>512 MB (Lightweight)</option>
            <option value="1024" ${Number(cfg.ramMB) === 1024 ? "selected" : ""}>1024 MB (Recommended)</option>
            <option value="2048" ${Number(cfg.ramMB) === 2048 ? "selected" : ""}>2048 MB (Desktop GUI)</option>
            <option value="4096" ${Number(cfg.ramMB) === 4096 ? "selected" : ""}>4096 MB (Workstation)</option>
          </select>
        </div>
        <div class="form-field">
          <label>Debian 64-bit Boot Mode</label>
          <select id="cfg-bootmode" class="glass-select">
            <option value="bzimage" ${cfg.bootMode === "bzimage" ? "selected" : ""}>bzImage + initrd + 9p fs.json</option>
            <option value="hda" ${cfg.bootMode === "hda" ? "selected" : ""}>Raw Disk Image (hda)</option>
          </select>
        </div>
      </div>

      <div class="setup-grid-2">
        <div class="form-field">
          <label>Kernel / Disk Path</label>
          <input id="cfg-kernel" class="glass-input" value="${cfg.bootMode === "hda" ? cfg.hdaUrl : cfg.bzimageUrl}" />
        </div>
        <div class="form-field">
          <label>9p BaseFS JSON Path</label>
          <input id="cfg-fsjson" class="glass-input" value="${cfg.fsJsonUrl}" />
        </div>
      </div>

      <div class="mode-cards">
        <div id="card-sab" class="mode-card ${cfg.useSharedArrayBuffer ? "selected" : ""}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:12.5px;">SharedArrayBuffer Multi-Core</strong>
            <span class="support-badge ${caps.sharedArrayBuffer ? "ok" : "warn"}">
              ${caps.sharedArrayBuffer ? "Supported" : "COOP/COEP Needed"}
            </span>
          </div>
          <span style="font-size:11px;color:var(--text-secondary);">Enables parallel: true in v64 for multi-threaded execution.</span>
        </div>

        <div id="card-opfs" class="mode-card ${cfg.useOPFS ? "selected" : ""}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:12.5px;">OPFS Persistent Storage</strong>
            <span class="support-badge ${caps.opfs ? "ok" : "warn"}">
              ${caps.opfs ? "Supported" : "Unavailable"}
            </span>
          </div>
          <span style="font-size:11px;color:var(--text-secondary);">Persists VM blocks via navigator.storage.getDirectory().</span>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;">
        <span style="font-size:11px;color:var(--text-secondary);">All changes auto-save to argonos_config immediately.</span>
        <button id="setup-finish-btn" class="primary-glow-btn">Launch ArgonOS</button>
      </div>
    </div>
  `;

  const badge = container.querySelector("#setup-saved-badge");
  const pulseSaved = () => {
    badge.textContent = "Saving...";
    setTimeout(() => {
      badge.textContent = "Saved";
    }, 220);
  };

  const syncSave = () => {
    const mode = container.querySelector("#cfg-bootmode").value;
    const kernelVal = container.querySelector("#cfg-kernel").value.trim();
    const update = {
      username: container.querySelector("#cfg-username").value.trim() || "argon",
      hostname: container.querySelector("#cfg-hostname").value.trim() || "argdo",
      ramMB: Number(container.querySelector("#cfg-ram").value),
      bootMode: mode,
      fsJsonUrl: container.querySelector("#cfg-fsjson").value.trim() || "./debian/fs.json",
      useSharedArrayBuffer: container.querySelector("#card-sab").classList.contains("selected"),
      useOPFS: container.querySelector("#card-opfs").classList.contains("selected")
    };
    if (mode === "hda") update.hdaUrl = kernelVal;
    else update.bzimageUrl = kernelVal;

    emulatorBridge.saveConfig(update);
    pulseSaved();
  };

  container.querySelectorAll("input, select").forEach((el) => {
    el.addEventListener("input", syncSave);
    el.addEventListener("change", syncSave);
  });

  container.querySelector("#card-sab").addEventListener("click", (e) => {
    e.currentTarget.classList.toggle("selected");
    syncSave();
  });
  container.querySelector("#card-opfs").addEventListener("click", (e) => {
    e.currentTarget.classList.toggle("selected");
    syncSave();
  });

  container.querySelector("#setup-finish-btn").addEventListener("click", () => {
    localStorage.setItem("argonos_setup_complete", "true");
    syncSave();
    wm.closeApp(winRecord.id);
    wm.pushNotification("Setup Complete", "Configuration saved to argonos_config.");
  });
}