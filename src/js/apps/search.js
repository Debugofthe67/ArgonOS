import { APP_REGISTRY, wm } from "./wm.js";
import { emulatorBridge } from "./emulator-bridge.js";

const SYSTEM_COMMANDS = [
  {
    id: "cmd-about",
    title: "About ArgonOS (argdo)",
    subtitle: "System info • Version 1.0.0b1 (Glacial Moraine)",
    icon: "./assets/icons/Argon.png",
    action: () => wm.openApp("about")
  },
  {
    id: "cmd-setup",
    title: "First-Boot Setup Wizard",
    subtitle: "Configure VM RAM, SharedArrayBuffer, OPFS & Debian boot",
    icon: "./assets/icons/Argon.png",
    action: () => wm.openApp("setup")
  },
  {
    id: "cmd-tile",
    title: "Tile Terminal + Glacial Explora",
    subtitle: "Side-by-side split workspace layout",
    icon: "./assets/icons/Glacial-Explora.png",
    action: () => {
      wm.openApp("terminal");
      wm.openApp("explora");
      wm.tileWindow("terminal", "left");
      wm.tileWindow("explora", "right");
    }
  }
];

export function initUnifiedSearch() {
  const pillInput = document.getElementById("pill-search-input");
  const searchPopover = document.getElementById("search-popover");
  const resultsContainer = document.getElementById("search-results-container");

  const startInput = document.getElementById("start-search-input");
  const startLiveResults = document.getElementById("start-live-results");
  const startDefaultBody = document.getElementById("start-default-body");

  function queryItems(rawQuery) {
    const q = rawQuery.trim().toLowerCase();
    const apps = Object.values(APP_REGISTRY).filter(
      (a) => a.title.toLowerCase().includes(q) || a.shortTitle.toLowerCase().includes(q) || a.id.includes(q)
    );
    const cmds = SYSTEM_COMMANDS.filter(
      (c) => c.title.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q)
    );
    const files = emulatorBridge
      .getAllIndexedFiles()
      .filter((f) => f.name.toLowerCase().includes(q) || f.path.toLowerCase().includes(q));

    return { apps, cmds, files };
  }

  function renderResultMarkup({ apps, cmds, files }) {
    let html = "";

    if (apps.length) {
      html += `<div class="search-category-label">Applications</div>`;
      html += apps
        .map(
          (a) => `
          <div class="search-result-row" data-kind="app" data-id="${a.id}">
            <img src="${a.icon}" alt="${a.shortTitle}" crossorigin="anonymous" />
            <div class="search-result-meta">
              <span class="search-result-title">${a.title}</span>
              <span class="search-result-sub">ArgonOS Application</span>
            </div>
          </div>`
        )
        .join("");
    }

    if (cmds.length) {
      html += `<div class="search-category-label">System &amp; argdo</div>`;
      html += cmds
        .map(
          (c) => `
          <div class="search-result-row" data-kind="cmd" data-id="${c.id}">
            <img src="${c.icon}" alt="${c.title}" />
            <div class="search-result-meta">
              <span class="search-result-title">${c.title}</span>
              <span class="search-result-sub">${c.subtitle}</span>
            </div>
          </div>`
        )
        .join("");
    }

    if (files.length) {
      html += `<div class="search-category-label">VM Files (9p / OPFS)</div>`;
      html += files
        .slice(0, 6)
        .map(
          (f) => `
          <div class="search-result-row" data-kind="file" data-dir="${f.dir}" data-name="${f.name}" data-ftype="${f.type}">
            <img src="./assets/icons/Glacial-Explora.png" alt="File" />
            <div class="search-result-meta">
              <span class="search-result-title">${f.name}</span>
              <span class="search-result-sub">${f.path}</span>
            </div>
          </div>`
        )
        .join("");
    }

    if (!html) {
      html = `<div class="search-result-row"><span class="search-result-sub">No matching apps, commands, or VM files.</span></div>`;
    }
    return html;
  }

  function bindResultClicks(container, afterClick) {
    container.querySelectorAll(".search-result-row[data-kind]").forEach((row) => {
      row.addEventListener("click", () => {
        const kind = row.dataset.kind;
        if (kind === "app") {
          wm.openApp(row.dataset.id);
        } else if (kind === "cmd") {
          const found = SYSTEM_COMMANDS.find((c) => c.id === row.dataset.id);
          if (found) found.action();
        } else if (kind === "file") {
          if (row.dataset.ftype === "dir") {
            wm.openApp("explora", { dir: row.dataset.path || `${row.dataset.dir}/${row.dataset.name}` });
          } else {
            wm.openApp("editor", { dir: row.dataset.dir, name: row.dataset.name });
          }
        }
        if (afterClick) afterClick();
      });
    });
  }

  // Top-left pill search
  pillInput.addEventListener("input", () => {
    const val = pillInput.value;
    if (!val.trim()) {
      searchPopover.classList.add("hidden");
      return;
    }
    wm.closeAllPopovers();
    searchPopover.classList.remove("hidden");
    resultsContainer.innerHTML = renderResultMarkup(queryItems(val));
    bindResultClicks(resultsContainer, () => {
      pillInput.value = "";
      searchPopover.classList.add("hidden");
    });
  });

  pillInput.addEventListener("focus", () => {
    if (pillInput.value.trim()) {
      wm.closeAllPopovers();
      searchPopover.classList.remove("hidden");
    }
  });

  // Start menu inline search
  startInput.addEventListener("input", () => {
    const val = startInput.value;
    if (!val.trim()) {
      startLiveResults.classList.add("hidden");
      startDefaultBody.classList.remove("hidden");
      return;
    }
    startDefaultBody.classList.add("hidden");
    startLiveResults.classList.remove("hidden");
    startLiveResults.innerHTML = renderResultMarkup(queryItems(val));
    bindResultClicks(startLiveResults, () => {
      startInput.value = "";
      startLiveResults.classList.add("hidden");
      startDefaultBody.classList.remove("hidden");
      wm.closeAllPopovers();
    });
  });
}