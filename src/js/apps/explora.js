import { emulatorBridge } from "../emulator-bridge.js";
import { wm } from "../wm.js";

export function renderExploraApp(container, winRecord, payload) {
  let currentDir = payload?.dir || "/home/argon";

  function render() {
    const entries = emulatorBridge.listDir(currentDir);
    const names = Object.keys(entries);

    container.innerHTML = `
      <div class="explora-layout">
        <aside class="explora-sidebar">
          <button class="explora-nav-btn ${currentDir === "/home/argon" ? "active" : ""}" data-nav="/home/argon">Home (argon)</button>
          <button class="explora-nav-btn ${currentDir === "/home/argon/Documents" ? "active" : ""}" data-nav="/home/argon/Documents">Documents</button>
          <button class="explora-nav-btn ${currentDir === "/home/argon/Projects" ? "active" : ""}" data-nav="/home/argon/Projects">Projects</button>
        </aside>
        <div class="explora-main">
          <div class="explora-toolbar">
            <button id="exp-up-btn" class="glass-mini-btn" title="Parent Folder">&uarr;</button>
            <div class="explora-breadcrumb">${currentDir}</div>
            <button id="exp-new-folder" class="glass-mini-btn">+ Folder</button>
            <button id="exp-new-file" class="glass-mini-btn">+ File</button>
          </div>
          <div class="explora-grid">
            ${
              names.length
                ? names
                    .map((name) => {
                      const item = entries[name];
                      const iconSrc =
                        item.type === "dir"
                          ? "./assets/icons/Glacial-Explora.png"
                          : name.endsWith(".html")
                          ? "./assets/icons/Browser.png"
                          : "./assets/icons/Argon.png";
                      return `
                        <div class="file-card" data-name="${name}" data-type="${item.type}">
                          <img src="${iconSrc}" alt="${name}" style="width:34px;height:34px;object-fit:contain;" />
                          <span>${name}</span>
                        </div>`;
                    })
                    .join("")
                : `<p style="font-size:12px;color:var(--text-secondary);">Folder is empty.</p>`
            }
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll(".explora-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentDir = btn.dataset.nav;
        render();
      });
    });

    container.querySelector("#exp-up-btn").addEventListener("click", () => {
      if (currentDir !== "/home/argon") {
        currentDir = "/home/argon";
        render();
      }
    });

    container.querySelector("#exp-new-folder").addEventListener("click", () => {
      const folderName = `Folder_${Object.keys(entries).length + 1}`;
      emulatorBridge.createFolder(currentDir, folderName);
      render();
    });

    container.querySelector("#exp-new-file").addEventListener("click", () => {
      const fileName = `untitled_${Object.keys(entries).length + 1}.txt`;
      emulatorBridge.writeFile(currentDir, fileName, "# New ArgonOS file\n");
      render();
    });

    container.querySelectorAll(".file-card").forEach((card) => {
      card.addEventListener("dblclick", () => {
        const name = card.dataset.name;
        if (card.dataset.type === "dir") {
          currentDir = `${currentDir}/${name}`;
          render();
        } else if (name.endsWith(".html")) {
          wm.openApp("browser", { url: `vm://${currentDir}/${name}` });
        } else {
          wm.openApp("editor", { dir: currentDir, name });
        }
      });
    });
  }

  winRecord.onPayload = (next) => {
    if (next?.dir) {
      currentDir = next.dir;
      render();
    }
  };

  window.addEventListener("argonos:fs-updated", render);
  winRecord.onClose = () => window.removeEventListener("argonos:fs-updated", render);
  render();
}