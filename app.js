/* =========================================================================
   CALI—30 APP ENTRYPOINT (Navigation, Events, Keyboard Shortcuts, Boot)
   ========================================================================= */
import {
  PALETTE,
  CURRICULUM,
  DRILL_CATEGORIES,
  DRILL_LIBRARY,
  DRILL_MAP,
  dayKey,
} from "./data.js";
import {
  store,
  escapeHtml,
  sanitizeRoom,
  resolveInitialRoomCode,
  syncRoomToUrl,
  writeActiveMemberPref,
  serializeSafe,
  createSampleRoom,
  normalizeRoom,
  ensureActiveMember,
  getActiveMember,
  getDayTasks,
  ensureMutableOverride,
  getEntry,
  ensureMutableEntry,
  getDayProgress,
  getMemberStats,
  getNextIncompleteDay,
} from "./state.js";
import {
  reducedMotion,
  positionIndicator,
  syncAllIndicators,
  triggerSlide,
  triggerSubSlide,
  initMagneticDelegation,
  initSpotlightDelegation,
  drawerSpring,
  drawerToggleBtn,
  scrimEl,
  setDrawerOpen,
  friendModal,
  openFriendModal,
  closeFriendModal,
  renderColorPicker,
  showToast,
  showTooltip,
  hideTooltip,
} from "./motion.js";
import {
  setRenderAllHandler,
  clearRetryTimer,
  updateSyncUI,
  enqueueCloudWrite,
  flushPendingWrite,
  commitMutation,
  loadRoomFromCloud,
  pollRoomUpdates,
  startPolling,
} from "./supabase-sync.js";
import { renderChart, renderProgress, renderLeaderboard, getChartMetrics, crosshairSpring, stepCrosshair } from "./charts.js";
import {
  renderToday,
  renderSchedule,
  addExerciseToActiveDay,
  renderExercisePicker,
  setAddTaskMode,
  renderLibrary,
  renderSkilltree,
  buildSkilltreePopoverHtml,
  openSkilltreeNode,
  scheduleCloseSkilltreeNode,
  closeSkilltreeNode,
  renderDrawer,
  renderAll,
} from "./renderers.js";
import { initChecklistDrag } from "./drag.js";

