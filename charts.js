/* =========================================================================
   CALI—30 PROGRESS VISUALIZATIONS (SVG Area/Line Chart, Leaderboard, Matrix)
   ========================================================================= */
import { CURRICULUM, VIBE_RANK, dayKey } from "./data.js";
import {
  store,
  escapeHtml,
  getActiveMember,
  getDayProgress,
  getMemberStats,
  getEntry,
} from "./state.js";
import {
  reducedMotion,
  animateNumber,
  positionIndicator,
  showTooltip,
  hideTooltip,
} from "./motion.js";


let chartMetrics = null;
const crosshairSpring = {
  active: false,
  x: 0,
  targetX: 0,
  vx: 0,
  raf: null,
  lastTime: 0,
};
export function getChartMetrics() {
  return chartMetrics;
}

    function renderProgress() {
      const active = getActiveMember();
      const allStats = store.roomData.members.map(m => ({ member: m, stats: getMemberStats(m) }));
      const activeStat = allStats.find(s => s.member.id === active.id)?.stats || { pct: 0, currentStreak: 0 };
      const avgPct = allStats.length ? Math.round(allStats.reduce((a, b) => a + b.stats.pct, 0) / allStats.length) : 0;

      let sweeps = 0;
      for (let d = 1; d <= 30; d++) {
        if (store.roomData.members.length > 0 && store.roomData.members.every(m => getDayProgress(m.id, d).complete)) sweeps++;
      }

      animateNumber(document.getElementById("kpi-p-you"), activeStat.pct, v => `${v}%`);
      animateNumber(document.getElementById("kpi-p-avg"), avgPct, v => `${v}%`);
      animateNumber(document.getElementById("kpi-p-streak"), activeStat.currentStreak, v => `${v}d`);
      document.getElementById("kpi-p-streak-who").textContent = `${active.name}'s streak`;
      animateNumber(document.getElementById("kpi-p-sweeps"), sweeps, v => `${v}`);

      renderChart();
      renderLeaderboard(allStats);
      renderMatrix();
    }

    function buildSmoothPath(points) {
      if (points.length === 0) return "";
      if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
      let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
      for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[Math.max(0, i - 1)];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[Math.min(points.length - 1, i + 2)];
        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;
        d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
      }
      return d;
    }

    function renderChart() {
      const legend = document.getElementById("chart-legend");
      legend.innerHTML = store.roomData.members.map(m => `
        <button type="button" class="legend-chip pressable ${store.ui.hiddenMembers.has(m.id) ? "is-muted" : ""}" data-member-id="${escapeHtml(m.id)}">
          <span class="color-dot" style="background: ${m.color};"></span>
          <span>${escapeHtml(m.name)}</span>
        </button>
      `).join("");

      const stage = document.getElementById("chart-stage");
      const svg = document.getElementById("progress-svg");
      const W = Math.max(320, stage.clientWidth || 880);
      const H = stage.clientHeight || 255;
      const pad = { top: 14, right: 14, bottom: 28, left: 36 };
      const plotW = W - pad.left - pad.right;
      const plotH = H - pad.top - pad.bottom;

      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

      const mode = store.prefs.chartMode;
      const series = store.roomData.members.map(m => {
        const totalAll = getMemberStats(m).totalTasks || 1;
        let running = 0;
        const values = [];
        for (let d = 1; d <= 30; d++) {
          const p = getDayProgress(m.id, d);
          running += p.done;
          values.push(mode === "cumulative" ? (running / totalAll) * 100 : p.done);
        }
        return { member: m, values };
      });

      const maxY = mode === "cumulative" ? 100 : Math.max(5, ...series.flatMap(s => s.values)) + 1;
      const xFor = (i) => pad.left + (i / 29) * plotW;
      const yFor = (v) => pad.top + plotH - (v / maxY) * plotH;

      chartMetrics = { W, H, pad, plotW, plotH, series, xFor, yFor, mode };

      const ticks = mode === "cumulative" ? [0, 25, 50, 75, 100] : [0, Math.round(maxY / 2), maxY];
      const gridSvg = ticks.map(tv => {
        const y = yFor(tv).toFixed(2);
        return `
          <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="rgba(255,255,255,0.08)" stroke-dasharray="3 5"/>
          <text x="${pad.left - 8}" y="${Number(y) + 3.5}" text-anchor="end" fill="#8c82a5" font-size="10.5" font-family="JetBrains Mono, monospace">${mode === "cumulative" ? tv + "%" : tv}</text>
        `;
      }).join("");

      const xLabels = [1, 5, 10, 15, 20, 25, 30].map(day => {
        const x = xFor(day - 1).toFixed(2);
        return `<text x="${x}" y="${H - 7}" text-anchor="middle" fill="#8c82a5" font-size="10.5" font-family="JetBrains Mono, monospace">D${String(day).padStart(2, "0")}</text>`;
      }).join("");

      const defs = series.map(({ member }) => `
        <linearGradient id="grad-${escapeHtml(member.id)}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${member.color}" stop-opacity="0.28"/>
          <stop offset="65%" stop-color="${member.color}" stop-opacity="0.06"/>
          <stop offset="100%" stop-color="${member.color}" stop-opacity="0"/>
        </linearGradient>
      `).join("");

      const linesSvg = series.map(({ member, values }) => {
        const pts = values.map((v, i) => ({ x: xFor(i), y: Math.min(pad.top + plotH, Math.max(pad.top, yFor(v))) }));
        const linePath = buildSmoothPath(pts);
        const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(2)} ${(pad.top + plotH).toFixed(2)} L ${pts[0].x.toFixed(2)} ${(pad.top + plotH).toFixed(2)} Z`;
        const hidden = store.ui.hiddenMembers.has(member.id);
        return `
          <g class="chart-series-group" data-series="${escapeHtml(member.id)}" style="opacity: ${hidden ? 0 : 1}; pointer-events: none;">
            ${mode === "cumulative" ? `<path d="${areaPath}" fill="url(#grad-${escapeHtml(member.id)})"/>` : ""}
            <path d="${linePath}" fill="none" stroke="${member.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 5px ${member.color}44);"/>
          </g>
        `;
      }).join("");

      svg.innerHTML = `
        <defs>${defs}</defs>
        ${gridSvg}
        ${xLabels}
        ${linesSvg}
        <g id="chart-crosshair" style="opacity: 0; pointer-events: none;">
          <line id="crosshair-line" x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="rgba(196,181,253,0.45)" stroke-width="1"/>
          <g id="crosshair-dots"></g>
        </g>
      `;
    }

    function stepCrosshair(now) {
      const dt = Math.min(0.032, (now - crosshairSpring.lastTime) / 1000 || 0.016);
      crosshairSpring.lastTime = now;
      const force = -420 * (crosshairSpring.x - crosshairSpring.targetX);
      const damper = -34 * crosshairSpring.vx;
      crosshairSpring.vx += (force + damper) * dt;
      crosshairSpring.x += crosshairSpring.vx * dt;

      const line = document.getElementById("crosshair-line");
      if (line) {
        line.setAttribute("x1", crosshairSpring.x.toFixed(2));
        line.setAttribute("x2", crosshairSpring.x.toFixed(2));
      }

      if (Math.abs(crosshairSpring.x - crosshairSpring.targetX) > 0.2 || Math.abs(crosshairSpring.vx) > 0.5) {
        crosshairSpring.raf = requestAnimationFrame(stepCrosshair);
      } else {
        crosshairSpring.x = crosshairSpring.targetX;
        if (line) {
          line.setAttribute("x1", crosshairSpring.x.toFixed(2));
          line.setAttribute("x2", crosshairSpring.x.toFixed(2));
        }
        crosshairSpring.raf = null;
      }
    }

    // #10: Leaderboard with True FLIP Row Sorting (all 6 columns)
    function renderLeaderboard(allStats) {
      const tbody = document.getElementById("leaderboard-body");
      const prevRects = new Map();
      tbody.querySelectorAll("tr[data-member-id]").forEach(row => {
        prevRects.set(row.dataset.memberId, row.getBoundingClientRect());
      });

      // Compute deterministic standing rank based on pct -> doneTasks -> currentStreak
      const byStanding = [...allStats].sort((a, b) =>
        (b.stats.pct - a.stats.pct) ||
        (b.stats.doneTasks - a.stats.doneTasks) ||
        (b.stats.currentStreak - a.stats.currentStreak) ||
        a.member.name.localeCompare(b.member.name)
      );
      const rankMap = new Map(byStanding.map((item, idx) => [item.member.id, idx + 1]));

      const key = store.prefs.sortKey;
      const dir = store.prefs.sortDir === "asc" ? 1 : -1;
      const sorted = [...allStats].sort((a, b) => {
        if (key === "rank") return (rankMap.get(a.member.id) - rankMap.get(b.member.id)) * dir;
        if (key === "name") return a.member.name.localeCompare(b.member.name) * dir;
        if (key === "streak") return (a.stats.currentStreak - b.stats.currentStreak) * dir || (b.stats.pct - a.stats.pct);
        if (key === "tasks") return (a.stats.doneTasks - b.stats.doneTasks) * dir || (b.stats.pct - a.stats.pct);
        if (key === "vibe") return ((VIBE_RANK[a.stats.latestVibe] || 0) - (VIBE_RANK[b.stats.latestVibe] || 0)) * dir || (b.stats.pct - a.stats.pct);
        return (a.stats.pct - b.stats.pct) * dir || (b.stats.doneTasks - a.stats.doneTasks);
      });

      document.querySelectorAll(".sort-btn").forEach(btn => {
        const active = btn.dataset.sort === key;
        btn.classList.toggle("is-active", active);
        btn.classList.toggle("is-asc", active && store.prefs.sortDir === "asc");
      });

      tbody.innerHTML = sorted.map(({ member, stats }) => {
        const rank = rankMap.get(member.id);
        const rankCls = rank === 1 ? "is-gold" : rank === 2 ? "is-silver" : rank === 3 ? "is-bronze" : "";
        return `
        <tr class="lb-row ${rank === 1 ? "is-leader" : ""}" data-member-id="${escapeHtml(member.id)}">
          <td class="mono tabular"><span class="rank-pill ${rankCls}">#${rank}</span></td>
          <td>
            <button type="button" class="lb-member-btn" data-pick-member="${escapeHtml(member.id)}">
              <span class="color-dot" style="background: ${member.color};"></span>
              <span>${escapeHtml(member.name)}</span>
              ${member.id === store.prefs.activeMemberId ? `<span class="you-tag mono">active</span>` : ""}
            </button>
          </td>
          <td class="mono tabular">
            <div class="lb-bar-wrap">
              <div class="lb-mini-bar"><span style="width: ${stats.pct}%; background: ${member.color};"></span></div>
              <span>${stats.pct}%</span>
            </div>
          </td>
          <td class="mono tabular"><span class="streak-pill ${stats.currentStreak > 0 ? "is-lit" : ""}">${stats.currentStreak}d</span></td>
          <td class="mono tabular">${stats.doneTasks}/${stats.totalTasks}</td>
          <td><span class="vibe-chip mono ${stats.latestVibe ? "" : "is-empty"}">${escapeHtml(stats.latestVibe || "—")}</span></td>
        </tr>
      `;
      }).join("");

      if (!reducedMotion() && prevRects.size > 0) {
        tbody.querySelectorAll("tr[data-member-id]").forEach(row => {
          const oldRect = prevRects.get(row.dataset.memberId);
          if (!oldRect) return;
          const dy = oldRect.top - row.getBoundingClientRect().top;
          if (Math.abs(dy) > 0.5) {
            row.style.transition = "none";
            row.style.transform = `translate3d(0, ${dy}px, 0)`;
            requestAnimationFrame(() => {
              row.style.transition = "transform 0.44s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease";
              row.style.transform = "translate3d(0, 0, 0)";
            });
          }
        });
      }
    }

    function renderMatrix() {
      const grid = document.getElementById("matrix-grid");
      const parts = [];

      parts.push(`<div class="mx-sticky" style="height: 20px; font-size: 10px; color: var(--text-tertiary);">MEMBER</div>`);
      parts.push(`<div class="mx-week-label mono" style="grid-column: span 7;">W1</div>`);
      parts.push(`<div class="mx-week-label mono" style="grid-column: span 7;">W2</div>`);
      parts.push(`<div class="mx-week-label mono" style="grid-column: span 8;">W3</div>`);
      parts.push(`<div class="mx-week-label mono" style="grid-column: span 8;">W4</div>`);

      parts.push(`<div class="mx-sticky" style="height: 20px;"></div>`);
      for (let d = 1; d <= 30; d++) {
        parts.push(`<div class="mx-day-num mono tabular ${d === store.prefs.activeDay ? "is-selected" : ""}" data-col="${d}">${d}</div>`);
      }

      store.roomData.members.forEach(m => {
        parts.push(`
          <div class="mx-sticky" data-row="${escapeHtml(m.id)}">
            <span class="color-dot" style="background: ${m.color};"></span>
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(m.name)}</span>
          </div>
        `);
        for (let d = 1; d <= 30; d++) {
          const p = getDayProgress(m.id, d);
          let style = "";
          let cls = "mx-cell";
          if (p.complete) {
            cls += " is-full";
          } else if (p.ratio > 0) {
            style = `background: rgba(124, 58, 237, ${(0.18 + p.ratio * 0.48).toFixed(2)}); border-color: rgba(147, 102, 255, 0.32);`;
          }
          if (d === store.prefs.activeDay) cls += " is-selected";
          parts.push(`<button type="button" class="${cls}" style="${style}" data-row="${escapeHtml(m.id)}" data-col="${d}" aria-label="${escapeHtml(m.name)} Day ${d}: ${p.done} of ${p.total}"></button>`);
        }
      });

      parts.push(`<div class="mx-sticky mono" style="font-size: 10px; color: var(--text-tertiary); letter-spacing: 0.06em;">SYNC</div>`);
      const count = store.roomData.members.length || 1;
      for (let d = 1; d <= 30; d++) {
        const doneCount = store.roomData.members.filter(m => getDayProgress(m.id, d).complete).length;
        const pct = Math.round((doneCount / count) * 100);
        const sweep = doneCount === count && count > 0;
        parts.push(`
          <div class="mx-sync-slot" data-col="${d}" title="Day ${d}: ${doneCount}/${count} finished">
            <span class="mx-sync-bar ${sweep ? "is-sweep" : ""}" style="height: ${Math.max(doneCount ? 22 : 10, pct)}%; ${doneCount === 0 ? "opacity: 0.16;" : ""}"></span>
          </div>
        `);
      }

      grid.innerHTML = parts.join("");
    }


export {
  renderProgress,
  buildSmoothPath,
  renderChart,
  stepCrosshair,
  crosshairSpring,
  renderLeaderboard,
  renderMatrix,
};
