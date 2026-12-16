import { emulatorBridge } from "./emulator-bridge.js";
import { APP_REGISTRY, wm } from "./wm.js";
import { initUnifiedSearch } from "./search.js";
import { renderSetupApp } from "./apps/setup.js";
import { renderTerminalApp } from "./apps/terminal.js";
import { renderExploraApp } from "./apps/explora.js";
import { renderBrowserApp } from "./apps/browser.js";
import { renderEditorApp } from "./apps/editor.js";
import { renderMonitorApp } from "./apps/monitor.js";
import { renderSettingsApp } from "./apps/settings.js";
import { renderAboutApp } from "./apps/about.js";

// Register all ArgonOS applications
wm.registerApp("setup", renderSetupApp);
wm.registerApp("terminal", renderTerminalApp);
wm.registerApp("explora", renderExploraApp);
wm.registerApp("browser", renderBrowserApp);
wm.registerApp("editor", renderEditorApp);
wm.registerApp("monitor", renderMonitorApp);
wm.registerApp("settings", renderSettingsApp);
wm.registerApp("about", renderAboutApp);

function initClockAndCalendar() {
  const pillClock = document.getElementById("pill-clock-text");
  const calBigTime = document.getElementById("cal-big-time");
  const calFullDate = document.getElementById("cal-full-date");
  const lockTime = document.getElementById("lock-time");
  const lockDate = document.getElementById("lock-date");

  const monthTitle = document.getElementById("cal-month-title");
  const daysGrid = document.getElementById("cal-days-grid");

  let viewDate = new Date();

  function updateClocks() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const fullStr = now.toLocaleDateString([], {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    });
    const shortDateStr = now.toLocaleDateString([], {
      weekday: "long",
      month: "long",
      day: "numeric"
    });

    pillClock.textContent = timeStr;
    calBigTime.textContent = timeStr;
    calFullDate.textContent = fullStr;
    lockTime.textContent = timeStr;
    lockDate.textContent = shortDateStr;
  }

  function renderCalendar() {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const today = new Date();

    monthTitle.textContent = viewDate.toLocaleDateString([], { month: "long", year: "numeric" });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    let cells = "";
    for (let i = firstDay - 1; i >= 0; i--) {
      cells += `<div class="cal-day muted">${prevMonthDays - i}</div>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const isToday =
        d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
      cells += `<div class="cal-day ${isToday ? "today" : ""}">${d}</div>`;
    }
    daysGrid.innerHTML = cells;
  }

  document.getElementById("cal-prev-month").addEventListener("click", (e) => {
    e.stopPropagation();
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
    renderCalendar();
  });

  document.getElementById("cal-next-month").addEventListener("click", (e) => {
    e.stopPropagation();
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
    renderCalendar();
  });

  updateClocks();
  renderCalendar();
  setInterval(updateClocks, 1000);
}

function initStartMenu() {
  const pinnedGrid = document.getElementById("start-pinned-grid");
  const recentList = document.getElementById("start-recent-list");

  pinnedGrid.innerHTML = Object.values(APP_REGISTRY)
    .map(
      (app) => `
      <button class="start-app-tile" data-app="${app.id}">
        <img src="${app.icon}" alt="${app.shortTitle}" crossorigin="anonymous" />
        <span>${app.shortTitle}</span>
      </button>`
    )
    .join("");

  pinnedGrid.querySelectorAll(".start-app-tile").forEach((btn) => {
    btn.addEventListener("click", () => wm.openApp(btn.dataset.app));
  });

  function renderRecent() {
    const files = emulatorBridge.getAllIndexedFiles().filter((f) => f.type === "file").slice(0, 3);
    recentList.innerHTML = files
      .map(
        (f) => `
        <div class="start-recent-item" data-dir="${f.dir}" data-name="${f.name}">
          <span>${f.name}</span>
          <span class="start-recent-path">${f.dir}</span>
        </div>`
      )
      .join("");

    recentList.querySelectorAll(".start-recent-item").forEach((item) => {
      item.addEventListener("click", () => {
        wm.openApp("editor", { dir: item.dataset.dir, name: item.dataset.name });
      });
    });
  }

  renderRecent();
  window.addEventListener("argonos:fs-updated", renderRecent);
}

function initQuickSettings() {
  const tracks = [
    { title: "Aquatic Ambience", artist: "Scizzie • Glacial Wave" },
    { title: "Mariage d'amour", artist: "Paul de Senneville • Alpine" },
    { title: "Moraine Drift", artist: "argdo Synth • 1.0.0b1" }
  ];
  let trackIdx = 0;
  let playing = false;

  document.querySelectorAll("#qs-popover .qs-tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      const active = tile.classList.toggle("active");
      const kind = tile.dataset.toggle;

      if (kind === "wifi") {
        document.getElementById("qs-wifi-sub").textContent = active ? "GlacialNet-5G" : "Off";
        document.getElementById("pill-wifi-icon").classList.toggle("off", !active);
      } else if (kind === "bluetooth") {
        document.getElementById("qs-bt-sub").textContent = active ? "On" : "Off";
        document.getElementById("pill-bt-icon").classList.toggle("off", !active);
      } else if (kind === "nightlight") {
        document.getElementById("qs-nl-sub").textContent = active ? "Warm Tint" : "Off";
        document.getElementById("night-light-overlay").classList.toggle("active", active);
      } else if (kind === "dnd") {
        document.getElementById("qs-dnd-sub").textContent = active ? "Silenced" : "Off";
      }
    });
  });

  const brightSlider = document.getElementById("qs-brightness-slider");
  const brightVal = document.getElementById("qs-brightness-val");
  const brightOverlay = document.getElementById("brightness-overlay");

  brightSlider.addEventListener("input", () => {
    const val = Number(brightSlider.value);
    brightVal.textContent = `${val}%`;
    brightOverlay.style.opacity = ((100 - val) / 100) * 0.75;
  });

  const volSlider = document.getElementById("qs-volume-slider");
  const volVal = document.getElementById("qs-volume-val");
  volSlider.addEventListener("input", () => {
    volVal.textContent = `${volSlider.value}%`;
  });

  const renderTrack = () => {
    document.getElementById("qs-track-title").textContent = tracks[trackIdx].title;
    document.getElementById("qs-track-artist").textContent = tracks[trackIdx].artist;
  };

  document.getElementById("qs-play-btn").addEventListener("click", () => {
    playing = !playing;
    const icon = document.getElementById("qs-play-icon");
    icon.innerHTML = playing
      ? `<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>`
      : `<polygon points="6 4 20 12 6 20 6 4"></polygon>`;
  });
  document.getElementById("qs-prev-btn").addEventListener("click", () => {
    trackIdx = (trackIdx - 1 + tracks.length) % tracks.length;
    renderTrack();
  });
  document.getElementById("qs-next-btn").addEventListener("click", () => {
    trackIdx = (trackIdx + 1) % tracks.length;
    renderTrack();
  });
}

function initShellControls() {
  // Top-left pill triggers
  document.getElementById("pill-start-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    wm.togglePopover("start-popover", "pill-start-btn");
  });

  document.getElementById("pill-qs-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    wm.togglePopover("qs-popover", "pill-qs-btn");
  });

  document.getElementById("pill-clock-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    wm.togglePopover("cal-popover", "pill-clock-btn");
  });

  // Bottom-left dock triggers
  document.querySelectorAll("#bottom-dock .dock-item").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (btn.dataset.action === "start") {
        wm.togglePopover("start-popover", "pill-start-btn");
      } else if (btn.dataset.app) {
        wm.openApp(btn.dataset.app);
      }
    });
  });

  // Start footer buttons
  document.getElementById("start-about-btn").addEventListener("click", () => wm.openApp("about"));
  document.getElementById("start-lock-btn").addEventListener("click", () => {
    wm.closeAllPopovers();
    document.getElementById("lock-screen").classList.remove("hidden");
  });
  document.getElementById("lock-unlock-btn").addEventListener("click", () => {
    document.getElementById("lock-screen").classList.add("hidden");
  });

  // Notifications clear button
  document.getElementById("notif-clear-btn").addEventListener("click", () => {
    wm.notifications = [];
    wm.renderNotifications();
  });

  // Frame 14: Desktop right-click context menu
  const desktop = document.getElementById("desktop");
  const ctxMenu = document.getElementById("desktop-context-menu");

  desktop.addEventListener("contextmenu", (e) => {
    if (e.target.closest(".argon-window")) return;
    e.preventDefault();
    wm.closeAllPopovers();
    ctxMenu.style.left = `${Math.min(window.innerWidth - 225, e.clientX)}px`;
    ctxMenu.style.top = `${Math.min(window.innerHeight - 240, e.clientY)}px`;
    ctxMenu.classList.remove("hidden");
  });

  ctxMenu.querySelectorAll(".ctx-item").forEach((item) => {
    item.addEventListener("click", () => {
      const act = item.dataset.ctx;
      ctxMenu.classList.add("hidden");
      if (act === "new-folder") {
        emulatorBridge.createFolder("/home/argon", `NewFolder_${Date.now().toString().slice(-3)}`);
        wm.openApp("explora");
      } else if (act === "open-terminal") {
        wm.openApp("terminal");
      } else if (act === "open-setup") {
        wm.openApp("setup");
      } else if (act === "open-about") {
        wm.openApp("about");
      } else if (act === "open-settings") {
        wm.openApp("settings");
      } else if (act === "lock-screen") {
        document.getElementById("lock-screen").classList.remove("hidden");
      }
    });
  });

  // Dismiss popovers on outside click
  document.addEventListener("mousedown", (e) => {
    if (
      !e.target.closest("#top-pill") &&
      !e.target.closest(".popover-panel") &&
      !e.target.closest("#bottom-dock") &&
      !e.target.closest("#desktop-context-menu")
    ) {
      wm.closeAllPopovers();
    }
  });
}

function syncUserIdentity(cfg) {
  document.getElementById("start-user-display").textContent = `${cfg.username} @ ${cfg.hostname}`;
  document.getElementById("lock-hostname").textContent = `${cfg.username} @ ${cfg.hostname}`;
  document.getElementById("lock-username").textContent = cfg.displayName || "Argon User";
}

// Boot Sequence
document.addEventListener("DOMContentLoaded", () => {
  initClockAndCalendar();
  initStartMenu();
  initQuickSettings();
  initUnifiedSearch();
  initShellControls();
  wm.renderNotifications();

  const initialCfg = emulatorBridge.getConfig();
  syncUserIdentity(initialCfg);

  window.addEventListener("argonos:config-updated", (e) => {
    syncUserIdentity(e.detail);
  });

  emulatorBridge.onStatus((status) => {
    const label = document.getElementById("start-vm-status");
    if (label) {
      label.textContent =
        status === "running"
          ? "Debian 64-bit • Running"
          : status === "booting"
          ? "Debian 64-bit • Booting..."
          : "Debian 64-bit • Hybrid Shell";
    }
  });

  // Boot real v64 Debian Linux backend safely
  emulatorBridge.boot();

  // Frame 5: Auto-open Setup Wizard on first launch
  if (!localStorage.getItem("argonos_setup_complete")) {
    wm.openApp("setup");
  }
});