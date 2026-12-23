/* =========================================================================
   CALI—30 VIEW RENDERERS (Header, Today, Schedule, Library, Skilltree, Drawer)
   ========================================================================= */
import {
  CURRICULUM,
  DRILL_CATEGORIES,
  DRILL_CATEGORY_MAP,
  DRILL_LIBRARY,
  PLAN_EXERCISE_NAMES,
  BENCHMARK_EXERCISE_ALIASES,
  MASTERY_TIERS,
  getMasteryTier,
  SKILLTREE_TRUNK,
  SKILLTREE_BOUGH_LABELS,
  SKILLTREE_NODES,
  DRILL_MAP,
  SKILLTREE_NODE_MAP,
  SKILLTREE_CHILDREN_MAP,
  dayKey,
  inferExerciseCategory,
} from "./data.js";
import {
  store,
  escapeHtml,
  formatClock,
  ensureActiveMember,
  getActiveMember,
  getDayTasks,
  ensureMutableOverride,
  getEntry,
  getDayProgress,
  getMemberStats,
  getNextIncompleteDay,
  readRecentRooms,
  readCachedRoom,
  serializeSafe,
} from "./state.js";
import {
  animateNumber,
  positionIndicator,
  syncAllIndicators,
  triggerSubSlide,
  showToast,
} from "./motion.js";
import { commitMutation, updateSyncUI } from "./supabase-sync.js";
import { renderProgress } from "./charts.js";


    const checkboxSvg = () => `<svg viewBox="0 0 12 12"><path d="M2.2 6.4L4.8 9L9.8 3.2"/></svg>`;
    const gripSvg = () => `<svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" aria-hidden="true">
      <circle cx="2.5" cy="2.5" r="1.2"/><circle cx="7.5" cy="2.5" r="1.2"/>
      <circle cx="2.5" cy="7" r="1.2"/><circle cx="7.5" cy="7" r="1.2"/>
      <circle cx="2.5" cy="11.5" r="1.2"/><circle cx="7.5" cy="11.5" r="1.2"/>
    </svg>`;

    /* =========================================================================
       6. RENDERERS (Derived deterministically from store.roomData)
       ========================================================================= */

    function renderHeader() {
      const m = getActiveMember();
      document.getElementById("header-member-dot").style.background = m.color;
      document.getElementById("header-member-name").textContent = m.name;
      const roomBadge = document.getElementById("header-room-badge");
      if (roomBadge) roomBadge.textContent = store.prefs.roomCode;
      document.getElementById("drawer-room-label").textContent = store.prefs.roomCode;
      const roomInput = document.getElementById("room-code-input");
      if (document.activeElement !== roomInput) roomInput.value = store.prefs.roomCode;
      document.getElementById("drawer-last-saved").textContent = formatClock(store.sync.lastSavedAt);
      document.getElementById("drawer-revision").textContent = `r${store.roomData.revision || 1}`;
    }

    function renderToday() {
      const m = getActiveMember();
      const dayNum = store.prefs.activeDay;
      const dayObj = CURRICULUM[dayNum - 1];
      const tasks = getDayTasks(dayNum);
      const entry = getEntry(m.id, dayNum);
      const doneSet = new Set(entry.completedIds);
      const prog = getDayProgress(m.id, dayNum);
      const stats = getMemberStats(m);
      const squadDone = store.roomData.members.filter(mem => getDayProgress(mem.id, dayNum).complete).length;

      document.getElementById("today-day-code").textContent = `DAY ${String(dayNum).padStart(2, "0")} / 30`;
      document.getElementById("today-phase-badge").textContent = dayObj.phase;
      document.getElementById("today-title").textContent = dayObj.title;
      document.getElementById("today-subtitle").textContent = dayObj.subtitle;

      document.getElementById("prev-day-btn").disabled = dayNum <= 1;
      document.getElementById("next-day-btn").disabled = dayNum >= 30;
      const nextInc = getNextIncompleteDay(m.id);
      document.getElementById("jump-today-btn").classList.toggle("is-hidden", dayNum === nextInc);

      animateNumber(document.getElementById("kpi-t-pct"), Math.round(prog.ratio * 100), v => `${v}%`);
      animateNumber(document.getElementById("kpi-t-tasks"), prog.done, v => `${v}/${prog.total}`);
      animateNumber(document.getElementById("kpi-t-streak"), stats.currentStreak, v => `${v}d`);
      animateNumber(document.getElementById("kpi-t-squad"), squadDone, v => `${v}/${store.roomData.members.length}`);

      document.getElementById("today-progress-fill").style.width = `${Math.round(prog.ratio * 100)}%`;

      // Flagship SVG Progress Ring (r = 46 -> C = 289.03)
      const ringPctVal = Math.round(prog.ratio * 100);
      const ringArc = document.getElementById("today-ring-progress");
      const ringCard = document.getElementById("today-ring-card");
      const ringPctEl = document.getElementById("today-ring-pct");
      const ringSubEl = document.getElementById("today-ring-sub");
      if (ringArc) {
        const C = 2 * Math.PI * 46;
        ringArc.style.strokeDasharray = `${C.toFixed(2)}`;
        ringArc.style.strokeDashoffset = `${(C * (1 - prog.ratio)).toFixed(2)}`;
        ringArc.classList.toggle("is-complete", prog.complete);
      }
      if (ringCard) {
        ringCard.setAttribute("aria-valuenow", String(ringPctVal));
        ringCard.classList.toggle("is-complete", prog.complete);
      }
      if (ringPctEl) animateNumber(ringPctEl, ringPctVal, v => `${v}%`);
      if (ringSubEl) ringSubEl.textContent = prog.complete ? "COMPLETE" : `${prog.done}/${prog.total} DONE`;

      // Checklist (loading shimmer while hydrating without cache)
      const list = document.getElementById("today-task-list");
      if (!store.sync.isHydrated && store.sync.syncState === "saving" && !readCachedRoom(store.prefs.roomCode)) {
        list.innerHTML = `<div class="skeleton-list" role="status" aria-label="Loading day exercises"><div class="skeleton-row"></div><div class="skeleton-row"></div><div class="skeleton-row"></div><div class="skeleton-row"></div></div>`;
      } else if (tasks.length === 0) {
        list.innerHTML = `
          <div class="empty-state">
            <div>No exercises scheduled for Day ${String(dayNum).padStart(2, "0")}.</div>
            <div class="empty-actions">
              <button type="button" class="empty-action-btn pressable" data-empty-action="browse-library">Browse Drill Library</button>
              <button type="button" class="empty-action-btn is-ghost pressable" data-empty-action="restore-day">Restore defaults</button>
            </div>
          </div>
        `;
      } else {
        list.innerHTML = tasks.map(task => {
          const checked = doneSet.has(task.id);
          const restoring = store.ui.restoreHighlightId === task.id ? "is-restoring" : "";
          return `
            <div class="task-item ${checked ? "is-done" : ""} ${restoring}" data-task-id="${escapeHtml(task.id)}">
              <button type="button" class="drag-handle" aria-label="Drag to reorder">${gripSvg()}</button>
              <button type="button" class="cb-btn ${checked ? "is-checked" : ""}" data-action="toggle" aria-pressed="${checked}" aria-label="Mark ${escapeHtml(task.name)} complete">
                ${checkboxSvg()}
              </button>
              <div class="task-body" data-action="toggle">
                <div class="task-name-row">
                  <span class="task-name">${escapeHtml(task.name)}</span>
                  <span class="task-cat-tag mono">${escapeHtml(inferExerciseCategory(task.name))}</span>
                  ${task.custom ? `<span class="custom-tag mono">Custom</span>` : ""}
                </div>
                ${task.reps ? `<span class="task-rx mono tabular">${escapeHtml(task.reps)}</span>` : ""}
              </div>
              <button type="button" class="icon-del-btn" data-action="delete" aria-label="Remove ${escapeHtml(task.name)}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            </div>
          `;
        }).join("");
      }
      store.ui.restoreHighlightId = null;

      // Daily Review
      document.getElementById("review-author-hint").textContent = `Logging as ${m.name}`;
      if (document.getElementById("add-task-wrap")?.classList.contains("is-open")) {
        renderExercisePicker();
      }
      const vibeSel = document.getElementById("vibe-selector");
      vibeSel.querySelectorAll(".seg-btn").forEach(btn => {
        btn.classList.toggle("is-active", entry.difficulty !== "" && btn.dataset.vibe === entry.difficulty);
      });
      positionIndicator(vibeSel);

      const noteInput = document.getElementById("daily-note-input");
      if (document.activeElement !== noteInput) {
        noteInput.value = entry.note;
      }

      // Friends' Check-Ins Feed
      const logs = store.roomData.members
        .map(mem => ({ mem, entry: getEntry(mem.id, dayNum) }))
        .filter(({ entry: e }) => e.note.trim() !== "" || e.difficulty !== "");

      document.getElementById("feed-count").textContent = `${logs.length} ${logs.length === 1 ? "log" : "logs"}`;
      const feed = document.getElementById("squad-feed");
      if (logs.length === 0) {
        feed.innerHTML = `<div class="empty-state" style="padding: 18px 12px;">No squad check-ins for Day ${String(dayNum).padStart(2, "0")} yet.</div>`;
      } else {
        feed.innerHTML = logs.map(({ mem, entry: e }) => `
          <div class="feed-item">
            <div class="feed-top">
              <span class="feed-author">
                <span class="color-dot" style="background: ${mem.color};"></span>
                ${escapeHtml(mem.name)}
              </span>
              ${e.difficulty ? `<span class="vibe-chip mono">${escapeHtml(e.difficulty)}</span>` : ""}
            </div>
            ${e.note ? `<p class="feed-note">${escapeHtml(e.note)}</p>` : `<p class="feed-note" style="color: var(--text-tertiary);">Checked in without a note.</p>`}
          </div>
        `).join("");
      }
    }

    function renderSchedule() {
      const m = getActiveMember();
      const grid = document.getElementById("schedule-grid");
      const filter = store.prefs.scheduleFilter;
      const days = filter === "all" ? CURRICULUM : CURRICULUM.filter(d => String(d.week) === String(filter));

      grid.innerHTML = days.map(dayObj => {
        const isOpen = store.ui.expandedDay === dayObj.day;
        const tasks = getDayTasks(dayObj.day);
        const entry = getEntry(m.id, dayObj.day);
        const doneSet = new Set(entry.completedIds);
        const prog = getDayProgress(m.id, dayObj.day);
        const pct = Math.round(prog.ratio * 100);
        const finishers = store.roomData.members.filter(mem => getDayProgress(mem.id, dayObj.day).complete);

        return `
          <article class="glass-card day-card ${isOpen ? "is-expanded" : ""}" data-day="${dayObj.day}">
            <button type="button" class="day-card-trigger" data-action="expand" aria-expanded="${isOpen}">
              <div class="day-card-top">
                <div>
                  <div class="day-code-row">
                    <span class="day-code mono tabular">D${String(dayObj.day).padStart(2, "0")}</span>
                    <span class="day-phase-micro">${escapeHtml(dayObj.phase.split("·")[1]?.trim() || "")}</span>
                  </div>
                  <div class="day-card-title">${escapeHtml(dayObj.title)}</div>
                </div>
                <svg class="card-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
              </div>
              <div class="day-card-foot">
                <div class="day-card-bar"><span style="width: ${pct}%;"></span></div>
                <div class="day-card-stats">
                  <span class="squad-dots" title="${finishers.length} member(s) completed">
                    ${finishers.map(f => `<span style="background: ${f.color};"></span>`).join("")}
                  </span>
                  <span class="day-frac mono tabular">${prog.done}/${prog.total}</span>
                </div>
              </div>
            </button>

            <div class="day-card-body">
              <div class="day-card-body-inner">
                <div class="day-card-content">
                  <div class="mini-task-list">
                    ${tasks.map(task => {
                      const checked = doneSet.has(task.id);
                      return `
                        <div class="mini-task-row ${checked ? "is-done" : ""}" data-action="quick-toggle" data-task-id="${escapeHtml(task.id)}">
                          <button type="button" class="cb-btn ${checked ? "is-checked" : ""}" aria-pressed="${checked}">
                            ${checkboxSvg()}
                          </button>
                          <span class="mt-name">${escapeHtml(task.name)}</span>
                          <span class="mt-rx mono tabular">${escapeHtml(task.reps)}</span>
                        </div>
                      `;
                    }).join("")}
                  </div>
                  <div class="day-card-actions">
                    <div class="day-card-meta-left">
                      <span class="squad-preview-text mono tabular">${finishers.length}/${store.roomData.members.length} squad done</span>
                      ${entry.difficulty ? `<span class="vibe-chip mono">${escapeHtml(entry.difficulty)}</span>` : ""}
                    </div>
                    <button type="button" class="btn-primary magnetic pressable" data-action="open-today" style="padding: 6px 13px; font-size: 11.5px;">
                      Open in Today &rarr;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </article>
        `;
      }).join("");
    }

    function addExerciseToActiveDay(name, reps = "3 × 10") {
      const cleanName = String(name || "").trim();
      if (!cleanName) return null;
      const cleanReps = String(reps || "").trim() || "3 × 10";
      const d = store.prefs.activeDay;
      const prevOverride = serializeSafe(ensureMutableOverride(d));
      const currentOrder = getDayTasks(d).map(x => x.id);
      const id = `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 4)}`;
      const ov = ensureMutableOverride(d);
      ov.added.push({ id, name: cleanName, reps: cleanReps });
      ov.order = [...currentOrder, id];
      store.ui.restoreHighlightId = id;

      if (store.prefs.activeTab === "today") renderToday();
      else if (document.getElementById("add-task-wrap")?.classList.contains("is-open")) renderExercisePicker();
      if (store.prefs.activeTab === "library") renderLibrary();
      renderDrawer();
      commitMutation();

      showToast(`Added ${cleanName} to Day ${String(d).padStart(2, "0")}`, () => {
        store.roomData.dayOverrides[dayKey(d)] = prevOverride;
        if (store.prefs.activeTab === "today") renderToday();
        else if (document.getElementById("add-task-wrap")?.classList.contains("is-open")) renderExercisePicker();
        if (store.prefs.activeTab === "library") renderLibrary();
        renderDrawer();
        commitMutation();
      });

      return id;
    }

    function renderExercisePicker() {
      const catBar = document.getElementById("picker-categories");
      const listEl = document.getElementById("picker-drill-list");
      const countEl = document.getElementById("picker-count");
      if (!catBar || !listEl) return;

      const prevScroll = listEl.scrollTop;

      catBar.querySelectorAll(".picker-cat-chip").forEach(chip => {
        chip.classList.toggle("is-active", chip.dataset.cat === store.prefs.pickerCategory);
      });

      const q = store.prefs.pickerQuery.trim().toLowerCase();
      const filtered = DRILL_LIBRARY.filter(item => {
        if (store.prefs.pickerCategory !== "all" && item.category !== store.prefs.pickerCategory) return false;
        if (!q) return true;
        const catLabel = (DRILL_CATEGORY_MAP[item.category] || "").toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.muscles.toLowerCase().includes(q) ||
          item.desc.toLowerCase().includes(q) ||
          catLabel.includes(q)
        );
      });

      if (countEl) {
        countEl.textContent = filtered.length === DRILL_LIBRARY.length
          ? `${DRILL_LIBRARY.length} drills`
          : `${filtered.length} of ${DRILL_LIBRARY.length} drills`;
      }

      const existingNames = new Set(getDayTasks(store.prefs.activeDay).map(t => t.name.trim().toLowerCase()));

      if (!filtered.length) {
        const rawQuery = store.prefs.pickerQuery.trim();
        listEl.innerHTML = `
          <div class="picker-empty">
            <span>No drills match "${escapeHtml(rawQuery)}".</span>
            ${rawQuery ? `<button type="button" class="picker-add-pill pressable" data-picker-action="use-custom">Use "${escapeHtml(rawQuery)}" as custom</button>` : ""}
          </div>
        `;
        return;
      }

      listEl.innerHTML = filtered.map(item => {
        const onDay = existingNames.has(item.name.trim().toLowerCase());
        return `
          <div class="picker-drill-item" data-drill-id="${escapeHtml(item.id)}">
            <button type="button" class="picker-drill-main" data-picker-action="add" data-drill-id="${escapeHtml(item.id)}" aria-label="Add ${escapeHtml(item.name)} to Day ${store.prefs.activeDay}">
              <div class="picker-drill-head">
                <span class="picker-drill-name">${escapeHtml(item.name)}</span>
                ${onDay ? `<span class="picker-on-day-badge mono">On day</span>` : ""}
              </div>
              <div class="picker-drill-meta">
                <span class="picker-drill-rx mono">${escapeHtml(item.defaultRx)}</span>
                <span class="picker-drill-muscles">${escapeHtml(item.muscles)}</span>
              </div>
            </button>
            <div class="picker-drill-actions">
              <button type="button" class="picker-edit-btn pressable" data-picker-action="customize" data-drill-id="${escapeHtml(item.id)}" title="Customize sets &amp; reps" aria-label="Customize ${escapeHtml(item.name)}">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
              </button>
              <button type="button" class="picker-add-pill pressable" data-picker-action="add" data-drill-id="${escapeHtml(item.id)}">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
                <span>Add</span>
              </button>
            </div>
          </div>
        `;
      }).join("");

      listEl.scrollTop = prevScroll;
    }

    function setAddTaskMode(mode, { animate = true, focusTarget = null } = {}) {
      if (mode !== "library" && mode !== "custom") return;
      const prevMode = store.prefs.addTaskMode;
      store.prefs.addTaskMode = mode;

      const modeEl = document.getElementById("add-task-mode");
      if (modeEl) {
        modeEl.querySelectorAll(".seg-btn").forEach(btn => {
          const active = btn.dataset.mode === mode;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-selected", String(active));
        });
        positionIndicator(modeEl, !animate);
      }

      const libPane = document.getElementById("add-pane-library");
      const customPane = document.getElementById("add-pane-custom");
      if (libPane) libPane.classList.toggle("is-active", mode === "library");
      if (customPane) customPane.classList.toggle("is-active", mode === "custom");

      const nextPane = mode === "library" ? libPane : customPane;
      if (animate && prevMode !== mode && nextPane) {
        triggerSubSlide(nextPane, mode === "custom" ? 1 : -1);
      }

      const targetId = focusTarget || (mode === "library" ? "picker-search" : "new-task-name");
      if (targetId) {
        setTimeout(() => {
          const el = document.getElementById(targetId);
          if (el) el.focus();
        }, 70);
      }
    }

    function renderLibrary() {
      const catBar = document.getElementById("library-categories");
      const grid = document.getElementById("library-grid");
      const countEl = document.getElementById("library-count");
      if (!catBar || !grid) return;

      catBar.querySelectorAll(".lib-cat-chip").forEach(chip => {
        chip.classList.toggle("is-active", chip.dataset.cat === store.prefs.libraryCategory);
      });

      const q = store.prefs.libraryQuery.trim().toLowerCase();
      const filtered = DRILL_LIBRARY.filter(item => {
        if (store.prefs.libraryCategory !== "all" && item.category !== store.prefs.libraryCategory) return false;
        if (!q) return true;
        const catLabel = (DRILL_CATEGORY_MAP[item.category] || "").toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.muscles.toLowerCase().includes(q) ||
          item.desc.toLowerCase().includes(q) ||
          catLabel.includes(q)
        );
      });

      if (countEl) {
        countEl.textContent = `${filtered.length} of ${DRILL_LIBRARY.length} drills`;
      }
      const clearSearchBtn = document.getElementById("library-search-clear");
      if (clearSearchBtn) clearSearchBtn.hidden = String(store.prefs.libraryQuery || "").trim().length === 0;

      const dayNum = store.prefs.activeDay;
      const dayLabel = `Day ${String(dayNum).padStart(2, "0")}`;
      const existingNames = new Set(getDayTasks(dayNum).map(t => t.name.trim().toLowerCase()));

      if (!filtered.length) {
        grid.innerHTML = `
          <div class="glass-card library-empty">
            <div>No bodyweight drills match "${escapeHtml(store.prefs.libraryQuery.trim())}". Try another muscle group or keyword.</div>
            <div class="empty-actions">
              <button type="button" class="empty-action-btn pressable" data-empty-action="clear-library">Clear filters</button>
            </div>
          </div>
        `;
        return;
      }

      grid.innerHTML = filtered.map(item => {
        const inPlan = PLAN_EXERCISE_NAMES.has(item.name.trim().toLowerCase());
        const onActiveDay = existingNames.has(item.name.trim().toLowerCase());
        const catLabel = DRILL_CATEGORY_MAP[item.category] || item.category;
        return `
          <article class="glass-card drill-card">
            <div class="drill-card-top">
              <div class="drill-badges">
                <span class="drill-cat-badge">${escapeHtml(catLabel)}</span>
                ${inPlan ? `<span class="drill-plan-badge">30-Day Plan</span>` : ""}
              </div>
              <span class="drill-rx mono">${escapeHtml(item.defaultRx)}</span>
            </div>
            <h3 class="drill-name">${escapeHtml(item.name)}</h3>
            <div class="drill-muscles">Targets: ${escapeHtml(item.muscles)}</div>
            <p class="drill-desc">${escapeHtml(item.desc)}</p>
            <div class="drill-card-foot">
              <span class="drill-status mono ${onActiveDay ? "is-added" : ""}">${onActiveDay ? `On ${dayLabel}` : "Bodyweight · No gear"}</span>
              <button type="button" class="drill-add-btn pressable" data-add-drill="${escapeHtml(item.id)}">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
                <span>Add to ${dayLabel}</span>
              </button>
            </div>
          </article>
        `;
      }).join("");
    }

    function getMemberExerciseMasteryMap(memberId) {
      const map = new Map();
      for (let d = 1; d <= 30; d++) {
        const doneSet = new Set(getEntry(memberId, d).completedIds);
        if (!doneSet.size) continue;
        const tasks = getDayTasks(d);
        tasks.forEach(t => {
          if (!doneSet.has(t.id)) return;
          const rawKey = t.name.trim().toLowerCase();
          const canonKey = BENCHMARK_EXERCISE_ALIASES[rawKey] || rawKey;
          let rec = map.get(canonKey);
          if (!rec) {
            rec = { count: 0, days: [] };
            map.set(canonKey, rec);
          }
          rec.count += 1;
          if (!rec.days.includes(d)) rec.days.push(d);
        });
      }
      return map;
    }

    /* moved to store.ui.store.ui.stActiveNodeId */ let _unusedStA = null;
    /* moved to store.ui.store.ui.stCloseTimer */ let _unusedStB = null;
    let stLastMasteryMap = new Map();

    function stBezierPath(x1, y1, x2, y2, curveBias = 0) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const cx1 = x1 + dx * 0.18 + curveBias;
      const cy1 = y1 + dy * 0.52;
      const cx2 = x2 - dx * 0.22 - curveBias * 0.5;
      const cy2 = y1 + dy * 0.56;
      return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    }

    function renderSkilltree() {
      const svgEl = document.getElementById("skilltree-svg");
      const nodesEl = document.getElementById("skilltree-nodes");
      const legendEl = document.getElementById("skilltree-legend");
      const catBar = document.getElementById("skilltree-categories");
      if (!svgEl || !nodesEl) return;

      const member = getActiveMember();
      const memberDot = document.getElementById("skilltree-member-dot");
      const memberName = document.getElementById("skilltree-member-name");
      if (memberDot) memberDot.style.background = member.color;
      if (memberName) memberName.textContent = member.name;

      const masteryMap = getMemberExerciseMasteryMap(member.id);
      stLastMasteryMap = masteryMap;

      const tierCounts = { untrained: 0, beginner: 0, intermediate: 0, master: 0, grandmaster: 0 };
      let unlockedCount = 0;
      let totalCompletions = 0;
      let highestTier = MASTERY_TIERS[0];
      let highestDrillName = "";

      const nodeStats = new Map();
      SKILLTREE_NODES.forEach(node => {
        const drill = DRILL_MAP.get(node.id);
        const rec = drill ? masteryMap.get(drill.name.trim().toLowerCase()) : null;
        const count = rec ? rec.count : 0;
        const days = rec ? rec.days : [];
        const tier = getMasteryTier(count);
        tierCounts[tier.id] += 1;
        if (count > 0) unlockedCount += 1;
        totalCompletions += count;
        if (tier.min > highestTier.min || (tier.min === highestTier.min && count > 0 && !highestDrillName)) {
          highestTier = tier;
          highestDrillName = drill ? drill.name : "";
        }
        nodeStats.set(node.id, { drill, count, days, tier });
      });

      animateNumber(document.getElementById("kpi-st-unlocked"), unlockedCount, v => `${v}/${SKILLTREE_NODES.length}`);
      animateNumber(document.getElementById("kpi-st-total"), totalCompletions, v => `${v}`);
      animateNumber(document.getElementById("kpi-st-grandmaster"), tierCounts.grandmaster, v => `${v}`);

      const highestEl = document.getElementById("kpi-st-highest");
      const highestSubEl = document.getElementById("kpi-st-highest-sub");
      if (highestEl) {
        highestEl.textContent = highestTier.label;
        highestEl.style.color = highestTier.id === "untrained" ? "var(--text-primary)" : highestTier.color;
      }
      if (highestSubEl) {
        highestSubEl.textContent = highestDrillName ? `led by ${highestDrillName}` : "complete a drill to begin";
      }

      Object.entries(tierCounts).forEach(([tid, cnt]) => {
        const el = document.getElementById(`st-count-${tid}`);
        if (el) el.textContent = String(cnt);
      });

      if (legendEl) {
        legendEl.querySelectorAll(".st-legend-pill").forEach(btn => {
          btn.classList.toggle("is-active", btn.dataset.tier === store.prefs.skilltreeTier);
        });
      }
      if (catBar) {
        catBar.querySelectorAll(".lib-cat-chip").forEach(chip => {
          chip.classList.toggle("is-active", chip.dataset.cat === store.prefs.skilltreeCategory);
        });
      }

      const q = store.prefs.skilltreeQuery.trim().toLowerCase();
      const hasFilter = store.prefs.skilltreeCategory !== "all" || store.prefs.skilltreeTier !== "all" || q.length > 0;
      const matchesMap = new Map();
      SKILLTREE_NODES.forEach(node => {
        const st = nodeStats.get(node.id);
        const drill = st.drill;
        const catOk = store.prefs.skilltreeCategory === "all" || drill.category === store.prefs.skilltreeCategory;
        const tierOk = store.prefs.skilltreeTier === "all" || st.tier.id === store.prefs.skilltreeTier;
        const queryOk = !q ||
          drill.name.toLowerCase().includes(q) ||
          drill.muscles.toLowerCase().includes(q) ||
          st.tier.label.toLowerCase().includes(q);
        matchesMap.set(node.id, catOk && tierOk && queryOk);
      });

      // Build Half-Glassy SVG Tree
      const { baseX, baseY, forkX, forkY } = SKILLTREE_TRUNK;
      const edgeParts = [];

      SKILLTREE_NODES.forEach(node => {
        const st = nodeStats.get(node.id);
        const isRootBough = !node.parent;
        const pNode = node.parent ? SKILLTREE_NODE_MAP.get(node.parent) : null;
        const x1 = pNode ? pNode.x : forkX;
        const y1 = pNode ? pNode.y : forkY;
        const bias = isRootBough ? (node.x < forkX ? -24 : 24) : 0;
        const dPath = stBezierPath(x1, y1, node.x, node.y, bias);
        const strokeWidth = isRootBough ? 6.5 : 3.6;
        const isDimmed = hasFilter && !matchesMap.get(node.id);
        edgeParts.push(`
          <g class="st-branch-group tier-${st.tier.id} ${isDimmed ? "is-dimmed" : ""}" data-edge-from="${escapeHtml(node.parent || "trunk")}" data-edge-to="${escapeHtml(node.id)}">
            <path class="st-branch-glass" d="${dPath}" stroke-width="${strokeWidth}"></path>
            <path class="st-branch-specular" d="${dPath}"></path>
          </g>
        `);
      });

      const labelParts = SKILLTREE_BOUGH_LABELS.map(b => {
        const active = store.prefs.skilltreeCategory === b.cat;
        return `<text class="st-bough-label ${active ? "is-active" : ""}" x="${b.x}" y="${b.y}" text-anchor="middle">${escapeHtml(b.label)}</text>`;
      });

      svgEl.innerHTML = `
        <defs>
          <linearGradient id="stTrunkGrad" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="rgba(167, 139, 250, 0.28)" />
            <stop offset="55%" stop-color="rgba(255, 255, 255, 0.14)" />
            <stop offset="100%" stop-color="rgba(196, 168, 255, 0.08)" />
          </linearGradient>
          <radialGradient id="stRootGlow" cx="50%" cy="88%" r="45%">
            <stop offset="0%" stop-color="rgba(147, 102, 255, 0.28)" />
            <stop offset="100%" stop-color="rgba(147, 102, 255, 0)" />
          </radialGradient>
        </defs>
        <ellipse cx="600" cy="760" rx="340" ry="90" fill="url(#stRootGlow)" />
        <path d="M 552 ${baseY + 8} Q 586 738 ${forkX - 11} ${forkY} L ${forkX + 11} ${forkY} Q 614 738 648 ${baseY + 8} Z"
              fill="url(#stTrunkGrad)" stroke="rgba(255,255,255,0.22)" stroke-width="1.2" />
        <path d="M 578 ${baseY} Q 593 736 ${forkX - 4} ${forkY + 2}" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="1.1" stroke-linecap="round" />
        <path d="M 518 ${baseY + 8} Q 566 782 590 735" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="2.4" stroke-linecap="round" />
        <path d="M 682 ${baseY + 8} Q 634 782 610 735" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="2.4" stroke-linecap="round" />
        ${edgeParts.join("")}
        ${labelParts.join("")}
      `;

      // Build HTML Dots Layer
      nodesEl.innerHTML = SKILLTREE_NODES.map(node => {
        const st = nodeStats.get(node.id);
        const drill = st.drill;
        const leftPct = ((node.x / 1200) * 100).toFixed(3);
        const topPct = ((node.y / 840) * 100).toFixed(3);
        const isMatch = matchesMap.get(node.id);
        const isDimmed = hasFilter && !isMatch;
        const isSearchMatch = q.length > 0 && isMatch;
        const isExpanded = store.ui.stActiveNodeId === node.id;
        return `
          <button type="button"
            class="st-node tier-${st.tier.id} ${isDimmed ? "is-dimmed" : ""} ${isSearchMatch ? "is-search-match" : ""} ${isExpanded ? "is-expanded" : ""}"
            style="left: ${leftPct}%; top: ${topPct}%;"
            data-drill-id="${escapeHtml(node.id)}"
            aria-label="${escapeHtml(drill.name)} — ${escapeHtml(st.tier.label)} (${st.count} completions)">
            <span class="st-dot"></span>
            <span class="st-node-chip">${escapeHtml(drill.name)}</span>
          </button>
        `;
      }).join("");

      if (store.ui.stActiveNodeId && SKILLTREE_NODE_MAP.has(store.ui.stActiveNodeId)) {
        applySkilltreeBranchHighlight(store.ui.stActiveNodeId);
      }
    }

    function applySkilltreeBranchHighlight(drillId) {
      const svgEl = document.getElementById("skilltree-svg");
      if (!svgEl) return;
      const activeIds = new Set();
      let cur = drillId;
      while (cur) {
        activeIds.add(cur);
        cur = SKILLTREE_NODE_MAP.get(cur)?.parent || null;
      }
      const childIds = new Set(SKILLTREE_CHILDREN_MAP.get(drillId) || []);

      svgEl.querySelectorAll(".st-branch-group").forEach(g => {
        const toId = g.dataset.edgeTo;
        const isHi = activeIds.has(toId) || childIds.has(toId);
        g.classList.toggle("is-highlighted", isHi);
      });
    }

    function clearSkilltreeBranchHighlight() {
      const svgEl = document.getElementById("skilltree-svg");
      if (!svgEl) return;
      svgEl.querySelectorAll(".st-branch-group.is-highlighted").forEach(g => {
        g.classList.remove("is-highlighted");
      });
    }

    function buildSkilltreePopoverHtml(drillId) {
      const drill = DRILL_MAP.get(drillId);
      const node = SKILLTREE_NODE_MAP.get(drillId);
      if (!drill || !node) return "";

      const rec = stLastMasteryMap.get(drill.name.trim().toLowerCase());
      const count = rec ? rec.count : 0;
      const days = rec ? rec.days : [];
      const tier = getMasteryTier(count);
      const catLabel = DRILL_CATEGORY_MAP[drill.category] || drill.category;
      const inPlan = PLAN_EXERCISE_NAMES.has(drill.name.trim().toLowerCase());

      const dayNum = store.prefs.activeDay;
      const dayLabel = `Day ${String(dayNum).padStart(2, "0")}`;
      const onActiveDay = getDayTasks(dayNum).some(t => t.name.trim().toLowerCase() === drill.name.trim().toLowerCase());

      const parentDrill = node.parent ? DRILL_MAP.get(node.parent) : null;
      const childDrills = (SKILLTREE_CHILDREN_MAP.get(drillId) || []).map(cid => DRILL_MAP.get(cid)).filter(Boolean);

      const segFill = (minReq, maxReq, segColor) => {
        const pct = count >= maxReq ? 100 : count <= minReq - 1 ? 0 : Math.round(((count - (minReq - 1)) / (maxReq - (minReq - 1))) * 100);
        return `<div class="st-meter-seg"><div class="st-meter-seg-fill" style="width:${pct}%; background:${segColor};"></div></div>`;
      };

      const nextTarget = count < 1 ? "1× for Beginner" : count < 5 ? `${5 - count} more for Intermediate` : count < 10 ? `${10 - count} more for Master` : count < 20 ? `${20 - count} more for Grandmaster` : "Max Mastery Reached";
      const daysText = days.length ? `Done on ${days.slice(0, 5).map(d => `D${d}`).join(", ")}${days.length > 5 ? ` +${days.length - 5}` : ""}` : "Not logged yet";

      return `
        <div class="st-pop-top">
          <span class="st-tier-badge tier-${tier.id}">${escapeHtml(tier.label)}</span>
          <span class="st-pop-count mono tabular">${count}× done</span>
        </div>
        <h3 class="st-pop-name">${escapeHtml(drill.name)}</h3>
        <div class="st-pop-meta">
          <span class="drill-cat-badge">${escapeHtml(catLabel)}</span>
          ${inPlan ? `<span class="drill-plan-badge">30-Day Plan</span>` : ""}
        </div>
        <div class="st-pop-rx mono">Default Rx: ${escapeHtml(drill.defaultRx)}</div>
        <div class="st-pop-muscles">Targets: ${escapeHtml(drill.muscles)}</div>
        <p class="st-pop-desc">${escapeHtml(drill.desc)}</p>
        <div class="st-meter">
          <div class="st-meter-head">
            <span>Mastery Progress</span>
            <span class="mono">${escapeHtml(nextTarget)}</span>
          </div>
          <div class="st-meter-steps">
            ${segFill(1, 1, "#facc15")}
            ${segFill(2, 5, "#34d399")}
            ${segFill(6, 10, "#f43f5e")}
            ${segFill(11, 20, "#a855f7")}
          </div>
        </div>
        ${(parentDrill || childDrills.length) ? `
          <div class="st-pop-links">
            ${parentDrill ? `<span class="st-link-chip">From: ${escapeHtml(parentDrill.name)}</span>` : ""}
            ${childDrills.slice(0, 2).map(c => `<span class="st-link-chip">Leads to: ${escapeHtml(c.name)}</span>`).join("")}
          </div>
        ` : ""}
        <div class="st-pop-foot">
          <span class="st-pop-days mono">${escapeHtml(daysText)}</span>
          <button type="button" class="drill-add-btn pressable" data-st-add-drill="${escapeHtml(drill.id)}">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            <span>${onActiveDay ? `Added (${dayLabel})` : `Add to ${dayLabel}`}</span>
          </button>
        </div>
      `;
    }

    function openSkilltreeNode(drillId) {
      if (store.ui.stCloseTimer) { clearTimeout(store.ui.stCloseTimer); store.ui.stCloseTimer = null; }
      const stage = document.getElementById("skilltree-stage");
      const popover = document.getElementById("skilltree-popover");
      const nodeEl = document.querySelector(`#skilltree-nodes .st-node[data-drill-id="${drillId}"]`);
      if (!stage || !popover || !nodeEl) return;

      if (store.ui.stActiveNodeId && store.ui.stActiveNodeId !== drillId) {
        document.querySelector(`#skilltree-nodes .st-node[data-drill-id="${store.ui.stActiveNodeId}"]`)?.classList.remove("is-expanded");
      }

      store.ui.stActiveNodeId = drillId;
      nodeEl.classList.add("is-expanded");
      applySkilltreeBranchHighlight(drillId);

      const drill = DRILL_MAP.get(drillId);
      const rec = drill ? stLastMasteryMap.get(drill.name.trim().toLowerCase()) : null;
      const tier = getMasteryTier(rec ? rec.count : 0);
      popover.style.setProperty("--tier-color", tier.color);
      popover.innerHTML = buildSkilltreePopoverHtml(drillId);

      const stageRect = stage.getBoundingClientRect();
      const dotRect = nodeEl.getBoundingClientRect();
      const dotCenterX = dotRect.left - stageRect.left + dotRect.width / 2;
      const dotCenterY = dotRect.top - stageRect.top + dotRect.height / 2;

      const popW = Math.min(308, window.innerWidth - 32);
      const popH = popover.offsetHeight || 290;
      const gap = 16;

      let left = dotCenterX + gap;
      if (left + popW > stageRect.width - 10) {
        left = dotCenterX - popW - gap;
      }
      left = Math.max(10, Math.min(stageRect.width - popW - 10, left));

      let top = dotCenterY - popH * 0.42;
      top = Math.max(10, Math.min(Math.max(10, stageRect.height - popH - 10), top));

      const originX = Math.max(0, Math.min(popW, dotCenterX - left));
      const originY = Math.max(0, Math.min(popH, dotCenterY - top));
      popover.style.transformOrigin = `${originX.toFixed(0)}px ${originY.toFixed(0)}px`;
      popover.style.left = `${left.toFixed(1)}px`;
      popover.style.top = `${top.toFixed(1)}px`;
      popover.setAttribute("aria-hidden", "false");
      requestAnimationFrame(() => popover.classList.add("is-open"));
    }

    function scheduleCloseSkilltreeNode() {
      if (store.ui.stCloseTimer) clearTimeout(store.ui.stCloseTimer);
      store.ui.stCloseTimer = setTimeout(() => closeSkilltreeNode(false), 150);
    }

    function closeSkilltreeNode(immediate = false) {
      if (store.ui.stCloseTimer) { clearTimeout(store.ui.stCloseTimer); store.ui.stCloseTimer = null; }
      const popover = document.getElementById("skilltree-popover");
      if (store.ui.stActiveNodeId) {
        document.querySelector(`#skilltree-nodes .st-node[data-drill-id="${store.ui.stActiveNodeId}"]`)?.classList.remove("is-expanded");
        store.ui.stActiveNodeId = null;
      }
      clearSkilltreeBranchHighlight();
      if (popover) {
        popover.classList.remove("is-open");
        popover.setAttribute("aria-hidden", "true");
        if (immediate) popover.style.opacity = "";
      }
    }

    // Pure Responsive SVG Chart + Interruptible Spring Crosshair (#12)
    let chartMetrics = null;
    const crosshairSpring = {
      active: false,
      x: 0,
      targetX: 0,
      vx: 0,
      raf: null,
      lastTime: 0
    };

    function renderDrawer() {
      const list = document.getElementById("drawer-member-list");
      document.getElementById("drawer-member-count").textContent = store.roomData.members.length;
      const fbEl = document.getElementById("room-feedback");
      if (fbEl) fbEl.textContent = store.sync.roomStatusNote;

      // Render Recent Rooms chips
      const recentWrap = document.getElementById("recent-rooms-wrap");
      const recentList = document.getElementById("recent-rooms-list");
      const savedCodes = readRecentRooms();
      if (recentWrap && recentList) {
        if (savedCodes.length > 0) {
          recentWrap.style.display = "flex";
          recentList.innerHTML = savedCodes.map(c => `
            <button type="button" class="recent-room-chip mono pressable ${c === store.prefs.roomCode ? "is-current" : ""}" data-recent-room="${escapeHtml(c)}">
              <span>${escapeHtml(c)}</span>
            </button>
          `).join("");
        } else {
          recentWrap.style.display = "none";
        }
      }

      list.innerHTML = store.roomData.members.map(m => {
        const active = m.id === store.prefs.activeMemberId;
        const st = getMemberStats(m);
        const restoring = store.ui.restoreHighlightId === m.id ? "is-restoring" : "";
        return `
          <div class="drawer-member-row ${active ? "is-active" : ""} ${restoring}" data-member-id="${escapeHtml(m.id)}">
            <button type="button" class="drawer-member-pick" data-action="pick">
              <span class="color-dot" style="background: ${m.color}; width: 9px; height: 9px;"></span>
              <span class="drawer-member-meta">
                <span class="drawer-member-name">${escapeHtml(m.name)}</span>
                <span class="drawer-member-sub mono tabular">${st.pct}% · ${st.currentStreak}d streak</span>
              </span>
            </button>
            ${store.roomData.members.length > 1 ? `
              <button type="button" class="icon-del-btn" data-action="remove" aria-label="Remove ${escapeHtml(m.name)}" style="opacity: 0.65;">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            ` : ""}
          </div>
        `;
      }).join("");
      store.ui.restoreHighlightId = null;
    }

    function renderAll() {
      renderHeader();
      renderDrawer();
      if (store.prefs.activeTab === "today") renderToday();
      if (store.prefs.activeTab === "schedule") renderSchedule();
      if (store.prefs.activeTab === "library") renderLibrary();
      if (store.prefs.activeTab === "skilltree") renderSkilltree();
      if (store.prefs.activeTab === "progress") renderProgress();
      requestAnimationFrame(() => syncAllIndicators(false));
    }


export {
  gripSvg,
  checkboxSvg,
  renderHeader,
  renderToday,
  renderSchedule,
  addExerciseToActiveDay,
  renderExercisePicker,
  setAddTaskMode,
  renderLibrary,
  getMemberExerciseMasteryMap,
  renderSkilltree,
  applySkilltreeBranchHighlight,
  clearSkilltreeBranchHighlight,
  buildSkilltreePopoverHtml,
  openSkilltreeNode,
  scheduleCloseSkilltreeNode,
  closeSkilltreeNode,
  renderDrawer,
  renderAll,
};
