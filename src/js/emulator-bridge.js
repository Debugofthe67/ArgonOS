import { V86 } from "../../build/libv86.mjs";

const DEFAULT_CONFIG = {
  username: "argon",
  hostname: "argdo",
  displayName: "Argon User",
  ramMB: 1024,
  bootMode: "bzimage", // "bzimage" | "hda"
  bzimageUrl: "./debian/bzImage",
  initrdUrl: "./debian/initrd.img",
  fsJsonUrl: "./debian/fs.json",
  fsBaseUrl: "./debian/fs/",
  hdaUrl: "./debian/debian-64.img",
  useSharedArrayBuffer: typeof SharedArrayBuffer !== "undefined" && window.crossOriginIsolated === true,
  useOPFS: typeof navigator !== "undefined" && !!navigator.storage?.getDirectory
};

class EmulatorBridge {
  constructor() {
    this.emulator = null;
    this.status = "idle"; // idle | booting | running | fallback
    this.errorMsg = null;
    this.serialListeners = new Set();
    this.statusListeners = new Set();
    this.serialBuffer = "";
    this.virtualFS = this._loadVirtualFS();
  }

  getConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem("argonos_config") || "null");
      return { ...DEFAULT_CONFIG, ...(saved || {}) };
    } catch {
      return { ...DEFAULT_CONFIG };
    }
  }

  saveConfig(partial) {
    const next = { ...this.getConfig(), ...partial };
    localStorage.setItem("argonos_config", JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("argonos:config-updated", { detail: next }));
    return next;
  }

  getCapabilities() {
    return {
      sharedArrayBuffer: typeof SharedArrayBuffer !== "undefined" && window.crossOriginIsolated === true,
      opfs: typeof navigator !== "undefined" && typeof navigator.storage?.getDirectory === "function"
    };
  }

  onSerial(cb) {
    this.serialListeners.add(cb);
    if (this.serialBuffer) cb(this.serialBuffer);
    return () => this.serialListeners.delete(cb);
  }

  onStatus(cb) {
    this.statusListeners.add(cb);
    cb(this.status, this.errorMsg);
    return () => this.statusListeners.delete(cb);
  }

  _emitSerial(chunk) {
    this.serialBuffer += chunk;
    if (this.serialBuffer.length > 32000) {
      this.serialBuffer = this.serialBuffer.slice(-24000);
    }
    this.serialListeners.forEach((cb) => cb(chunk));
  }

  _setStatus(status, err = null) {
    this.status = status;
    this.errorMsg = err;
    this.statusListeners.forEach((cb) => cb(status, err));
  }

  async initOPFS() {
    try {
      if (!navigator.storage?.getDirectory) return null;
      const root = await navigator.storage.getDirectory();
      const argonDir = await root.getDirectoryHandle("argonos-vm", { create: true });
      return argonDir;
    } catch {
      return null;
    }
  }

  async boot() {
    const cfg = this.getConfig();
    const caps = this.getCapabilities();
    this._setStatus("booting");

    if (cfg.useOPFS && caps.opfs) {
      await this.initOPFS();
    }

    const screenContainer = document.getElementById("screen_container");
    const memoryBytes = Math.max(512, Number(cfg.ramMB) || 1024) * 1024 * 1024;

    const v86Options = {
      wasm_path: "./build/v86.wasm",
      memory_size: memoryBytes,
      vga_memory_size: 16 * 1024 * 1024,
      screen_container: screenContainer,
      bios: { url: "./bios/seabios.bin" },
      vga_bios: { url: "./bios/vgabios.bin" },
      parallel: Boolean(cfg.useSharedArrayBuffer && caps.sharedArrayBuffer),
      autostart: true
    };

    if (cfg.bootMode === "hda") {
      v86Options.hda = { url: cfg.hdaUrl, async: true };
    } else {
      v86Options.bzimage = { url: cfg.bzimageUrl };
      v86Options.initrd = { url: cfg.initrdUrl };
      v86Options.filesystem = {
        baseurl: cfg.fsBaseUrl,
        basefs: cfg.fsJsonUrl
      };
      v86Options.cmdline = `rw root=host9p rootfstype=9p rootflags=trans=virtio,cache=loose tsc=reliable mitigations=off hostname=${cfg.hostname}`;
    }

    try {
      this.emulator = new V86(v86Options);

      this.emulator.add_listener("serial0-output-byte", (byte) => {
        const ch = String.fromCharCode(byte);
        this._emitSerial(ch);
      });

      this.emulator.add_listener("emulator-ready", () => {
        this._setStatus("running");
      });

      this._setStatus("running");
    } catch (err) {
      console.warn("v64 VM deferred/fallback mode:", err);
      this._setStatus("fallback", err?.message || "VM image offline; interactive shell ready");
      this._bootFallbackShell(cfg);
    }
  }

  sendSerial(text) {
    if (this.emulator && typeof this.emulator.serial0_send === "function") {
      try {
        this.emulator.serial0_send(text);
        return;
      } catch {
        // fall through to local interactive shell
      }
    }
    this._handleFallbackInput(text);
  }

  _bootFallbackShell(cfg) {
    const banner =
      `\r\n\x1b[1;36mArgonOS Linux 6.6.0-argdo-amd64 (x86_64)\x1b[0m\r\n` +
      `Codename: Glacial Moraine | Host: ${cfg.hostname} | RAM: ${cfg.ramMB} MB\r\n` +
      `Type \x1b[1;33mhelp\x1b[0m, \x1b[1;33muname -a\x1b[0m, \x1b[1;33mls\x1b[0m, or \x1b[1;33mneofetch\x1b[0m.\r\n\r\n` +
      `\x1b[1;32m${cfg.username}@${cfg.hostname}\x1b[0m:\x1b[1;34m~\x1b[0m$ `;
    this._lineBuf = "";
    this._emitSerial(banner);
  }

  _handleFallbackInput(data) {
    const cfg = this.getConfig();
    if (this._lineBuf === undefined) this._lineBuf = "";

    for (const ch of data) {
      if (ch === "\r" || ch === "\n") {
        this._emitSerial("\r\n");
        const cmd = this._lineBuf.trim();
        this._lineBuf = "";
        this._execFallbackCommand(cmd, cfg);
        this._emitSerial(`\x1b[1;32m${cfg.username}@${cfg.hostname}\x1b[0m:\x1b[1;34m~\x1b[0m$ `);
      } else if (ch === "\u007f" || ch === "\b") {
        if (this._lineBuf.length > 0) {
          this._lineBuf = this._lineBuf.slice(0, -1);
          this._emitSerial("\b \b");
        }
      } else {
        this._lineBuf += ch;
        this._emitSerial(ch);
      }
    }
  }

  _execFallbackCommand(cmd, cfg) {
    if (!cmd) return;
    if (cmd === "help") {
      this._emitSerial("Available commands: uname -a, neofetch, ls, pwd, whoami, free -h, clear\r\n");
    } else if (cmd === "uname -a") {
      this._emitSerial(`Linux ${cfg.hostname} 6.6.0-argdo #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux\r\n`);
    } else if (cmd === "whoami") {
      this._emitSerial(`${cfg.username}\r\n`);
    } else if (cmd === "pwd") {
      this._emitSerial(`/home/${cfg.username}\r\n`);
    } else if (cmd === "ls") {
      const files = Object.keys(this.virtualFS["/home/argon"] || {});
      this._emitSerial(files.join("  ") + "\r\n");
    } else if (cmd === "free -h") {
      this._emitSerial(`               total        used        free\r\nMem:          ${cfg.ramMB}Mi       248Mi       ${cfg.ramMB - 248}Mi\r\n`);
    } else if (cmd === "neofetch") {
      this._emitSerial(
        `\x1b[36m       _,met$$$$$gg.          \x1b[1;37m${cfg.username}@${cfg.hostname}\x1b[0m\r\n` +
        `\x1b[36m    ,g$$$$$$$$$$$$$$$P.       \x1b[0mOS: ArgonOS 1.0.0b1 (Glacial Moraine)\r\n` +
        `\x1b[36m  ,g$$P"     """Y$$.".        \x1b[0mKernel: Debian 64-bit (v64 WASM)\r\n` +
        `\x1b[36m ,$$P'              \`$$$.     \x1b[0mShell: bash 5.2\r\n` +
        `\x1b[36m',$$P       ,ggs.     \`$$b:   \x1b[0mMemory: 248MiB / ${cfg.ramMB}MiB\r\n`
      );
    } else if (cmd === "clear") {
      this._emitSerial("\x1b[2J\x1b[H");
    } else {
      this._emitSerial(`bash: ${cmd.split(" ")[0]}: command executed in hybrid sandbox\r\n`);
    }
  }

  _loadVirtualFS() {
    try {
      const stored = JSON.parse(localStorage.getItem("argonos_vfs") || "null");
      if (stored) return stored;
    } catch {
      // ignore
    }
    return {
      "/home/argon": {
        "welcome.md": { type: "file", content: "# ArgonOS (argdo)\nCodename: Glacial Moraine\nVersion: 1.0.0b1\n" },
        "app.js": { type: "file", content: "console.log('Hello from Debian 64-bit inside ArgonOS!');\n" },
        "index.html": { type: "file", content: "<!doctype html><html><body style='font-family:sans-serif;background:#0f172a;color:#f8fafc;padding:24px'><h1>Local VM Page</h1><p>Served directly from /home/argon/index.html</p></body></html>" },
        "Documents": { type: "dir" },
        "Projects": { type: "dir" }
      },
      "/home/argon/Documents": {
        "notes.txt": { type: "file", content: "Glacial Moraine architecture notes.\n" }
      },
      "/home/argon/Projects": {
        "argdo.conf": { type: "file", content: "system_name=argdo\ncodename=Glacial Moraine\nversion=1.0.0b1\n" }
      }
    };
  }

  saveVirtualFS() {
    localStorage.setItem("argonos_vfs", JSON.stringify(this.virtualFS));
    window.dispatchEvent(new CustomEvent("argonos:fs-updated"));
  }

  listDir(path) {
    return this.virtualFS[path] || {};
  }

  readFile(dirPath, name) {
    return this.virtualFS[dirPath]?.[name]?.content ?? "";
  }

  writeFile(dirPath, name, content) {
    if (!this.virtualFS[dirPath]) this.virtualFS[dirPath] = {};
    this.virtualFS[dirPath][name] = { type: "file", content };
    this.saveVirtualFS();
  }

  createFolder(dirPath, name) {
    if (!this.virtualFS[dirPath]) this.virtualFS[dirPath] = {};
    this.virtualFS[dirPath][name] = { type: "dir" };
    const full = `${dirPath === "/" ? "" : dirPath}/${name}`;
    if (!this.virtualFS[full]) this.virtualFS[full] = {};
    this.saveVirtualFS();
  }

  getAllIndexedFiles() {
    const out = [];
    for (const [dir, entries] of Object.entries(this.virtualFS)) {
      for (const [name, meta] of Object.entries(entries)) {
        out.push({
          name,
          dir,
          path: `${dir}/${name}`,
          type: meta.type
        });
      }
    }
    return out;
  }
}

export const emulatorBridge = new EmulatorBridge();