setRenderAllHandler(renderAll);

    const TAB_ORDER = ["today", "schedule", "library", "skilltree", "progress"];
    let tabLeaveTimer = null;
    let tabEnterTimer = null;

    function clearTabTransitions() {
      if (tabLeaveTimer) { clearTimeout(tabLeaveTimer); tabLeaveTimer = null; }
      if (tabEnterTimer) { clearTimeout(tabEnterTimer); tabEnterTimer = null; }
      document.querySelectorAll(".tab-panel").forEach(p => {
        p.classList.remove("is-leaving", "is-entering", "slide-from-right", "slide-from-left", "slide-out-left", "slide-out-right");
      });
    }

    function applyTabDom(tabName) {
      document.querySelectorAll("#main-tabs .seg-btn").forEach(btn => {
        const active = btn.dataset.tab === tabName;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      document.querySelectorAll(".tab-panel").forEach(p => {
        p.classList.toggle("is-active", p.id === `tab-${tabName}`);
      });
    }

    function switchTab(nextTab) {
      if (!TAB_ORDER.includes(nextTab) || nextTab === store.prefs.activeTab) return;
      flushPendingWrite();
      const prevTab = store.prefs.activeTab;
      const dir = TAB_ORDER.indexOf(nextTab) > TAB_ORDER.indexOf(prevTab) ? 1 : -1;
      store.prefs.activeTab = nextTab;

      clearTabTransitions();

      const prevPanel = document.getElementById(`tab-${prevTab}`);
      const nextPanel = document.getElementById(`tab-${nextTab}`);

      document.querySelectorAll("#main-tabs .seg-btn").forEach(btn => {
        const active = btn.dataset.tab === nextTab;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      positionIndicator(document.getElementById("main-tabs"), false);

      hideTooltip();
      closeSkilltreeNode(true);

      if (reducedMotion()) {
        applyTabDom(nextTab);
        if (nextTab === "today") renderToday();
        if (nextTab === "schedule") renderSchedule();
        if (nextTab === "library") renderLibrary();
        if (nextTab === "skilltree") renderSkilltree();
        if (nextTab === "progress") renderProgress();
        requestAnimationFrame(() => syncAllIndicators(true, { exclude: ["main-tabs"] }));
        return;
      }

      if (prevPanel) {
        prevPanel.classList.remove("is-active");
        prevPanel.classList.add("is-leaving", dir >= 0 ? "slide-out-left" : "slide-out-right");
      }

      if (nextPanel) {
        nextPanel.classList.add("is-active", "is-entering");
      }

      if (nextTab === "today") renderToday();
      if (nextTab === "schedule") renderSchedule();
      if (nextTab === "library") renderLibrary();
      if (nextTab === "skilltree") renderSkilltree();
      if (nextTab === "progress") renderProgress();

      requestAnimationFrame(() => syncAllIndicators(true, { exclude: ["main-tabs"] }));

      if (nextPanel) {
        triggerSlide(nextPanel, dir);
      }

      tabLeaveTimer = setTimeout(() => {
        if (prevPanel) {
          prevPanel.classList.remove("is-leaving", "slide-out-left", "slide-out-right");
        }
        tabLeaveTimer = null;
      }, 250);

      tabEnterTimer = setTimeout(() => {
        if (nextPanel) {
          nextPanel.classList.remove("is-entering", "slide-from-right", "slide-from-left");
        }
        tabEnterTimer = null;
      }, 440);
    }

    function stepDay(newDay) {
      const clamped = Math.max(1, Math.min(30, newDay));
      if (clamped === store.prefs.activeDay) return;
      flushPendingWrite();
      const dir = clamped > store.prefs.activeDay ? 1 : -1;
      store.prefs.activeDay = clamped;
      renderToday();
      triggerSlide(document.getElementById("today-stage"), dir);
    }

    function toggleTaskCompletion(memberId, dayNum, taskId) {
      const entry = ensureMutableEntry(memberId, dayNum);
      const idx = entry.completedIds.indexOf(taskId);
      if (idx === -1) entry.completedIds.push(taskId);
      else entry.completedIds.splice(idx, 1);
      commitMutation(); // immediate Supabase upsert
    }

    function animateCollapse(el, callback) {
      if (!el || reducedMotion()) { callback(); return; }
      el.style.height = `${el.offsetHeight}px`;
      void el.offsetHeight;
      el.classList.add("is-leaving");
      setTimeout(callback, 270);
    }

    function bindEvents() {
      // Flush pending debounced writes & keepalive snapshot before page closes/hides
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") {
          flushPendingWrite({ keepalive: true });
        }
      });
      window.addEventListener("pagehide", () => {
        flushPendingWrite({ keepalive: true });
      });

      // Hash change support (e.g. user pastes #room=XYZ)
      window.addEventListener("hashchange", () => {
        const code = resolveInitialRoomCode();
        if (code && code !== store.prefs.roomCode) {
          loadRoomFromCloud(code);
        }
      });

      // Main tabs
      document.getElementById("main-tabs").addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-btn");
        if (btn) switchTab(btn.dataset.tab);
      });

      // Header controls
      drawerToggleBtn.addEventListener("click", () => setDrawerOpen(!drawerSpring.isOpen));
      scrimEl.addEventListener("click", () => setDrawerOpen(false));
      document.getElementById("sync-pill").addEventListener("click", () => setDrawerOpen(true));
      document.getElementById("active-member-btn").addEventListener("click", () => setDrawerOpen(true));
      document.getElementById("header-room-badge")?.addEventListener("click", () => {
        setDrawerOpen(true);
        setTimeout(() => document.getElementById("room-code-input")?.focus(), 140);
      });
      document.getElementById("header-add-friend").addEventListener("click", openFriendModal);
      document.getElementById("drawer-open-add-friend").addEventListener("click", openFriendModal);

      // Add friend modal controls
      document.getElementById("close-friend-modal").addEventListener("click", closeFriendModal);
      document.getElementById("cancel-friend-modal").addEventListener("click", closeFriendModal);
      friendModal.addEventListener("click", (e) => {
        if (e.target === friendModal) closeFriendModal();
      });
      document.getElementById("friend-color-picker").addEventListener("click", (e) => {
        const opt = e.target.closest(".color-opt");
        if (!opt) return;
        store.ui.pickedFriendColor = opt.dataset.color;
        renderColorPicker();
      });
      document.getElementById("add-friend-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const input = document.getElementById("friend-name-input");
        const name = input.value.trim();
        if (!name) {
          showToast("Enter a name to add a friend");
          input.focus();
          return;
        }
        const dup = store.roomData.members.some(m => m.name.trim().toLowerCase() === name.toLowerCase());
        if (dup) {
          showToast(`"${name}" is already in ${store.prefs.roomCode}`);
          input.focus();
          input.select();
          return;
        }
        const id = `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
        store.roomData.members.push({ id, name, color: store.ui.pickedFriendColor });
        store.prefs.activeMemberId = id;
        writeActiveMemberPref(store.prefs.roomCode, id);
        store.ui.restoreHighlightId = id;
        closeFriendModal();
        renderAll();
        commitMutation();
        showToast(`${name} joined ${store.prefs.roomCode}`);
      });

      // Main tabs keyboard navigation (ArrowLeft / ArrowRight / Home / End)
      document.getElementById("main-tabs").addEventListener("keydown", (e) => {
        const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
        if (!keys.includes(e.key)) return;
        const buttons = [...document.querySelectorAll("#main-tabs .seg-btn")];
        const idx = buttons.indexOf(document.activeElement);
        if (idx === -1) return;
        e.preventDefault();
        let nextIdx = idx;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % buttons.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + buttons.length) % buttons.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = buttons.length - 1;
        const target = buttons[nextIdx];
        if (target) {
          target.focus();
          switchTab(target.dataset.tab);
        }
      });

      document.addEventListener("keydown", (e) => {
        // Focus trap inside Add Friend modal
        if (e.key === "Tab" && friendModal.classList.contains("is-open")) {
          const focusables = [...friendModal.querySelectorAll("button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])")]
            .filter(el => el.offsetParent !== null);
          if (focusables.length > 0) {
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
          return;
        }
        // Alt+Arrow day stepping when not typing in an input
        const tag = (document.activeElement?.tagName || "").toLowerCase();
        const isEditing = tag === "input" || tag === "textarea" || tag === "select" || document.activeElement?.isContentEditable;
        if (!isEditing && e.altKey && store.prefs.activeTab === "today") {
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            stepDay(store.prefs.activeDay - 1);
            return;
          }
          if (e.key === "ArrowRight") {
            e.preventDefault();
            stepDay(store.prefs.activeDay + 1);
            return;
          }
        }
        if (e.key === "Escape") {
          const addWrap = document.getElementById("add-task-wrap");
          const addBtn = document.getElementById("toggle-add-task");
          if (friendModal.classList.contains("is-open")) closeFriendModal();
          else if (drawerSpring.isOpen) setDrawerOpen(false);
          else if (store.ui.stActiveNodeId) closeSkilltreeNode(false);
          else if (addWrap?.classList.contains("is-open")) {
            addWrap.classList.remove("is-open");
            addBtn?.classList.remove("is-open");
            addBtn?.setAttribute("aria-expanded", "false");
          }
        }
      });

      // Today day stepper
      document.getElementById("prev-day-btn").addEventListener("click", () => stepDay(store.prefs.activeDay - 1));
      document.getElementById("next-day-btn").addEventListener("click", () => stepDay(store.prefs.activeDay + 1));
      document.getElementById("jump-today-btn").addEventListener("click", () => stepDay(getNextIncompleteDay(getActiveMember().id)));

      // Inline add exercise panel (Drill Library Picker + Custom Form)
      const addWrap = document.getElementById("add-task-wrap");
      const addToggleBtn = document.getElementById("toggle-add-task");
      addToggleBtn.addEventListener("click", () => {
        const open = addWrap.classList.toggle("is-open");
        addToggleBtn.classList.toggle("is-open", open);
        addToggleBtn.setAttribute("aria-expanded", String(open));
        if (open) {
          renderExercisePicker();
          setAddTaskMode(store.prefs.addTaskMode, { animate: false });
        }
      });

      document.getElementById("add-task-mode")?.addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-btn");
        if (!btn || btn.dataset.mode === store.prefs.addTaskMode) return;
        setAddTaskMode(btn.dataset.mode, { animate: true });
      });

      document.getElementById("picker-search")?.addEventListener("input", (e) => {
        store.prefs.pickerQuery = e.target.value || "";
        renderExercisePicker();
      });

      document.getElementById("picker-categories")?.addEventListener("click", (e) => {
        const chip = e.target.closest(".picker-cat-chip");
        if (!chip) return;
        const nextCat = chip.dataset.cat || "all";
        if (nextCat === store.prefs.pickerCategory) return;
        const prevIdx = DRILL_CATEGORIES.findIndex(c => c.id === store.prefs.pickerCategory);
        const nextIdx = DRILL_CATEGORIES.findIndex(c => c.id === nextCat);
        store.prefs.pickerCategory = nextCat;
        renderExercisePicker();
        triggerSubSlide(document.getElementById("picker-drill-list"), nextIdx >= prevIdx ? 1 : -1);
      });

      document.getElementById("picker-drill-list")?.addEventListener("click", (e) => {
        const actionEl = e.target.closest("[data-picker-action]");
        if (!actionEl) return;
        const action = actionEl.dataset.pickerAction;

        if (action === "use-custom") {
          const nameEl = document.getElementById("new-task-name");
          if (nameEl) nameEl.value = store.prefs.pickerQuery.trim();
          setAddTaskMode("custom", { animate: true, focusTarget: "new-task-rx" });
          return;
        }

        const item = DRILL_LIBRARY.find(x => x.id === actionEl.dataset.drillId);
        if (!item) return;

        if (action === "add") {
          addExerciseToActiveDay(item.name, item.defaultRx);
          const freshRow = document.querySelector(`#picker-drill-list .picker-drill-item[data-drill-id="${item.id}"]`);
          if (freshRow) {
            freshRow.classList.add("is-just-added");
            setTimeout(() => freshRow.classList.remove("is-just-added"), 650);
          }
        } else if (action === "customize") {
          const nameEl = document.getElementById("new-task-name");
          const rxEl = document.getElementById("new-task-rx");
          if (nameEl) nameEl.value = item.name;
          if (rxEl) rxEl.value = item.defaultRx;
          setAddTaskMode("custom", { animate: true, focusTarget: "new-task-rx" });
          setTimeout(() => rxEl?.select(), 90);
        }
      });

      document.getElementById("add-task-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const nameEl = document.getElementById("new-task-name");
        const rxEl = document.getElementById("new-task-rx");
        const name = nameEl.value.trim();
        if (!name) {
          showToast("Enter an exercise name");
          nameEl.focus();
          return;
        }
        addExerciseToActiveDay(name, rxEl.value.trim() || "3 × 10");
        nameEl.value = "";
        rxEl.value = "";
        addWrap.classList.remove("is-open");
        addToggleBtn.classList.remove("is-open");
        addToggleBtn.setAttribute("aria-expanded", "false");
      });

      // Checklist tick & delete (shared dayOverrides + Animated Undo #13)
      document.getElementById("today-task-list").addEventListener("click", (e) => {
        const actionEl = e.target.closest("[data-action]");
        if (!actionEl) return;
        const row = actionEl.closest(".task-item");
        const taskId = row?.dataset.taskId;
        if (!taskId) return;
        const m = getActiveMember();
        const d = store.prefs.activeDay;

        if (actionEl.dataset.action === "toggle") {
          toggleTaskCompletion(m.id, d, taskId);
          renderToday();
          renderDrawer();
        } else if (actionEl.dataset.action === "delete") {
          const prevOverride = serializeSafe(ensureMutableOverride(d));
          const prevOrder = getDayTasks(d).map(x => x.id);
          animateCollapse(row, () => {
            const ov = ensureMutableOverride(d);
            if (!ov.removedIds.includes(taskId)) ov.removedIds.push(taskId);
            ov.order = prevOrder.filter(id => id !== taskId);
            renderToday();
            renderDrawer();
            commitMutation();

            showToast("Exercise removed", () => {
              store.roomData.dayOverrides[dayKey(d)] = prevOverride;
              store.ui.restoreHighlightId = taskId;
              renderToday();
              renderDrawer();
              commitMutation();
            });
          });
        }
      });

      // Vibe selector (#2 sliding indicator — clicking active toggles OFF)
      document.getElementById("vibe-selector").addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-btn");
        if (!btn) return;
        const m = getActiveMember();
        const entry = ensureMutableEntry(m.id, store.prefs.activeDay);
        entry.difficulty = entry.difficulty === btn.dataset.vibe ? "" : btn.dataset.vibe;
        entry.noteUpdatedAt = Date.now();
        renderToday();
        commitMutation();
      });

      // Auto-save note with 400ms debounce, immediate flush on blur
      const noteInput = document.getElementById("daily-note-input");
      noteInput.addEventListener("input", () => {
        const m = getActiveMember();
        const entry = ensureMutableEntry(m.id, store.prefs.activeDay);
        entry.note = noteInput.value;
        entry.noteUpdatedAt = Date.now();
        commitMutation({ debounceMs: 400 });
      });
      noteInput.addEventListener("blur", () => {
        flushPendingWrite();
        renderToday();
      });

      // Save note button (immediate flush)
      document.getElementById("save-note-btn").addEventListener("click", () => {
        const m = getActiveMember();
        const entry = ensureMutableEntry(m.id, store.prefs.activeDay);
        entry.note = noteInput.value.trim();
        entry.noteUpdatedAt = Date.now();
        noteInput.value = entry.note;
        renderToday();
        commitMutation();
        showToast("Daily note saved");
      });

      // Clear note (with Animated Undo #13)
      document.getElementById("clear-note-btn").addEventListener("click", () => {
        const m = getActiveMember();
        const d = store.prefs.activeDay;
        const entry = ensureMutableEntry(m.id, d);
        if (!entry.note && !noteInput.value) return;
        const snapshot = serializeSafe(entry);
        entry.note = "";
        entry.noteUpdatedAt = Date.now();
        noteInput.value = "";
        renderToday();
        commitMutation();
        showToast("Note cleared", () => {
          store.roomData.progress[m.id][dayKey(d)] = snapshot;
          if (store.prefs.activeMemberId === m.id && store.prefs.activeDay === d) {
            noteInput.value = snapshot.note;
          }
          renderToday();
          commitMutation();
        });
      });

      // Schedule week filter (#2)
      document.getElementById("schedule-filter").addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-btn");
        if (!btn) return;
        const nextFilter = btn.dataset.filter;
        if (nextFilter === store.prefs.scheduleFilter) return;
        const order = ["all", "1", "2", "3", "4"];
        const dir = order.indexOf(nextFilter) >= order.indexOf(store.prefs.scheduleFilter) ? 1 : -1;
        store.prefs.scheduleFilter = nextFilter;
        document.querySelectorAll("#schedule-filter .seg-btn").forEach(b => b.classList.toggle("is-active", b === btn));
        positionIndicator(document.getElementById("schedule-filter"));
        renderSchedule();
        triggerSubSlide(document.getElementById("schedule-grid"), dir);
      });

      // Schedule expanding cards (#4) & quick-tick
      document.getElementById("schedule-grid").addEventListener("click", (e) => {
        const card = e.target.closest(".day-card");
        if (!card) return;
        const dayNum = Number(card.dataset.day);
        const actionEl = e.target.closest("[data-action]");
        if (!actionEl) return;

        if (actionEl.dataset.action === "expand") {
          store.ui.expandedDay = store.ui.expandedDay === dayNum ? null : dayNum;
          document.querySelectorAll("#schedule-grid .day-card").forEach(c => {
            const open = Number(c.dataset.day) === store.ui.expandedDay;
            c.classList.toggle("is-expanded", open);
            c.querySelector(".day-card-trigger").setAttribute("aria-expanded", String(open));
          });
        } else if (actionEl.dataset.action === "quick-toggle") {
          toggleTaskCompletion(getActiveMember().id, dayNum, actionEl.dataset.taskId);
          renderSchedule();
          renderDrawer();
        } else if (actionEl.dataset.action === "open-today") {
          store.prefs.activeDay = dayNum;
          switchTab("today");
        }
      });

      // Chart mode switcher (#2)
      document.getElementById("chart-mode-tabs").addEventListener("click", (e) => {
        const btn = e.target.closest(".seg-btn");
        if (!btn) return;
        const nextMode = btn.dataset.mode;
        if (nextMode === store.prefs.chartMode) return;
        const dir = nextMode === "daily" ? 1 : -1;
        store.prefs.chartMode = nextMode;
        document.querySelectorAll("#chart-mode-tabs .seg-btn").forEach(b => b.classList.toggle("is-active", b === btn));
        positionIndicator(document.getElementById("chart-mode-tabs"));
        renderChart();
        triggerSubSlide(document.getElementById("progress-svg"), dir);
      });

      // Chart legend toggle
      document.getElementById("chart-legend").addEventListener("click", (e) => {
        const chip = e.target.closest(".legend-chip");
        if (!chip) return;
        const id = chip.dataset.memberId;
        if (store.ui.hiddenMembers.has(id)) store.ui.hiddenMembers.delete(id);
        else store.ui.hiddenMembers.add(id);
        chip.classList.toggle("is-muted", store.ui.hiddenMembers.has(id));
        const grp = document.querySelector(`[data-series="${id}"]`);
        if (grp) grp.style.opacity = store.ui.hiddenMembers.has(id) ? "0" : "1";
      });

      // Chart hover/scrub with interruptible spring crosshair (#12)
      const chartStage = document.getElementById("chart-stage");
      chartStage.addEventListener("pointermove", (e) => {
        const chartMetrics = getChartMetrics();
        if (!chartMetrics) return;
        const rect = chartStage.getBoundingClientRect();
        const { pad, plotW, xFor, yFor, series, mode } = chartMetrics;
        const clamped = Math.max(pad.left, Math.min(pad.left + plotW, e.clientX - rect.left));
        const idx = Math.round(((clamped - pad.left) / plotW) * 29);
        const snapX = xFor(idx);

        const ch = document.getElementById("chart-crosshair");
        if (ch) ch.style.opacity = "1";

        if (!crosshairSpring.active || reducedMotion()) {
          crosshairSpring.active = true;
          crosshairSpring.x = snapX;
          crosshairSpring.targetX = snapX;
          const line = document.getElementById("crosshair-line");
          if (line) { line.setAttribute("x1", snapX); line.setAttribute("x2", snapX); }
        } else {
          crosshairSpring.targetX = snapX;
          crosshairSpring.lastTime = performance.now();
          if (!crosshairSpring.raf) crosshairSpring.raf = requestAnimationFrame(stepCrosshair);
        }

        const dots = document.getElementById("crosshair-dots");
        const visible = series.filter(s => !store.ui.hiddenMembers.has(s.member.id));
        if (dots) {
          dots.innerHTML = visible.map(s => `
            <circle cx="${snapX.toFixed(2)}" cy="${yFor(s.values[idx]).toFixed(2)}" r="3.8" fill="${s.member.color}" stroke="#07050c" stroke-width="1.5"/>
          `).join("");
        }

        showTooltip(`
          <div class="tt-title mono"><span>DAY ${String(idx + 1).padStart(2, "0")}</span><span>${mode === "cumulative" ? "CUMULATIVE" : "DAILY"}</span></div>
          ${visible.map(s => `
            <div class="tt-row">
              <span class="tt-who"><span class="color-dot" style="background:${s.member.color};"></span>${escapeHtml(s.member.name)}</span>
              <span class="tt-val mono tabular">${mode === "cumulative" ? Math.round(s.values[idx]) + "%" : s.values[idx] + " tasks"}</span>
            </div>
          `).join("")}
        `, e.clientX, e.clientY);
      });

      chartStage.addEventListener("pointerleave", () => {
        crosshairSpring.active = false;
        const ch = document.getElementById("chart-crosshair");
        if (ch) ch.style.opacity = "0";
        hideTooltip();
      });

      // Leaderboard sorting (#10 FLIP)
      document.querySelector(".lb-table thead").addEventListener("click", (e) => {
        const btn = e.target.closest(".sort-btn");
        if (!btn) return;
        const k = btn.dataset.sort;
        if (store.prefs.sortKey === k) {
          store.prefs.sortDir = store.prefs.sortDir === "desc" ? "asc" : "desc";
        } else {
          store.prefs.sortKey = k;
          store.prefs.sortDir = (k === "name" || k === "rank") ? "asc" : "desc";
        }
        renderLeaderboard(store.roomData.members.map(m => ({ member: m, stats: getMemberStats(m) })));
      });

      document.getElementById("leaderboard-body").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-pick-member]");
        if (!btn) return;
        store.prefs.activeMemberId = btn.dataset.pickMember;
        writeActiveMemberPref(store.prefs.roomCode, store.prefs.activeMemberId);
        renderAll();
      });

      // Correlated Squad Matrix hover highlight & click-to-jump
      const matrixGrid = document.getElementById("matrix-grid");
      const clearMatrixHi = () => {
        matrixGrid.querySelectorAll(".is-row-hi, .is-col-hi").forEach(el => {
          el.classList.remove("is-row-hi", "is-col-hi");
        });
      };

      matrixGrid.addEventListener("pointermove", (e) => {
        const cell = e.target.closest(".mx-cell");
        if (!cell) { clearMatrixHi(); hideTooltip(); return; }
        const rowId = cell.dataset.row;
        const col = Number(cell.dataset.col);
        clearMatrixHi();
        matrixGrid.querySelectorAll(`[data-row="${rowId}"]`).forEach(el => el.classList.add("is-row-hi"));
        matrixGrid.querySelectorAll(`[data-col="${col}"]`).forEach(el => el.classList.add("is-col-hi"));

        const m = store.roomData.members.find(x => x.id === rowId);
        if (!m) return;
        const p = getDayProgress(m.id, col);
        const entry = getEntry(m.id, col);
        const snippet = entry.note ? (entry.note.length > 90 ? entry.note.slice(0, 90) + "…" : entry.note) : "";
        showTooltip(`
          <div class="tt-title mono"><span>${escapeHtml(m.name)}</span><span>D${String(col).padStart(2, "0")}</span></div>
          <div class="tt-row">
            <span class="tt-who">Tasks</span>
            <span class="tt-val mono tabular">${p.done}/${p.total} (${Math.round(p.ratio * 100)}%)</span>
          </div>
          ${entry.difficulty ? `<div class="tt-row"><span class="tt-who">Vibe</span><span class="tt-val mono">${escapeHtml(entry.difficulty)}</span></div>` : ""}
          ${snippet ? `<div class="tt-note">${escapeHtml(snippet)}</div>` : ""}
        `, e.clientX, e.clientY);
      });

      matrixGrid.addEventListener("pointerleave", () => { clearMatrixHi(); hideTooltip(); });

      matrixGrid.addEventListener("click", (e) => {
        const cell = e.target.closest(".mx-cell");
        if (!cell) return;
        store.prefs.activeMemberId = cell.dataset.row;
        writeActiveMemberPref(store.prefs.roomCode, store.prefs.activeMemberId);
        store.prefs.activeDay = Number(cell.dataset.col);
        hideTooltip();
        switchTab("today");
      });

      // Drawer member switch & remove (with Animated Undo #13)
      document.getElementById("drawer-member-list").addEventListener("click", (e) => {
        const actionEl = e.target.closest("[data-action]");
        if (!actionEl) return;
        const row = actionEl.closest(".drawer-member-row");
        const id = row?.dataset.memberId;
        if (!id) return;

        if (actionEl.dataset.action === "pick") {
          store.prefs.activeMemberId = id;
          writeActiveMemberPref(store.prefs.roomCode, id);
          renderAll();
        } else if (actionEl.dataset.action === "remove" && store.roomData.members.length > 1) {
          const idx = store.roomData.members.findIndex(m => m.id === id);
          if (idx === -1) return;
          const removedMember = serializeSafe(store.roomData.members[idx]);
          const removedProgress = serializeSafe(store.roomData.progress?.[id] || {});
          const prevActive = store.prefs.activeMemberId;
          animateCollapse(row, () => {
            store.roomData.members.splice(idx, 1);
            if (store.roomData.progress) delete store.roomData.progress[id];
            ensureActiveMember();
            renderAll();
            commitMutation();
            showToast(`Removed ${removedMember.name}`, () => {
              store.roomData.members.splice(idx, 0, removedMember);
              if (!store.roomData.progress) store.roomData.progress = {};
              store.roomData.progress[removedMember.id] = removedProgress;
              store.prefs.activeMemberId = prevActive;
              writeActiveMemberPref(store.prefs.roomCode, prevActive);
              store.ui.restoreHighlightId = removedMember.id;
              renderAll();
              commitMutation();
            });
          });
        }
      });

      // Room switch & random room
      document.getElementById("room-switch-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const inputEl = document.getElementById("room-code-input");
        const nextCode = sanitizeRoom(inputEl.value);
        inputEl.value = nextCode;
        loadRoomFromCloud(nextCode);
      });

      document.getElementById("recent-rooms-list").addEventListener("click", (e) => {
        const chip = e.target.closest("[data-recent-room]");
        if (!chip) return;
        const nextCode = sanitizeRoom(chip.dataset.recentRoom);
        document.getElementById("room-code-input").value = nextCode;
        loadRoomFromCloud(nextCode);
      });

      document.getElementById("gen-room-btn").addEventListener("click", () => {
        const code = `SQUAD-${Math.floor(100 + Math.random() * 900)}`;
        document.getElementById("room-code-input").value = code;
        loadRoomFromCloud(code);
      });

      // Copy invite (?room=CODE link) with Clipboard API + execCommand fallback
      document.getElementById("copy-invite-btn").addEventListener("click", async () => {
        let link = window.location.href;
        try {
          const u = new URL(window.location.href);
          u.searchParams.set("room", store.prefs.roomCode);
          u.hash = "";
          link = u.toString();
        } catch (_) {}
        const text = `Join my CALI—30 squad room (${store.prefs.roomCode}): ${link}`;
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            await navigator.clipboard.writeText(text);
            showToast(`Invite copied (${store.prefs.roomCode})`);
            return;
          }
        } catch (_) {}
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand("copy");
          showToast(`Invite copied (${store.prefs.roomCode})`);
        } catch (_) {
          showToast(`Room code: ${store.prefs.roomCode}`);
        }
        ta.remove();
      });

      // Sync Now retry / force pull-push button
      const triggerRetrySync = async () => {
        if (store.sync.hasUnsavedLocalChanges || store.sync.lastFailedSnapshot) {
          const snap = store.sync.lastFailedSnapshot && store.sync.lastFailedSnapshot.roomCode === store.prefs.roomCode ? store.sync.lastFailedSnapshot : store.roomData;
          store.sync.lastFailedSnapshot = null;
          flushPendingWrite();
          enqueueCloudWrite(snap);
          showToast("Retrying cloud save…");
          return;
        }
        if (!store.sync.isHydrated) {
          await loadRoomFromCloud(store.prefs.roomCode);
          return;
        }
        await pollRoomUpdates({ force: true });
        showToast("Checked Supabase for updates");
      };
      document.getElementById("sync-now-btn").addEventListener("click", triggerRetrySync);
      document.getElementById("recovery-retry-btn")?.addEventListener("click", triggerRetrySync);

      // Actionable empty state buttons (delegated)
      document.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-empty-action]");
        if (!btn) return;
        const action = btn.dataset.emptyAction;
        if (action === "browse-library") {
          switchTab("library");
        } else if (action === "clear-library") {
          store.prefs.libraryCategory = "all";
          store.prefs.libraryQuery = "";
          const input = document.getElementById("library-search");
          if (input) input.value = "";
          renderLibrary();
        } else if (action === "restore-day") {
          const prevOv = store.roomData.dayOverrides?.[dayKey(store.prefs.activeDay)]
            ? serializeSafe(store.roomData.dayOverrides[dayKey(store.prefs.activeDay)])
            : null;
          if (store.roomData.dayOverrides) delete store.roomData.dayOverrides[dayKey(store.prefs.activeDay)];
          renderToday();
          renderSchedule();
          commitMutation();
          showToast(`Restored Day ${String(store.prefs.activeDay).padStart(2, "0")} defaults`, () => {
            if (prevOv) {
              if (!store.roomData.dayOverrides) store.roomData.dayOverrides = {};
              store.roomData.dayOverrides[dayKey(store.prefs.activeDay)] = prevOv;
            }
            renderToday();
            renderSchedule();
            commitMutation();
          });
        }
      });

      // SWR-style revalidate on reconnect & focus (throttled 5s)
      window.addEventListener("online", () => {
        store.sync.isOnline = true;
        store.sync.retryAttempt = 0;
        clearRetryTimer();
        if (store.sync.hasUnsavedLocalChanges || store.sync.lastFailedSnapshot) {
          const snap = store.sync.lastFailedSnapshot && store.sync.lastFailedSnapshot.roomCode === store.prefs.roomCode ? store.sync.lastFailedSnapshot : store.roomData;
          store.sync.lastFailedSnapshot = null;
          enqueueCloudWrite(snap);
        } else if (!store.sync.isHydrated) {
          loadRoomFromCloud(store.prefs.roomCode, { silent: true });
        } else {
          pollRoomUpdates({ force: true });
        }
        updateSyncUI(store.sync.syncState);
      });

      window.addEventListener("offline", () => {
        store.sync.isOnline = false;
        clearRetryTimer();
        updateSyncUI("error", "You're offline — changes are cached locally until you reconnect");
      });

      const handleFocusRevalidate = () => {
        if (document.visibilityState !== "visible") return;
        const now = Date.now();
        if (now - store.sync.lastFocusRevalidateAt < 5000) return;
        store.sync.lastFocusRevalidateAt = now;
        if (!store.sync.isHydrated && store.sync.isOnline) {
          loadRoomFromCloud(store.prefs.roomCode, { silent: true });
        } else {
          pollRoomUpdates();
        }
      };
      window.addEventListener("focus", handleFocusRevalidate);
      document.addEventListener("visibilitychange", handleFocusRevalidate);

      // Export JSON backup
      document.getElementById("export-json-btn").addEventListener("click", () => {
        try {
          const blob = new Blob([JSON.stringify(serializeSafe(store.roomData), null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `cali30-${store.prefs.roomCode.toLowerCase()}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          showToast(`Exported ${store.prefs.roomCode}.json`);
        } catch (_) {
          showToast("Export failed in this browser");
        }
      });

      // Import JSON backup
      const fileInput = document.getElementById("import-json-file");
      document.getElementById("import-json-btn").addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", () => {
        const file = fileInput.files?.[0];
        fileInput.value = "";
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
          showToast("Backup file too large (max 2 MB)");
          return;
        }
        const reader = new FileReader();
        reader.onerror = () => showToast("Could not read backup file");
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ""));
            const normalized = normalizeRoom(parsed, store.prefs.roomCode);
            if (!normalized) {
              showToast("Invalid CALI—30 backup file");
              return;
            }
            const prevSnapshot = serializeSafe(store.roomData);
            normalized.roomCode = store.prefs.roomCode;
            normalized.revision = Math.max(store.roomData.revision || 1, normalized.revision || 1);
            store.roomData = normalized;
            store.sync.isHydrated = true;
            ensureActiveMember();
            renderAll();
            commitMutation();
            showToast("Backup imported & saved", () => {
              store.roomData = prevSnapshot;
              ensureActiveMember();
              renderAll();
              commitMutation();
            });
          } catch (_) {
            showToast("Could not parse JSON file");
          }
        };
        reader.readAsText(file);
      });

      // Load sample squad (with Animated Undo #13)
      document.getElementById("reset-demo-btn").addEventListener("click", () => {
        const snapshot = serializeSafe(store.roomData);
        const prevActive = store.prefs.activeMemberId;
        const seeded = createSampleRoom(store.prefs.roomCode);
        seeded.revision = store.roomData.revision || 1;
        store.roomData = seeded;
        store.sync.isHydrated = true;
        store.prefs.activeMemberId = "m1";
        writeActiveMemberPref(store.prefs.roomCode, "m1");
        renderAll();
        commitMutation();
        showToast("Sample squad loaded", () => {
          store.roomData = snapshot;
          store.prefs.activeMemberId = prevActive;
          writeActiveMemberPref(store.prefs.roomCode, prevActive);
          renderAll();
          commitMutation();
        });
      });

      window.addEventListener("resize", () => {
        syncAllIndicators(true);
        closeSkilltreeNode(true);
        if (store.prefs.activeTab === "progress") renderChart();
      });

      // Drill Library category filter, search & one-click add to active day
      document.getElementById("library-categories")?.addEventListener("click", (e) => {
        const chip = e.target.closest(".lib-cat-chip");
        if (!chip) return;
        const nextCat = chip.dataset.cat || "all";
        if (nextCat === store.prefs.libraryCategory) return;
        const prevIdx = DRILL_CATEGORIES.findIndex(c => c.id === store.prefs.libraryCategory);
        const nextIdx = DRILL_CATEGORIES.findIndex(c => c.id === nextCat);
        store.prefs.libraryCategory = nextCat;
        renderLibrary();
        triggerSubSlide(document.getElementById("library-grid"), nextIdx >= prevIdx ? 1 : -1);
      });

      document.getElementById("library-search")?.addEventListener("input", (e) => {
        store.prefs.libraryQuery = e.target.value || "";
        renderLibrary();
      });
      document.getElementById("library-search-clear")?.addEventListener("click", () => {
        store.prefs.libraryQuery = "";
        const input = document.getElementById("library-search");
        if (input) {
          input.value = "";
          input.focus();
        }
        renderLibrary();
      });

      document.getElementById("library-grid")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-add-drill]");
        if (!btn) return;
        const item = DRILL_LIBRARY.find(x => x.id === btn.dataset.addDrill);
        if (!item) return;
        addExerciseToActiveDay(item.name, item.defaultRx);
      });

      // Skilltree interactions: hover/focus/tap dot expansion, filters, & add-to-day
      const stNodesEl = document.getElementById("skilltree-nodes");
      const stPopoverEl = document.getElementById("skilltree-popover");

      stNodesEl?.addEventListener("pointerover", (e) => {
        const node = e.target.closest(".st-node");
        if (!node) return;
        openSkilltreeNode(node.dataset.drillId);
      });

      stNodesEl?.addEventListener("pointerout", (e) => {
        const node = e.target.closest(".st-node");
        if (!node) return;
        if (e.relatedTarget && (node.contains(e.relatedTarget) || stPopoverEl?.contains(e.relatedTarget))) return;
        scheduleCloseSkilltreeNode();
      });

      stNodesEl?.addEventListener("focusin", (e) => {
        const node = e.target.closest(".st-node");
        if (node) openSkilltreeNode(node.dataset.drillId);
      });

      stNodesEl?.addEventListener("click", (e) => {
        const node = e.target.closest(".st-node");
        if (!node) return;
        if (store.ui.stActiveNodeId === node.dataset.drillId && stPopoverEl?.classList.contains("is-open")) {
          closeSkilltreeNode(false);
        } else {
          openSkilltreeNode(node.dataset.drillId);
        }
      });

      stPopoverEl?.addEventListener("pointerenter", () => {
        if (store.ui.stCloseTimer) { clearTimeout(store.ui.stCloseTimer); store.ui.stCloseTimer = null; }
      });

      stPopoverEl?.addEventListener("pointerleave", (e) => {
        if (e.relatedTarget && e.relatedTarget.closest?.(".st-node")) return;
        scheduleCloseSkilltreeNode();
      });

      stPopoverEl?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-st-add-drill]");
        if (!btn) return;
        const item = DRILL_MAP.get(btn.dataset.stAddDrill);
        if (!item) return;
        addExerciseToActiveDay(item.name, item.defaultRx);
        if (store.ui.stActiveNodeId === item.id) {
          stPopoverEl.innerHTML = buildSkilltreePopoverHtml(item.id);
        }
      });

      document.getElementById("skilltree-legend")?.addEventListener("click", (e) => {
        const pill = e.target.closest(".st-legend-pill");
        if (!pill) return;
        const tier = pill.dataset.tier || "all";
        store.prefs.skilltreeTier = store.prefs.skilltreeTier === tier ? "all" : tier;
        closeSkilltreeNode(true);
        renderSkilltree();
      });

      document.getElementById("skilltree-categories")?.addEventListener("click", (e) => {
        const chip = e.target.closest(".lib-cat-chip");
        if (!chip) return;
        const nextCat = chip.dataset.cat || "all";
        if (nextCat === store.prefs.skilltreeCategory) return;
        store.prefs.skilltreeCategory = nextCat;
        closeSkilltreeNode(true);
        renderSkilltree();
      });

      document.getElementById("skilltree-search")?.addEventListener("input", (e) => {
        store.prefs.skilltreeQuery = e.target.value || "";
        closeSkilltreeNode(true);
        renderSkilltree();
      });

      document.addEventListener("click", (e) => {
        if (!store.ui.stActiveNodeId) return;
        if (e.target.closest("#skilltree-nodes") || e.target.closest("#skilltree-popover")) return;
        closeSkilltreeNode(false);
      });
    }

    /* =========================================================================
       9. BOOT
       ========================================================================= */
    function boot() {
      ensureActiveMember();
      syncRoomToUrl(store.prefs.roomCode);

      applyTabDom(store.prefs.activeTab);
      document.querySelectorAll("#schedule-filter .seg-btn").forEach(b => {
        b.classList.toggle("is-active", b.dataset.filter === store.prefs.scheduleFilter);
      });
      document.querySelectorAll("#chart-mode-tabs .seg-btn").forEach(b => {
        b.classList.toggle("is-active", b.dataset.mode === store.prefs.chartMode);
      });

      initMagneticDelegation();
      initSpotlightDelegation();
      initChecklistDrag();
      bindEvents();
      renderAll();

      requestAnimationFrame(() => syncAllIndicators(true));
      setTimeout(() => syncAllIndicators(true), 220);

      loadRoomFromCloud(store.prefs.roomCode, { silent: true });
      startPolling();
    }

    boot();
