export const APP_REGISTRY = {
  terminal: {
    id: "terminal",
    title: "Terminal — argon@argdo",
    shortTitle: "Terminal",
    icon: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b3/Terminalicon2.png/64px-Terminalicon2.png",
    pinned: true,
    width: 660,
    height: 410
  },
  explora: {
    id: "explora",
    title: "Glacial Explora",
    shortTitle: "Explora",
    icon: "./assets/icons/Glacial-Explora.png",
    pinned: true,
    width: 680,
    height: 430
  },
  browser: {
    id: "browser",
    title: "Browser — ArgonOS",
    shortTitle: "Browser",
    icon: "./assets/icons/Browser.png",
    pinned: true,
    width: 760,
    height: 480
  },
  editor: {
    id: "editor",
    title: "Code Editor — vscode.dev",
    shortTitle: "Code Editor",
    icon: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/Visual_Studio_Code_1.35_icon.svg/64px-Visual_Studio_Code_1.35_icon.svg.png",
    pinned: true,
    width: 720,
    height: 460
  },
  monitor: {
    id: "monitor",
    title: "System Monitor",
    shortTitle: "Monitor",
    icon: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4e/Utilities-system-monitor.svg/64px-Utilities-system-monitor.svg.png",
    pinned: true,
    width: 660,
    height: 430
  },
  settings: {
    id: "settings",
    title: "Settings",
    shortTitle: "Settings",
    icon: "./assets/icons/Prefs.png",
    pinned: true,
    width: 680,
    height: 440
  },
  setup: {
    id: "setup",
    title: "ArgonOS Setup Wizard",
    shortTitle: "Setup",
    icon: "./assets/icons/Argon.png",
    pinned: true,
    width: 600,
    height: 470
  },
  about: {
    id: "about",
    title: "About ArgonOS (argdo)",
    shortTitle: "About argdo",
    icon: "./assets/icons/Argon.png",
    pinned: true,
    width: 430,
    height: 390
  }
};

class WindowManager {
  constructor() {
    this.workspace = document.getElementById("window-workspace");
    this.tileOverlay = document.getElementById("tile-preview-overlay");
    this.windows = new Map();
    this.factories = new Map();
    this.zCounter = 100;
    this.cascadeOffset = 0;

    this.notifications = [
      {
        id: "n1",
        title: "ArgonOS 1.0.0b1 Ready",
        body: "System argdo (Glacial Moraine) booted cleanly.",
        time: "Just now"
      },
      {
        id: "n2",
        title: "v64 Debian Subsystem",
        body: "64-bit virtual hardware bridge initialized.",
        time: "1m ago"
      }
    ];
  }

  registerApp(appId, renderFn) {
    this.factories.set(appId, renderFn);
  }

  openApp(appId, launchPayload = null) {
    this.closeAllPopovers();

    if (this.windows.has(appId)) {
      const existing = this.windows.get(appId);
      existing.el.classList.remove("minimized");
      this.focusWindow(appId);
      if (launchPayload && existing.onPayload) {
        existing.onPayload(launchPayload);
      }
      return existing;
    }

    const meta = APP_REGISTRY[appId];
    if (!meta) return null;

    const winEl = document.createElement("section");
    winEl.className = "argon-window focused";
    winEl.dataset.appId = appId;

    const offset = (this.cascadeOffset % 5) * 26;
    this.cascadeOffset += 1;

    const left = Math.min(window.innerWidth - meta.width - 24, 96 + offset);
    const top = Math.min(window.innerHeight - meta.height - 84, 74 + offset);

    winEl.style.width = `${meta.width}px`;
    winEl.style.height = `${meta.height}px`;
    winEl.style.left = `${Math.max(18, left)}px`;
    winEl.style.top = `${Math.max(66, top)}px`;
    winEl.style.zIndex = ++this.zCounter;

    winEl.innerHTML = `
      <div class="win-titlebar">
        <div class="traffic-lights">
          <button class="tl-btn tl-close" title="Close"></button>
          <button class="tl-btn tl-min" title="Minimize"></button>
          <button class="tl-btn tl-max" title="Maximize / Restore"></button>
        </div>
        <div class="win-title-center">
          <img src="${meta.icon}" alt="${meta.shortTitle}" crossorigin="anonymous" />
          <span>${meta.title}</span>
        </div>
        <div class="win-tile-actions">
          <button class="win-tile-btn" data-tile="left" title="Tile Left">◧</button>
          <button class="win-tile-btn" data-tile="right" title="Tile Right">◨</button>
        </div>
      </div>
      <div class="win-body"></div>
      <div class="win-resize-handle"></div>
    `;

    this.workspace.appendChild(winEl);

    const record = {
      id: appId,
      el: winEl,
      maximized: false,
      prevRect: null,
      onPayload: null,
      onClose: null
    };

    this.windows.set(appId, record);
    this._bindWindowChrome(record);
    this.focusWindow(appId);
    this._syncDockIndicators();

    const bodyEl = winEl.querySelector(".win-body");
    const factory = this.factories.get(appId);
    if (factory) {
      factory(bodyEl, record, launchPayload);
    }

    return record;
  }

  closeApp(appId) {
    const rec = this.windows.get(appId);
    if (!rec) return;
    if (typeof rec.onClose === "function") rec.onClose();
    rec.el.remove();
    this.windows.delete(appId);
    this._syncDockIndicators();
  }

  focusWindow(appId) {
    this.windows.forEach((rec, id) => {
      if (id === appId) {
        rec.el.classList.add("focused");
        rec.el.style.zIndex = ++this.zCounter;
      } else {
        rec.el.classList.remove("focused");
      }
    });
  }

