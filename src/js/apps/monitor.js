import { emulatorBridge } from "../emulator-bridge.js";

export function renderMonitorApp(container, winRecord) {
  const cfg = emulatorBridge.getConfig();
  const cpuHistory = Array.from({ length: 28 }, () => 14 + Math.random() * 18);
  const netHistory = Array.from({ length: 28 }, () => 8 + Math.random() * 25);

  container.innerHTML = `
    <div class="monitor-body">
      <div class="monitor-cards">
        <div class="stat-box">
          <div style="display:flex;justify-content:space-between;font-size:12px;">
            <span>CPU (v64 x86_64)</span>
            <strong id="mon-cpu-val" style="color:var(--accent);">18%</strong>
          </div>
          <canvas id="mon-cpu-canvas" width="180" height="54"></canvas>
        </div>

        <div class="stat-box">
          <div style="display:flex;justify-content:space-between;font-size:12px;">
            <span>Memory (${cfg.ramMB} MB)</span>
            <strong id="mon-ram-val" style="color:#4ade80;">248 MB</strong>
          </div>
          <div style="margin-top:18px;height:10px;border-radius:999px;background:rgba(255,255,255,0.1);overflow:hidden;">
            <div style="width:${Math.min(92, Math.round((248 / cfg.ramMB) * 100))}%;height:100%;background:linear-gradient(90deg,#38bdf8,#4ade80);"></div>
          </div>
          <div style="font-size:10.5px;color:var(--text-secondary);margin-top:6px;">
            SAB Parallel: ${cfg.useSharedArrayBuffer ? "Active" : "Standard"}
          </div>
        </div>

        <div class="stat-box">
          <div style="display:flex;justify-content:space-between;font-size:12px;">
            <span>9p / Network I/O</span>
            <strong id="mon-net-val" style="color:#a78bfa;">1.4 MB/s</strong>
          </div>
          <canvas id="mon-net-canvas" width="180" height="54"></canvas>
        </div>
      </div>

      <table class="proc-table">
        <thead>
          <tr><th>PID</th><th>Process</th><th>User</th><th>CPU</th><th>Memory</th></tr>
        </thead>
        <tbody>
          <tr><td>1</td><td>systemd</td><td>root</td><td>0.4%</td><td>14.2 MB</td></tr>
          <tr><td>142</td><td>v86-9p-virtio</td><td>root</td><td>3.8%</td><td>42.0 MB</td></tr>
          <tr><td>219</td><td>argdo-compositor</td><td>${cfg.username}</td><td>6.2%</td><td>86.5 MB</td></tr>
          <tr><td>304</td><td>bash (ttyS0)</td><td>${cfg.username}</td><td>0.2%</td><td>8.1 MB</td></tr>
        </tbody>
      </table>
    </div>
  `;

  function drawSpark(canvas, data, stroke) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    data.forEach((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - (v / 100) * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  const timer = setInterval(() => {
    const nextCpu = Math.max(4, Math.min(88, Math.round(cpuHistory[cpuHistory.length - 1] + (Math.random() * 14 - 7))));
    const nextNet = Math.max(2, Math.min(90, Math.round(netHistory[netHistory.length - 1] + (Math.random() * 18 - 9))));
    cpuHistory.push(nextCpu);
    cpuHistory.shift();
    netHistory.push(nextNet);
    netHistory.shift();

    const cpuVal = container.querySelector("#mon-cpu-val");
    const netVal = container.querySelector("#mon-net-val");
    if (cpuVal) cpuVal.textContent = `${nextCpu}%`;
    if (netVal) netVal.textContent = `${(nextNet / 20).toFixed(1)} MB/s`;

    drawSpark(container.querySelector("#mon-cpu-canvas"), cpuHistory, "#38bdf8");
    drawSpark(container.querySelector("#mon-net-canvas"), netHistory, "#a78bfa");
  }, 1100);

  drawSpark(container.querySelector("#mon-cpu-canvas"), cpuHistory, "#38bdf8");
  drawSpark(container.querySelector("#mon-net-canvas"), netHistory, "#a78bfa");

  winRecord.onClose = () => clearInterval(timer);
}