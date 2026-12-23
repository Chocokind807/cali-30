/* =========================================================================
   CALI—30 MOTION ENGINE (Indicators, Counters, Magnetic, Spotlight, Spring Drawer)
   ========================================================================= */
import { PALETTE } from "./data.js";
import { store } from "./state.js";

    /* =========================================================================
       5. MOTION ENGINE (Indicators, Counters, Magnetic, Spotlight, Spring Drawer)
       ========================================================================= */
    const reducedMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function positionIndicator(container, instant = false) {
      if (!container) return;
      const ind = container.querySelector(".seg-indicator");
      const active = container.querySelector(".seg-btn.is-active");
      if (!ind) return;

      if (!active || container.offsetWidth === 0) {
        ind.style.opacity = "0";
        ind.style.width = "0px";
        return;
      }

      const apply = () => {
        ind.style.transform = `translate3d(${active.offsetLeft}px, 0, 0)`;
        ind.style.width = `${active.offsetWidth}px`;
        ind.style.opacity = "1";
      };

      if (instant || reducedMotion()) {
        container.classList.add("no-anim");
        apply();
        void ind.offsetWidth;
        container.classList.remove("no-anim");
      } else {
        apply();
      }
    }

    function syncAllIndicators(instant = false, { exclude = [] } = {}) {
      const skip = new Set(exclude);
      ["main-tabs", "vibe-selector", "schedule-filter", "chart-mode-tabs", "add-task-mode"].forEach(id => {
        if (!skip.has(id)) positionIndicator(document.getElementById(id), instant);
      });
    }

    const counterValues = new WeakMap();
    const counterRafs = new WeakMap();

    function animateNumber(el, target, formatFn) {
      if (!el) return;
      const prevRaf = counterRafs.get(el);
      if (prevRaf) {
        cancelAnimationFrame(prevRaf);
        counterRafs.delete(el);
      }

      if (reducedMotion() || !counterValues.has(el)) {
        counterValues.set(el, target);
        el.textContent = formatFn(target);
        return;
      }

      const startVal = counterValues.get(el);
      if (Math.abs(target - startVal) < 0.001) {
        counterValues.set(el, target);
        el.textContent = formatFn(target);
        return;
      }

      const duration = 360;
      const startTime = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const current = startVal + (target - startVal) * eased;
        counterValues.set(el, current);
        el.textContent = formatFn(Math.round(current));
        if (t < 1) {
          counterRafs.set(el, requestAnimationFrame(step));
        } else {
          counterValues.set(el, target);
          el.textContent = formatFn(target);
          counterRafs.delete(el);
        }
      };
      counterRafs.set(el, requestAnimationFrame(step));
    }

    function triggerSlide(el, dir) {
      if (!el) return;
      el.classList.remove("slide-from-right", "slide-from-left");
      if (reducedMotion()) return;
      void el.offsetWidth;
      el.classList.add(dir >= 0 ? "slide-from-right" : "slide-from-left");
    }

    function triggerSubSlide(el, dir) {
      if (!el) return;
      el.classList.remove("sub-slide-right", "sub-slide-left");
      if (reducedMotion()) return;
      void el.offsetWidth;
      el.classList.add(dir >= 0 ? "sub-slide-right" : "sub-slide-left");
    }

    function initMagneticDelegation() {
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || reducedMotion()) return;
      let activeBtn = null;

      document.addEventListener("pointermove", (e) => {
        const btn = e.target.closest(".magnetic");
        if (activeBtn && activeBtn !== btn) {
          activeBtn.style.transform = "";
          activeBtn = null;
        }
        if (!btn || btn.disabled) return;
        activeBtn = btn;
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.28;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.28;
        const clampedX = Math.max(-10, Math.min(10, dx));
        const clampedY = Math.max(-10, Math.min(10, dy));
        btn.style.transform = `translate3d(${clampedX.toFixed(2)}px, ${clampedY.toFixed(2)}px, 0)`;
      });

      document.addEventListener("pointerleave", () => {
        if (activeBtn) {
          activeBtn.style.transform = "";
          activeBtn = null;
        }
      });
    }

    function initSpotlightDelegation() {
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      let activeCard = null;

      document.addEventListener("pointermove", (e) => {
        const card = e.target.closest(".glass-card");
        if (activeCard && activeCard !== card) {
          activeCard.style.setProperty("--spot-opacity", "0");
          activeCard = null;
        }
        if (!card) return;
        activeCard = card;
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
        card.style.setProperty("--spot-opacity", "1");
      });

      document.addEventListener("pointerleave", () => {
        if (activeCard) {
          activeCard.style.setProperty("--spot-opacity", "0");
          activeCard = null;
        }
      });
    }

    // #12: Interruptible rAF Damped Spring Drawer
    const drawerEl = document.getElementById("squad-drawer");
    const scrimEl = document.getElementById("drawer-scrim");
    const drawerToggleBtn = document.getElementById("drawer-toggle");
    const drawerSpring = {
      isOpen: false,
      value: 0,
      target: 0,
      velocity: 0,
      raf: null,
      lastTime: 0
    };

    function applyDrawerFrame(v) {
      const opacity = Math.max(0, Math.min(1, v));
      const offsetPct = (1 - v) * 112;
      drawerEl.style.transform = `translate3d(${offsetPct.toFixed(3)}%, 0, 0)`;
      scrimEl.style.opacity = opacity.toFixed(3);
    }

    function stepDrawerSpring(now) {
      const dt = Math.min(0.032, (now - drawerSpring.lastTime) / 1000 || 0.016);
      drawerSpring.lastTime = now;
      const force = -340 * (drawerSpring.value - drawerSpring.target);
      const damper = -30 * drawerSpring.velocity;
      drawerSpring.velocity += (force + damper) * dt;
      drawerSpring.value += drawerSpring.velocity * dt;

      applyDrawerFrame(drawerSpring.value);

      if (Math.abs(drawerSpring.value - drawerSpring.target) > 0.001 || Math.abs(drawerSpring.velocity) > 0.002) {
        drawerSpring.raf = requestAnimationFrame(stepDrawerSpring);
      } else {
        drawerSpring.value = drawerSpring.target;
        drawerSpring.velocity = 0;
        applyDrawerFrame(drawerSpring.target);
        drawerSpring.raf = null;
        if (drawerSpring.target === 0) {
          drawerEl.style.pointerEvents = "none";
          scrimEl.style.pointerEvents = "none";
        }
      }
    }

    let lastFocusedBeforeDrawer = null;
    let lastFocusedBeforeModal = null;

    function setDrawerOpen(open) {
      if (open && !drawerSpring.isOpen) {
        lastFocusedBeforeDrawer = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      }
      drawerSpring.isOpen = open;
      drawerSpring.target = open ? 1 : 0;
      drawerToggleBtn.setAttribute("aria-expanded", String(open));
      drawerEl.setAttribute("aria-hidden", String(!open));
      document.body.style.overflow = open ? "hidden" : (friendModal?.classList.contains("is-open") ? "hidden" : "");

      if (open) {
        drawerEl.style.pointerEvents = "auto";
        scrimEl.style.pointerEvents = "auto";
        setTimeout(() => {
          const firstBtn = drawerEl.querySelector("button, input, [tabindex]:not([tabindex='-1'])");
          if (firstBtn && typeof firstBtn.focus === "function") firstBtn.focus();
        }, 60);
      } else if (lastFocusedBeforeDrawer) {
        const restoreEl = lastFocusedBeforeDrawer;
        lastFocusedBeforeDrawer = null;
        if (typeof restoreEl.focus === "function") restoreEl.focus();
      }

      if (reducedMotion()) {
        drawerSpring.value = drawerSpring.target;
        applyDrawerFrame(drawerSpring.target);
        if (!open) {
          drawerEl.style.pointerEvents = "none";
          scrimEl.style.pointerEvents = "none";
        }
        return;
      }

      drawerSpring.lastTime = performance.now();
      if (!drawerSpring.raf) {
        drawerSpring.raf = requestAnimationFrame(stepDrawerSpring);
      }
    }

    // Add Friend Modal helpers
    const friendModal = document.getElementById("add-friend-modal");
    function openFriendModal() {
      lastFocusedBeforeModal = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      store.ui.pickedFriendColor = PALETTE[store.roomData.members.length % PALETTE.length];
      document.getElementById("modal-room-code").textContent = store.prefs.roomCode;
      renderColorPicker();
      friendModal.classList.add("is-open");
      friendModal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      setTimeout(() => document.getElementById("friend-name-input").focus(), 90);
    }
    function closeFriendModal() {
      friendModal.classList.remove("is-open");
      friendModal.setAttribute("aria-hidden", "true");
      document.getElementById("friend-name-input").value = "";
      document.body.style.overflow = drawerSpring.isOpen ? "hidden" : "";
      if (lastFocusedBeforeModal) {
        const restoreEl = lastFocusedBeforeModal;
        lastFocusedBeforeModal = null;
        if (typeof restoreEl.focus === "function") restoreEl.focus();
      }
    }
    function renderColorPicker() {
      document.getElementById("friend-color-picker").innerHTML = PALETTE.map(c => `
        <button type="button" class="color-opt ${c === store.ui.pickedFriendColor ? "is-picked" : ""}" data-color="${c}" style="background: ${c};" aria-label="Choose color ${c}"></button>
      `).join("");
    }

    // #13: Animated Undo Toast
    let activeToastTimer = null;
    function showToast(message, onUndo = null, duration = 4800) {
      const dock = document.getElementById("toast-dock");
      dock.innerHTML = "";
      if (activeToastTimer) clearTimeout(activeToastTimer);

      const toast = document.createElement("div");
      toast.className = "toast";
      toast.style.setProperty("--dur", `${duration}ms`);
      toast.innerHTML = `
        <span>${escapeHtml(message)}</span>
        ${onUndo ? `<button type="button" class="toast-undo-btn pressable">Undo</button>` : ""}
        <div class="toast-timer"></div>
      `;
      dock.appendChild(toast);
      requestAnimationFrame(() => toast.classList.add("is-shown"));

      const dismiss = () => {
        if (activeToastTimer) clearTimeout(activeToastTimer);
        toast.classList.add("is-hiding");
        setTimeout(() => toast.remove(), 240);
      };

      if (onUndo) {
        toast.querySelector(".toast-undo-btn").addEventListener("click", () => {
          dismiss();
          onUndo();
        });
      }

      activeToastTimer = setTimeout(dismiss, duration);
    }

    // Floating Tooltip
    const tooltipEl = document.getElementById("float-tooltip");
    function showTooltip(html, clientX, clientY) {
      tooltipEl.innerHTML = html;
      tooltipEl.classList.add("is-visible");
      const pad = 14;
      const w = tooltipEl.offsetWidth;
      const h = tooltipEl.offsetHeight;
      let left = clientX + pad;
      let top = clientY - h / 2;
      if (left + w > window.innerWidth - 10) left = clientX - w - pad;
      if (top < 10) top = 10;
      if (top + h > window.innerHeight - 10) top = window.innerHeight - h - 10;
      tooltipEl.style.left = `${left}px`;
      tooltipEl.style.top = `${top}px`;
    }
    function hideTooltip() {
      tooltipEl.classList.remove("is-visible");
    }


export {
  reducedMotion,
  positionIndicator,
  syncAllIndicators,
  animateNumber,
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
};
