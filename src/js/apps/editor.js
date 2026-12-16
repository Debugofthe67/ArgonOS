import { emulatorBridge } from "../emulator-bridge.js";
import { wm } from "../wm.js";

export function renderEditorApp(container, winRecord, payload) {
  let activeDir = payload?.dir || "/home/argon";
  let activeFile = payload?.name || "app.js";

  container.innerHTML = `
    <div class="editor-layout">
      <div class="editor-banner">
        <div style="display:flex;align-items:center;gap:8px;">
          <strong style="font-size:12.5px;">vscode.dev</strong>
          <span id="ed-file-label" style="font-family:var(--font-mono);font-size:11.5px;color:var(--text-secondary);">
            ${activeDir}/${activeFile}
          </span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <button id="ed-save-btn" class="glass-mini-btn">Save to VM</button>
          <a
            href="https://vscode.dev"
            target="_blank"
            rel="noopener noreferrer"
            class="primary-glow-btn"
            style="text-decoration:none;padding:5px 12px;font-size:11.5px;"
          >Open in vscode.dev</a>
        </div>
      </div>
      <textarea id="ed-textarea" class="editor-textarea" spellcheck="false"></textarea>
    </div>
  `;

  const label = container.querySelector("#ed-file-label");
  const textarea = container.querySelector("#ed-textarea");

  function loadFile(dir, name) {
    activeDir = dir;
    activeFile = name;
    label.textContent = `${activeDir}/${activeFile}`;
    textarea.value = emulatorBridge.readFile(activeDir, activeFile);
  }

  container.querySelector("#ed-save-btn").addEventListener("click", () => {
    emulatorBridge.writeFile(activeDir, activeFile, textarea.value);
    wm.pushNotification("File Saved", `Saved ${activeDir}/${activeFile} to VM storage.`);
  });

  winRecord.onPayload = (next) => {
    if (next?.dir && next?.name) loadFile(next.dir, next.name);
  };

  loadFile(activeDir, activeFile);
}