import { emulatorBridge } from "../emulator-bridge.js";
import { wm } from "../wm.js";

export function renderAboutApp(container, winRecord) {
  const cfg = emulatorBridge.getConfig();
  const caps = emulatorBridge.getCapabilities();

  container.innerHTML = `
    <div class="about-dialog">
      <img src="./assets/icons/Argon.png" alt="ArgonOS Logo" />
      <h2 style="font-size:19px;font-weight:700;">ArgonOS</h2>
      <p style="font-size:12px;color:var(--text-secondary);">
        Hybrid Web Desktop Environment backed by 64-bit Debian Linux (v64)
      </p>

      <div class="about-specs">
        <div class="about-spec-row"><span>System Name</span><strong>argdo</strong></div>
        <div class="about-spec-row"><span>Version</span><strong>1.0.0b1</strong></div>
        <div class="about-spec-row"><span>Codename</span><strong>Glacial Moraine</strong></div>
        <div class="about-spec-row"><span>VM Memory</span><strong>${cfg.ramMB} MB</strong></div>
        <div class="about-spec-row">
          <span>SharedArrayBuffer</span>
          <strong>${cfg.useSharedArrayBuffer && caps.sharedArrayBuffer ? "Enabled (Parallel)" : "Standard"}</strong>
        </div>
        <div class="about-spec-row">
          <span>OPFS Storage</span>
          <strong>${cfg.useOPFS && caps.opfs ? "Enabled" : "Session"}</strong>
        </div>
      </div>

      <button id="about-ok-btn" class="primary-glow-btn" style="margin-top:6px;min-width:96px;">OK</button>
    </div>
  `;

  container.querySelector("#about-ok-btn").addEventListener("click", () => {
    wm.closeApp(winRecord.id);
  });
}