  tileWindow(appId, side) {
    const rec = this.windows.get(appId);
    if (!rec) return;
    const gap = 14;
    const top = 66;
    const bottom = 78;
    const usableH = window.innerHeight - top - bottom;
    const halfW = Math.floor((window.innerWidth - gap * 3) / 2);

    rec.maximized = false;
    rec.el.style.top = `${top}px`;
    rec.el.style.height = `${usableH}px`;
    rec.el.style.width = `${halfW}px`;
    rec.el.style.left = side === "left" ? `${gap}px` : `${gap * 2 + halfW}px`;
    this.focusWindow(appId);
  }

  toggleMaximize(appId) {
    const rec = this.windows.get(appId);
    if (!rec) return;
    if (!rec.maximized) {
      rec.prevRect = {
        left: rec.el.style.left,
        top: rec.el.style.top,
        width: rec.el.style.width,
        height: rec.el.style.height
      };
      rec.el.style.left = "14px";
      rec.el.style.top = "66px";
      rec.el.style.width = `${window.innerWidth - 28}px`;
      rec.el.style.height = `${window.innerHeight - 144}px`;
      rec.maximized = true;
    } else if (rec.prevRect) {
      Object.assign(rec.el.style, rec.prevRect);
      rec.maximized = false;
    }
    this.focusWindow(appId);
  }

  _bindWindowChrome(rec) {
    const { el, id } = rec;
    el.addEventListener("mousedown", () => this.focusWindow(id));

    el.querySelector(".tl-close").addEventListener("click", (e) => {
      e.stopPropagation();
      this.closeApp(id);
    });
    el.querySelector(".tl-min").addEventListener("click", (e) => {
      e.stopPropagation();
      el.classList.add("minimized");
    });
    el.querySelector(".tl-max").addEventListener("click", (e) => {
      e.stopPropagation();
      this.toggleMaximize(id);
    });

    el.querySelectorAll(".win-tile-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.tileWindow(id, btn.dataset.tile);
      });
    });

    // Dragging with edge snap preview (Frame 9)
    const titlebar = el.querySelector(".win-titlebar");
    titlebar.addEventListener("mousedown", (e) => {
      if (e.target.closest("button")) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const origLeft = el.offsetLeft;
      const origTop = el.offsetTop;
      let snapSide = null;

      const onMove = (ev) => {
        const nextLeft = Math.max(0, Math.min(window.innerWidth - 120, origLeft + (ev.clientX - startX)));
        const nextTop = Math.max(62, Math.min(window.innerHeight - 90, origTop + (ev.clientY - startY)));
        el.style.left = `${nextLeft}px`;
        el.style.top = `${nextTop}px`;

        if (ev.clientX <= 24) {
          snapSide = "left";
          this.tileOverlay.style.left = "14px";
          this.tileOverlay.style.width = `${Math.floor((window.innerWidth - 42) / 2)}px`;
          this.tileOverlay.classList.add("visible");
        } else if (ev.clientX >= window.innerWidth - 24) {
          snapSide = "right";
          const half = Math.floor((window.innerWidth - 42) / 2);
          this.tileOverlay.style.left = `${28 + half}px`;
          this.tileOverlay.style.width = `${half}px`;
          this.tileOverlay.classList.add("visible");
        } else {
          snapSide = null;
          this.tileOverlay.classList.remove("visible");
        }
      };

      const onUp = () => {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
        this.tileOverlay.classList.remove("visible");
        if (snapSide) this.tileWindow(id, snapSide);
      };

      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    });

    // Resizing
    const resizer = el.querySelector(".win-resize-handle");
    resizer.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      const startX = e.clientX;
      const startY = e.clientY;
      const origW = el.offsetWidth;
      const origH = el.offsetHeight;

      const onMove = (ev) => {
        el.style.width = `${Math.max(340, origW + (ev.clientX - startX))}px`;
        el.style.height = `${Math.max(240, origH + (ev.clientY - startY))}px`;
      };
      const onUp = () => {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
      };
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    });
  }

  _syncDockIndicators() {
    document.querySelectorAll("#bottom-dock .dock-item[data-app]").forEach((btn) => {
      const appId = btn.dataset.app;
      btn.classList.toggle("running", this.windows.has(appId));
    });
  }

  closeAllPopovers() {
    ["start-popover", "qs-popover", "cal-popover", "search-popover"].forEach((id) => {
      document.getElementById(id)?.classList.add("hidden");
    });
    document.getElementById("pill-start-btn")?.classList.remove("active");
    document.getElementById("pill-qs-btn")?.classList.remove("active");
    document.getElementById("pill-clock-btn")?.classList.remove("active");
    document.getElementById("desktop-context-menu")?.classList.add("hidden");
  }

  togglePopover(popoverId, triggerId) {
    const target = document.getElementById(popoverId);
    const wasHidden = target.classList.contains("hidden");
    this.closeAllPopovers();
    if (wasHidden) {
      target.classList.remove("hidden");
      if (triggerId) document.getElementById(triggerId)?.classList.add("active");
    }
  }

  pushNotification(title, body) {
    this.notifications.unshift({
      id: `n-${Date.now()}`,
      title,
      body,
      time: "Just now"
    });
    this.renderNotifications();
  }

  renderNotifications() {
    const list = document.getElementById("notif-list");
    if (!list) return;
    if (this.notifications.length === 0) {
      list.innerHTML = `<div class="notif-card"><p>No new notifications</p></div>`;
      return;
    }
    list.innerHTML = this.notifications
      .map(
        (n) => `
        <div class="notif-card">
          <div class="notif-card-top">
            <span>${n.title}</span>
            <span class="notif-card-time">${n.time}</span>
          </div>
          <p>${n.body}</p>
        </div>`
      )
      .join("");
  }
}

export const wm = new WindowManager();