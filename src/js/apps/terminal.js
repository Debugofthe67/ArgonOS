import { emulatorBridge } from "../emulator-bridge.js";

export function renderTerminalApp(container, winRecord) {
  const cfg = emulatorBridge.getConfig();
  container.innerHTML = `
    <div class="terminal-wrap">
      <div class="terminal-toolbar">
        <span>ttyS0 • ${cfg.username}@${cfg.hostname}</span>
        <span id="term-vm-badge">v64 serial0</span>
      </div>
      <div class="xterm-host"></div>
    </div>
  `;

  const host = container.querySelector(".xterm-host");
  const TerminalCtor = window.Terminal;
  const FitAddonCtor = window.FitAddon?.FitAddon;

  if (!TerminalCtor) {
    host.innerHTML = `<pre style="color:#4ade80;padding:10px;font-family:monospace;">xterm.js loading...</pre>`;
    return;
  }

  const term = new TerminalCtor({
    cursorBlink: true,
    fontFamily: '"JetBrains Mono", Menlo, Consolas, monospace',
    fontSize: 13,
    theme: {
      background: "#090d14",
      foreground: "#e2e8f0",
      cursor: "#38bdf8",
      selectionBackground: "rgba(56, 189, 248, 0.3)"
    }
  });

  const fitAddon = FitAddonCtor ? new FitAddonCtor() : null;
  if (fitAddon) term.loadAddon(fitAddon);
  term.open(host);
  if (fitAddon) {
    setTimeout(() => fitAddon.fit(), 40);
  }

  const unsubSerial = emulatorBridge.onSerial((chunk) => {
    term.write(chunk);
  });

  term.onData((data) => {
    emulatorBridge.sendSerial(data);
  });

  const ro = new ResizeObserver(() => {
    if (fitAddon) {
      try {
        fitAddon.fit();
      } catch {
        // ignore resize race
      }
    }
  });
  ro.observe(host);

  winRecord.onClose = () => {
    unsubSerial();
    ro.disconnect();
    term.dispose();
  };
}